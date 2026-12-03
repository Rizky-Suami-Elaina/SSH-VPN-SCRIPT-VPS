#!/bin/bash
BASE=/root/ssh-manager
C0=$(printf "\033[0m")
C1=$(printf "\033[1m")
CR=$(printf "\033[1;31m")
CG=$(printf "\033[1;32m")
CY=$(printf "\033[1;33m")
CB=$(printf "\033[1;34m")
CC=$(printf "\033[1;36m")
CRC=$(printf "\r")
GB=$(printf "═%.0s" {1..40})
GD=$(printf "─%.0s" {1..40})
TEKAN=$(printf "%sTekan Enter untuk kembali...%s" "$CC" "$C0")
gagal() {
printf "%sGAGAL: %s%s\n" "$CR" "$1" "$C0"
read -r -p "$TEKAN"
}
menu_autostart() {
  while true; do
    ST=$(grep -E '^AUTOSTART=' "$BASE/config" 2>/dev/null | cut -d= -f2)
    [ "$ST" = "0" ] && STATUS="MATI" || STATUS="AKTIF"
    echo "=== Auto-Menu saat Login ==="
    echo "Status saat ini: $STATUS"
    echo "  1) Aktifkan"
    echo "  2) Matikan"
    echo "  0) Kembali"
    read -p "Pilih [0-2]: " A
    case $A in
      1) sed -i '/^AUTOSTART=/d' "$BASE/config"; echo "AUTOSTART=1" >> "$BASE/config"; echo "Auto-menu diaktifkan." ;;
      2) sed -i '/^AUTOSTART=/d' "$BASE/config"; echo "AUTOSTART=0" >> "$BASE/config"; echo "Auto-menu dimatikan." ;;
      0) return ;;
      *) echo "Pilihan tidak valid." ;;
    esac
  done
}
menu_total_bw() {
  while true; do
    TOT=$(grep -E '^TOTAL_BW_Mbps=' "$BASE/config" 2>/dev/null | cut -d= -f2)
    [ -z "$TOT" ] && TOT="(belum diatur)"
    echo "=== Total Bandwidth Server ==="
    echo "Total saat ini: $TOT Mbps"
    echo "  1) Ukur otomatis (speedtest-cli)"
    echo "  2) Isi manual"
    echo "  0) Kembali"
    read -p "Pilih [0-2]: " A
    case $A in
      1) "$BASE/lib/bw-auto.sh" --measure ;;
      2) read -p "Total bandwidth (Mbps): " T; "$BASE/lib/bw-auto.sh" --set-total "$T" ;;
      0) return ;;
      *) echo "Pilihan tidak valid." ;;
    esac
  done
}
while true; do
printf "\033[2J\033[H"
printf "%s╔%s╗%s\n" "$CC" "$GB" "$C0"
printf "%s║  %s%-38s%s║%s\n" "$CC" "$C1$CY" "SSH MANAGER" "$C0" "$C0"
printf "%s║  %-38s║%s\n" "$CC" "VPS SSH Account Manager" "$C0"
printf "%s╚%s╝%s\n" "$CC" "$GB" "$C0"
printf "%s%s%s\n" "$CB" "$GD" "$C0"
printf "  %s1)%s  Buat akun SSH baru\n" "$CY" "$C0"
printf "  %s2)%s  Hapus akun SSH\n" "$CY" "$C0"
printf "  %s3)%s  Lihat daftar akun\n" "$CY" "$C0"
printf "  %s4)%s  Atur limit bandwidth\n" "$CY" "$C0"
printf "  %s5)%s  Lihat pemakaian bandwidth\n" "$CY" "$C0"
printf "  %s6)%s  Atur batas multi-login\n" "$CY" "$C0"
printf "  %s7)%s  Status layanan\n" "$CY" "$C0"
printf "  %s8)%s  Pasang bot Telegram\n" "$CY" "$C0"
printf "  %s9)%s  Keluar\n" "$CY" "$C0"
printf " %s10)%s V2Ray / VMess / WireGuard\n" "$CY" "$C0"
printf " %s11)%s Pointing Domain\n" "$CY" "$C0"
printf " %s12)%s Auto-Menu saat Login\n" "$CY" "$C0"
printf " %s13)%s Total Bandwidth Server\n" "$CY" "$C0"
printf "%s%s%s\n" "$CB" "$GD" "$C0"
printf "%sCatatan: username huruf besar/kecil dibedakan saat login SSH.%s\n" "$CC" "$C0"
if ! read -r -p "$(printf "%sPilih [1-13]: %s" "$CC" "$C0")" PILIH; then
  printf "\n"
  exit 0
fi
PILIH=${PILIH//$CRC/}
printf "\n"
case "$PILIH" in
1)
printf "%s── Buat Akun SSH Baru ──%s\n" "$CG" "$C0"
read -r -p "$(printf "%sUsername baru: %s" "$CC" "$C0")" U
U=${U//$CRC/}
if [ -z "$U" ]; then gagal "Username tidak boleh kosong."; continue; fi
if ! printf "%s" "$U" | grep -Eq "^[A-Za-z][A-Za-z0-9_-]{0,31}$"; then gagal "Username tidak valid: $U (awali huruf, hanya huruf/angka/_/-, maks 32 karakter)."; continue; fi
if id "$U" >/dev/null 2>&1; then gagal "User sudah ada: $U."; continue; fi
read -r -s -p "$(printf "%sPassword: %s" "$CC" "$C0")" P
P=${P//$CRC/}
printf "\n"
if [ -z "$P" ]; then gagal "Password tidak boleh kosong."; continue; fi
read -r -p "$(printf "%sMasa aktif (hari): %s" "$CC" "$C0")" D
D=${D//$CRC/}
if ! printf "%s" "$D" | grep -Eq "^[0-9]+$" || [ "$D" -lt 1 ]; then gagal "Masa aktif harus angka 1 atau lebih (contoh: 30)."; continue; fi
read -r -p "$(printf "%sLimit Download (Mbps, 0 = tanpa limit): %s" "$CC" "$C0")" DN
DN=${DN//$CRC/}
if ! printf "%s" "$DN" | grep -Eq "^[0-9]+$"; then gagal "Limit Download harus angka 0 atau lebih (contoh: 10)."; continue; fi
read -r -p "$(printf "%sLimit Upload (Mbps, 0 = tanpa limit): %s" "$CC" "$C0")" UP
UP=${UP//$CRC/}
if ! printf "%s" "$UP" | grep -Eq "^[0-9]+$"; then gagal "Limit Upload harus angka 0 atau lebih (contoh: 5)."; continue; fi
HASIL=$("$BASE/lib/user-add.sh" "$U" "$P" "$D" 2>&1)
KODE=$?
if [ "$KODE" -ne 0 ]; then
printf "%sGAGAL: Akun tidak dibuat.%s\n" "$CR" "$C0"
printf "%s\n" "$HASIL"
read -r -p "$TEKAN"
continue
fi
printf "%s%s%s\n" "$CG" "$HASIL" "$C0"
if [ "$DN" -gt 0 ]; then BW_DOWN_T="${DN} Mbps"; else BW_DOWN_T="Tanpa limit"; fi
if [ "$UP" -gt 0 ]; then BW_UP_T="${UP} Mbps"; else BW_UP_T="Tanpa limit"; fi
if [ "$DN" -gt 0 ] || [ "$UP" -gt 0 ]; then
BW_HASIL=$("$BASE/lib/bw-set.sh" "$U" "$DN" "$UP" 2>&1)
BW_KODE=$?
if [ "$BW_KODE" -eq 0 ]; then
printf "%s%s%s\n" "$CG" "$BW_HASIL" "$C0"
else
printf "%sPERINGATAN: Akun berhasil dibuat, tetapi limit bandwidth TIDAK terpasang (bw-set gagal, kode %s).%s\n" "$CR" "$BW_KODE" "$C0"
printf "%s\n" "$BW_HASIL"
fi
fi
EXP_T=$(grep "^$U:" "$BASE/users.db" 2>/dev/null | cut -d: -f2)
ST_KODE=$(passwd -S "$U" 2>/dev/null | cut -d" " -f2)
if [ "$ST_KODE" = "P" ]; then ST_T="Aktif"; elif [ "$ST_KODE" = "L" ]; then ST_T="Terkunci"; else ST_T="$ST_KODE"; fi
SHELL_T=$(getent passwd "$U" | cut -d: -f7)
printf "%s╔%s╗%s\n" "$CG" "$GB" "$C0"
printf "%s║  %s%-38s%s║%s\n" "$CG" "$C1" "AKUN SSH BERHASIL DIBUAT" "$C0" "$C0"
printf "%s║%s║%s\n" "$CG" "$GD" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Username" "$U" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Password" "$P" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Berlaku sampai" "$EXP_T" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Bandwidth Download" "$BW_DOWN_T" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Bandwidth Upload" "$BW_UP_T" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Status" "$ST_T" "$C0"
printf "%s║  %-18s: %-17s ║%s\n" "$CG" "Shell" "$SHELL_T" "$C0"
printf "%s╚%s╝%s\n" "$CG" "$GB" "$C0"
printf "%sLogin SSH memakai username persis seperti di atas (huruf besar/kecil dibedakan).%s\n" "$CY" "$C0"
read -r -p "$TEKAN"
;;
2)
printf "%s── Hapus Akun SSH ──%s\n" "$CR" "$C0"
read -r -p "$(printf "%sUsername yang dihapus: %s" "$CC" "$C0")" U
U=${U//$CRC/}
if [ -z "$U" ]; then gagal "Username tidak boleh kosong."; continue; fi
if ! id "$U" >/dev/null 2>&1; then gagal "User tidak ditemukan: $U."; continue; fi
read -r -p "$(printf "%sYakin hapus akun %s beserta home-nya? (Y/N): %s" "$CC" "$U" "$C0")" Y
Y=${Y//$CRC/}
if [ "$Y" != "y" ] && [ "$Y" != "Y" ]; then printf "%sPenghapusan dibatalkan.%s\n" "$CY" "$C0"; read -r -p "$TEKAN"; continue; fi
"$BASE/lib/user-del.sh" "$U"
read -r -p "$TEKAN"
;;
3)
"$BASE/lib/user-list.sh"
if [ ! -s "$BASE/users.db" ]; then printf "%sBelum ada akun di users.db.%s\n" "$CY" "$C0"; fi
read -r -p "$TEKAN"
;;
4)
read -r -p "$(printf "%sUsername: %s" "$CC" "$C0")" U
U=${U//$CRC/}
read -r -p "$(printf "%sLimit down (Mbps): %s" "$CC" "$C0")" DN
DN=${DN//$CRC/}
read -r -p "$(printf "%sLimit up (Mbps): %s" "$CC" "$C0")" UP
UP=${UP//$CRC/}
if [ -z "$U" ] || ! printf "%s" "$DN" | grep -Eq "^[0-9]+$" || ! printf "%s" "$UP" | grep -Eq "^[0-9]+$"; then gagal "Isi username dan limit down/up dengan angka (contoh: 10)."; continue; fi
if "$BASE/lib/bw-set.sh" "$U" "$DN" "$UP"; then printf "%sLimit bandwidth %s: down %s Mbps, up %s Mbps.%s\n" "$CG" "$U" "$DN" "$UP" "$C0"; else printf "%sGAGAL: Limit bandwidth %s tidak diterapkan.%s\n" "$CR" "$U" "$C0"; fi
read -r -p "$TEKAN"
;;
5)
printf "%s── Pemakaian Bandwidth ──%s\n" "$CC" "$C0"
format_byte() {
local B=$1
if [ "$B" -lt 1024 ]; then
printf "%s B" "$B"
else
printf "%sB" "$(numfmt --to=iec --format="%.1f" "$B" 2>/dev/null)"
fi
}
printf "%-16s %-14s %-14s\n" "USERNAME" "LIMIT" "TERPAKAI"
TOTAL=0
while IFS=: read -r U EXP CREATED; do
[ -z "$U" ] && continue
BWL=$(grep "^$U:" "$BASE/bw.db" 2>/dev/null | tail -1)
if [ -n "$BWL" ]; then
BWD=$(printf "%s" "$BWL" | cut -d: -f2)
BWU=$(printf "%s" "$BWL" | cut -d: -f3)
UIDN=$(id -u "$U" 2>/dev/null)
USED=0
if [ -n "$UIDN" ]; then
USED=$(iptables -t mangle -L OUTPUT -v -n -x 2>/dev/null | grep "owner UID match $UIDN" | awk "{print \$2}" | head -1)
[ -z "$USED" ] && USED=0
fi
TOTAL=$((TOTAL + USED))
if [ "$BWD" = "0" ] && [ "$BWU" = "0" ]; then
LIM="Tanpa limit"
else
LIM="${BWD}/${BWU} Mbps"
fi
printf "%-16s %-14s %-14s\n" "$U" "$LIM" "$(format_byte "$USED")"
else
printf "%-16s %-14s %-14s\n" "$U" "-" "-"
fi
done < "$BASE/users.db"
printf "%s%s\n" "$CB" "$GD" "$C0"
printf "Total pemakaian semua user: %s\n" "$(format_byte "$TOTAL")"
RX=$(awk "/eth0:/ {print \$2}" /proc/net/dev 2>/dev/null)
TX=$(awk "/eth0:/ {print \$10}" /proc/net/dev 2>/dev/null)
ETOTAL=$((RX + TX))
printf "Total traffic eth0: %s (RX %s, TX %s)\n" "$(format_byte "$ETOTAL")" "$(format_byte "$RX")" "$(format_byte "$TX")"
printf "%sCatatan: counter ter-reset saat reboot atau saat aturan iptables di-flush.%s\n" "$CY" "$C0"
read -r -p "$TEKAN"
;;
6)
read -r -p "$(printf "%sBatas multi-login baru: %s" "$CC" "$C0")" N
N=${N//$CRC/}
if printf "%s" "$N" | grep -Eq "^[0-9]+$"; then
if grep -q "^max_login=" "$BASE/config" 2>/dev/null; then
sed -i "s/^max_login=.*/max_login=$N/" "$BASE/config"
else
printf "max_login=%s\n" "$N" >> "$BASE/config"
fi
printf "%sBatas multi-login diubah menjadi %s.%s\n" "$CG" "$N" "$C0"
else
printf "%sGAGAL: Nilai tidak valid: %s (isi angka, contoh: 2).%s\n" "$CR" "$N" "$C0"
fi
read -r -p "$TEKAN"
;;
7)
printf "%s── Status Layanan ──%s\n" "$CC" "$C0"
layanan() {
local NAMA="$1"
local UNIT="$2"
local PORT="$3"
local ST="MATI"
local W="$CR"
local IKON="✗"
if [ -z "$UNIT" ]; then
if ss -tln 2>/dev/null | grep -q ":$PORT "; then
ST="AKTIF"
W="$CG"
IKON="✓"
fi
elif systemctl is-active --quiet "$UNIT" 2>/dev/null; then
ST="AKTIF"
W="$CG"
IKON="✓"
fi
local NT="$NAMA$(printf ".%.0s" $(seq 1 $((18 - ${#NAMA}))))"
if [ -n "$PORT" ]; then
printf "%s %s%s %s%s (port %s)\n" "$NT" "$W" "$IKON" "$ST" "$C0" "$PORT"
else
printf "%s %s%s %s%s (tanpa port)\n" "$NT" "$W" "$IKON" "$ST" "$C0"
fi
}
layanan "SSH" "ssh" "22"
layanan "Dropbear" "dropbear" "109"
layanan "Stunnel" "stunnel4" "443"
layanan "WS Proxy" "" "8080"
layanan "Squid" "squid" "3128"
layanan "Nginx" "nginx" "80"
layanan "OpenVPN" "openvpn-server@server" "1194"
layanan "Bot Telegram" "ssh-bot" ""
layanan "ttyd" "ttyd" "7681"
read -r -p "$TEKAN"
;;
8)
printf "%s── Bot Telegram ──%s\n" "$CC" "$C0"
read -r -p "$(printf "%sBOT_TOKEN: %s" "$CC" "$C0")" BOT_TOKEN
BOT_TOKEN=${BOT_TOKEN//$CRC/}
read -r -p "$(printf "%sOWNER_ID: %s" "$CC" "$C0")" OWNER_ID
OWNER_ID=${OWNER_ID//$CRC/}
if [ -z "$BOT_TOKEN" ] || [ -z "$OWNER_ID" ]; then gagal "BOT_TOKEN dan OWNER_ID wajib diisi."; continue; fi
mkdir -p /root/ssh-bot
cat > /root/ssh-bot/.env <<ENVEOF
BOT_TOKEN=$BOT_TOKEN
OWNER_ID=$OWNER_ID
ENVEOF
systemctl enable --now ssh-bot 2>&1 | tail -5
systemctl status ssh-bot --no-pager 2>&1 | head -10
read -r -p "$TEKAN"
;;
9)
printf "%sKeluar dari SSH MANAGER.%s\n" "$CG" "$C0"
exit 0
;;
10)
if [ -f "$BASE/lib/vpn-menu.sh" ]; then
bash "$BASE/lib/vpn-menu.sh"
else
printf "%sMenu V2Ray / WireGuard belum tersedia.%s\n" "$CY" "$C0"
read -r -p "$TEKAN"
fi
;;
11)
printf "%s── Pointing Domain ──%s\n" "$CC" "$C0"
bash "$BASE/lib/domain-set.sh"
read -r -p "$TEKAN"
;;
12)
menu_autostart
;;
13)
menu_total_bw
;;
*)
printf "%sGAGAL: Pilihan tidak valid: %s (pilih angka 1-13).%s\n" "$CR" "$PILIH" "$C0"
read -r -p "$TEKAN"
;;
esac
done
