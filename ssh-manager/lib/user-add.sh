#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/users.db
USER_NAME=$1
PASS=$2
DAYS=$3
if [ -z "$USER_NAME" ] || [ -z "$PASS" ] || [ -z "$DAYS" ]; then echo "Penggunaan: $0 <username> <password> <masa_aktif_hari>"; exit 1; fi
if ! echo "$DAYS" | grep -Eq '^[0-9]+$' || [ "$DAYS" -lt 1 ]; then echo "Masa aktif tidak valid: $DAYS (isi jumlah hari, contoh: 30)"; exit 1; fi
if ! echo "$USER_NAME" | grep -Eq '^[A-Za-z][A-Za-z0-9_-]{0,31}$'; then echo "Username tidak valid: $USER_NAME (awali huruf, hanya huruf/angka/_/-, maks 32 karakter)"; exit 1; fi
if id "$USER_NAME" >/dev/null 2>&1; then echo "User sudah ada: $USER_NAME"; exit 1; fi
EXP=$(date -d "+$DAYS days" +%Y-%m-%d)
useradd -m -s /bin/bash "$USER_NAME" || { echo "Gagal membuat user: $USER_NAME"; exit 1; }
echo "$USER_NAME:$PASS" | chpasswd || { userdel -r "$USER_NAME" 2>/dev/null; echo "Gagal memasang password: $USER_NAME"; exit 1; }
chage -E "$EXP" "$USER_NAME" || { userdel -r "$USER_NAME" 2>/dev/null; echo "Gagal mengatur masa aktif: $USER_NAME"; exit 1; }
if [ "$(passwd -S "$USER_NAME" | awk '{print $2}')" != "P" ]; then userdel -r "$USER_NAME" 2>/dev/null; echo "Verifikasi password gagal: $USER_NAME"; exit 1; fi
touch "$DB"
sed -i "/^$USER_NAME:/d" "$DB"
echo "$USER_NAME:$EXP:$(date +%Y-%m-%d)" >> "$DB"
"$BASE/lib/bw-auto.sh" >/dev/null 2>&1 || true
echo "Akun dibuat: $USER_NAME, berlaku sampai $EXP"
exit 0
