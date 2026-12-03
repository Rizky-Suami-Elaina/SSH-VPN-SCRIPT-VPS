# SSH VPN SCRIPT VPS

Script SSH-VPN untuk VPS Ubuntu 24.04. Kelola akun SSH, limit bandwidth, Dropbear, Squid, OpenVPN, WebSocket proxy + stunnel TLS, V2Ray VMess/VLESS, WireGuard, pembagian bandwidth otomatis, dan bot Telegram dari satu menu.

## Fitur

- Akun SSH: buat, hapus, daftar akun, masa aktif, dan batas multi-login.
- Perbaikan opsi 6: mengatur batas multi-login kini hanya mengubah baris max_login di config, tanpa menghapus pengaturan lain (domain, autostart, total bandwidth).
- Limit bandwidth per akun (download/upload Mbps) memakai tc + iptables.
- Pembagian bandwidth otomatis: total bandwidth server (TOTAL_BW_Mbps) dibagi rata ke akun tanpa limit manual, minimal 1 Mbps; akun dengan limit manual tetap memakai limitnya. Total bisa diukur otomatis dengan speedtest-cli atau diisi manual lewat menu 13.
- Pemakaian bandwidth per akun dan total traffic eth0.
- Dropbear, Squid, OpenVPN. Limit bandwidth kini juga berlaku untuk sesi Dropbear (port 109) lewat penandaan paket per pengguna.
- WebSocket proxy + stunnel TLS (port 443).
- V2Ray VMess dan VLESS lewat WebSocket + TLS (port 8443).
- WireGuard (UDP 51820) dengan QR code.
- Pointing Domain: ganti domain, cek DNS, terbitkan sertifikat Let’s Encrypt.
- Bot Telegram bermenu tombol untuk mengelola akun dari Telegram.
- Status layanan dan daftar akun online.
- Auto-menu saat login (menu 12): menu SSH Manager tampil otomatis setiap login SSH bila diaktifkan.

## Persyaratan
- Jangan pakai NAT vps
- VPS Ubuntu 24.04 (fresh), akses root.
- Domain yang sudah mengarah (A record) ke IP VPS.
- Port yang dipakai: 22, 80, 109, 443, 1194, 3128, 8080, 8443, 51820.

## Cara Pasang

Jalankan sebagai root:

bash <(curl -sSL https://raw.githubusercontent.com/RizkyXLoli/SSH-VPN-SCRIPT-VPS/main/setup.sh)



## Cara Pakai
Tapi SSH-VPN akan tetap berjalan walau logout VPS 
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
12. Auto-Menu saat Login
13. Total Bandwidth Server

## Layanan dan Port
 "PORT YANG WAJIB TERBUKA DI VPS MU"
- SSH: 22
- Dropbear: 109
- Stunnel: 443
- WS Proxy: 8080
- Squid: 3128
- Nginx: 80
- OpenVPN: 1194
- V2Ray: 8443 (VMess /vmess, VLESS /vless)
- WireGuard: 51820 UDP

## Bot Telegram

Isi token bot di /root/ssh-bot/.env lalu jalankan service ssh-bot. Kirim /start atau /menu di Telegram untuk membuka menu tombol: Buat Akun, Daftar Akun, Hapus Akun, Bandwidth, Lihat Bandwidth, Multi-Login, V2Ray / WG, Pointing Domain, Auto-Menu, Total Bandwidth, Bot Telegram, dan Status. Tes bot (mock) ada di ssh-bot/test-bot.mock.js.

## Catatan

- File config, database, dan token TIDAK ikut di-push (lihat .gitignore).
- Ganti domain lewat menu opsi 11. Sertifikat Let’s Encrypt diterbitkan otomatis bila DNS sudah mengarah ke IP VPS.
- Counter pemakaian bandwidth ter-reset saat reboot atau saat aturan iptables di-flush.
- Total bandwidth (TOTAL_BW_Mbps) tersimpan di config; ukur otomatis dengan speedtest-cli lewat menu 13 atau isi manual bila speedtest gagal.
