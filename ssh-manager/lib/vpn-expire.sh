#!/bin/bash
BASE=/root/ssh-manager
TODAY=$(date +%Y-%m-%d)
EXPIRED=""
[ -f "$BASE/v2ray.db" ] && while IFS=: read -r U UUID EXP CREATED; do
  [ -z "$U" ] && continue
  [ -n "$EXP" ] && [ "$EXP" \< "$TODAY" ] && EXPIRED="$EXPIRED $U"
done < "$BASE/v2ray.db"
for U in $EXPIRED; do bash "$BASE/lib/v2ray-del.sh" "$U" >/dev/null 2>&1; done
EXPIRED=""
[ -f "$BASE/wg.db" ] && while IFS=: read -r U PRIV PUB IP EXP CREATED; do
  [ -z "$U" ] && continue
  [ -n "$EXP" ] && [ "$EXP" \< "$TODAY" ] && EXPIRED="$EXPIRED $U"
done < "$BASE/wg.db"
for U in $EXPIRED; do bash "$BASE/lib/wg-del.sh" "$U" >/dev/null 2>&1; done
