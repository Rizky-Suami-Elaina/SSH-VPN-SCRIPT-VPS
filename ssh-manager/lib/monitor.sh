#!/bin/bash
BASE=/root/ssh-manager
LOG=/var/log/ssh-monitor.log
MAX=2
[ -f "$BASE/config" ] && . "$BASE/config"
[ -n "$max_login" ] && MAX=$max_login
TODAY=$(date +%F)
mkdir -p "$BASE/state"
touch "$LOG"
ps -eo user,comm | grep sshd >/dev/null 2>&1
while IFS=: read -r U EXP CREATED; do
  [ -z "$U" ] && continue
  [ "$U" = "root" ] && continue
  id "$U" >/dev/null 2>&1 || continue
  UIDN=$(id -u "$U")
  [ "$UIDN" -lt 1000 ] && continue
  if [ -n "$EXP" ]; then
    if [ "$(date -d "$EXP" +%s 2>/dev/null)" -lt "$(date +%s)" ] 2>/dev/null; then
      if [ "$(passwd -S "$U" 2>/dev/null | awk '{print $2}')" != "L" ]; then
        passwd -l "$U" >/dev/null 2>&1
        echo "$(date '+%F %T') EXPIRED $U kadaluarsa $EXP, akun dikunci" >> "$LOG"
      fi
      continue
    fi
  fi
  NWHO=$(who | awk -v u="$U" '$1==u' | wc -l)
  NPS=$(ps -eo user,comm | grep -E "^$U[[:space:]]+sshd" | wc -l)
  N=$NWHO
  [ "$NPS" -gt "$N" ] && N=$NPS
  if [ "$N" -gt "$MAX" ]; then
    EXCESS=$((N - MAX))
    PIDS=$(ps -eo pid,user,etimes,comm | awk -v u="$U" '$2==u && $4=="sshd" {print $3, $1}' | sort -n | head -n "$EXCESS" | awk '{print $2}')
    for PID in $PIDS; do
      kill "$PID" 2>/dev/null
      echo "$(date '+%F %T') BLOKIR $U sesi berlebih, PID $PID dimatikan (sesi $N > batas $MAX)" >> "$LOG"
    done
    VF="$BASE/state/viol-$U-$TODAY"
    C=0
    [ -f "$VF" ] && C=$(cat "$VF")
    C=$((C + 1))
    echo "$C" > "$VF"
    if [ "$C" -ge 3 ]; then
      passwd -l "$U" >/dev/null 2>&1
      echo "$(date '+%F %T') KUNCI $U pelanggaran ke-$C hari ini, akun dikunci" >> "$LOG"
    fi
  fi
done < "$BASE/users.db"
exit 0
