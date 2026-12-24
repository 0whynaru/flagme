def cache_folder():

    folder = os.path.join(DATA_DIR, "cache_fetch")

    os.makedirs(folder, exist_ok=True)

    return folder


def load_asset_index():

    ASSET_CACHE.clear()

    try:
        folder = cache_folder()

        file_names = os.listdir(folder)

    except OSError:
        return

    for fn in file_names:
        if not fn.endswith(".json"):
            continue

        try:
            with open(os.path.join(folder, fn), encoding="utf-8") as f:
                meta = json.load(f)

            if isinstance(meta, dict) and meta.get("url"):
                ASSET_CACHE[meta["url"]] = meta

        except (OSError, ValueError):
            continue


def save_asset(url, body, ct, etag):

    try:
        folder = cache_folder()

        key_data = hashlib.sha256(url.encode("utf-8")).hexdigest()[:40]

        with gzip.open(os.path.join(folder, key_data + ".gz"), "wb") as f:
            f.write(body)

        meta = {
            "url": url,
            "ct": ct,
            "etag": etag,
            "ts": time.time(),
            "berkas": key_data + ".gz",
            "ukuran": len(body),
        }

        with open(os.path.join(folder, key_data + ".json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False)

        ASSET_CACHE[url] = meta

        total = sum(m.get("ukuran", 0) for m in ASSET_CACHE.values())

        if total > 200_000_000:
            for old_url, old_meta in sorted(
                ASSET_CACHE.items(), key=lambda kv: kv[1].get("ts", 0)
            ):
                if total <= 200_000_000:
                    break

                total -= old_meta.get("ukuran", 0)

                ASSET_CACHE.pop(old_url, None)

                for suf in (
                    old_meta.get("berkas", ""),
                    hashlib.sha256(old_url.encode("utf-8")).hexdigest()[:40] + ".json",
                ):
                    if suf:
                        try:
                            os.remove(os.path.join(folder, suf))

                        except OSError:
                            pass

    except OSError:
        pass


def read_asset(url, ttl):

    meta = ASSET_CACHE.get(url)

    if not meta:
        return None

    if time.time() - meta.get("ts", 0) > ttl:
        return None

    try:
        with gzip.open(os.path.join(cache_folder(), meta["berkas"]), "rb") as f:
            body = f.read()

        return body, meta.get("ct", "application/octet-stream"), meta.get("etag", "")

    except (OSError, EOFError):
        return None


def rewrite_html(text_value, base_url, tid, code_value):

    def proxy(absurl):

        return (
            "/api/mirror?tid="
            + str(tid)
            + "&k="
            + quote(code_value, safe="")
            + "&u="
            + quote(absurl, safe="")
        )

    def repl_attr(m):

        attr, q, u = m.group(1), m.group(2), m.group(3).strip()

        if not u or u.startswith(("#", "data:", "javascript:", "mailto:", "tel:")):
            return m.group(0)

        return attr + "=" + q + proxy(urljoin(base_url, u)) + q

    text_value = re.sub(
        r'\b(href|src|action)\s*=\s*(["\'])(.*?)\2', repl_attr, text_value, flags=re.I | re.S
    )

    def repl_srcset(m):

        attr, q, content_text = m.group(1), m.group(2), m.group(3)

        chunk_text = []

        for entry in content_text.split(","):
            e = entry.strip()

            if not e or e.startswith("data:"):
                chunk_text.append(entry)

                continue

            part = e.split(None, 1)

            remaining = (" " + part[1]) if len(part) > 1 else ""

            chunk_text.append(proxy(urljoin(base_url, part[0])) + remaining)

        return attr + "=" + q + ", ".join(chunk_text) + q

    text_value = re.sub(
        r'\b(srcset)\s*=\s*(["\'])(.*?)\2', repl_srcset, text_value, flags=re.I | re.S
    )

    def repl_css(m):

        q, u = m.group(1), m.group(2).strip()

        if not u or u.startswith(("data:", "#")):
            return m.group(0)

        return "url(" + q + proxy(urljoin(base_url, u)) + q + ")"

    text_value = re.sub(r'url\(\s*(["\']?)([^)\'"]+)\1\s*\)', repl_css, text_value, flags=re.I)

    return text_value


_FAVICON_CACHE = []


def _favicon_bytes():
    if not _FAVICON_CACHE:
        _FAVICON_CACHE.append(base64.b64decode(LOGO_PNG_B64))
    return _FAVICON_CACHE[0]


