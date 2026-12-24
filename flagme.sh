#!/usr/bin/env bash
# FLAGME — installer untuk Linux/macOS.
# ctf.py hanya memakai Python 3.8+ (stdlib), jadi tidak ada paket yang perlu diunduh.
#
# Pakai:
#   ./flagme.sh
#   ./flagme.sh --service --kode RAHASIA --port 8000
#   ./flagme.sh --uninstall [--purge]
# Opsi lain: --host, --bahasa id|en, --dir <folder>, --bin <folder>
# Env yang didukung: FLAGME_KODE, FLAGME_PORT, FLAGME_HOST, FLAGME_BAHASA,
#                    FLAGME_DIR, FLAGME_BIN, PYTHON_BIN
set -euo pipefail

if [ "${EUID:-$(id -u)}" -eq 0 ]; then
  BIN_DEFAULT="/usr/local/bin"
  PREFIX_DEFAULT="/opt/flagme"
  SYSTEMD_MODE="system"
else
  BIN_DEFAULT="$HOME/.local/bin"
  PREFIX_DEFAULT="$HOME/.local/share/flagme"
  SYSTEMD_MODE="user"
fi

usage() {
  cat <<'EOF'
FLAGME installer — chat + papan flag tim CTF di LAN (tanpa internet).

  ./flagme.sh [--service] [--kode KODE] [--port PORT] [--host HOST]
               [--bahasa id|en] [--dir FOLDER] [--bin FOLDER]
  ./flagme.sh --uninstall [--purge]

Opsi:
  --service        pasang systemd service "flagme" dan langsung jalankan
                   (kode tim dibuat acak bila --kode tidak diberikan)
  --kode KODE      kode tim untuk service (default service: acak)
  --port PORT      port server (default: 8000)
  --host HOST      alamat bind (default: 0.0.0.0)
  --bahasa id|en   bahasa awal UI (default: id)
  --dir FOLDER     folder instalasi+data (default: ~/.local/share/flagme,
                   root: /opt/flagme)
  --bin FOLDER     folder launcher "flagme" (default: ~/.local/bin,
                   root: /usr/local/bin)
  --uninstall      hapus launcher + service (data TIDAK dihapus)
  --purge          bersihkan juga folder data (hanya bersama --uninstall)
  -h, --help       tampilkan bantuan ini

Menjalankan tanpa service:
  flagme --kode RAHASIA
EOF
}

KODE="${FLAGME_KODE:-}"
PORT="${FLAGME_PORT:-8000}"
HOST="${FLAGME_HOST:-0.0.0.0}"
BAHASA="${FLAGME_BAHASA:-id}"
PREFIX="${FLAGME_DIR:-$PREFIX_DEFAULT}"
BIN_DIR="${FLAGME_BIN:-$BIN_DEFAULT}"
SERVICE=0
UNINSTALL=0
PURGE=0

while [ $# -gt 0 ]; do
  case "$1" in
    --kode)     shift; KODE="${1:?--kode butuh nilai}" ;;
    --kode=*)   KODE="${1#*=}" ;;
    --port)     shift; PORT="${1:?--port butuh nilai}" ;;
    --port=*)   PORT="${1#*=}" ;;
    --host)     shift; HOST="${1:?--host butuh nilai}" ;;
    --host=*)   HOST="${1#*=}" ;;
    --bahasa)   shift; BAHASA="${1:?--bahasa butuh nilai}" ;;
    --bahasa=*) BAHASA="${1#*=}" ;;
    --dir)      shift; PREFIX="${1:?--dir butuh nilai}" ;;
    --dir=*)    PREFIX="${1#*=}" ;;
    --bin)      shift; BIN_DIR="${1:?--bin butuh nilai}" ;;
    --bin=*)    BIN_DIR="${1#*=}" ;;
    --service)  SERVICE=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --purge)    PURGE=1 ;;
    -h|--help)  usage; exit 0 ;;
    *) echo "Opsi tidak dikenal: $1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

case "$BAHASA" in
  id|en) ;;
  *) echo "--bahasa harus 'id' atau 'en' (diberikan: $BAHASA)" >&2; exit 2 ;;
esac
case "$PORT" in
  ''|*[!0-9]*) echo "--port harus angka (diberikan: $PORT)" >&2; exit 2 ;;
esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
  echo "--port harus antara 1 dan 65535" >&2; exit 2
fi

# --- cari ctf.py (folder ini, atau subfolder flagme/ bila di root repo) ---
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/ctf.py" ]; then
  SRC_DIR="$SCRIPT_DIR"
elif [ -f "$SCRIPT_DIR/flagme/ctf.py" ]; then
  SRC_DIR="$SCRIPT_DIR/flagme"
else
  echo "ctf.py tidak ditemukan di $SCRIPT_DIR" >&2
  exit 1
fi

# --- cari Python ---
PYTHON_BIN="${PYTHON_BIN:-}"
if [ -z "$PYTHON_BIN" ]; then
  if command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="python3"
  elif command -v python >/dev/null 2>&1; then
    PYTHON_BIN="python"
  else
    echo "Python 3 tidak ditemukan." >&2
    echo "  Debian/Ubuntu : sudo apt install python3" >&2
    echo "  Fedora/RHEL   : sudo dnf install python3" >&2
    echo "  Arch          : sudo pacman -S python" >&2
    echo "  macOS         : brew install python" >&2
    exit 1
  fi
fi
if ! "$PYTHON_BIN" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)'; then
  echo "FLAGME butuh Python 3.8+, ditemukan: $("$PYTHON_BIN" --version 2>&1)" >&2
  exit 1
fi

LAUNCHER="$BIN_DIR/flagme"
HELPER_LAUNCHER="$BIN_DIR/flagme-wordlist-info"
SERVICE_NAME="flagme.service"
if [ "$SYSTEMD_MODE" = "system" ]; then
  UNIT_PATH="/etc/systemd/system/$SERVICE_NAME"
  SYSTEMCTL=(systemctl)
  WANTED_BY="multi-user.target"
else
  UNIT_PATH="$HOME/.config/systemd/system/$SERVICE_NAME"
  SYSTEMCTL=(systemctl --user)
  WANTED_BY="default.target"
fi

# --- uninstall ---
if [ "$UNINSTALL" = 1 ]; then
  if command -v systemctl >/dev/null 2>&1; then
    "${SYSTEMCTL[@]}" disable --now "$SERVICE_NAME" >/dev/null 2>&1 || true
  fi
  rm -f "$LAUNCHER" "$HELPER_LAUNCHER" "$UNIT_PATH"
  if command -v systemctl >/dev/null 2>&1; then
    "${SYSTEMCTL[@]}" daemon-reload >/dev/null 2>&1 || true
  fi
  if [ "$PURGE" = 1 ]; then
    rm -rf "$PREFIX"
    echo "FLAGME dihapus bersih (termasuk data di $PREFIX)."
  else
    echo "FLAGME dihapus. Data tetap disimpan di: $PREFIX"
    echo "Pakai --purge bila ingin ikut menghapus data."
  fi
  exit 0
fi

# --- pasang ---
mkdir -p "$PREFIX" "$BIN_DIR"
if [ ! -w "$PREFIX" ] || [ ! -w "$BIN_DIR" ]; then
  echo "Folder tidak bisa ditulis: $PREFIX / $BIN_DIR" >&2
  echo "Coba jalankan dengan sudo, atau pilih --dir/--bin lain." >&2
  exit 1
fi

cp -f "$SRC_DIR/ctf.py" "$PREFIX/ctf.py"
chmod +x "$PREFIX/ctf.py" || true
[ -f "$SRC_DIR/README.md" ] && cp -f "$SRC_DIR/README.md" "$PREFIX/README.md" || true
[ -f "$SCRIPT_DIR/flagme.sh" ] && cp -f "$SCRIPT_DIR/flagme.sh" "$PREFIX/flagme.sh" || true
# helper wordlist OS (dipanggil server untuk daftar + hitung wordlist di OS host;
# bila tidak ada, server menghitung sendiri)
HELPER_SRC=""
for cand in "$SRC_DIR/fitur/wordlist-os.py" "$SRC_DIR/wordlist-os.py"; do
  if [ -f "$cand" ]; then HELPER_SRC="$cand"; break; fi
done
if [ -n "$HELPER_SRC" ] && [ "$HELPER_SRC" != "$PREFIX/wordlist-os.py" ]; then
  cp -f "$HELPER_SRC" "$PREFIX/wordlist-os.py"
  chmod +x "$PREFIX/wordlist-os.py" || true
fi
for f in flags.json chat.json; do
  if [ ! -e "$PREFIX/$f" ]; then
    printf '[]\n' > "$PREFIX/$f"
  fi
done

cat > "$LAUNCHER" <<EOF
#!/bin/sh
exec "$PYTHON_BIN" "$PREFIX/ctf.py" --data "$PREFIX" "\$@"
EOF
chmod +x "$LAUNCHER"
if [ -n "$HELPER_SRC" ]; then
cat > "$HELPER_LAUNCHER" <<EOF
#!/bin/sh
exec "$PYTHON_BIN" "$PREFIX/wordlist-os.py" "\$@"
EOF
chmod +x "$HELPER_LAUNCHER" || true
else
rm -f "$HELPER_LAUNCHER"
fi

KODE_SERVICE="$KODE"
KODE_ACAK=0
if [ "$SERVICE" = 1 ] && [ -z "$KODE_SERVICE" ]; then
  KODE_SERVICE="$("$PYTHON_BIN" -c 'import secrets; print(secrets.token_hex(3).upper())')"
  KODE_ACAK=1
fi

if [ "$SERVICE" = 1 ]; then
  if command -v systemctl >/dev/null 2>&1; then
    mkdir -p "$(dirname "$UNIT_PATH")"
    cat > "$UNIT_PATH" <<EOF
[Unit]
Description=FLAGME CTF Team Hub (LAN)
After=network.target

[Service]
Type=simple
WorkingDirectory=$PREFIX
ExecStart=$PYTHON_BIN $PREFIX/ctf.py --data $PREFIX --host $HOST --port $PORT --kode $KODE_SERVICE --bahasa $BAHASA
Restart=on-failure
RestartSec=3

[Install]
WantedBy=$WANTED_BY
EOF
    "${SYSTEMCTL[@]}" daemon-reload
    "${SYSTEMCTL[@]}" enable --now "$SERVICE_NAME"
  else
    echo "systemctl tidak ditemukan — service dilewati. Jalankan manual:" >&2
    echo "  flagme --kode $KODE_SERVICE --port $PORT" >&2
    SERVICE=0
  fi
fi

IP_LAN=""
if command -v hostname >/dev/null 2>&1; then
  IP_LAN="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
fi

echo
echo "== FLAGME terpasang =="
echo "  Direktori : $PREFIX"
echo "  Launcher  : $LAUNCHER"
echo "  Python    : $PYTHON_BIN ($("$PYTHON_BIN" --version 2>&1))"
if [ "$SERVICE" = 1 ]; then
  echo "  Service   : $SERVICE_NAME (aktif)"
  if [ "$KODE_ACAK" = 1 ]; then
    echo "  Kode tim  : $KODE_SERVICE   <- dibuat acak, simpan baik-baik"
  else
    echo "  Kode tim  : $KODE_SERVICE"
  fi
  if [ "$SYSTEMD_MODE" = "system" ]; then
    echo "  Cek log   : sudo journalctl -u flagme -f"
  else
    echo "  Cek log   : journalctl --user -u flagme -f"
  fi
else
  echo "  Jalankan  : flagme --kode RAHASIA"
fi
if [ -n "$IP_LAN" ]; then
  echo "  Buka      : http://$IP_LAN:$PORT"
fi
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "  Catatan   : $BIN_DIR belum di PATH — tambahkan ke PATH atau pakai path penuh." ;;
esac
if command -v ufw >/dev/null 2>&1; then
  echo "  Firewall  : sudo ufw allow $PORT/tcp"
elif command -v firewall-cmd >/dev/null 2>&1; then
  echo "  Firewall  : sudo firewall-cmd --add-port=$PORT/tcp --permanent && sudo firewall-cmd --reload"
fi
echo
