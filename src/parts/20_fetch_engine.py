class FetchError(Exception):
    pass


def normalize_target(raw_data):

    if not isinstance(raw_data, str):
        return None

    text_value = raw_data.strip()

    if not text_value or len(text_value) > 500 or any(c.isspace() for c in text_value):
        return None

    if "://" not in text_value:
        text_value = "http://" + text_value

    try:
        u = urlsplit(text_value)

        port = u.port

    except ValueError:
        return None

    if u.scheme not in ("http", "https") or not u.hostname:
        return None

    host = u.hostname

    netloc = ("[" + host + "]") if ":" in host else host

    if port:
        netloc += ":" + str(port)

    path = u.path or "/"

    return u.scheme + "://" + netloc + path + (("?" + u.query) if u.query else "")


def host_of(url):

    try:
        return (urlsplit(url or "").hostname or "").lower()

    except ValueError:
        return ""


def save_fetch_store():

    try:
        save_json(FILE_FETCH, FETCH)

        return True

    except OSError:
        return False


def fetch_summary():

    result_data = []

    for t in FETCH["targets"]:
        last = t.get("terakhir") or {}

        result_data.append(
            {
                "id": t["id"],
                "label": t.get("label", ""),
                "url": t.get("url", ""),
                "flag_id": t.get("flag_id", 0),
                "watch": t.get("watch", False),
                "interval": t.get("interval", 60),
                "jelajah": {
                    "status": (t.get("jelajah") or {}).get("status", ""),
                    "jumlah": len((t.get("jelajah") or {}).get("halaman") or []),
                    "probe_dicek": (t.get("jelajah") or {}).get("probe_dicek", 0),
                    "probe_total": (t.get("jelajah") or {}).get("probe_total", 0),
                    "probe_sedang": (t.get("jelajah") or {}).get("probe_sedang", ""),
                    "probe_label": (t.get("jelajah") or {}).get("probe_label", ""),
                    "probe_hit": len((t.get("jelajah") or {}).get("probe") or []),
                    "fase": (t.get("jelajah") or {}).get("fase", ""),
                    "mode": (t.get("jelajah") or {}).get("mode", ""),
                    "mulai": (t.get("jelajah") or {}).get("mulai", 0),
                },
                "terakhir": {
                    k: last.get(k)
                    for k in (
                        "status",
                        "judul",
                        "url_final",
                        "waktu",
                        "berubah",
                        "dari_cache",
                        "error",
                        "pola",
                        "ukuran",
                        "durasi_ms",
                        "hash",
                    )
                },
            }
        )

    return result_data


class PageParser(HTMLParser):
    def __init__(self):

        super().__init__()

        self.section_title = []

        self._title = False

        self._ignored = 0

        self.part_text = []

        self.links = []

        self.asset_data = []

        self.comments = []

        self.forms = []

        self.meta = {}

        self._form = None

        self._active_links = None

    def handle_starttag(self, tag, attrs):

        d = dict(attrs)

        if tag == "title":
            self._title = True

        elif tag in ("script", "style"):
            self._ignored += 1

            if tag == "script" and d.get("src"):
                self.asset_data.append({"url": d["src"], "jenis": "skrip"})

        elif tag == "a" and d.get("href") is not None:
            entry = {"href": d["href"], "teks_bagian": []}

            self.links.append(entry)

            self._active_links = entry

        elif tag == "form":
            self._form = {
                "action": d.get("action") or "",
                "method": (d.get("method") or "get").lower(),
                "input": [],
            }

            self.forms.append(self._form)

        elif tag == "img" and d.get("src"):
            self.asset_data.append({"url": d["src"], "jenis": "gambar"})

        elif tag == "link" and d.get("href"):
            rel = (d.get("rel") or "").lower()

            entry_type = "gambar" if "icon" in rel else "gaya"

            self.asset_data.append({"url": d["href"], "jenis": entry_type})

        elif tag in ("input", "select", "textarea") and self._form is not None:
            self._form["input"].append(
                {"name": d.get("name") or "", "type": d.get("type") or tag}
            )

        elif tag == "meta":
            key_data = (d.get("name") or d.get("property") or "").lower()

            if key_data and d.get("content"):
                self.meta[key_data] = d["content"][:300]

    def handle_endtag(self, tag):

        if tag == "title":
            self._title = False

        elif tag in ("script", "style") and self._ignored > 0:
            self._ignored -= 1

        elif tag == "a":
            self._active_links = None

        elif tag == "form":
            self._form = None

    def handle_data(self, data):

        if self._title:
            self.section_title.append(data)

        if self._ignored == 0 and data.strip():
            self.part_text.append(data)

        if self._active_links is not None:
            self._active_links["teks_bagian"].append(data)

    def handle_comment(self, data):

        if len(self.comments) < 10:
            self.comments.append(" ".join(data.split())[:300])


def decode_body(data, content_type):

    charset = None

    m = re.search(r"charset=([\w\-]+)", content_type or "", re.I)

    if m:
        charset = m.group(1)

    if not charset:
        m2 = re.search(rb"<meta[^>]+charset=['\"]?([\w\-]+)", data[:2048], re.I)

        if m2:
            charset = m2.group(1).decode("ascii", "ignore")

    for enc in ([charset] if charset else []) + ["utf-8", "latin-1"]:
        try:
            return data.decode(enc)

        except (UnicodeDecodeError, LookupError):
            continue

    return data.decode("utf-8", "replace")


class RedirectCollector(urllib.request.HTTPRedirectHandler):
    def __init__(self):

        self.chain_data = []

    def redirect_request(self, req, fp, code, msg, headers, newurl):

        self.chain_data.append({"kode": code, "url": newurl[:500]})

        return super().redirect_request(req, fp, code, msg, headers, newurl)


def create_opener(tid, collector=None):

    jar = FETCH_COOKIES.get(tid)

    if jar is None:
        jar = http.cookiejar.CookieJar()

        FETCH_COOKIES[tid] = jar

    handler_list = [urllib.request.HTTPCookieProcessor(jar)]

    if collector is not None:
        handler_list.append(collector)

    return urllib.request.build_opener(*handler_list)


def download(
    url,
    tid,
    extra_headers=None,
    data_body=None,
    method="GET",
    limit_value=FETCH_LIMIT,
    chain_out=None,
):

    headers = {
        "User-Agent": FETCH_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
    }

    if extra_headers:
        headers.update(extra_headers)

    req = urllib.request.Request(url, data=data_body, method=method, headers=headers)

    collector = RedirectCollector()

    opener = create_opener(tid, collector)

    try:
        with opener.open(req, timeout=8) as resp:
            status = resp.getcode() or 200

            final = resp.geturl() or url

            hdrs = {k.lower(): v for k, v in resp.headers.items()}

            body = resp.read(limit_value + 1)

        if chain_out is not None:
            chain_out.extend(collector.chain_data)

    except urllib.error.HTTPError as e:
        status = e.code

        final = e.geturl() or url

        try:
            hdrs = {k.lower(): v for k, v in e.headers.items()}

        except Exception:
            hdrs = {}

        if status == 304:
            return status, final, hdrs, b"", False

        try:
            body = e.read(limit_value + 1)

        except Exception:
            body = b""

    except urllib.error.URLError as e:
        reason_text = str(getattr(e, "reason", e)).lower()

        raise FetchError(
            "timeout"
            if "timed out" in reason_text or "timeout" in reason_text
            else "unreachable"
        )

    except (TimeoutError, OSError, ValueError) as e:
        raise FetchError(
            "timeout" if "timed out" in str(e).lower() else "unreachable"
        )

    if urlsplit(final).scheme not in ("http", "https"):
        raise FetchError("unreachable")

    was_truncated = len(body) > limit_value

    return status, final, hdrs, body[:limit_value], was_truncated


def parse_page(url_final, body, content_type):

    html_text = decode_body(body, content_type)

    p = PageParser()

    try:
        p.feed(html_text)

    except Exception:
        pass

    page_title = " ".join("".join(p.section_title).split())[:200]

    description = p.meta.get("description") or p.meta.get("og:description") or ""

    cleaned_text = " ".join(" ".join(p.part_text).split())

    links = []

    already_exists = set()

    for entry in p.links:
        href = (entry["href"] or "").strip()

        if not href or href.startswith(
            ("#", "javascript:", "mailto:", "data:", "tel:")
        ):
            continue

        absurl = urljoin(url_final, href)

        if urlsplit(absurl).scheme not in ("http", "https") or absurl in already_exists:
            continue

        already_exists.add(absurl)

        links.append(
            {
                "url": absurl[:500],
                "teks": " ".join("".join(entry["teks_bagian"]).split())[:80],
            }
        )

        if len(links) >= 30:
            break

    forms = [
        {
            "action": urljoin(url_final, f["action"]) if f["action"] else url_final,
            "method": f["method"],
            "input": f["input"][:15],
        }
        for f in p.forms[:10]
    ]

    asset_data = []

    seen_asset_urls = set()

    for entry in p.asset_data:
        u = (entry["url"] or "").strip()

        if not u or u.startswith(("data:", "javascript:")):
            continue

        absurl = urljoin(url_final, u)

        if urlsplit(absurl).scheme not in ("http", "https") or absurl in seen_asset_urls:
            continue

        seen_asset_urls.add(absurl)

        asset_data.append({"url": absurl[:500], "jenis": entry["jenis"]})

        if len(asset_data) >= 60:
            break

    exclaim_text = []

    for m in re.finditer(
        r'(?:fetch\s*\(|axios\.\w+\s*\(|\.get\s*\(|\.post\s*\()\s*["\']([^"\']+)["\']',
        html_text,
    ):
        exclaim_text.append(m.group(1))

    for m in re.finditer(r'["\'](/api/[^"\']*)["\']', html_text):
        exclaim_text.append(m.group(1))

    abs_exclaim_text = []

    seen_api_calls = set()

    for s in exclaim_text:
        absurl = urljoin(url_final, s)

        if urlsplit(absurl).scheme in ("http", "https") and absurl not in seen_api_calls:
            seen_api_calls.add(absurl)

            abs_exclaim_text.append(absurl[:500])

        if len(abs_exclaim_text) >= 30:
            break

    patterns = sorted(set(FLAG_PATTERN.findall(html_text)))[:10]

    return {
        "judul": page_title,
        "deskripsi": description[:300],
        "teks": cleaned_text[:6000],
        "tautan": links,
        "aset": asset_data,
        "seruan": abs_exclaim_text,
        "komentar": p.comments,
        "formulir": forms,
        "pola": patterns,
    }


def run_fetch(url, tid, etag="", lastmod="", force=False):

    headers = {}

    if not force:
        if etag:
            headers["If-None-Match"] = etag

        if lastmod:
            headers["If-Modified-Since"] = lastmod

    started_at = time.time()

    chain_data = []

    status, final, hdrs, body, was_truncated = download(
        url, tid, headers, limit_value=FETCH_LIMIT, chain_out=chain_data
    )

    duration_value = int((time.time() - started_at) * 1000)

    now_ts = time.time()

    if status == 304:
        return {
            "kode304": True,
            "status": 304,
            "url_final": final,
            "durasi_ms": duration_value,
            "waktu": now_ts,
        }

    ct = hdrs.get("content-type", "")

    main_content_type = ct.split(";")[0].strip().lower()

    if main_content_type and not any(k in main_content_type for k in ("text", "html", "json", "xml")):
        parsed_page = {
            "judul": "",
            "deskripsi": "",
            "teks": "",
            "tautan": [],
            "aset": [],
            "seruan": [],
            "komentar": [],
            "formulir": [],
            "pola": [],
        }

    else:
        parsed_page = parse_page(final, body, ct)

    result_data = {
        "status": status,
        "url_final": final,
        "judul": parsed_page["judul"] or host_of(final),
        "deskripsi": parsed_page["deskripsi"],
        "teks": parsed_page["teks"],
        "tautan": parsed_page["tautan"],
        "aset": parsed_page.get("aset", []),
        "seruan": parsed_page.get("seruan", []),
        "komentar": parsed_page["komentar"],
        "formulir": parsed_page["formulir"],
        "pola": parsed_page["pola"],
        "ukuran": len(body),
        "terpotong": was_truncated,
        "etag": hdrs.get("etag", ""),
        "lastmod": hdrs.get("last-modified", ""),
        "headers": {k: v[:300] for k, v in list(hdrs.items())[:30]},
        "rantai": chain_data[:10],
        "content_type": ct,
        "hash": hashlib.sha256(parsed_page["teks"].encode("utf-8", "replace")).hexdigest()[
            :16
        ],
        "waktu": now_ts,
        "durasi_ms": duration_value,
        "dari_cache": False,
        "error": "",
        "berubah": False,
        "baris_baru": [],
    }

    return result_data


def failure_result(url, message_data):

    return {
        "status": 0,
        "url_final": url,
        "judul": "",
        "deskripsi": "",
        "teks": "",
        "tautan": [],
        "komentar": [],
        "formulir": [],
        "pola": [],
        "ukuran": 0,
        "terpotong": False,
        "etag": "",
        "lastmod": "",
        "content_type": "",
        "headers": {},
        "rantai": [],
        "hash": "",
        "waktu": time.time(),
        "durasi_ms": 0,
        "dari_cache": False,
        "error": message_data,
        "berubah": False,
        "baris_baru": [],
    }


def save_fetch_result(tid, result_data, actor):

    new_patterns = []

    with LOCK:
        target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

        if target is None:
            return False

        old_data = target.get("terakhir") or {}

        if result_data.get("kode304"):
            if old_data:
                new_data = dict(old_data)

                new_data["waktu"] = result_data["waktu"]

                new_data["durasi_ms"] = result_data["durasi_ms"]

                new_data["dari_cache"] = True

                new_data["berubah"] = False

                new_data["oleh"] = actor

                target["terakhir"] = new_data

            else:
                target["terakhir"] = result_data

        elif result_data.get("status") == 0 and old_data and old_data.get("teks"):
            new_data = dict(old_data)

            new_data["waktu"] = result_data["waktu"]

            new_data["durasi_ms"] = result_data["durasi_ms"]

            new_data["dari_cache"] = True

            new_data["berubah"] = False

            new_data["error"] = result_data.get("error", "")

            new_data["oleh"] = actor

            target["terakhir"] = new_data

        else:
            result_data["oleh"] = actor

            result_data["berubah"] = bool(old_data) and old_data.get("hash") != result_data.get("hash")

            new_lines = []

            if old_data.get("teks"):
                matcher = difflib.SequenceMatcher(
                    None, old_data["teks"].splitlines(), result_data.get("teks", "").splitlines()
                )

                for tag, _i1, _i2, j1, j2 in matcher.get_opcodes():
                    if tag in ("insert", "replace"):
                        for line_text in result_data.get("teks", "").splitlines()[j1:j2]:
                            cleaned_list = line_text.strip()

                            if cleaned_list:
                                new_lines.append(cleaned_list[:200])

            result_data["baris_baru"] = new_lines[:20]

            if old_data:
                new_patterns = [
                    p
                    for p in result_data.get("pola", [])
                    if p not in set(old_data.get("pola") or [])
                ]

            target["terakhir"] = result_data

            if result_data.get("etag"):
                target["etag"] = result_data["etag"]

            if result_data.get("lastmod"):
                target["lastmod"] = result_data["lastmod"]

        save_fetch_store()

        if new_patterns:
            CHAT.append(
                {
                    "id": new_id(CHAT),
                    "nama": "FLAGME",
                    "teks": "New flag pattern at %s: %s%s"
                    % (
                        target.get("label") or target.get("url", ""),
                        new_patterns[0],
                        (" (+" + str(len(new_patterns) - 1) + ")")
                        if len(new_patterns) > 1
                        else "",
                    ),
                    "waktu": time.strftime("%H:%M:%S"),
                    "tanggal": time.strftime("%Y-%m-%d"),
                    "ts": round(time.time(), 3),
                }
            )

            if len(CHAT) > MAX_MESSAGES:
                del CHAT[:-MAX_MESSAGES]

            try:
                save_json(FILE_CHAT, CHAT)

            except OSError:
                pass

    return True


def run_for_target(tid, actor, force=False):

    with LOCK:
        target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

        if target is None:
            return False

        url = target["url"]

        etag = target.get("etag", "")

        lastmod = target.get("lastmod", "")

    if not FETCH_LOCK.acquire(timeout=25):
        return False

    try:
        try:
            result_data = run_fetch(url, tid, etag, lastmod, force)

        except FetchError as gf:
            result_data = failure_result(url, str(gf))

    finally:
        FETCH_LOCK.release()

    return save_fetch_result(tid, result_data, actor)


def directory_of(url):

    path = urlsplit(url).path or "/"

    if path.endswith("/"):
        return path

    idx = path.rfind("/")

    return path[: idx + 1] if idx > 0 else "/"


def explore_thread(tid, max_depth, mode="bawaan", event_stop=None):
    if event_stop is None:
        event_stop = threading.Event()

    with LOCK:
        target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

        if target is None:
            return

        seed = (target.get("terakhir") or {}).get("url_final") or target.get("url", "")

    seed_url = urlsplit(seed)

    origin_url = seed_url.scheme + "://" + seed_url.netloc

    main_host = host_of(seed)

    state = {
        "status": "jalan",
        "mulai": time.time(),
        "selesai": 0,
        "kedalaman": max_depth,
        "mode": mode,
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

    def save_explore_state():

        with LOCK:
            tg = next((t for t in FETCH["targets"] if t["id"] == tid), None)

            if tg is not None:
                tg["jelajah"] = state

                save_fetch_store()

    save_explore_state()

    def stop_requested():
        if event_stop.is_set():
            return True
        with LOCK:
            return next((t for t in FETCH["targets"] if t["id"] == tid), None) is None

    if mode == "wordlist":
        state["probe_total"] = len(builtin_wordlist())
        state["probe_label"] = "wordlist"
    elif mode == "kustom" and WORDLIST_SOURCE.get("path"):
        state["probe_total"] = int(WORDLIST_SOURCE.get("valid") or 0)
        state["probe_label"] = os.path.basename(str(WORDLIST_SOURCE.get("path")))
    elif mode == "kustom":
        state["probe_total"] = len(CUSTOM_WORDLIST)
        state["probe_label"] = "kustom"
    else:
        state["probe_total"] = sum(len(d) for _k, d in PROBE_GROUPS)
        state["probe_label"] = "bawaan"
    save_explore_state()

    queue_urls = [(seed, 0)]

    seen_set = {seed.split("#")[0]}

    js_files = []

    seen_js_files = set()

    css_files = []

    seen_css_files = set()

    all_patterns = set()

    crawl_started_at = time.time()

    stopped = False

    hint_texts = []

    for file_name in ("robots.txt", "sitemap.xml"):
        if stop_requested():
            stopped = True
            break
        try:
            with FETCH_LOCK:
                st, fin, hdrs, body, _tp = download(origin_url + "/" + file_name, tid)

            if st == 200:
                txt = decode_body(body, hdrs.get("content-type", ""))

                if file_name == "robots.txt":
                    for line_text in txt.splitlines():
                        b = line_text.strip()

                        if b.lower().startswith("disallow:"):
                            value = b.split(":", 1)[1].strip()

                            if value:
                                hint_texts.append(urljoin(origin_url + "/", value))

                else:
                    for loc in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", txt):
                        absurl = urljoin(origin_url + "/", loc.strip())

                        hint_texts.append(absurl)

                        if (
                            host_of(absurl) == main_host
                            and absurl not in seen_set
                            and len(queue_urls) < 60
                        ):
                            seen_set.add(absurl)

                            queue_urls.append((absurl, 1))

        except FetchError:
            pass

    state["petunjuk"] = hint_texts[:50]

    seen_assets = {"gambar": set(), "skrip": set(), "gaya": set()}

    seen_api = set()

    while queue_urls and len(state["halaman"]) < 120:
        if stop_requested():
            stopped = True
            state["terpotong"] = True
            break
        if time.time() - crawl_started_at > 240:
            state["terpotong"] = True

            break

        url, depth = queue_urls.pop(0)

        clean_url = url.split("#")[0]

        state["fase"] = "crawl"

        state["probe_sedang"] = clean_url

        saved_data = read_asset(clean_url, 300)

        status = 0

        final = clean_url

        body = b""

        ct = ""

        if saved_data:
            body, ct, _etag = saved_data

            status = 200

        else:
            try:
                with FETCH_LOCK:
                    status, final, hdrs, body, _tp = download(
                        clean_url, tid, {}, limit_value=FETCH_LIMIT
                    )

                ct = hdrs.get("content-type", "")

                if status == 200:
                    save_asset(clean_url, body, ct, hdrs.get("etag", ""))

            except FetchError:
                continue

        if host_of(final):
            main_host = host_of(final) or main_host

        main_content_type = ct.split(";")[0].strip().lower()

        if main_content_type and not any(k in main_content_type for k in ("text", "html", "json", "xml")):
            parsed_page = {
                "judul": "",
                "teks": "",
                "tautan": [],
                "aset": [],
                "seruan": [],
                "komentar": [],
                "formulir": [],
                "pola": [],
            }

        else:
            parsed_page = parse_page(final, body, ct)

        state["halaman"].append(
            {
                "url": final,
                "judul": parsed_page.get("judul") or final,
                "status": status,
                "kedalaman": depth,
            }
        )

        all_patterns.update(parsed_page.get("pola", []))

        for a in parsed_page.get("aset", []):
            if host_of(a["url"]) != main_host:
                continue

            group = a["jenis"] if a["jenis"] in seen_assets else "gaya"

            if a["url"] not in seen_assets[group]:
                seen_assets[group].add(a["url"])

                state["aset"][group].append(a["url"])

            if (
                group == "skrip"
                and a["url"] not in seen_js_files
                and len(js_files) < 12
            ):
                seen_js_files.add(a["url"])

                js_files.append(a["url"])

            if (
                group == "gaya"
                and a["url"] not in seen_css_files
                and len(css_files) < 6
            ):
                seen_css_files.add(a["url"])

                css_files.append(a["url"])

        api_candidates = list(parsed_page.get("seruan", []))

        for f in parsed_page.get("formulir", []):
            api_candidates.append(f.get("action", ""))

        for lnk in parsed_page.get("tautan", []):
            if "/api/" in urlsplit(lnk["url"]).path:
                api_candidates.append(lnk["url"])

        raw_text = decode_body(body, ct)

        for m in re.finditer(
            r'["\']((?:https?://[^"\']+|/[A-Za-z0-9_\-./]+))["\']', raw_text
        ):
            api_candidates.append(urljoin(final, m.group(1)))

        for api_candidate in api_candidates:
            if api_candidate and host_of(api_candidate) == main_host and api_candidate not in seen_api:
                seen_api.add(api_candidate)

                state["api"].append({"url": api_candidate, "dari": final})

        if depth < max_depth:
            for lnk in parsed_page.get("tautan", []):
                link_url = lnk["url"].split("#")[0]

                if host_of(link_url) == main_host and link_url not in seen_set:
                    seen_set.add(link_url)

                    queue_urls.append((link_url, depth + 1))

                if link_url.endswith("/") and host_of(link_url) == main_host:
                    index_link_url = link_url + "index.html"

                    if index_link_url not in seen_set:
                        seen_set.add(index_link_url)

                        queue_urls.append((index_link_url, depth))

            for m in re.finditer(r'https?://[^\s"\'<>]+', raw_text):
                link_url2 = m.group(0).split("#")[0].rstrip(",;:)]")

                if host_of(link_url2) == main_host and link_url2 not in seen_set:
                    seen_set.add(link_url2)

                    queue_urls.append((link_url2, depth + 1))

        save_explore_state()

        time.sleep(0.08)

    for jsurl in js_files:
        if stop_requested():
            stopped = True
            break

        state["fase"] = "aset"

        state["probe_sedang"] = jsurl
        try:
            saved_js = read_asset(jsurl, 3600)

            if saved_js:
                body_js = saved_js[0]

            else:
                with FETCH_LOCK:
                    st_js, fin_js, hdrs_js, body_js, _tp = download(
                        jsurl, tid, {}, limit_value=500000
                    )

                if st_js == 200:
                    save_asset(
                        jsurl,
                        body_js,
                        hdrs_js.get("content-type", ""),
                        hdrs_js.get("etag", ""),
                    )

                else:
                    continue

            js_text = body_js.decode("utf-8", "replace")

            all_patterns.update(FLAG_PATTERN.findall(js_text))

            for m in re.finditer(
                r'(?:fetch\s*\(|axios\.\w+\s*\(|\.get\s*\(|\.post\s*\()\s*["\']([^"\']+)["\']',
                js_text,
            ):
                absurl = urljoin(jsurl, m.group(1))

                if host_of(absurl) == main_host and absurl not in seen_api:
                    seen_api.add(absurl)

                    state["api"].append({"url": absurl, "dari": jsurl})

            for m in re.finditer(r'["\'](/api/[^"\']*)["\']', js_text):
                absurl = urljoin(jsurl, m.group(1))

                if host_of(absurl) == main_host and absurl not in seen_api:
                    seen_api.add(absurl)

                    state["api"].append({"url": absurl, "dari": jsurl})

            # source-map digger: find sourceMappingURL and dig into it

            mm = re.search(r"sourceMappingURL=(\S+)", js_text)

            map_url = urljoin(jsurl, mm.group(1)) if mm else jsurl + ".map"

            if (
                host_of(map_url) == main_host
                and len(state.get("sumber_peta", [])) < 5
            ):
                try:
                    saved_map = read_asset(map_url, 3600)

                    if saved_map:
                        map_body = saved_map[0]

                    else:
                        with FETCH_LOCK:
                            map_status, map_final_url, map_headers, map_body, _tp2 = download(
                                map_url, tid, {}, limit_value=2000000
                            )

                        if map_status == 200:
                            save_asset(
                                map_url,
                                map_body,
                                map_headers.get("content-type", ""),
                                map_headers.get("etag", ""),
                            )

                        else:
                            map_body = b""

                    if map_body:
                        map_data = json.loads(map_body.decode("utf-8", "replace"))

                        sumber_list = [
                            str(s)[:200] for s in (map_data.get("sources") or [])
                        ][:40]

                        source_content = "\n".join(
                            str(c)
                            for c in (map_data.get("sourcesContent") or [])
                            if isinstance(c, str)
                        )

                        map_patterns = sorted(set(FLAG_PATTERN.findall(source_content)))[:10]

                        all_patterns.update(map_patterns)

                        for m2 in re.finditer(r'["\'](/api/[^"\']*)["\']', source_content):
                            absurl2 = urljoin(jsurl, m2.group(1))

                            if (
                                host_of(absurl2) == main_host
                                and absurl2 not in seen_api
                            ):
                                seen_api.add(absurl2)

                                state["api"].append({"url": absurl2, "dari": map_url})

                        state.setdefault("sumber_peta", []).append(
                            {
                                "js": jsurl,
                                "map": map_url,
                                "sumber": sumber_list,
                                "pola": map_patterns,
                            }
                        )

                except (FetchError, ValueError, UnicodeDecodeError):
                    pass

        except (FetchError, UnicodeDecodeError):
            continue

    for cssurl in css_files:
        if stop_requested():
            stopped = True
            break

        state["fase"] = "aset"

        state["probe_sedang"] = cssurl
        try:
            saved_css = read_asset(cssurl, 3600)

            if saved_css:
                body_css = saved_css[0]

            else:
                with FETCH_LOCK:
                    st_css, fin_css, hdrs_css, body_css, _tp = download(
                        cssurl, tid, {}, limit_value=500000
                    )

                if st_css == 200:
                    save_asset(
                        cssurl,
                        body_css,
                        hdrs_css.get("content-type", ""),
                        hdrs_css.get("etag", ""),
                    )

                else:
                    continue

            css_text = body_css.decode("utf-8", "replace")

            all_patterns.update(FLAG_PATTERN.findall(css_text))

            for m in re.finditer(r'url\(\s*["\']?([^)\'"]+)["\']?\s*\)', css_text):
                absurl = urljoin(cssurl, m.group(1).strip())

                if (
                    host_of(absurl) == main_host
                    and absurl not in seen_api
                    and "/api/" in urlsplit(absurl).path
                ):
                    seen_api.add(absurl)

                    state["api"].append({"url": absurl, "dari": cssurl})

                if host_of(absurl) == main_host:
                    css_group = "gambar"

                    if absurl not in seen_assets[css_group]:
                        seen_assets[css_group].add(absurl)

                        state["aset"][css_group].append(absurl)

        except (FetchError, UnicodeDecodeError):
            continue

    # --- path probing (built-in / embedded wordlist / server custom) ---

    state["probe"] = []

    state["probe_dicek"] = 0

    consecutive_failures = 0

    probe_done = stop_requested()

    if probe_done:
        stopped = True

    if mode == "wordlist":
        probe_groups = [("wordlist", builtin_wordlist())]

        hit_limit = 300

        probe_time_limit = 900

        probe_delay = 0.01

    elif mode == "kustom":
        probe_groups = [("kustom", list(CUSTOM_WORDLIST))]

        hit_limit = 300

        probe_time_limit = 600

        probe_delay = 0.03

    else:
        probe_groups = PROBE_GROUPS

        hit_limit = 80

        probe_time_limit = 240

        probe_delay = 0.05

    # totals & labels for the progress widget
    if mode == "wordlist":
        state["probe_total"] = len(builtin_wordlist())
        state["probe_label"] = "wordlist"
    elif mode == "kustom" and WORDLIST_SOURCE.get("path"):
        source_info = wordlist_file_info(str(WORDLIST_SOURCE.get("path")))
        if source_info:
            WORDLIST_SOURCE.update({"path": source_info["path"], "raw": source_info["raw"], "valid": source_info["valid"], "size": source_info["size"], "mtime": source_info["mtime"]})
            save_wordlist_source()
            state["probe_total"] = source_info["valid"]
            state["probe_label"] = os.path.basename(str(WORDLIST_SOURCE.get("path")))
            probe_groups = [("kustom", iter_wordlist_file(str(WORDLIST_SOURCE.get("path"))))]
            probe_time_limit = None
    elif mode == "kustom":
        state["probe_total"] = len(CUSTOM_WORDLIST)
        state["probe_label"] = "kustom"
    else:
        state["probe_total"] = sum(len(d) for _k, d in probe_groups)
        state["probe_label"] = "bawaan"
    state["fase"] = "probe"
    save_explore_state()

    for category, path_items in probe_groups:
        if probe_done:
            break

        for path_entry in path_items:
            if stop_requested():
                stopped = True
                probe_done = True
                break

            state["probe_dicek"] += 1

            state["probe_sedang"] = path_entry

            if state["probe_dicek"] % 10 == 0:
                save_explore_state()
            if probe_time_limit and time.time() - crawl_started_at > probe_time_limit:
                state["terpotong"] = True

                probe_done = True

                break

            absurl = origin_url + path_entry

            if absurl in seen_set:
                continue

            seen_set.add(absurl)

            saved_probe = read_asset(absurl, 300)

            probe_status = 0

            final_p = absurl

            probe_body = b""

            probe_ctype = ""

            if saved_probe:
                probe_body, probe_ctype, _e = saved_probe

                probe_status = 200

                consecutive_failures = 0

            else:
                try:
                    with FETCH_LOCK:
                        probe_status, final_p, hdrs_p, probe_body, _tp = download(
                            absurl, tid, {}, limit_value=FETCH_LIMIT
                        )

                    probe_ctype = hdrs_p.get("content-type", "")

                    consecutive_failures = 0

                    if probe_status == 200:
                        save_asset(absurl, probe_body, probe_ctype, hdrs_p.get("etag", ""))

                except FetchError:
                    consecutive_failures += 1

                    if consecutive_failures >= 6:
                        probe_done = True

                        break

                    continue

            if probe_status in (0, 404):
                continue

            title_part = ""

            main_content_type_part = probe_ctype.split(";")[0].strip().lower()

            if not main_content_type_part or any(
                k in main_content_type_part for k in ("text", "html", "json", "xml")
            ):
                parsed_probe = parse_page(final_p, probe_body, probe_ctype)

                title_part = parsed_probe.get("judul", "")

                all_patterns.update(parsed_probe.get("pola", []))

            else:
                all_patterns.update(FLAG_PATTERN.findall(probe_body.decode("utf-8", "replace")))

            state["probe"].append(
                {
                    "url": final_p,
                    "status": probe_status,
                    "judul": title_part,
                    "kat": category,
                }
            )

            if len(state["probe"]) >= hit_limit:
                probe_done = True

                break

            if state["probe_dicek"] % 10 == 0:
                save_explore_state()

            time.sleep(probe_delay)

        save_explore_state()

    all_urls = set()

    for h in state["halaman"]:
        all_urls.add(h["url"])

    for group in state["aset"].values():
        all_urls.update(group)

    for a in state["api"]:
        all_urls.add(a["url"])

    for pr in state.get("probe", []):
        all_urls.add(pr["url"])

    all_urls.update(state["petunjuk"])

    directories = {}

    for u in sorted(all_urls):
        directories.setdefault(directory_of(u), []).append(u)

    state["direktori"] = {k: directories[k][:60] for k in sorted(directories)}

    state["pola"] = sorted(all_patterns)[:20]

    if stopped or stop_requested():
        state["status"] = "berhenti"
        state["terpotong"] = True
    else:
        state["status"] = "selesai"

    state["fase"] = state["status"]

    state["selesai"] = time.time()

    save_explore_state()


def fetch_loop():

    while True:
        time.sleep(5)

        with LOCK:
            items_list = [
                (
                    t["id"],
                    t.get("interval", 60),
                    (t.get("terakhir") or {}).get("waktu", 0),
                )
                for t in FETCH["targets"]
                if t.get("watch")
            ]

        for tid, interval, last_time in items_list:
            if time.time() - last_time < interval:
                continue

            run_for_target(tid, "FLAGME", force=False)


def make_target_zip(tid):

    with LOCK:
        target = next((t for t in FETCH["targets"] if t["id"] == tid), None)

        if target is None:
            return None

        copy_target = json.loads(json.dumps(target))

    last = copy_target.get("terakhir") or {}

    url0 = last.get("url_final") or copy_target.get("url", "")

    main_host = host_of(url0)

    body = b""

    ct = ""

    saved_data = read_asset(url0, 7 * 86400)

    if saved_data:
        body, ct, _e = saved_data

    else:
        try:
            with FETCH_LOCK:
                _st, _fin, hdrs_z, body, _tp = download(url0, tid, {}, limit_value=FETCH_LIMIT)

            ct = hdrs_z.get("content-type", "")

        except FetchError:
            body = (
                "<html><body><pre>"
                + htmlmod.escape(last.get("teks", "") or "")
                + "</pre></body></html>"
            ).encode("utf-8")

            ct = "text/html; charset=utf-8"

    parsed_page = parse_page(url0, body, ct)

    buf = io.BytesIO()

    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        asset_map = {}

        for a in parsed_page.get("aset", [])[:30]:
            if host_of(a["url"]) != main_host:
                continue

            entry_path = urlsplit(a["url"]).path.lstrip("/") or "aset"

            rel = "aset/" + entry_path

            if rel in asset_map.values():
                continue

            saved_entry = read_asset(a["url"], 7 * 86400)

            body_a = None

            if saved_entry:
                body_a = saved_entry[0]

            else:
                try:
                    with FETCH_LOCK:
                        st_a, _fin_a, _hdrs_a, body_a, _tp_a = download(
                            a["url"], tid, {}, limit_value=ASSET_LIMIT
                        )

                    if st_a != 200:
                        body_a = None

                except FetchError:
                    body_a = None

            if body_a is not None:
                z.writestr(rel, body_a)

                asset_map[a["url"]] = rel

        html_text = decode_body(body, ct)

        def local_replacement(m):

            attr, q, u = m.group(1), m.group(2), m.group(3).strip()

            absurl = urljoin(url0, u)

            if absurl in asset_map:
                return attr + "=" + q + asset_map[absurl] + q

            return m.group(0)

        html_text = re.sub(
            r'\b(href|src|action)\s*=\s*(["\'])(.*?)\2',
            local_replacement,
            html_text,
            flags=re.I | re.S,
        )

        z.writestr("index.html", html_text.encode("utf-8"))

        z.writestr(
            "temuan.json", json.dumps(copy_target, ensure_ascii=False, indent=1)
        )

        z.writestr("teks.txt", last.get("teks", "") or "")

    return buf.getvalue()


def unfurl_thread(message_id, url):

    try:
        with FETCH_LOCK:
            result_data = run_fetch(url, None, "", "", True)

    except FetchError:
        return

    if result_data.get("kode304"):
        return

    quote_data = {
        "judul": result_data.get("judul") or host_of(result_data.get("url_final") or url),
        "url": result_data.get("url_final") or url,
        "status": result_data.get("status", 0),
        "snippet": result_data.get("teks", "")[:240],
        "fetch_tid": 0,
    }

    with LOCK:
        message_data = next((x for x in CHAT if x.get("id") == message_id), None)

        if message_data is not None and "fetch_quote" not in message_data:
            message_data["fetch_quote"] = quote_data

            try:
                save_json(FILE_CHAT, CHAT)

            except OSError:
                pass


