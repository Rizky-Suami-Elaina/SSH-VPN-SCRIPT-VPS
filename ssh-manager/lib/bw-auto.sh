#!/bin/bash
DIR=/root/ssh-manager
CFG=$DIR/config
BWDB=$DIR/bw.db
AUTODB=$DIR/bw-auto.db
LIB=$DIR/lib
USERSDB=$DIR/users.db
set_total() {
  grep -v '^TOTAL_BW_Mbps=' "$CFG" > "$CFG.tmp" 2>/dev/null
  echo "TOTAL_BW_Mbps=$1" >> "$CFG.tmp"
  mv "$CFG.tmp" "$CFG"
}
if [ "$1" = "--set-total" ]; then
  case "$2" in ''|*[!0-9]*) echo "TOTAL_BW_Mbps harus angka bulat (Mbps)."; exit 1;; esac
  set_total "$2"
  echo "TOTAL_BW_Mbps diatur ke $2 Mbps."
fi
if [ "$1" = "--measure" ]; then
  OUT=$(speedtest-cli --simple 2>/dev/null)
  DL=$(echo "$OUT" | awk '/^Download:/ {print int($2)}')
  if [ -z "$DL" ] || [ "$DL" -le 0 ]; then
    echo "speedtest-cli gagal mengukur kecepatan. Isi TOTAL_BW_Mbps secara manual."
    exit 1
  fi
  set_total "$DL"
  echo "Hasil ukur speedtest-cli: Download ${DL} Mbps. TOTAL_BW_Mbps=$DL."
fi
TOTAL=$(grep -E '^TOTAL_BW_Mbps=' "$CFG" 2>/dev/null | cut -d= -f2)
case "$TOTAL" in ''|*[!0-9]*) echo "TOTAL_BW_Mbps belum diatur di $CFG. Jalankan: $0 --measure atau $0 --set-total <Mbps>."; exit 1;; esac
if [ "$TOTAL" -le 0 ]; then
  echo "TOTAL_BW_Mbps harus lebih dari 0."
  exit 1
fi
touch "$BWDB" "$AUTODB"
MANUAL_SUM=0
MANUAL_N=0
while IFS=: read -r U DOWN UP MARK; do
  [ -z "$U" ] && continue
  grep -q "^$U:" "$AUTODB" && continue
  id "$U" >/dev/null 2>&1 || continue
  case "$DOWN" in ''|*[!0-9]*) continue;; esac
  [ "$DOWN" -gt 0 ] || continue
  MANUAL_SUM=$((MANUAL_SUM + DOWN))
  MANUAL_N=$((MANUAL_N + 1))
done < "$BWDB"
AUTO_USERS=""
AUTO_N=0
while IFS=: read -r U REST; do
  [ -z "$U" ] && continue
  [ "$U" = "root" ] && continue
  id "$U" >/dev/null 2>&1 || continue
  grep -q "^$U:" "$BWDB" && grep -q "^$U:" "$AUTODB" || {
    grep -q "^$U:" "$BWDB" && continue
  }
  AUTO_USERS="$AUTO_USERS $U"
  AUTO_N=$((AUTO_N + 1))
done < "$USERSDB"
while IFS=: read -r U SHARE; do
  [ -z "$U" ] && continue
  grep -q "^$U:" "$USERSDB" || "$LIB/bw-set.sh" "$U" 0 0 auto
  id "$U" >/dev/null 2>&1 || "$LIB/bw-set.sh" "$U" 0 0 auto
done < "$AUTODB"
if [ "$AUTO_N" -eq 0 ]; then
  echo "TOTAL=${TOTAL} Mbps, manual=${MANUAL_SUM} Mbps (${MANUAL_N} akun), tidak ada akun otomatis."
"$LIB/bw-ssh-mark.sh" >/dev/null 2>&1 || true
  exit 0
fi
REM=$((TOTAL - MANUAL_SUM))
if [ "$REM" -lt "$AUTO_N" ]; then
  SHARE=1
  EXTRA=0
  echo "Peringatan: total limit manual (${MANUAL_SUM} Mbps) >= TOTAL_BW_Mbps (${TOTAL} Mbps); akun otomatis memakai batas minimum 1 Mbps."
else
  SHARE=$((REM / AUTO_N))
  EXTRA=$((REM % AUTO_N))
fi
I=0
for U in $AUTO_USERS; do
  I=$((I + 1))
  S=$SHARE
  [ "$I" -le "$EXTRA" ] && S=$((S + 1))
  "$LIB/bw-set.sh" "$U" "$S" "$S" auto
  echo "$U: otomatis ${S} Mbps"
done
echo "TOTAL=${TOTAL} Mbps, manual=${MANUAL_SUM} Mbps (${MANUAL_N} akun), otomatis=${AUTO_N} akun, masing-masing ${SHARE} Mbps (sisa ${EXTRA} Mbps dibagi ke ${EXTRA} akun pertama)."
"$LIB/bw-ssh-mark.sh" >/dev/null 2>&1 || true
