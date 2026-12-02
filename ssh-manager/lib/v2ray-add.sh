#!/bin/bash
BASE=/root/ssh-manager
CFG=/usr/local/etc/v2ray/config.json
DB=$BASE/v2ray.db
DOMAIN=""
[ -f "$BASE/config" ] && . "$BASE/config"
DOM=${DOMAIN:-domain-anda.com}
U=$1
HARI=${2:-30}
[ -z "$U" ] && printf "GAGAL: Username kosong.\n" && exit 1
grep -q "^$U:" "$DB" 2>/dev/null && printf "GAGAL: Username sudah ada: %s\n" "$U" && exit 1
UUID=$(uuidgen)
EXP=$(date -d "+$HARI days" +%Y-%m-%d)
CREATED=$(date +%Y-%m-%d)
jq --arg id "$UUID" -f "$BASE/lib/v2ray-add.jq" "$CFG" > /tmp/v2ray-cfg.json || { printf "GAGAL: jq gagal.\n"; exit 1; }
mv /tmp/v2ray-cfg.json "$CFG"
/usr/local/bin/v2ray test -config "$CFG" >/dev/null 2>&1 || { printf "GAGAL: Config V2Ray tidak valid.\n"; exit 1; }
systemctl restart v2ray
printf "%s:%s:%s:%s\n" "$U" "$UUID" "$EXP" "$CREATED" >> "$DB"
VMESS=$(sed -e "s/__USER__/$U/g" -e "s/__DOMAIN__/$DOM/g" -e "s/__UUID__/$UUID/g" "$BASE/lib/vmess-template.json" | base64 -w 0)
printf "Akun V2Ray dibuat: %s\n" "$U"
printf "UUID: %s\n" "$UUID"
printf "Berlaku sampai: %s\n" "$EXP"
printf "Domain: %s (port 8443)\n" "$DOM"
printf "VMess: vmess://%s\n" "$VMESS"
printf "VLESS: vless://%s@%s:8443?path=/vless&security=tls&encryption=none&type=ws#%s\n" "$UUID" "$DOM" "$U"
