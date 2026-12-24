class Handler(BaseHTTPRequestHandler):
    server_version = "FLAGME/" + VERSION

    sys_version = ""

    def log_message(self, fmt, *args):

        pass  # polling every 1.5 s should not flood the console

    def send_body(self, status, content_text, content_type="application/json; charset=utf-8"):

        b = content_text if isinstance(content_text, bytes) else content_text.encode("utf-8")

        self.send_response(status)

        self.send_header("Content-Type", content_type)

        self.send_header("Content-Length", str(len(b)))

        self.send_header("Cache-Control", "no-store")

        self.send_header("X-Content-Type-Options", "nosniff")

        self.send_header("X-Frame-Options", "DENY")

        self.send_header("Referrer-Policy", "no-referrer")

        self.end_headers()

        if b:
            self.wfile.write(b)

    def send_json(self, status, obj):

        content_text = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

        self.send_body(status, content_text, "application/json; charset=utf-8")

    def code_valid(self):

        # compare_digest = constant-time comparison, not a plain ==.

        # The client stores a SHA-256(CODE) token in sessionStorage (not the code

        # plaintext); that token is accepted here as an equivalent credential.

        if session_token_valid(session_from_cookie(self.headers.get("Cookie", ""))):
            return True

        sent_flag = (
            self.headers.get("X-Kode", "").strip().upper().encode("utf-8", "ignore")
        )

        if not ACCESS_CODE:
            return False

        if secrets.compare_digest(sent_flag, ACCESS_CODE.encode("utf-8")):
            return True

        token = hashlib.sha256(ACCESS_CODE.encode("utf-8")).hexdigest().encode("ascii")

        return secrets.compare_digest(sent_flag.lower(), token)

    def query_code_valid(self, q):

        if session_token_valid(session_from_cookie(self.headers.get("Cookie", ""))):
            return True

        sent_flag = (q.get("k") or [""])[0].strip().upper().encode("utf-8", "ignore")

        if not ACCESS_CODE:
            return False

        if secrets.compare_digest(sent_flag, ACCESS_CODE.encode("utf-8")):
            return True

        token = hashlib.sha256(ACCESS_CODE.encode("utf-8")).hexdigest().encode("ascii")

        return secrets.compare_digest(sent_flag.lower(), token)

    def send_proxy(self, status, body, ct):

        self.send_response(status)

        self.send_header("Content-Type", ct)

        self.send_header("Content-Length", str(len(body)))

        self.send_header("Cache-Control", "private, max-age=300")

        self.send_header("X-Content-Type-Options", "nosniff")

        self.end_headers()

        if body:
            self.wfile.write(body)

    def process_fetch(self, d, user_name):

        if not user_name:
            return self.send_json(400, {"error": "name required"})

        url = normalize_target(d.get("target") or "")

        if not url:
            return self.send_json(400, {"error": "invalid target"})

        now_ts = time.time()

        if now_ts - FETCH_LAST_API.get(user_name, 0) < 3:
            return self.send_json(429, {"error": "too fast"})

        FETCH_LAST_API[user_name] = now_ts

        label = clean_name(d.get("label"), 40)

        flag_id = parse_id(d.get("flag_id")) or 0

        raw_interval = d.get("interval")

        interval = (
            raw_interval
            if isinstance(raw_interval, int)
            and not isinstance(raw_interval, bool)
            else 60
        )

        interval = max(10, min(interval, 600))

        with LOCK:
            target = next((t for t in FETCH["targets"] if t["url"] == url), None)

            if target is None:
                if len(FETCH["targets"]) >= 20:
                    return self.send_json(400, {"error": "fetch list is full"})

                target = {
                    "id": new_id(FETCH["targets"]),
                    "url": url,
                    "label": label or host_of(url),
                    "flag_id": flag_id,
                    "watch": d.get("watch") is True,
                    "interval": interval,
                    "etag": "",
                    "lastmod": "",
                    "jelajah": {},
                    "terakhir": {},
                }

                FETCH["targets"].append(target)

            else:
                if label:
                    target["label"] = label

                if "flag_id" in d:
                    target["flag_id"] = flag_id

                if "watch" in d:
                    target["watch"] = d.get("watch") is True

                if "interval" in d:
                    target["interval"] = interval

                if not target.get("label"):
                    target["label"] = host_of(url)

            tid = target["id"]

            save_fetch_store()

        run_for_target(tid, user_name, force=d.get("paksa") is True)

        with LOCK:
            return self.send_json(
                200,
                snapshot(
                    user_name,
                    self.client_address[0] if self.client_address else "",
                    device_from_ua(self.headers.get("User-Agent", "")),
                ),
            )

    def process_proxy(self, q, data_body=None, method="GET", ct_req=""):

        if not self.query_code_valid(q):
            return self.send_json(401, {"error": "wrong code"})

        tid = parse_id((q.get("tid") or [""])[0])

        url = (q.get("u") or [""])[0]

        if tid is None or not url:
            return self.send_json(400, {"error": "invalid target"})

        with LOCK:
            target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

            if target is None:
                return self.send_json(404, {"error": "not found"})

            main_host = target.get("url", "")

            host_final = (target.get("terakhir") or {}).get("url_final", "")

        parsed = urlsplit(url)

        allowed_host = {host_of(main_host), host_of(host_final)} - {""}

        if (
            parsed.scheme not in ("http", "https")
            or (parsed.hostname or "").lower() not in allowed_host
        ):
            return self.send_json(403, {"error": "host not allowed"})

        saved_data = read_asset(url, 3600) if method == "GET" else None

        etag_cache = saved_data[2] if saved_data else ""

        is_fresh = bool(saved_data) and (
            "text/html" not in saved_data[1]
            or time.time() - ASSET_CACHE.get(url, {}).get("ts", 0) <= 60
        )

        if is_fresh:
            body, ct, _etag = saved_data

            if "text/html" in ct:
                body = rewrite_html(decode_body(body, ct), url, tid, ACCESS_CODE).encode(
                    "utf-8"
                )

            return self.send_proxy(200, body, ct)

        headers = {}

        if etag_cache and method == "GET":
            headers["If-None-Match"] = etag_cache

        if data_body and ct_req:
            headers["Content-Type"] = ct_req

        try:
            status, final, hdrs, body, _was_truncated = download(
                url, tid, headers, data_body=data_body, method=method, limit_value=ASSET_LIMIT
            )

        except FetchError:
            if saved_data:
                body, ct, _e = saved_data

                if "text/html" in ct:
                    body = rewrite_html(
                        decode_body(body, ct), url, tid, ACCESS_CODE
                    ).encode("utf-8")

                return self.send_proxy(200, body, ct)

            return self.send_body(502, b"Tidak terjangkau", "text/plain; charset=utf-8")

        if status == 304 and saved_data:
            body, ct, _e = saved_data

            if "text/html" in ct:
                body = rewrite_html(decode_body(body, ct), url, tid, ACCESS_CODE).encode(
                    "utf-8"
                )

            return self.send_proxy(200, body, ct)

        ct = (
            hdrs.get("content-type")
            or mimetypes.guess_type(url)[0]
            or "application/octet-stream"
        )

        if method == "GET" and status == 200:
            save_asset(url, body, ct, hdrs.get("etag", ""))

        if "text/html" in ct:
            body = rewrite_html(decode_body(body, ct), final, tid, ACCESS_CODE).encode(
                "utf-8"
            )

        return self.send_proxy(status, body, ct)

    def do_GET(self):

        u = urlsplit(self.path)

        if u.path == "/":
            return self.send_body(
                200,
                PAGE_TEMPLATE.replace("__FAVICON__", "data:image/png;base64," + LOGO_PNG_B64).replace("__BAHASA__", DEFAULT_LANG)
                .replace("__PORT__", str(self.server.server_address[1]))
                .replace("__HOSTMESIN__", platform.node() or "MESIN"),
                "text/html; charset=utf-8",
            )

        if u.path == "/favicon.ico":
            return self.send_body(200, _favicon_bytes(), "image/png")

        if u.path == "/api/mirror":
            q = parse_qs(u.query, keep_blank_values=True)

            return self.process_proxy(q)

        if u.path == "/api/fetch":
            if not self.code_valid():
                return self.send_json(401, {"error": "wrong code"})

            q = parse_qs(u.query, keep_blank_values=True)

            tid = parse_id((q.get("id") or [""])[0])

            with LOCK:
                target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

                if target is None:
                    return self.send_json(404, {"error": "not found"})

                return self.send_json(200, {"target": target})

        if u.path == "/api/fetch-zip":
            q = parse_qs(u.query, keep_blank_values=True)

            if not self.query_code_valid(q):
                return self.send_json(401, {"error": "wrong code"})

            tid = parse_id((q.get("tid") or [""])[0])

            data_zip = make_target_zip(tid) if tid is not None else None

            if data_zip is None:
                return self.send_json(404, {"error": "not found"})

            self.send_response(200)

            self.send_header("Content-Type", "application/zip")

            self.send_header("Content-Length", str(len(data_zip)))

            self.send_header(
                "Content-Disposition",
                'attachment; filename="flagme-paket-%d.zip"' % tid,
            )

            self.send_header("Cache-Control", "no-store")

            self.end_headers()

            self.wfile.write(data_zip)

            return

        if u.path == "/api/wordlist":
            if not self.code_valid():
                return self.send_json(401, {"error": "wrong code"})

            return self.send_json(
                200,
                {
                    "bawaan": len(builtin_wordlist()),
                    "kustom_jumlah": len(CUSTOM_WORDLIST),
                    "sumber": WORDLIST_SOURCE,
                    "teks": "\n".join(CUSTOM_WORDLIST),
                },
            )

        if u.path == "/api/state":
            if not self.code_valid():
                return self.send_json(401, {"error": "wrong code"})

            q = parse_qs(u.query, keep_blank_values=True)

            user_name = clean_name((q.get("nama") or [""])[0], 30)

            with LOCK:
                return self.send_json(
                    200,
                    snapshot(
                        user_name,
                        self.client_address[0] if self.client_address else "",
                        device_from_ua(self.headers.get("User-Agent", "")),
                    ),
                )

        return self.send_json(404, {"error": "not found"})

    def do_POST(self):

        initial_url = urlsplit(self.path)

        if initial_url.path == "/api/mirror":
            initial_query = parse_qs(initial_url.query, keep_blank_values=True)

            try:
                initial_len = int(self.headers.get("Content-Length") or 0)

            except ValueError:
                initial_len = 0

            if initial_len < 0 or initial_len > 1000000:
                return self.send_json(413, {"error": "too large"})

            initial_body = self.rfile.read(initial_len) if initial_len else b""

            return self.process_proxy(
                initial_query,
                data_body=initial_body,
                method="POST",
                ct_req=self.headers.get("Content-Type", ""),
            )

        if initial_url.path == "/api/login":
            try:
                login_len = int(self.headers.get("Content-Length") or 0)

            except ValueError:
                login_len = 0

            if login_len < 0 or login_len > 4096:
                return self.send_json(413, {"error": "too large"})

            try:
                login_payload = json.loads(
                    (self.rfile.read(login_len) if login_len else b"{}") or b"{}"
                )

            except (ValueError, OSError):
                login_payload = {}

            sent_code = (
                str(
                    login_payload.get("kode")
                    or login_payload.get("accessCode")
                    or ""
                )
                .strip()
                .upper()
                .encode("utf-8", "ignore")
                if isinstance(login_payload, dict)
                else b""
            )

            if not ACCESS_CODE or not secrets.compare_digest(
                sent_code, ACCESS_CODE.encode("utf-8")
            ):
                return self.send_json(401, {"error": "wrong code"})

            token_login = secrets.token_urlsafe(32)

            login_now = time.time()

            with SESSION_LOCK:
                for tk in [x for x, exp in SESSIONS.items() if exp < login_now]:
                    del SESSIONS[tk]

                SESSIONS[token_login] = login_now + SESSION_TTL_SECONDS

            login_body = json.dumps({"ok": True}).encode("utf-8")

            self.send_response(200)

            self.send_header("Content-Type", "application/json; charset=utf-8")

            self.send_header("Content-Length", str(len(login_body)))

            self.send_header(
                "Set-Cookie",
                "flagme_sesi="
                + token_login
                + "; Path=/; HttpOnly; SameSite=Lax; Max-Age="
                + str(SESSION_TTL_SECONDS),
            )

            self.send_header(
                "Set-Cookie",
                "flagmeAda=1; Path=/; SameSite=Lax; Max-Age=" + str(SESSION_TTL_SECONDS),
            )

            self.end_headers()

            self.wfile.write(login_body)

            return

        if initial_url.path == "/api/logout":
            token_logout = session_from_cookie(self.headers.get("Cookie", ""))

            if token_logout:
                with SESSION_LOCK:
                    SESSIONS.pop(token_logout, None)

            logout_body = json.dumps({"ok": True}).encode("utf-8")

            self.send_response(200)

            self.send_header("Content-Type", "application/json; charset=utf-8")

            self.send_header("Content-Length", str(len(logout_body)))

            self.send_header(
                "Set-Cookie", "flagme_sesi=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
            )

            self.send_header(
                "Set-Cookie", "flagmeAda=; Path=/; SameSite=Lax; Max-Age=0"
            )

            self.end_headers()

            self.wfile.write(logout_body)

            return

        if not self.code_valid():
            return self.send_json(401, {"error": "wrong code"})

        try:
            n = int(self.headers.get("Content-Length") or 0)

        except ValueError:
            return self.send_json(400, {"error": "invalid content-length"})

        if n < 0 or n > BODY_LIMIT:
            return self.send_json(413, {"error": "too large"})

        try:
            raw_data = self.rfile.read(n) if n else b"{}"

            d = json.loads(raw_data or b"{}")

        except (ValueError, OSError):
            return self.send_json(400, {"error": "invalid json"})

        if not isinstance(d, dict):
            return self.send_json(400, {"error": "invalid format"})

        u = urlsplit(self.path)

        user_name = clean_name(d.get("nama") or d.get("dari") or "", 30)

        if u.path == "/api/fetch":
            return self.process_fetch(d, user_name)

        if u.path == "/api/tools-request":
            if not user_name:
                return self.send_json(400, {"error": "name required"})

            url_rep = normalize_target(d.get("url"))

            if url_rep is None:
                return self.send_json(400, {"error": "invalid url"})

            repeater_method = d.get("method")

            if not isinstance(repeater_method, str) or repeater_method.upper() not in (
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "HEAD",
                "OPTIONS",
            ):
                return self.send_json(400, {"error": "invalid method"})

            repeater_method = repeater_method.upper()

            repeater_headers = d.get("headers")

            if repeater_headers is None:
                repeater_headers = {}

            if not isinstance(repeater_headers, dict) or len(repeater_headers) > 20:
                return self.send_json(400, {"error": "invalid headers"})

            clean_headers = {}

            for rep_key, repeater_response in repeater_headers.items():
                if not isinstance(rep_key, str) or not isinstance(repeater_response, str):
                    return self.send_json(400, {"error": "invalid headers"})

                if (
                    len(rep_key) > 100
                    or len(repeater_response) > 2000
                    or "\r" in rep_key
                    or "\n" in rep_key
                    or "\r" in repeater_response
                    or "\n" in repeater_response
                ):
                    return self.send_json(400, {"error": "invalid headers"})

                if not re.fullmatch(r"[!#$%&'*+\-.^_`|~0-9A-Za-z]+", rep_key):
                    return self.send_json(400, {"error": "invalid headers"})

                if rep_key.lower() in (
                    "host",
                    "content-length",
                    "connection",
                    "transfer-encoding",
                ):
                    continue

                clean_headers[rep_key] = repeater_response

            body_rep = d.get("body")

            if body_rep is None:
                body_rep = ""

            if not isinstance(body_rep, str) or len(body_rep) > 50000:
                return self.send_json(400, {"error": "invalid body"})

            data_rep = body_rep.encode("utf-8") if body_rep else None

            tid_rep = parse_id(d.get("tid"))

            if tid_rep is None:
                tid_rep = 0

            if not FETCH_LOCK.acquire(timeout=10):
                return self.send_json(429, {"error": "too fast"})

            rep_chain = []

            repeat_started_at = time.time()

            try:
                status_rep, final_rep, hdrs_rep, original_body, was_truncated_rep = download(
                    url_rep,
                    tid_rep,
                    clean_headers,
                    data_body=data_rep,
                    method=repeater_method,
                    limit_value=500000,
                    chain_out=rep_chain,
                )

            except FetchError as gf:
                return self.send_json(502, {"error": str(gf) or "unreachable"})

            finally:
                FETCH_LOCK.release()

            rep_text = decode_body(original_body, hdrs_rep.get("content-type", ""))

            return self.send_json(
                200,
                {
                    "status": status_rep,
                    "url_final": final_rep,
                    "headers": {k: v[:500] for k, v in list(hdrs_rep.items())[:40]},
                    "rantai": rep_chain[:10],
                    "teks": rep_text[:200000],
                    "terpotong": was_truncated_rep or len(rep_text) > 200000,
                    "durasi_ms": int((time.time() - repeat_started_at) * 1000),
                    "pola": sorted(set(FLAG_PATTERN.findall(rep_text)))[:20],
                },
            )

        if u.path == "/api/exif-url":
            if not user_name:
                return self.send_json(400, {"error": "name required"})

            url_ex = normalize_target(d.get("url"))

            if url_ex is None:
                return self.send_json(400, {"error": "invalid url"})

            if not FETCH_LOCK.acquire(timeout=10):
                return self.send_json(429, {"error": "too fast"})

            try:
                status_ex, final_ex, hdrs_ex, body_ex, was_truncated_ex = download(
                    url_ex, 0, {"Accept": "image/*,*/*;q=0.8"}, limit_value=2000000
                )

            except FetchError as gf:
                return self.send_json(502, {"error": str(gf) or "unreachable"})

            finally:
                FETCH_LOCK.release()

            if not (200 <= status_ex < 300):
                return self.send_json(502, {"error": "target replied %d" % status_ex})

            return self.send_json(
                200,
                {
                    "tipe": (hdrs_ex.get("content-type", "") or "")[:100],
                    "url_final": final_ex,
                    "ukuran": len(body_ex),
                    "terpotong": bool(was_truncated_ex),
                    "data": base64.b64encode(body_ex).decode("ascii"),
                },
            )

        with LOCK:
            if u.path == "/api/pesan":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                text_value = clean_text(d.get("teks"), 2000)

                if not text_value:
                    return self.send_json(400, {"error": "message required"})

                message_data = {
                    "id": new_id(CHAT),
                    "nama": user_name,
                    "teks": text_value,
                    "waktu": time.strftime("%H:%M:%S"),
                    "tanggal": time.strftime("%Y-%m-%d"),
                    "ts": round(time.time(), 3),
                }

                reply_id = parse_id(d.get("balas_id"))

                origin_url = None

                if reply_id is not None and reply_id > 0:
                    origin_url = next((x for x in CHAT if x.get("id") == reply_id), None)

                if origin_url is not None:
                    message_data["balas_id"] = reply_id

                    message_data["balas_nama"] = clean_name(origin_url.get("nama"), 30) or "?"

                    message_data["balas_teks"] = " ".join(str(origin_url.get("teks", "")).split())[
                        :240
                    ]

                fetch_quote = d.get("fetch_quote")

                if isinstance(fetch_quote, dict):
                    quote_url = normalize_target(fetch_quote.get("url") or "")

                    if quote_url:
                        quote_status = fetch_quote.get("status")

                        message_data["fetch_quote"] = {
                            "judul": clean_name(fetch_quote.get("judul"), 120)
                            or host_of(quote_url),
                            "url": quote_url,
                            "status": quote_status
                            if isinstance(quote_status, int)
                            and not isinstance(quote_status, bool)
                            else 0,
                            "snippet": " ".join(
                                str(fetch_quote.get("snippet") or "").split()
                            )[:240],
                            "fetch_tid": parse_id(fetch_quote.get("fetch_tid")) or 0,
                        }

                CHAT.append(message_data)

                TYPING.pop(user_name, None)

                if len(CHAT) > MAX_MESSAGES:
                    del CHAT[:-MAX_MESSAGES]

                try:
                    save_json(FILE_CHAT, CHAT)

                except OSError:
                    return self.send_json(500, {"error": "failed to save chat"})

                log_activity(
                    "%-7s %s: %s%s"
                    % (
                        "pesan",
                        user_name,
                        " ".join(text_value.split())[:70],
                        (" (balas @" + message_data["balas_nama"] + ")")
                        if origin_url is not None
                        else "",
                    )
                )

                url_matches = re.search(
                    r"(https?://[^\s<>\"']+|(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?(?:/[^\s<>\"']*)?)",
                    text_value,
                )

                if url_matches and "fetch_quote" not in message_data:
                    url_unfurl = normalize_target(
                        url_matches.group(1).rstrip(".,;:!?)]")
                    )

                    if url_unfurl:
                        threading.Thread(
                            target=unfurl_thread,
                            args=(message_data["id"], url_unfurl),
                            daemon=True,
                        ).start()

            elif u.path == "/api/timer":
                raw_finish_ts = d.get("selesai")

                if (
                    isinstance(raw_finish_ts, bool)
                    or not isinstance(raw_finish_ts, (int, float))
                    or not math.isfinite(raw_finish_ts)
                ):
                    return self.send_json(400, {"error": "invalid timer"})

                value = float(raw_finish_ts)

                now_ts = time.time()

                if value != 0 and not (
                    now_ts - 120 <= value <= now_ts + 30 * 86400
                ):
                    return self.send_json(400, {"error": "invalid timer"})

                TIMER.clear()

                if value > 0:
                    TIMER["selesai"] = value

                    TIMER["label"] = clean_name(d.get("label"), 40)

                else:
                    TIMER["selesai"] = 0

                    TIMER["label"] = ""

                try:
                    save_json(FILE_TIMER, TIMER)

                except OSError:
                    return self.send_json(500, {"error": "failed to save timer"})

                log_activity(
                    "%-7s %s"
                    % (
                        "timer",
                        ("selesai " + time.strftime("%H:%M:%S", time.localtime(value)))
                        if value > 0
                        else "dibersihkan",
                    )
                )

            elif u.path == "/api/wordlist-path":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                raw_path = d.get("path")

                if (
                    not isinstance(raw_path, str)
                    or not raw_path.strip()
                    or len(raw_path) > 500
                ):
                    return self.send_json(400, {"error": "invalid path"})

                file_path = os.path.expanduser(raw_path.strip().strip('"'))

                if not os.path.isfile(file_path):
                    return self.send_json(404, {"error": "file not found"})

                wordlist_info = wordlist_file_info(file_path)

                if wordlist_info is None:
                    return self.send_json(500, {"error": "failed to read file"})

                wordlist_stat = _wordlist_stat(file_path)

                WORDLIST_SOURCE.clear()

                WORDLIST_SOURCE.update(
                    {
                        "path": wordlist_info["path"],
                        "raw": wordlist_info["raw"],
                        "valid": wordlist_info["valid"],
                        "size": wordlist_stat[0] if wordlist_stat else wordlist_info.get("size", 0),
                        "mtime": wordlist_stat[1] if wordlist_stat else wordlist_info.get("mtime", 0),
                    }
                )

                save_wordlist_source()

                log_activity(
                    "%-7s %d valid paths from %s by %s"
                    % ("wordlist", wordlist_info["valid"], file_path, user_name)
                )

                return self.send_json(200, {"ok": True, "jumlah": wordlist_info["valid"], "jumlah_mentah": wordlist_info["raw"], "sumber": WORDLIST_SOURCE})

            elif u.path == "/api/wordlist":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                wordlist_text = d.get("teks")

                if not isinstance(wordlist_text, str) or len(wordlist_text) > 200000:
                    return self.send_json(400, {"error": "invalid wordlist"})

                new_wordlist = sanitize_wordlist_lines(wordlist_text)

                try:
                    tmp_wl = FILE_WORDLIST + ".tmp"

                    with open(tmp_wl, "w", encoding="utf-8") as f:
                        f.write("\n".join(new_wordlist) + ("\n" if new_wordlist else ""))

                    os.replace(tmp_wl, FILE_WORDLIST)

                except OSError:
                    return self.send_json(500, {"error": "failed to save wordlist"})

                CUSTOM_WORDLIST[:] = new_wordlist

                WORDLIST_SOURCE.clear()

                save_wordlist_source()

                log_activity("%-7s %d paths by %s" % ("wordlist", len(new_wordlist), user_name))

                return self.send_json(200, {"ok": True, "jumlah": len(new_wordlist)})

            elif u.path == "/api/payloads":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                return self.send_json(
                    200,
                    {
                        "payloads": BUILTIN_PAYLOADS,
                        "bypass": BYPASS_PAYLOADS,
                        "kustom": CUSTOM_PAYLOADS,
                    },
                )

            elif u.path == "/api/payloads-tambah":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                cat_path = sanitize_payload_category(d.get("kat") or "")

                probe_text = sanitize_payload_text(d.get("teks") or "")

                if not cat_path:
                    return self.send_json(400, {"error": "invalid category"})

                if not probe_text:
                    return self.send_json(400, {"error": "invalid payload"})

                path_list = CUSTOM_PAYLOADS.setdefault(cat_path, [])

                if probe_text in path_list:
                    return self.send_json(
                        409, {"error": "duplicate payload", "kustom": CUSTOM_PAYLOADS}
                    )

                if len(path_list) >= 2000:
                    return self.send_json(400, {"error": "invalid payload"})

                path_list.append(probe_text)

                if not save_custom_payloads():
                    path_list.pop()

                    return self.send_json(500, {"error": "failed to save payload"})

                log_activity("%-7s +1 payload %s by %s" % ("payload", cat_path, user_name))

                return self.send_json(200, {"ok": True, "kustom": CUSTOM_PAYLOADS})

            elif u.path == "/api/payloads-hapus":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                cat_path = sanitize_payload_category(d.get("kat") or "")

                probe_text = sanitize_payload_text(d.get("teks") or "")

                path_list = CUSTOM_PAYLOADS.get(cat_path, [])

                if not cat_path or probe_text not in path_list:
                    return self.send_json(
                        404,
                        {"error": "payload not found", "kustom": CUSTOM_PAYLOADS},
                    )

                path_list.remove(probe_text)

                if not path_list:
                    del CUSTOM_PAYLOADS[cat_path]

                if not save_custom_payloads():
                    return self.send_json(500, {"error": "failed to save payload"})

                return self.send_json(200, {"ok": True, "kustom": CUSTOM_PAYLOADS})

            elif u.path == "/api/payloads-impor":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                raw_path = d.get("path")

                if (
                    not isinstance(raw_path, str)
                    or not raw_path.strip()
                    or len(raw_path) > 500
                ):
                    return self.send_json(400, {"error": "invalid path"})

                cat_path = sanitize_payload_category(d.get("kat") or "") or "impor"

                file_path = os.path.expanduser(raw_path.strip().strip('"'))

                if not os.path.isfile(file_path):
                    return self.send_json(404, {"error": "file not found"})

                try:
                    if file_path.lower().endswith(".gz"):
                        file_handle = gzip.open(
                            file_path, "rt", encoding="utf-8", errors="replace"
                        )

                    else:
                        file_handle = open(file_path, encoding="utf-8", errors="replace")

                    raw_lines = []

                    with file_handle as f:
                        for line_text in f:
                            raw_lines.append(line_text)

                            if len(raw_lines) >= 5000:
                                break

                except OSError:
                    return self.send_json(500, {"error": "failed to read file"})

                path_list = CUSTOM_PAYLOADS.setdefault(cat_path, [])

                seen_probe = set(path_list)

                probe_entry = 0

                for line_text in raw_lines:
                    if line_text.strip().startswith("#"):
                        continue

                    template_lines = sanitize_payload_text(line_text)

                    if template_lines and template_lines not in seen_probe:
                        seen_probe.add(template_lines)

                        path_list.append(template_lines)

                        probe_entry += 1

                if not save_custom_payloads():
                    return self.send_json(500, {"error": "failed to save payload"})

                log_activity(
                    "%-7s import %d payloads %s by %s"
                    % ("payload", probe_entry, cat_path, user_name)
                )

                return self.send_json(
                    200, {"ok": True, "jumlah": probe_entry, "kustom": CUSTOM_PAYLOADS}
                )

            elif u.path == "/api/jelajah":
                tid = parse_id(d.get("id"))

                target = (
                    next((t for t in FETCH["targets"] if t["id"] == tid), None)
                    if tid is not None
                    else None
                )

                if target is None:
                    return self.send_json(404, {"error": "not found"})

                raw_depth = d.get("kedalaman")

                max_depth = (
                    raw_depth
                    if isinstance(raw_depth, int)
                    and not isinstance(raw_depth, bool)
                    else 2
                )

                max_depth = max(1, min(max_depth, 4))

                raw_mode = d.get("mode")

                probe_mode = (
                    raw_mode
                    if raw_mode in ("bawaan", "wordlist", "kustom")
                    else "bawaan"
                )

                if target["id"] not in EXPLORE_STOP_EVENTS:
                    target["jelajah"] = {
                        "status": "jalan",
                        "mulai": time.time(),
                        "selesai": 0,
                        "kedalaman": max_depth,
                        "mode": probe_mode,
                        "halaman": [],
                        "aset": {"gambar": [], "skrip": [], "gaya": []},
                        "api": [],
                        "petunjuk": [],
                        "pola": [],
                        "direktori": {},
                        "terpotong": False,
                        "probe": [],
                        "probe_dicek": 0,
        "probe_total": 0,
        "probe_sedang": "",
        "probe_label": "",
        "fase": "crawl",
                        "sumber_peta": [],
                    }

                    if probe_mode == "wordlist":
                        target["jelajah"]["probe_total"] = len(builtin_wordlist())
                        target["jelajah"]["probe_label"] = "wordlist"
                    elif probe_mode == "kustom" and WORDLIST_SOURCE.get("path"):
                        target["jelajah"]["probe_total"] = int(WORDLIST_SOURCE.get("valid") or 0)
                        target["jelajah"]["probe_label"] = os.path.basename(str(WORDLIST_SOURCE.get("path")))
                    elif probe_mode == "kustom":
                        target["jelajah"]["probe_total"] = len(CUSTOM_WORDLIST)
                        target["jelajah"]["probe_label"] = "kustom"
                    else:
                        target["jelajah"]["probe_total"] = sum(len(d) for _k, d in PROBE_GROUPS)
                        target["jelajah"]["probe_label"] = "bawaan"

                    save_fetch_store()

                    event_stop = threading.Event()

                    EXPLORE_STOP_EVENTS[target["id"]] = event_stop

                    threading.Thread(
                        target=_run_explore,
                        args=(target["id"], max_depth, probe_mode, event_stop),
                        daemon=True,
                    ).start()

            elif u.path == "/api/jelajah-berhenti":
                tid = parse_id(d.get("id"))

                target = (
                    next((t for t in FETCH["targets"] if t["id"] == tid), None)
                    if tid is not None
                    else None
                )

                if target is None:
                    return self.send_json(404, {"error": "not found"})

                evt = EXPLORE_STOP_EVENTS.get(tid)

                if evt is not None:
                    evt.set()

                    if (target.get("jelajah") or {}).get("status") == "jalan":
                        target["jelajah"]["status"] = "menghentikan"

                        target["jelajah"]["fase"] = "menghentikan"

                elif (target.get("jelajah") or {}).get("status") == "jalan":

                    # thread already dead (e.g. server restart). Release the stuck status
                    target["jelajah"]["status"] = "berhenti"

                    target["jelajah"]["fase"] = "berhenti"

                    target["jelajah"]["selesai"] = time.time()

                save_fetch_store()

            elif u.path == "/api/wordlist-os":
                return self.send_json(
                    200,
                    {"ok": True, "helper": _wordlist_helper() or "", "daftar": list_os_wordlists()},
                )

            elif u.path == "/api/fetch-update":
                tid = parse_id(d.get("id"))

                if tid is None:
                    return self.send_json(400, {"error": "invalid id"})

                target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

                if target is None:
                    return self.send_json(404, {"error": "not found"})

                if "label" in d:
                    new_label = clean_name(d.get("label"), 40)

                    if new_label:
                        target["label"] = new_label

                if "flag_id" in d:
                    fid = parse_id(d.get("flag_id")) or 0

                    if fid and not any(f.get("id") == fid for f in FLAGS):
                        return self.send_json(400, {"error": "flag not found"})

                    target["flag_id"] = fid

                if "watch" in d:
                    target["watch"] = d.get("watch") is True

                if "interval" in d:
                    iv = d.get("interval")

                    if isinstance(iv, int) and not isinstance(iv, bool):
                        target["interval"] = max(10, min(iv, 600))

                save_fetch_store()

            elif u.path == "/api/fetch-hapus":
                tid = parse_id(d.get("id"))

                if tid is None:
                    return self.send_json(400, {"error": "invalid id"})

                previous_value = len(FETCH["targets"])

                FETCH["targets"] = [t for t in FETCH["targets"] if t["id"] != tid]

                delete_event = EXPLORE_STOP_EVENTS.pop(tid, None)

                if delete_event is not None:
                    delete_event.set()

                if len(FETCH["targets"]) == previous_value:
                    return self.send_json(404, {"error": "not found"})

                FETCH_COOKIES.pop(tid, None)

                save_fetch_store()

            elif u.path == "/api/mengetik":
                if not user_name:
                    return self.send_json(400, {"error": "name required"})

                TYPING[user_name] = time.time()

                return self.send_json(200, {"ok": True})

            elif u.path == "/api/reaksi":
                id_ = parse_id(d.get("id"))

                emoji = d.get("emoji")

                if id_ is None or emoji not in REACTIONS or not user_name:
                    return self.send_json(400, {"error": "invalid reaction"})

                found_item = next((x for x in CHAT if x.get("id") == id_), None)

                if found_item is None:
                    return self.send_json(404, {"error": "message not found"})

                reactions_list = found_item.setdefault("reaksi", {})

                if user_name in reactions_list.get(emoji, []):
                    reactions_list[emoji] = [n for n in reactions_list[emoji] if n != user_name]

                    if not reactions_list[emoji]:
                        del reactions_list[emoji]

                else:
                    reactions_list.setdefault(emoji, []).append(user_name)

                if not reactions_list:
                    found_item.pop("reaksi", None)

                try:
                    save_json(FILE_CHAT, CHAT)

                except OSError:
                    return self.send_json(500, {"error": "failed to save chat"})

            elif u.path == "/api/sunting":
                id_ = parse_id(d.get("id"))

                new_text = clean_text(d.get("teks"), 2000)

                if id_ is None or not user_name or not new_text:
                    return self.send_json(400, {"error": "invalid edit"})

                found_item = next((x for x in CHAT if x.get("id") == id_), None)

                if found_item is None:
                    return self.send_json(404, {"error": "message not found"})

                if found_item.get("nama") != user_name:
                    return self.send_json(403, {"error": "not your message"})

                found_item["teks"] = new_text

                found_item["diubah"] = True

                try:
                    save_json(FILE_CHAT, CHAT)

                except OSError:
                    return self.send_json(500, {"error": "failed to save chat"})

                log_activity("%-7s #%d by %s" % ("sunting", id_, user_name))

            elif u.path == "/api/semat":
                id_ = parse_id(d.get("id"))

                if id_ is None or not user_name:
                    return self.send_json(400, {"error": "invalid pin"})

                found_item = None

                if id_ > 0:
                    found_item = next((x for x in CHAT if x.get("id") == id_), None)

                    if found_item is None:
                        return self.send_json(404, {"error": "message not found"})

                for x in CHAT:
                    x.pop("semat", None)

                if found_item is not None:
                    found_item["semat"] = True

                try:
                    save_json(FILE_CHAT, CHAT)

                except OSError:
                    return self.send_json(500, {"error": "failed to save chat"})

                log_activity("%-7s #%d by %s" % ("semat", id_, user_name))

            elif u.path == "/api/hapus-pesan":
                id_ = parse_id(d.get("id"))

                if id_ is None:
                    return self.send_json(400, {"error": "invalid id"})

                previous_value = len(CHAT)

                CHAT[:] = [x for x in CHAT if x.get("id") != id_]

                if len(CHAT) == previous_value:
                    return self.send_json(404, {"error": "message not found"})

                try:
                    save_json(FILE_CHAT, CHAT)

                except OSError:
                    return self.send_json(500, {"error": "failed to save chat"})

                log_activity("%-7s message #%d by %s" % ("hapus", id_, user_name or "?"))

            elif u.path == "/api/tambah":
                flag = clean_text(d.get("flag"), 500)

                if not flag:
                    return self.send_json(400, {"error": "flag required"})

                if len(FLAGS) >= MAX_FLAGS:
                    return self.send_json(400, {"error": "flag board is full"})

                if not d.get("paksa") and any(x.get("flag") == flag for x in FLAGS):
                    return self.send_json(400, {"error": "duplicate flag"})

                challenge_name = clean_name(d.get("soal"), 100) or "-"

                from_name = clean_name(d.get("dari") or user_name, 50) or "?"

                category = d.get("kategori")

                if category not in CATEGORIES:
                    category = "Lainnya"

                raw_points = d.get("poin")

                points = 0

                if isinstance(raw_points, int) and not isinstance(raw_points, bool):
                    points = max(0, min(raw_points, 100000))

                elif isinstance(raw_points, str) and raw_points.strip().isdigit():
                    points = max(0, min(int(raw_points.strip()), 100000))

                FLAGS.append(
                    {
                        "id": new_id(FLAGS),
                        "soal": challenge_name,
                        "flag": flag,
                        "dari": from_name,
                        "catatan": clean_text(d.get("catatan"), 2000),
                        "waktu": time.strftime("%H:%M:%S"),
                        "status": "baru",
                        "kategori": category,
                        "poin": points,
                    }
                )

                try:
                    save_json(FILE_FLAGS, FLAGS)

                except OSError:
                    return self.send_json(500, {"error": "failed to save flag"})

                log_activity("%-7s %s from %s" % ("flag", challenge_name, from_name))

            elif u.path == "/api/status":
                id_ = parse_id(d.get("id"))

                status = d.get("status")

                if id_ is None:
                    return self.send_json(400, {"error": "invalid id"})

                if status not in STATUS:
                    return self.send_json(400, {"error": "invalid status"})

                found_item = next((x for x in FLAGS if x.get("id") == id_), None)

                if found_item is None:
                    return self.send_json(404, {"error": "flag not found"})

                if status == "benar" and found_item.get("status") != "benar":
                    found_item["solved_by"] = user_name or "?"

                    found_item["solved_at"] = time.strftime("%H:%M")

                    found_item["solved_tanggal"] = time.strftime("%Y-%m-%d")

                elif status != "benar":
                    found_item.pop("solved_by", None)

                    found_item.pop("solved_at", None)

                    found_item.pop("solved_tanggal", None)

                found_item["status"] = status

                try:
                    save_json(FILE_FLAGS, FLAGS)

                except OSError:
                    return self.send_json(500, {"error": "failed to save flag"})

                log_activity("%-7s %s -> %s" % ("status", found_item.get("soal", "-"), status))

            elif u.path == "/api/hapus":
                id_ = parse_id(d.get("id"))

                if id_ is None:
                    return self.send_json(400, {"error": "invalid id"})

                found_item = next((x for x in FLAGS if x.get("id") == id_), None)

                if found_item is None:
                    return self.send_json(404, {"error": "flag not found"})

                FLAGS[:] = [x for x in FLAGS if x.get("id") != id_]

                try:
                    save_json(FILE_FLAGS, FLAGS)

                except OSError:
                    return self.send_json(500, {"error": "failed to save flag"})

                log_activity("%-7s flag %s" % ("hapus", found_item.get("soal", "-")))

            else:
                return self.send_json(404, {"error": "not found"})

            return self.send_json(
                200,
                snapshot(
                    user_name,
                    self.client_address[0] if self.client_address else "",
                    device_from_ua(self.headers.get("User-Agent", "")),
                ),
            )


