#!/usr/bin/env python3
"""OS wordlist helper for FLAGME (planted on the host by flagme.sh).

Called on demand by the FLAGME server (not a daemon):
  wordlist-os.py list            -> {"files": [{path,name,size,mtime}, ...]}
  wordlist-os.py info <path>     -> {path,name,size,mtime,raw,valid}

raw   = total lines in the file (like wc -l, but a last line without a
        trailing newline still counts)
valid = lines passing the same path sanitisation as the server
        (stripped; empty/comments/spaces/"://"/ >200 chars dropped; "/" prefix)

Directories scanned: env FLAGME_WORDLIST_DIRS (pathsep-separated)
when set, otherwise: /usr/share/wordlists, /usr/share/seclists,
~/wordlists, ./wordlists. Python standard library only.
"""

import gzip
import json
import os
import sys

LIST_LIMIT = 500


def valid_path(line_text):
    j = str(line_text).strip()

    if not j or j.startswith("#"):
        return None

    if "://" in j or " " in j or len(j) > 200:
        return None

    return "/" + j.lstrip("/")


def wordlist_dirs():
    env = os.environ.get("FLAGME_WORDLIST_DIRS")

    if env:
        return [p for p in env.split(os.pathsep) if p]

    return [
        "/usr/share/wordlists",
        "/usr/share/seclists",
        os.path.expanduser("~/wordlists"),
        os.path.join(os.getcwd(), "wordlists"),
    ]


def open_wordlist(path):
    if path.lower().endswith(".gz"):
        return gzip.open(path, "rt", encoding="utf-8", errors="replace")

    return open(path, encoding="utf-8", errors="replace")


def count_wordlist(path):
    raw = 0

    valid = 0

    with open_wordlist(path) as f:
        for line_text in f:
            raw += 1

            if valid_path(line_text):
                valid += 1

    return raw, valid


def file_info(path):
    st = os.stat(path)

    raw, valid = count_wordlist(path)

    return {
        "path": path,
        "name": os.path.basename(path),
        "size": st.st_size,
        "mtime": st.st_mtime,
        "raw": raw,
        "valid": valid,
    }


def list_wordlists():
    results = []

    seen_paths = set()

    for folder in wordlist_dirs():
        if not os.path.isdir(folder):
            continue

        for root, subdirs, files in os.walk(folder):
            subdirs.sort()

            for name in sorted(files):
                if not name.lower().endswith((".txt", ".gz")):
                    continue

                path = os.path.join(root, name)

                dup_key = os.path.realpath(path)

                if dup_key in seen_paths:
                    continue

                seen_paths.add(dup_key)

                try:
                    st = os.stat(path)
                except OSError:
                    continue

                results.append(
                    {
                        "path": path,
                        "name": name,
                        "size": st.st_size,
                        "mtime": st.st_mtime,
                    }
                )

                if len(results) >= LIST_LIMIT:
                    results.sort(key=lambda x: x["path"])
                    return results

    results.sort(key=lambda x: x["path"])
    return results


def main():
    if len(sys.argv) >= 2 and sys.argv[1] == "list":
        print(json.dumps({"files": list_wordlists()}))
        return 0

    if len(sys.argv) >= 3 and sys.argv[1] == "info":
        path = os.path.expanduser(sys.argv[2])

        if not os.path.isfile(path):
            print(json.dumps({"error": "file not found"}))
            return 1

        print(json.dumps(file_info(path)))
        return 0

    print("usage: wordlist-os.py list | info <path>", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
