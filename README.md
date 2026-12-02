# SSH VPN SCRIPT VPS

Script SSH Manager untuk VPS Ubuntu 24.04. Kelola akun SSH, limit bandwidth, Dropbear, Squid, OpenVPN, WebSocket proxy + stunnel TLS, V2Ray VMess/VLESS, WireGuard, dan bot Telegram dari satu menu.

## Fitur

- Akun SSH: buat, hapus, daftar akun, masa aktif, dan batas multi-login.
- Limit bandwidth per akun (download/upload Mbps) memakai tc + iptables.
- Pemakaian bandwidth per akun dan total traffic eth0.
- Dropbear, Squid, OpenVPN.
- WebSocket proxy + stunnel TLS (port 443).
- V2Ray VMess dan VLESS lewat WebSocket + TLS (port 8443).
- WireGuard (UDP 51820) dengan QR code.
- Pointing Domain: ganti domain, cek DNS, terbitkan sertifikat Let’s Encrypt.
- Bot Telegram untuk membuat akun dari Telegram.
- Status layanan dan daftar akun online.

## Persyaratan

- VPS Ubuntu 24.04 (fresh), akses root.
- Domain yang sudah mengarah (A record) ke IP VPS.
- Port yang dipakai: 22, 80, 109, 443, 1194, 3128, 8080, 8443, 51820.

## Cara Pasang (sekali jalan)

Jalankan sebagai root:

bash <(curl -sSL https://raw.githubusercontent.com/RizkyXLoli/SSH-VPN-SCRIPT-VPS/main/setup.sh)

Installer akan memasang semua dependensi, menyalin file, membuat service, dan meminta domain Anda. Jangan jalankan dua kali di server yang sama bila layanan sudah berjalan.

## Cara Pakai

Jalankan menu:

bash /root/ssh-manager/menu.sh

Menu:
1. Buat akun SSH baru
2. Hapus akun SSH
3. Lihat daftar akun
4. Atur limit bandwidth
5. Lihat pemakaian bandwidth
6. Atur batas multi-login
7. Status layanan
8. Pasang bot Telegram
9. Keluar
10. V2Ray / VMess / WireGuard
11. Pointing Domain

## Layanan dan Port

- SSH: 22
- Dropbear: 109
- Stunnel: 443
- WS Proxy: 8080
- Squid: 3128
- Nginx: 80
- OpenVPN: 1194
- V2Ray: 8443 (VMess /vmess, VLESS /vless)
- WireGuard: 51820 UDP
- ttyd: 7681

## Bot Telegram

Isi token bot di /root/ssh-bot/.env lalu jalankan service ssh-bot. Perintah /create <username> <password> <hari> [down] [up].

## Catatan

- File config, database, dan token TIDAK ikut di-push (lihat .gitignore).
- Ganti domain lewat menu opsi 11. Sertifikat Let’s Encrypt diterbitkan otomatis bila DNS sudah mengarah ke IP VPS.
- Counter pemakaian bandwidth ter-reset saat reboot atau saat aturan iptables di-flush.
