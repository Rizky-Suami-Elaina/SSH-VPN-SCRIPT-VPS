#!/bin/bash
set -e
if [ "$(id -u)" != "0" ]; then
echo "Jalankan sebagai root."
exit 1
fi
echo "SSH VPN SCRIPT VPS - Installer Ubuntu 24.04"
read -p "Masukkan domain VPS Anda (contoh: domain-anda.com): " DOMAIN
DOMAIN=$(echo "$DOMAIN" | tr -d "[:space:]")
if [ -z "$DOMAIN" ]; then
echo "Domain tidak boleh kosong."
exit 1
fi
if ! echo "$DOMAIN" | grep -Eq "^[A-Za-z0-9.-]+[.][A-Za-z]{2,}$"; then
echo "Format domain tidak valid."
exit 1
fi
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y openssh-server dropbear squid openvpn stunnel4 nginx wireguard-tools qrencode certbot jq uuid-runtime sshpass curl git nodejs npm python3 iptables iproute2 net-tools speedtest-cli cron
bash <(curl -L https://raw.githubusercontent.com/v2fly/fhs-install-v2ray/master/install-release.sh)
if [ ! -d /root/ssh-manager-src ]; then
git clone https://github.com/RizkyXLoli/SSH-VPN-SCRIPT-VPS.git /root/ssh-manager-src
fi
cp -r /root/ssh-manager-src/ssh-manager /root/ssh-manager
cp -r /root/ssh-manager-src/ssh-bot /root/ssh-bot
cp /root/ssh-manager-src/ws-ssh-proxy.py /root/ws-ssh-proxy.py
chmod +x /root/ssh-manager/menu.sh /root/ssh-manager/lib/*.sh
mkdir -p /root/ssh-manager/state
touch /root/ssh-manager/users.db /root/ssh-manager/bw.db /root/ssh-manager/bw-auto.db /root/ssh-manager/v2ray.db /root/ssh-manager/wg.db
echo "DOMAIN=$DOMAIN" > /root/ssh-manager/config
echo "max_login=2" >> /root/ssh-manager/config
echo "AUTOSTART=1" >> /root/ssh-manager/config
mkdir -p /etc/wireguard
chmod 700 /etc/wireguard
if [ ! -f /etc/wireguard/server_private.key ]; then
wg genkey | tee /etc/wireguard/server_private.key | wg pubkey > /etc/wireguard/server_public.key
chmod 600 /etc/wireguard/server_private.key
fi
WGPRIV=$(cat /etc/wireguard/server_private.key)
echo "[Interface]" > /etc/wireguard/wg0.conf
echo "Address = 10.7.0.1/24" >> /etc/wireguard/wg0.conf
echo "ListenPort = 51820" >> /etc/wireguard/wg0.conf
echo "PrivateKey = $WGPRIV" >> /etc/wireguard/wg0.conf
sysctl -w net.ipv4.ip_forward=1
grep -q "net.ipv4.ip_forward=1" /etc/sysctl.conf || echo "net.ipv4.ip_forward=1" >> /etc/sysctl.conf
iptables -t nat -A POSTROUTING -s 10.7.0.0/24 -o eth0 -j MASQUERADE
systemctl enable wg-quick@wg0
systemctl start wg-quick@wg0
mkdir -p /usr/local/etc/v2ray
cat > /usr/local/etc/v2ray/config.json <<EOF
{
"inbounds": [
{"port": 10001, "listen": "127.0.0.1", "protocol": "vmess", "settings": {"clients": []}, "streamSettings": {"network": "ws", "wsSettings": {"path": "/vmess"}}},
{"port": 10002, "listen": "127.0.0.1", "protocol": "vless", "settings": {"clients": [], "decryption": "none"}, "streamSettings": {"network": "ws", "wsSettings": {"path": "/vless"}}}
],
"outbounds": [{"protocol": "freedom"}]
}
EOF
v2ray test -config /usr/local/etc/v2ray/config.json
systemctl enable v2ray
systemctl start v2ray
cat > /etc/nginx/sites-available/v2ray <<NGINX_EOF
server {
listen 8443 ssl;
server_name DOMAIN_PLACEHOLDER;
ssl_certificate /etc/letsencrypt/live/DOMAIN_PLACEHOLDER/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/DOMAIN_PLACEHOLDER/privkey.pem;
location /vmess {
proxy_pass http://127.0.0.1:10001;
proxy_http_version 1.1;
proxy_set_header Upgrade \$http_upgrade;
proxy_set_header Connection "upgrade";
proxy_set_header Host \$host;
}
location /vless {
proxy_pass http://127.0.0.1:10002;
proxy_http_version 1.1;
proxy_set_header Upgrade \$http_upgrade;
proxy_set_header Connection "upgrade";
proxy_set_header Host \$host;
}
}
NGINX_EOF
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" /etc/nginx/sites-available/v2ray
ln -sf /etc/nginx/sites-available/v2ray /etc/nginx/sites-enabled/v2ray
nginx -t
systemctl reload nginx
cat > /etc/systemd/system/ws-ssh-proxy.service <<SVC_EOF
[Unit]
Description=WS SSH Proxy
After=network.target
[Service]
ExecStart=/usr/bin/python3 /root/ws-ssh-proxy.py
Restart=always
User=root
[Install]
WantedBy=multi-user.target
SVC_EOF
systemctl daemon-reload
systemctl enable ws-ssh-proxy
systemctl start ws-ssh-proxy
cd /root/ssh-bot && npm install
cp /root/ssh-bot/ssh-bot.service /etc/systemd/system/ssh-bot.service
systemctl daemon-reload
systemctl enable ssh-bot
echo "Isi token bot di /root/ssh-bot/.env lalu jalankan: systemctl start ssh-bot"
(crontab -l 2>/dev/null; echo "* * * * * /root/ssh-manager/lib/monitor.sh") | crontab -
(crontab -l 2>/dev/null; echo "0 0 * * * /root/ssh-manager/lib/monitor.sh") | crontab -
(crontab -l 2>/dev/null; echo "30 0 * * * /root/ssh-manager/lib/vpn-expire.sh") | crontab -
mkdir -p /var/www/html
certbot certonly --webroot -w /var/www/html -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email || echo "Certbot gagal. Pastikan DNS domain mengarah ke IP VPS ini, lalu jalankan menu opsi 11 Pointing Domain."
echo "Instalasi selesai."
if ! grep -q "SSH_MENU_STARTED" /root/.bashrc 2>/dev/null; then
cat >> /root/.bashrc <<'HOOK'
if [[ $- == *i* && $EUID -eq 0 && -z "$SSH_MENU_STARTED" ]]; then
export SSH_MENU_STARTED=1
A=$(grep -E "^AUTOSTART=" /root/ssh-manager/config 2>/dev/null | cut -d= -f2)
if [ -x /root/ssh-manager/menu.sh ] && [ "$A" != "0" ]; then /root/ssh-manager/menu.sh; fi
fi
HOOK
fi
echo "Domain: $DOMAIN"
echo "Jalankan menu: bash /root/ssh-manager/menu.sh"
echo "Lengkapi bot Telegram dengan mengisi token di /root/ssh-bot/.env"
