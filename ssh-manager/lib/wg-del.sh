#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/wg.db
WGCONF=/etc/wireguard/wg0.conf
U=$1
[ -z "$U" ] && printf "GAGAL: Username kosong.\n" && exit 1
LINE=$(grep "^$U:" "$DB" 2>/dev/null | tail -1)
[ -z "$LINE" ] && printf "GAGAL: Username tidak ditemukan: %s\n" "$U" && exit 1
PUB=$(printf "%s" "$LINE" | cut -d: -f3)
IP=$(printf "%s" "$LINE" | cut -d: -f4)
wg set wg0 peer "$PUB" remove 2>/dev/null
PLINE=$(grep -n "AllowedIPs = $IP/32" "$WGCONF" | cut -d: -f1 | head -1)
[ -n "$PLINE" ] && sed -i "$((PLINE-2)),${PLINE}d" "$WGCONF"
grep -v "^$U:" "$DB" > /tmp/wg-db.tmp; mv /tmp/wg-db.tmp "$DB"
printf "Peer WireGuard dihapus: %s\n" "$U"
