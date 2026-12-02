#!/bin/bash
BASE=/root/ssh-manager
CFG=/usr/local/etc/v2ray/config.json
DB=$BASE/v2ray.db
U=$1
[ -z "$U" ] && printf "GAGAL: Username kosong.\n" && exit 1
LINE=$(grep "^$U:" "$DB" 2>/dev/null | tail -1)
[ -z "$LINE" ] && printf "GAGAL: Username tidak ditemukan: %s\n" "$U" && exit 1
UUID=$(printf "%s" "$LINE" | cut -d: -f2)
jq --arg id "$UUID" -f "$BASE/lib/v2ray-del.jq" "$CFG" > /tmp/v2ray-cfg.json || { printf "GAGAL: jq gagal.\n"; exit 1; }
mv /tmp/v2ray-cfg.json "$CFG"
/usr/local/bin/v2ray test -config "$CFG" >/dev/null 2>&1 || { printf "GAGAL: Config V2Ray tidak valid.\n"; exit 1; }
systemctl restart v2ray
grep -v "^$U:" "$DB" > /tmp/v2ray-db.tmp; mv /tmp/v2ray-db.tmp "$DB"
printf "Akun V2Ray dihapus: %s\n" "$U"
