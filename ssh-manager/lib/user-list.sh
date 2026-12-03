#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/users.db
BWDB=$BASE/bw.db
printf "%-16s %-12s %-12s %-12s %-16s %s\n" "USERNAME" "EXPIRY" "STATUS" "ONLINE" "BANDWIDTH" "UID"
if [ ! -s "$DB" ]; then
printf "Belum ada akun di users.db\n"
exit 0
fi
while IFS=: read -r U EXP CREATED; do
[ -z "$U" ] && continue
if id "$U" >/dev/null 2>&1; then
UIDN=$(id -u "$U")
ST=$(passwd -S "$U" 2>/dev/null | cut -d" " -f2)
if [ "$ST" = "L" ]; then S="TERKUNCI"; else S="AKTIF"; fi
if [ -n "$EXP" ] && [ "$(date -d "$EXP" +%s 2>/dev/null)" -lt "$(date +%s)" ]; then S="EXPIRED"; fi
else
UIDN="-"
S="TIDAK-ADA"
fi
N=$(who | cut -d" " -f1 | grep -cx "$U")
if [ "$N" -gt 0 ]; then
ONLINE="ONLINE ($N)"
else
M=$(ps -u "$U" -o comm= 2>/dev/null | grep -cx "sshd")
if [ "$M" -gt 0 ]; then
ONLINE="ONLINE ($M)"
else
ONLINE="OFFLINE"
fi
fi
BWL=$(grep "^$U:" "$BWDB" 2>/dev/null | tail -1)
if [ -n "$BWL" ]; then
BWD=$(printf "%s" "$BWL" | cut -d: -f2)
BWU=$(printf "%s" "$BWL" | cut -d: -f3)
if [ "$BWD" = "0" ] && [ "$BWU" = "0" ]; then BW="Tanpa limit"; else BW="${BWD}/${BWU} Mbps"
    AUTO_SHARE=$(grep "^$U:" "$BASE/bw-auto.db" 2>/dev/null | cut -d: -f2)
    [ -n "$AUTO_SHARE" ] && BW="${BWD}/${BWU} Mbps (otomatis: ${AUTO_SHARE} Mbps)"; fi
else
BW="-"
fi
printf "%-16s %-12s %-12s %-12s %-16s %s\n" "$U" "$EXP" "$S" "$ONLINE" "$BW" "$UIDN"
done < "$DB"
exit 0
