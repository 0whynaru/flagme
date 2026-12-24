

def configure_data_dir(folder):
    """Data folder can be moved with --data, for example /srv/flagme on Linux."""

    global \
        DATA_DIR, \
        FILE_FLAGS, \
        FILE_CHAT, \
        FILE_TIMER, \
        FILE_FETCH, \
        FILE_WORDLIST, \
        FILE_WORDLIST_SOURCE, \
        FILE_CUSTOM_PAYLOADS

    if not folder:
        return

    DATA_DIR = os.path.abspath(os.path.expanduser(folder))

    os.makedirs(DATA_DIR, exist_ok=True)

    FILE_FLAGS = os.path.join(DATA_DIR, "flags.json")

    FILE_CHAT = os.path.join(DATA_DIR, "chat.json")

    FILE_TIMER = os.path.join(DATA_DIR, "timer.json")

    FILE_FETCH = os.path.join(DATA_DIR, "fetch.json")

    FILE_WORDLIST = os.path.join(DATA_DIR, "wordlist.txt")

    FILE_WORDLIST_SOURCE = os.path.join(DATA_DIR, "wordlist-sumber.json")

    FILE_CUSTOM_PAYLOADS = os.path.join(DATA_DIR, "payloads_kustom.json")


def clean_name(value, max_len=30):
    """Name/challenge: collapse whitespace so no odd newlines reach the UI."""

    return " ".join(str(value or "").split())[:max_len]


def clean_text(value, max_len):

    return str(value or "").strip()[:max_len]


def parse_id(value):

    if isinstance(value, bool):
        return None

    try:
        return int(value)

    except (TypeError, ValueError):
        return None


def new_id(items_list):

    return max((x.get("id", 0) for x in items_list), default=0) + 1


def load_json(path, builtin_value):

    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)

        return data if isinstance(data, list) else builtin_value

    except FileNotFoundError:
        return builtin_value

    except (OSError, ValueError) as e:
        print("Warning: failed to read %s (%s)" % (path, e))

        return builtin_value


def clean_flags(data):

    result_data = []

    used_ids = set()

    next_id_counter = 1

    for x in data:
        if not isinstance(x, dict):
            continue

        id_ = parse_id(x.get("id"))

        if id_ is None or id_ in used_ids:
            id_ = next_id_counter

        while id_ in used_ids:
            id_ += 1

        used_ids.add(id_)

        next_id_counter = max(next_id_counter, id_ + 1)

        status = x.get("status")

        if status not in STATUS:
            status = "baru"

        category = x.get("kategori")

        if category not in CATEGORIES:
            category = "Lainnya"

        raw_points = x.get("poin")

        points = (
            raw_points
            if isinstance(raw_points, int) and not isinstance(raw_points, bool)
            else 0
        )

        points = max(0, min(points, 100000))

        result_data.append(
            {
                "id": id_,
                "soal": str(x.get("soal", "-"))[:100] or "-",
                "flag": str(x.get("flag", ""))[:500],
                "dari": str(x.get("dari", "?"))[:50] or "?",
                "catatan": str(x.get("catatan", ""))[:2000],
                "waktu": str(x.get("waktu", ""))[:20],
                "status": status,
                "kategori": category,
                "poin": points,
            }
        )

        if status == "benar":
            if x.get("solved_by"):
                result_data[-1]["solved_by"] = str(x.get("solved_by"))[:30]

            if x.get("solved_at"):
                result_data[-1]["solved_at"] = str(x.get("solved_at"))[:5]

            if x.get("solved_tanggal"):
                result_data[-1]["solved_tanggal"] = str(x.get("solved_tanggal"))[:10]

    return result_data


def clean_chat(data):

    result_data = []

    used_ids = set()

    next_id_counter = 1

    for x in data:
        if not isinstance(x, dict):
            continue

        text_value = str(x.get("teks", ""))

        if not text_value.strip():
            continue

        id_ = parse_id(x.get("id"))

        if id_ is None or id_ in used_ids:
            id_ = next_id_counter

        while id_ in used_ids:
            id_ += 1

        used_ids.add(id_)

        next_id_counter = max(next_id_counter, id_ + 1)

        try:
            ts = float(x.get("ts") or 0)

        except (TypeError, ValueError):
            ts = 0.0

        if not math.isfinite(ts):
            ts = 0.0

        result_data.append(
            {
                "id": id_,
                "nama": str(x.get("nama", "?"))[:30] or "?",
                "teks": text_value[:2000],
                "waktu": str(x.get("waktu", ""))[:20],
                "tanggal": str(x.get("tanggal", ""))[:10],
                "ts": ts,
            }
        )

        reply_id = parse_id(x.get("balas_id"))

        if reply_id is not None and reply_id > 0:
            result_data[-1]["balas_id"] = reply_id

            result_data[-1]["balas_nama"] = str(x.get("balas_nama", "?"))[:30] or "?"

            result_data[-1]["balas_teks"] = " ".join(str(x.get("balas_teks", "")).split())[
                :240
            ]

        fetch_quote = x.get("fetch_quote")

        if isinstance(fetch_quote, dict):
            url_k = normalize_target(fetch_quote.get("url") or "")

            if url_k:
                st_k = fetch_quote.get("status")

                result_data[-1]["fetch_quote"] = {
                    "judul": str(fetch_quote.get("judul", ""))[:120],
                    "url": url_k,
                    "status": st_k
                    if isinstance(st_k, int) and not isinstance(st_k, bool)
                    else 0,
                    "snippet": " ".join(str(fetch_quote.get("snippet", "")).split())[
                        :240
                    ],
                    "fetch_tid": parse_id(fetch_quote.get("fetch_tid")) or 0,
                }

        if x.get("diubah") is True:
            result_data[-1]["diubah"] = True

        if x.get("semat") is True:
            result_data[-1]["semat"] = True

        raw_reactions = x.get("reaksi")

        if isinstance(raw_reactions, dict):
            cleaned_list = {}

            for em, items_list in raw_reactions.items():
                if em in REACTIONS and isinstance(items_list, list):
                    name_list = []

                    for n in items_list:
                        nn = clean_name(n, 30)

                        if nn and nn not in name_list:
                            name_list.append(nn)

                    if name_list:
                        cleaned_list[em] = name_list[:50]

            if cleaned_list:
                result_data[-1]["reaksi"] = cleaned_list

    result_data.sort(key=lambda x: x["id"])

    last_pinned = None

    for item in result_data:
        if item.get("semat"):
            last_pinned = item

    for item in result_data:
        if item.get("semat") and item is not last_pinned:
            del item["semat"]

    return result_data[-MAX_MESSAGES:]


def builtin_wordlist():

    global _BUILTIN_WORDLIST_CACHE

    if _BUILTIN_WORDLIST_CACHE is None:
        try:
            raw_data = zlib.decompress(base64.b64decode(BUILTIN_WORDLIST_B64)).decode(
                "utf-8", "replace"
            )

            _BUILTIN_WORDLIST_CACHE = [
                b.strip() for b in raw_data.splitlines() if b.strip()
            ]

        except Exception:
            _BUILTIN_WORDLIST_CACHE = []

    return _BUILTIN_WORDLIST_CACHE


def sanitize_wordlist_lines(text_value):

    result_data = []

    seen_entries = set()

    for raw_data in str(text_value or "").splitlines():
        j = raw_data.strip()

        if not j or j.startswith("#"):
            continue

        if "://" in j or " " in j or len(j) > 200:
            continue

        j = "/" + j.lstrip("/")

        if j in seen_entries:
            continue

        seen_entries.add(j)

        result_data.append(j)

        if len(result_data) >= 10000:
            break

    return result_data



def valid_path(line_text):
    j = str(line_text or "").strip()
    if not j or j.startswith("#"):
        return None
    if "://" in j or " " in j or len(j) > 200:
        return None
    return "/" + j.lstrip("/")


def _open_wordlist(path):
    if path.lower().endswith(".gz"):
        return gzip.open(path, "rt", encoding="utf-8", errors="replace")
    return open(path, encoding="utf-8", errors="replace")


def _wordlist_stat(path):
    try:
        st = os.stat(path)
    except OSError:
        return None
    return (st.st_size, st.st_mtime)


def count_wordlist_file(path):
    raw = 0
    valid = 0
    with _open_wordlist(path) as f:
        for line_text in f:
            raw += 1
            if valid_path(line_text):
                valid += 1
    return raw, valid


def _wordlist_helper():
    candidates = []
    env = os.environ.get("FLAGME_WORDLIST_HELPER")
    if env:
        candidates.append(env)
    candidates.append(os.path.join(BASE_DIR, "wordlist-os.py"))
    candidates.append(os.path.join(BASE_DIR, "fitur", "wordlist-os.py"))
    candidates.append(os.path.join(DATA_DIR, "wordlist-os.py"))
    ansi = shutil.which("flagme-wordlist-info")
    if ansi:
        candidates.append(ansi)
    for k in candidates:
        if k and os.path.isfile(k):
            return k
    return None


def _run_helper(args):
    helper = _wordlist_helper()
    if not helper:
        return None
    cmd = [sys.executable, helper] + args if helper.lower().endswith(".py") else [helper] + args
    try:
        result_data = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    except (OSError, subprocess.SubprocessError):
        return None
    if result_data.returncode != 0:
        return None
    try:
        data = json.loads(result_data.stdout.strip().splitlines()[-1])
    except (ValueError, IndexError):
        return None
    return data if isinstance(data, dict) else None


def wordlist_file_info(path):
    path = os.path.abspath(os.path.expanduser(str(path or "")))
    st = _wordlist_stat(path)
    if st is None:
        return None
    key_data = (path, st[0], st[1])
    if key_data in WORDLIST_OS_CACHE:
        return dict(WORDLIST_OS_CACHE[key_data])
    data = _run_helper(["info", path])
    result_data = None
    if data and isinstance(data.get("raw"), int) and isinstance(data.get("valid"), int):
        result_data = {"path": path, "name": os.path.basename(path), "size": st[0], "mtime": st[1], "raw": data["raw"], "valid": data["valid"]}
    else:
        try:
            raw, valid = count_wordlist_file(path)
        except OSError:
            return None
        result_data = {"path": path, "name": os.path.basename(path), "size": st[0], "mtime": st[1], "raw": raw, "valid": valid}
    WORDLIST_OS_CACHE[key_data] = dict(result_data)
    return result_data


def list_os_wordlists():
    data = _run_helper(["list"])
    if data and isinstance(data.get("files"), list):
        return data["files"]
    env = os.environ.get("FLAGME_WORDLIST_DIRS")
    folders = [p for p in env.split(os.pathsep) if p] if env else ["/usr/share/wordlists", "/usr/share/seclists", os.path.expanduser("~/wordlists"), os.path.join(DATA_DIR, "wordlists")]
    result_data = []
    seen_entries = set()
    for folder in folders:
        if not os.path.isdir(folder):
            continue
        for root, subdirs, files in os.walk(folder):
            subdirs.sort()
            for name in sorted(files):
                if not name.lower().endswith((".txt", ".gz")):
                    continue
                path = os.path.join(root, name)
                rp = os.path.realpath(path)
                if rp in seen_entries:
                    continue
                seen_entries.add(rp)
                st = _wordlist_stat(path)
                if st is None:
                    continue
                result_data.append({"path": path, "name": name, "size": st[0], "mtime": st[1]})
                if len(result_data) >= 500:
                    result_data.sort(key=lambda x: x["path"])
                    return result_data
    result_data.sort(key=lambda x: x["path"])
    return result_data


def save_wordlist_source():
    try:
        tmp = FILE_WORDLIST_SOURCE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(WORDLIST_SOURCE, f)
        os.replace(tmp, FILE_WORDLIST_SOURCE)
    except OSError:
        pass


def iter_wordlist_file(path):
    try:
        f = _open_wordlist(path)
    except OSError:
        return
    with f:
        for line_text in f:
            path_entry = valid_path(line_text)
            if path_entry:
                yield path_entry


def _run_explore(tid, max_depth, mode, event_stop):
    try:
        explore_thread(tid, max_depth, mode, event_stop)
    finally:
        if EXPLORE_STOP_EVENTS.get(tid) is event_stop:
            EXPLORE_STOP_EVENTS.pop(tid, None)


def load_data():

    global FLAGS, CHAT, TIMER, FETCH, CUSTOM_WORDLIST, CUSTOM_PAYLOADS, WORDLIST_SOURCE

    FLAGS = clean_flags(load_json(FILE_FLAGS, []))

    CHAT = clean_chat(load_json(FILE_CHAT, []))

    FETCH["targets"] = []

    try:
        with open(FILE_FETCH, encoding="utf-8") as f:
            raw_fetch_store = json.load(f)

    except (OSError, ValueError):
        raw_fetch_store = {}

    raw_list = (
        raw_fetch_store.get("targets") if isinstance(raw_fetch_store, dict) else None
    )

    if isinstance(raw_list, list):
        used_ids = set()

        for x in raw_list[:20]:
            if not isinstance(x, dict):
                continue

            url = normalize_target(x.get("url") or "")

            if not url:
                continue

            id_ = parse_id(x.get("id"))

            if id_ is None or id_ in used_ids:
                id_ = new_id(FETCH["targets"])

            used_ids.add(id_)

            interval = x.get("interval")

            if isinstance(interval, bool) or not isinstance(interval, int):
                interval = 60

            last_item = x.get("terakhir")

            FETCH["targets"].append(
                {
                    "id": id_,
                    "url": url,
                    "label": clean_name(x.get("label"), 40) or host_of(url),
                    "flag_id": parse_id(x.get("flag_id")) or 0,
                    "watch": x.get("watch") is True,
                    "interval": max(10, min(interval, 600)),
                    "etag": str(x.get("etag") or ""),
                    "lastmod": str(x.get("lastmod") or ""),
                    "jelajah": x.get("jelajah")
                    if isinstance(x.get("jelajah"), dict)
                    else {},
                    "terakhir": last_item if isinstance(last_item, dict) else {},
                }
            )

    load_asset_index()

    CUSTOM_WORDLIST = []

    try:
        with open(FILE_WORDLIST, encoding="utf-8") as f:
            CUSTOM_WORDLIST = sanitize_wordlist_lines(f.read())

    except OSError:
        CUSTOM_WORDLIST = []

    WORDLIST_SOURCE = {}

    try:
        with open(FILE_WORDLIST_SOURCE, encoding="utf-8") as f:
            raw_source = json.load(f)
        if isinstance(raw_source, dict) and isinstance(raw_source.get("path"), str):
            WORDLIST_SOURCE = raw_source
    except (OSError, ValueError):
        WORDLIST_SOURCE = {}

    CUSTOM_PAYLOADS = {}

    try:
        with open(FILE_CUSTOM_PAYLOADS, encoding="utf-8") as f:
            CUSTOM_PAYLOADS = clean_custom_payloads(json.load(f))

    except (OSError, ValueError):
        CUSTOM_PAYLOADS = {}

    raw_timer = {}

    try:
        with open(FILE_TIMER, encoding="utf-8") as f:
            timer_result = json.load(f)

        if isinstance(timer_result, dict):
            raw_timer = timer_result

    except (OSError, ValueError):
        raw_timer = {}

    finished = raw_timer.get("selesai", 0)

    if (
        isinstance(finished, bool)
        or not isinstance(finished, (int, float))
        or not math.isfinite(finished)
        or finished < 0
    ):
        finished = 0

    TIMER.clear()

    TIMER["selesai"] = float(finished)

    TIMER["label"] = clean_name(raw_timer.get("label"), 40)


def save_json(path, data):
    """Write to a temp file then rename: the old file is never left half-written."""

    tmp = path + ".tmp"

    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)

    os.replace(tmp, path)


def device_from_ua(ua):

    ua = ua or ""

    if "iPad" in ua or ("Android" in ua and "Mobile" not in ua):
        return "Tablet"

    if "Mobile" in ua or "Android" in ua or "iPhone" in ua:
        return "HP"

    return "Desktop"


def session_from_cookie(header_cookie):

    try:
        parsed = SimpleCookie()

        parsed.load(header_cookie or "")

        morsel = parsed.get("flagme_sesi")

        return morsel.value if morsel else ""

    except Exception:
        return ""


def session_token_valid(token):

    if not token:
        return False

    now_ts = time.time()

    with SESSION_LOCK:
        expires_at = SESSIONS.get(token)

        if expires_at is None:
            return False

        if expires_at < now_ts:
            del SESSIONS[token]

            return False

        return True


def snapshot(user_name="", ip="", device=""):
    """Harus dipanggil sambil memegang KUNCI."""

    now_ts = time.time()

    if user_name:
        old_info = ONLINE.get(user_name) or {}

        ONLINE[user_name] = {
            "terakhir": now_ts,
            "ip": ip or old_info.get("ip", ""),
            "perangkat": device or old_info.get("perangkat", ""),
        }

    for n, info in list(ONLINE.items()):
        if now_ts - info.get("terakhir", 0) > ONLINE_STALE_SECONDS:
            del ONLINE[n]

    for n, t in list(TYPING.items()):
        if now_ts - t > 4:
            del TYPING[n]

    presence_info = [
        {
            "nama": n,
            "ip": info.get("ip", ""),
            "terakhir": int(info.get("terakhir", 0)),
            "perangkat": info.get("perangkat", ""),
        }
        for n, info in sorted(ONLINE.items())
    ]

    return {
        "pesan": CHAT[-MAX_SEND:],
        "flags": FLAGS,
        "online": sorted(ONLINE),
        "presensi": presence_info,
        "mengetik": sorted(n for n in TYPING if n != user_name),
        "timer": dict(TIMER),
        "fetch": fetch_summary(),
        "sekarang": int(now_ts),
    }


def backup_data():
    """Periodic backups of flags/chat to the cadangan/ folder (keep the last 5 per file)."""

    try:
        folder = os.path.join(DATA_DIR, "cadangan")

        os.makedirs(folder, exist_ok=True)

        stamp_text = time.strftime("%Y%m%d-%H%M%S")

        for file_value in (FILE_FLAGS, FILE_CHAT):
            if not os.path.exists(file_value):
                continue

            file_name = os.path.splitext(os.path.basename(file_value))[0]

            destination = os.path.join(folder, "%s-%s.json" % (file_name, stamp_text))

            shutil.copy2(file_value, destination)

            old_list = sorted(
                f
                for f in os.listdir(folder)
                if f.startswith(file_name + "-") and f.endswith(".json")
            )

            for old_data in old_list[:-5]:
                try:
                    os.remove(os.path.join(folder, old_data))

                except OSError:
                    pass

    except OSError:
        pass


def backup_loop():

    while True:
        time.sleep(300)

        backup_data()


