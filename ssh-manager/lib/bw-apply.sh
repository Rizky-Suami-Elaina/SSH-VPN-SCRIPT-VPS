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
  if grep -q "^$U:" "$BASE/bw-auto.db" 2>/dev/null; then
    "$BASE/lib/bw-set.sh" "$U" "$DOWN" "$UP" auto
  else
    "$BASE/lib/bw-set.sh" "$U" "$DOWN" "$UP"
  fi
done < "$DB"
"$BASE/lib/bw-ssh-mark.sh" >/dev/null 2>&1 || true
exit 0
