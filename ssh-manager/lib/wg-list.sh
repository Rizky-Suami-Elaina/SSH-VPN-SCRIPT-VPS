#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/wg.db
printf "%-16s %-16s %-12s %-12s\n" "USERNAME" "IP" "EXPIRED" "DIBUAT"
[ ! -s "$DB" ] && printf "(belum ada peer WireGuard)\n" && exit 0
while IFS=: read -r U PRIV PUB IP EXP CREATED; do
  [ -z "$U" ] && continue
  printf "%-16s %-16s %-12s %-12s\n" "$U" "$IP" "$EXP" "$CREATED"
done < "$DB"
