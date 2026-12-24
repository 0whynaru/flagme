class Server(ThreadingHTTPServer):
    daemon_threads = True

    allow_reuse_address = True

    request_queue_size = 32

    def handle_error(self, request, client_address):

        # A browser closing a tab while polling is normal, not an error.

        exc = sys.exc_info()[1]

        if isinstance(
            exc, (BrokenPipeError, ConnectionResetError, ConnectionAbortedError)
        ):
            return

        super().handle_error(request, client_address)


def local_ip():

    chosen_ip = None

    result_data = []

    # A UDP connect sends no packet; it only makes the OS pick an outgoing IP.

    for destination in ("8.8.8.8", "10.255.255.255", "192.168.255.255"):
        s = None

        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

            s.connect((destination, 1))

            ip = s.getsockname()[0]

            if ip and is_remote_ip(ip) and ip not in result_data:
                result_data.append(ip)

                if chosen_ip is None:
                    chosen_ip = ip

        except OSError:
            pass

        finally:
            if s:
                s.close()

    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            if ip and is_remote_ip(ip) and ip not in result_data:
                result_data.append(ip)

    except OSError:
        pass

    result_data.sort(key=lambda ip: (ip != chosen_ip, ip))

    return result_data


def is_remote_ip(ip):

    # 169.254.x.x = link-local (unreachable from other phones),

    # 127.x = loopback, 0.0.0.0 = no address yet.

    return not (ip.startswith("127.") or ip.startswith("169.254.") or ip == "0.0.0.0")


def port_in_use(port, host="0.0.0.0"):
    """On Windows, SO_REUSEADDR lets a bind appear to succeed even when another process already uses the port; two servers then compete for requests and the old server may answer. Probing without SO_REUSEADDR gives an honest answer."""

    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

    try:
        s.bind((host, port))

        return False

    except OSError:
        return True

    finally:
        s.close()


def setup_console():
    """UTF-8, window title, and ANSI colors. Only when output goes to a terminal."""

    global COLOR_ENABLED

    for out_stream in (sys.stdout, sys.stderr):
        try:
            out_stream.reconfigure(encoding="utf-8", errors="replace")

        except (AttributeError, OSError):
            pass

    if not sys.stdout.isatty():
        return

    if os.name != "nt":
        COLOR_ENABLED = True

        return

    try:
        import ctypes

        k32 = ctypes.windll.kernel32

        k32.SetConsoleTitleW("FLAGME - CTF Team Hub")

        handle = k32.GetStdHandle(-11)

        mode = ctypes.c_uint32()

        if k32.GetConsoleMode(handle, ctypes.byref(mode)):
            COLOR_ENABLED = bool(k32.SetConsoleMode(handle, mode.value | 0x0004))

    except (AttributeError, OSError):
        COLOR_ENABLED = False


def _size_gb(byte_n):

    try:
        return "%.1f GB" % (float(byte_n) / (1024**3))

    except Exception:
        return "-"


def system_info():

    info = {}

    info["host"] = socket.gethostname() or "-"

    info["python"] = platform.python_version()

    info["pid"] = str(os.getpid())

    info["started"] = time.strftime("%H:%M:%S")

    # OS

    try:
        if os.name == "nt":
            try:
                win = platform.win32_ver()

                rel = win[0] or platform.release()

                build = win[1] or ""

                user_name = ("Windows %s" % rel).strip()

                if build:
                    user_name += " (build %s)" % build

                info["os"] = user_name

            except Exception:
                info["os"] = ("Windows %s" % platform.release()).strip()

        elif sys.platform.startswith("linux"):
            try:
                r = platform.freedesktop_os_release()

                user_name = (r.get("PRETTY_NAME") or r.get("NAME") or "").strip()

                version_label = (r.get("VERSION_ID") or "").strip()

                info["os"] = user_name or (
                    (r.get("NAME", "Linux") + (" " + version_label if version_label else "")).strip()
                )

            except Exception:
                info["os"] = (platform.system() + " " + platform.release()).strip()

            kernel = platform.release()

            if kernel and kernel not in info.get("os", ""):
                info["os"] = info["os"] + " · kernel " + kernel

        else:
            info["os"] = (platform.system() + " " + platform.release()).strip()

    except Exception:
        info["os"] = platform.platform() or "-"

    # CPU

    try:
        cores = os.cpu_count() or 0

        model = (platform.processor() or "").strip()

        generic_name = {"", "unknown", "amd64", "x86_64", "arm64", "aarch64", "i386", "i686"}

        if os.name == "nt":
            # Prefer friendly name from registry on Windows.

            try:
                import winreg

                key = winreg.OpenKey(
                    winreg.HKEY_LOCAL_MACHINE,
                    r"HARDWARE\DESCRIPTION\System\CentralProcessor\0",
                )

                model_reg = (
                    winreg.QueryValueEx(key, "ProcessorNameString")[0] or ""
                ).strip()

                winreg.CloseKey(key)

                if model_reg:
                    model = model_reg

            except Exception:
                pass

        elif os.name == "posix" and (not model or model.lower() in generic_name):
            try:
                with open(
                    "/proc/cpuinfo", "r", encoding="utf-8", errors="replace"
                ) as f:
                    for line in f:
                        if ":" in line:
                            k, v = line.split(":", 1)

                            if (
                                k.strip().lower()
                                in ("model name", "hardware", "processor")
                                and v.strip()
                            ):
                                model = v.strip()

                                if k.strip().lower() == "model name":
                                    break

            except Exception:
                pass

        if model.lower() in generic_name:
            model = platform.machine() or model

        part = []

        if cores:
            part.append("%d cores" % cores)

        if model:
            part.append(" ".join(model.split()))

        info["cpu"] = " · ".join(part) if part else "-"

    except Exception:
        info["cpu"] = "-"

    # RAM

    try:
        total = avail = None

        if os.name == "posix":
            try:
                with open(
                    "/proc/meminfo", "r", encoding="utf-8", errors="replace"
                ) as f:
                    mem = {}

                    for line in f:
                        if ":" in line:
                            k, v = line.split(":", 1)

                            v = v.strip().split()[0]

                            if v.isdigit():
                                mem[k.strip()] = int(v) * 1024

                total = mem.get("MemTotal")

                avail = mem.get("MemAvailable") or mem.get("MemFree")

            except Exception:
                pass

        if total is None and os.name == "nt":
            try:
                import ctypes

                class MEMORYSTATUSEX(ctypes.Structure):
                    _fields_ = [
                        ("dwLength", ctypes.c_ulong),
                        ("dwMemoryLoad", ctypes.c_ulong),
                        ("ullTotalPhys", ctypes.c_ulonglong),
                        ("ullAvailPhys", ctypes.c_ulonglong),
                        ("ullTotalPageFile", ctypes.c_ulonglong),
                        ("ullAvailPageFile", ctypes.c_ulonglong),
                        ("ullTotalVirtual", ctypes.c_ulonglong),
                        ("ullAvailVirtual", ctypes.c_ulonglong),
                        ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
                    ]

                st = MEMORYSTATUSEX()

                st.dwLength = ctypes.sizeof(st)

                if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st)):
                    total = int(st.ullTotalPhys)

                    avail = int(st.ullAvailPhys)

            except Exception:
                pass

        if total:
            info["ram"] = ("%s total" % _size_gb(total)) + (
                (" · %s free" % _size_gb(avail)) if avail else ""
            )

        else:
            info["ram"] = "-"

    except Exception:
        info["ram"] = "-"

    # DISK

    try:
        du = shutil.disk_usage(DATA_DIR)

        info["disk"] = "%s free of %s" % (_size_gb(du.free), _size_gb(du.total))

    except Exception:
        info["disk"] = "-"

    return info


def print_banner(port, host="0.0.0.0"):

    ips = local_ip()

    sysinfo = system_info()

    width = 56

    separator_line = ansi("2", "  " + ("─" * width))

    def line_text(key_data, value, color_value=None):

        lbl = ansi("2", key_data.ljust(10))

        if color_value:
            value = ansi(color_value, str(value))

        print("  %s%s" % (lbl, value))

    logo = [
        "███████╗██╗      █████╗  ██████╗ ███╗   ███╗███████╗",
        "██╔════╝██║     ██╔══██╗██╔════╝ ████╗ ████║██╔════╝",
        "█████╗  ██║     ███████║██║  ███╗██╔████╔██║█████╗  ",
        "██╔══╝  ██║     ██╔══██║██║   ██║██║╚██╔╝██║██╔══╝  ",
        "██║     ███████╗██║  ██║╚██████╔╝██║ ╚═╝ ██║███████╗",
        "╚═╝     ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚══════╝",
    ]

    print()

    for l in logo:
        print("  " + ansi("1;38;5;82", l.rstrip()))

    print()

    print("  " + ansi("1", "FLAGME") + ansi("2", " / STATUS: ") + ansi("1;38;5;82", "● ON"))

    print(separator_line)

    line_text("CODE", ACCESS_CODE, "1;38;5;214")

    if host in ("0.0.0.0", ""):
        if ips:
            line_text("OPEN", "http://%s:%d" % (ips[0], port), "1")

            for ip in ips[1:]:
                print(
                    "  %s%s  %s"
                    % (" " * 10, "http://%s:%d" % (ip, port), ansi("2", "(alt)"))
                )

        else:
            line_text("OPEN", "http://<your-ip>:%d  (check ip addr / ipconfig)" % port)

    elif host in ("127.0.0.1", "localhost"):
        line_text("OPEN", "http://127.0.0.1:%d" % port, "1")

        print("  %s%s" % (" " * 10, ansi("2", "(local machine only)")))

    else:
        line_text("OPEN", "http://%s:%d" % (host, port), "1")

    line_text("BIND", "%s:%d" % (host, port))

    line_text("HOST", sysinfo.get("host", "-"))

    line_text("LANG", DEFAULT_LANG + " (switchable in UI)")

    line_text("DATA", DATA_DIR)

    line_text("STATUS", "%d flags, %d messages" % (len(FLAGS), len(CHAT)))

    line_text("FETCH", "%d targets" % len(FETCH.get("targets", [])))

    finished = TIMER.get("selesai", 0)

    if isinstance(finished, (int, float)) and finished > 0:
        timer_label = TIMER.get("label") or "active"

        remaining = int(finished - time.time())

        if remaining > 0:
            hours, remaining = divmod(remaining, 3600)

            minutes, seconds = divmod(remaining, 60)

            if hours:
                remaining_text = "%dh %02dm left" % (hours, minutes)

            else:
                remaining_text = "%dm %02ds left" % (minutes, seconds)

            line_text("TIMER", "%s · %s" % (timer_label, remaining_text))

        else:
            line_text("TIMER", "%s · ended" % timer_label)

    else:
        line_text("TIMER", "none")

    line_text("WORDLIST", "%d custom entries" % len(CUSTOM_WORDLIST))

    line_text(
        "PAYLOADS",
        "%d custom"
        % sum(len(v) for v in CUSTOM_PAYLOADS.values() if isinstance(v, list)),
    )

    line_text("STARTED", sysinfo.get("started", "-"))

    line_text("PID", sysinfo.get("pid", "-"))

    line_text("PYTHON", sysinfo.get("python", "-"))

    line_text("OS", sysinfo.get("os", "-"))

    line_text("CPU", sysinfo.get("cpu", "-"))

    line_text("RAM", sysinfo.get("ram", "-"))

    line_text("DISK", sysinfo.get("disk", "-"))

    print(separator_line)

    print("  " + ansi("2", "Open this address from any phone/laptop on the same Wi-Fi."))

    if host in ("0.0.0.0", ""):
        print(
            "  "
            + ansi("2", "Firewall: allow %d/tcp if other devices cannot connect." % port)
        )

    print("  " + ansi("2", "Press Ctrl+C to stop the server."))

    print(flush=True)


def main():

    global ACCESS_CODE, DEFAULT_LANG, LOG_ENABLED

    setup_console()

    ap = argparse.ArgumentParser(
        prog=os.path.basename(sys.argv[0]) or "flagme.py",
        description="FLAGME - CTF team hub (chat + flag board) on a single LAN, no internet.",
        epilog=(
            "Examples:\n"
            "  python3 flagme.py --start --code RAHASIA\n"
            "  python3 flagme.py --start --code TERM -p 8009\n"
            "  python3 flagme.py --host 0.0.0.0 --port 8080 --lang en\n"
            "  python3 flagme.py --code RAHASIA --data /srv/flagme --lang id\n"
            "\nOpen the firewall if needed:\n"
            "  ufw allow 8000/tcp\n"
            "  firewall-cmd --add-port=8000/tcp --permanent && firewall-cmd --reload"
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
        add_help=False,
    )

    server = ap.add_argument_group("Server")

    server.add_argument("--start", action="store_true", help="start the server now")

    server.add_argument(
        "--host",
        default="0.0.0.0",
        metavar="HOST",
        help="bind address (default: 0.0.0.0)",
    )

    server.add_argument(
        "-p",
        "--port",
        type=int,
        default=8000,
        metavar="PORT",
        help="server port (default: 8000)",
    )

    server.add_argument(
        "--code",
        dest="code",
        default=None,
        metavar="CODE",
        help="team code (default: random 6 chars)",
    )

    options = ap.add_argument_group("Options")

    options.add_argument(
        "--data",
        default=None,
        metavar="DIR",
        help="data folder (default: script folder)",
    )

    options.add_argument(
        "--lang",
        choices=("id", "en"),
        default="id",
        help="initial UI language (default: id)",
    )

    options.add_argument(
        "--no-log", action="store_true", help="disable console activity log"
    )

    general = ap.add_argument_group("General")

    general.add_argument(
        "-h", "--help", action="help", help="show this help message and exit"
    )

    general.add_argument("--version", action="version", version="FLAGME " + VERSION)

    a = ap.parse_args()

    ACCESS_CODE = (a.code or secrets.token_hex(3)).strip().upper()[:64]

    if not ACCESS_CODE:
        ACCESS_CODE = secrets.token_hex(3).upper()

    DEFAULT_LANG = a.lang

    LOG_ENABLED = not a.no_log

    if not (1 <= a.port <= 65535):
        print("Port must be between 1 and 65535.")

        return 1

    try:
        configure_data_dir(a.data)

    except OSError as e:
        print("Failed to prepare data folder %s: %s" % (a.data, e))

        return 1

    if port_in_use(a.port, a.host):
        print(
            "Port %d is already in use by another process (an old server may still be running)."
            % a.port
        )

        print("Stop that server, or pick another port: python3 flagme.py --port 8080")

        return 1

    load_data()

    backup_data()

    threading.Thread(target=backup_loop, daemon=True).start()

    threading.Thread(target=fetch_loop, daemon=True).start()

    try:
        server = Server((a.host, a.port), Handler)

    except (OSError, OverflowError) as e:
        print("Failed to bind %s:%d: %s" % (a.host, a.port, e))

        print("Try another port, for example: python3 flagme.py --port 8080")

        return 1

    print_banner(a.port, a.host)

    try:
        server.serve_forever()

    except KeyboardInterrupt:
        print()

    finally:
        server.server_close()

    print(
        "  Server stopped. %d flags, %d messages saved in %s"
        % (len(FLAGS), len(CHAT), DATA_DIR)
    )

    print()

    return 0


if __name__ == "__main__":
    sys.exit(main())
