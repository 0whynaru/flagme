<div align="center">

<img src="readme_utills/title.png" alt="FLAGME" width="420" />

**A CTF team hub and toolkit that runs on your own network.**

One laptop runs the server. Teammates open it in a browser to chat, track flags,<br/>
fetch challenge pages and work through common low and mid-level tasks.

![Status](https://img.shields.io/badge/status-in%20development-f97316)
![Python](https://img.shields.io/badge/python-3.8%2B-f97316)
![Dependencies](https://img.shields.io/badge/dependencies-none-f97316)
![Level](https://img.shields.io/badge/CTF-low%20%E2%80%A2%20mid-f97316)

[Quick start](#quick-start) · [Screenshots](#screenshots) · [Features](#features) · [How it works](#how-it-works) · [Configuration](#configuration) · [Security](#security) · [Disclaimer](#disclaimer)

</div>

---

FLAGME started as a personal project to save time during CTF competitions such as LKS: fewer tools to switch between, and results that are easy to turn into a write-up.

- **No internet needed.** A shared Wi-Fi or hotspot is enough.
- **Standard library only.** The app is one Python file, with nothing to `pip install`.
- **Nothing to install for teammates.** A phone or laptop browser is enough.
- **Data stays on the host.** Chat, flags and settings are saved in a folder on the host laptop.

## Quick start

```bash
git clone https://github.com/0whynaru/flagme.git
cd flagme
python3 ctf.py --code TEAM123
```

On Windows, use `python` instead of `python3`.

The console prints the address to open. Teammates join the same network, open that address (for example `http://192.168.1.10:8000`), then enter the team code and a display name. Press `Ctrl+C` to stop.

`flagme.py` is an identical copy of `ctf.py`, so either one works.

### Install on Linux or macOS

```bash
bash flagme.sh
flagme --code TEAM123
```

If `flagme` is not found, add `~/.local/bin` to your `PATH`. To run it as a systemd service on Linux, use `bash flagme.sh --service`. To remove it, use `bash flagme.sh --uninstall`.

## Screenshots

**Team chat and flag board**

![Main screen with team chat and flag board](screenshots/home.png)

| Fetch Web | Tools |
| :---: | :---: |
| ![Fetch Web window](screenshots/fetch.png) | ![Tools window, Crypto tab](screenshots/tools.png) |

## Features

### 💬 Team room

- **Chat** with replies, pins, reactions, editing, search and Markdown export.
- **Flag board** for challenge name, flag, category, points and notes on how it was found. Each entry moves from new to submitted, then correct or wrong.
- **Leaderboard** of each member's score.
- **Contest timer** shared across every screen.
- **Indonesian or English**, light or dark theme.
- **Built-in guide** behind the compass button.

### 🌐 Fetch Web

The host laptop fetches the target, so the whole team sees the same result.

- Response headers, redirect chain, HTML comments, forms, links and source maps.
- Highlights text that looks like a flag.
- Auto-watch that fetches again every 10 to 600 seconds.
- Directory crawl and common-path probing, with your own wordlist if you want.
- Download the captured site as a `.zip` to read offline.

### 🔐 Tools

| Tab | What it does |
| :--- | :--- |
| Payloads | 1,428 built-in payloads, plus your team's own |
| Repeater | Send a hand-built request and inspect the response |
| Regex, Diff | Test a pattern, compare two texts |
| JWT | Decode, verify and build tokens |
| Hash | Identify, compute and crack with a wordlist |
| Decode | Unwrap layered encodings, plus classic ciphers |
| Crypto, XOR Analyzer | Conversions, XOR, small RSA, CRC32, HMAC |
| Forensics | EXIF from a file or URL, image LSB |
| Hex Viewer, Magic Analyzer | File type, hex search, strings |
| Pwn/Rev | Cyclic patterns, offsets, format strings, shellcode encoding |
| Bug Hunter | Edit requests, craft payloads, pull findings from responses, plan fuzzing |

## How it works

```mermaid
flowchart LR
    P[Phone] -- Wi-Fi --> H
    L[Laptop] -- Wi-Fi --> H
    H["Host laptop<br/>ctf.py"] --> D[(JSON data files)]
    H -- Fetch Web / Repeater --> T[Challenge target]
```

Most tools run in the browser. Fetch Web, Repeater and EXIF from URL go through the host, so they can only reach what the host laptop can reach.

**Network requirements**

- Everyone is on a network where they can reach the host. A router or hotspot without internet works.
- The host laptop stays on with the server running.
- If the host has several adapters (Wi-Fi, Ethernet, VPN), share the address your teammates can reach. The startup banner lists the alternatives.

## Configuration

| Option | Default | Description |
| :--- | :--- | :--- |
| `--host` | `0.0.0.0` | Bind address. Use `127.0.0.1` for this laptop only |
| `-p`, `--port` | `8000` | Server port |
| `--code` | random, 6 characters | Team code |
| `--lang` | `id` | Initial UI language: `id` or `en` |
| `--data` | script folder | Folder for saved data |
| `--no-log` | off | Turn off the console activity log |
| `--version` | | Print the version and exit |

```bash
python3 ctf.py --code TEAM123 -p 8080 --lang en
python3 ctf.py --code TEAM123 --data /srv/flagme
```

## Troubleshooting

**Teammates can't open the page.** Check that they are on the same network and that the firewall allows the port.

```bash
sudo ufw allow 8000/tcp                               # Ubuntu / Debian
sudo firewall-cmd --add-port=8000/tcp --permanent     # Fedora / RHEL
sudo firewall-cmd --reload
```

On Windows, allow Python through the firewall when prompted.

**Port already in use.** Stop the old server, or pick another port with `-p 8080`.

## Development

`ctf.py` and `flagme.py` are generated. Edit `src/parts/` and `webui/page.html`, then rebuild:

```bash
python3 build.py
```

## Security

- Traffic is plain HTTP. Use FLAGME only on a network you trust.
- Treat the team code like a password to the host laptop. Members can make the host send requests and load text files by path.
- Set a long, hard-to-guess code with `--code`.

## Status

Early stage, aimed at low-level challenges. More tools and mid-level support are planned.

## Disclaimer

**Authorized use only.** FLAGME is made for education and legitimate CTF competitions. Use it only on systems and challenges you own or have explicit permission to test.

Check your competition's rules before using it. Some events don't allow local networks or team communication tools.

---

<p align="center">
  Made by <a href="https://github.com/0whynaru">0whynaru</a>
</p>
