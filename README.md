<p align="center">
  <img src="readme_utills/title.png" alt="FLAGME" width="420" />
</p>

<p align="center">
  <strong>CTF toolkit that works without internet or LAN.</strong><br/>
  An all-in-one communication tool with built-in utilities for low and mid-level CTF competitions.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-in%20development-f97316" alt="Status" />
  <img src="https://img.shields.io/badge/CTF-low%20%E2%80%A2%20mid-f97316" alt="CTF level" />
  <img src="https://img.shields.io/badge/network-offline%20ready-f97316" alt="Offline ready" />
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#status">Status</a> ·
  <a href="#disclaimer">Disclaimer</a>
</p>

---

FLAGME is a communication tool packed with various utilities for low and mid-level CTFs. It is especially effective for competitions like **LKS** that don't allow internet or a local network.

It started as a personal project, built for time efficiency, speed, and ease of writing up.

- **Works offline.** Communicate with teammates without relying on internet or a local network.
- **Everything in one place.** Fetch tools, cryptography tools in the spirit of CyberChef, and metadata inspection in the spirit of ExifTool, all in a single toolkit.
- **Fast to use.** Less time switching between tools, more time solving challenges.
- **Write-up friendly.** Results are easy to collect and document.
- **Built for low and mid-level CTF.** Focused on the challenge types you actually meet in school and regional competitions.

## Quick start

```bash
git clone https://github.com/Owhynaru/flagme.git
cd flagme
```

## Usage
```bash
python3 flagme.py --start --code OWNCODE --lang EN -p 8799
```
Then used browser to join CTF HUB.
search in browser at top 
Example: <a href="#">http://102.168.1.1:8000</a>

## Features

| Category | What it does |
| :--- | :--- |
| 📡 **Non-LAN communication** | Talk to teammates without internet or a local network |
| 🌐 **Fetch tools** | Fetch and retrieve data needed during a challenge |
| 🔐 **Cryptography tools** | CyberChef-style encoding, decoding, and cipher utilities |
| 🖼️ **Metadata tools** | ExifTool-style metadata inspection for files and images |
| 🧰 **And more** | Extra utilities for common low and mid-level CTF categories |

## How it works

```mermaid
flowchart LR
    C[CTF challenge] --> F{{FLAGME}}
    F --> A[Non-LAN communication]
    F --> B[Fetch tools]
    F --> D[Cryptography tools]
    F --> E[Metadata tools]
    A --> G[Flag]
    B --> G
    D --> G
    E --> G
    G --> W[Write-up]
```

## Screenshots

_Screenshots coming soon._

<!--
| Home | Cryptography |
| :---: | :---: |
| ![Home](screenshots/home.png) | ![Cryptography](screenshots/crypto.png) |
| Main screen | Encode, decode, and cipher tools |
-->

## Status

FLAGME is currently at the **low-end tools** stage. More tools and mid-level support are on the way, so wait for the latest version.

## Disclaimer

**Authorized use only.** FLAGME is made for educational purposes and legitimate CTF competitions. Use it only on systems and challenges you own or have explicit permission to test.

---

<p align="center">
  Made by <a href="https://github.com/Owhynaru">Owhynaru</a>
</p>
