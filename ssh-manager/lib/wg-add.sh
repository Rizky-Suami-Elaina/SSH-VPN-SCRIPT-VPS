#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/wg.db
WGCONF=/etc/wireguard/wg0.conf
DOMAIN=""
[ -f "$BASE/config" ] && . "$BASE/config"
DOM=${DOMAIN:-domain-anda.com}
U=$1
HARI=${2:-30}
[ -z "$U" ] && printf "GAGAL: Username kosong.\n" && exit 1
grep -q "^$U:" "$DB" 2>/dev/null && printf "GAGAL: Username sudah ada: %s\n" "$U" && exit 1
PRIV=$(wg genkey)
PUB=$(printf "%s" "$PRIV" | wg pubkey)
IPN=2
while grep -q ":10.7.0.$IPN:" "$DB" 2>/dev/null; do IPN=$((IPN + 1)); done
[ "$IPN" -gt 254 ] && printf "GAGAL: Tidak ada IP bebas.\n" && exit 1
IP="10.7.0.$IPN"
EXP=$(date -d "+$HARI days" +%Y-%m-%d)
CREATED=$(date +%Y-%m-%d)
SRVPUB=$(cat /etc/wireguard/server_public.key)
wg set wg0 peer "$PUB" allowed-ips "$IP/32"
printf "%s\n" "[Peer]" "PublicKey = $PUB" "AllowedIPs = $IP/32" >> "$WGCONF"
printf "%s:%s:%s:%s:%s:%s\n" "$U" "$PRIV" "$PUB" "$IP" "$EXP" "$CREATED" >> "$DB"
printf "%s\n" "[Interface]" "PrivateKey = $PRIV" "Address = $IP/32" "DNS = 1.1.1.1" "" "[Peer]" "PublicKey = $SRVPUB" "Endpoint = $DOM:51820" "AllowedIPs = 0.0.0.0/0" "PersistentKeepalive = 25" > /tmp/wg-client.conf
printf "Peer WireGuard dibuat: %s\n" "$U"
printf "IP: %s\n" "$IP"
printf "Berlaku sampai: %s\n" "$EXP"
printf "--- Config ---\n"
cat /tmp/wg-client.conf
printf "--- QR Code ---\n"
qrencode -t ANSIUTF8 < /tmp/wg-client.conf
