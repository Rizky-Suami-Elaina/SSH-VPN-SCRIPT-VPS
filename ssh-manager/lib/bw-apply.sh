#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/bw.db
if [ ! -s "$DB" ]; then
  echo "bw.db kosong, tidak ada aturan bandwidth"
  exit 0
fi
while IFS=: read -r U DOWN UP MARK; do
  [ -z "$U" ] && continue
  id "$U" >/dev/null 2>&1 || continue
  "$BASE/lib/bw-set.sh" "$U" "$DOWN" "$UP"
done < "$DB"
exit 0
