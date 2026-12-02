#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/v2ray.db
printf "%-16s %-36s %-12s %-12s\n" "USERNAME" "UUID" "EXPIRED" "DIBUAT"
[ ! -s "$DB" ] && printf "(belum ada akun V2Ray)\n" && exit 0
while IFS=: read -r U UUID EXP CREATED; do
  [ -z "$U" ] && continue
  printf "%-16s %-36s %-12s %-12s\n" "$U" "$UUID" "$EXP" "$CREATED"
done < "$DB"
