#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/bw.db
AUTODB=$BASE/bw-auto.db
MAP=$BASE/ws-proxy.map
CHAIN=SSH_BW
iptables -t mangle -N $CHAIN 2>/dev/null || true
iptables -t mangle -C OUTPUT -j $CHAIN 2>/dev/null || iptables -t mangle -I OUTPUT 1 -j $CHAIN
iptables -t mangle -F $CHAIN
TMP=$(mktemp)
LIVE=$(mktemp)
AUTHDB=$(mktemp)
for LOG in /var/log/syslog /var/log/syslog.1; do
[ -f "$LOG" ] || continue
grep -h "dropbear" "$LOG" 2>/dev/null | grep "auth succeeded for" | sed -E "s/.*auth succeeded for '([^']+)'.* from ([0-9.]+):([0-9]+).*/\2 \3 \1/" >> "$AUTHDB"
done
ss -tnp state established 2>/dev/null | awk '{for(i=1;i<=NF;i++) if ($i ~ /^users:/) {print $(i-2), $(i-1), $i; break}}' | while read -r LOCAL PEER REST; do
SPORT=${LOCAL##*:}
case "$SPORT" in
22|143|109) ;;
*) continue ;;
esac
IP=${PEER%:*}
PORT=${PEER##*:}
IP=${IP#\[}
IP=${IP%\]}
case "$IP" in
*:*) continue ;;
*.*) ;;
*) continue ;;
esac
USER_NAME=""
if [ "$SPORT" = "22" ]; then
PIDS=$(echo "$REST" | grep -o 'pid=[0-9]*' | cut -d= -f2)
for P in $PIDS; do
U=$(ps -o user= -p "$P" 2>/dev/null | tr -d ' ')
if [ -n "$U" ] && [ "$U" != "root" ]; then
USER_NAME=$U
break
fi
done
else
USER_NAME=$(awk -v ip="$IP" -v port="$PORT" '$1==ip && $2==port {u=$3} END {print u}' "$AUTHDB" 2>/dev/null)
fi
[ -z "$USER_NAME" ] && continue
grep -q "^${USER_NAME}:" "$DB" 2>/dev/null || grep -q "^${USER_NAME}:" "$AUTODB" 2>/dev/null || continue
UIDN=$(id -u "$USER_NAME" 2>/dev/null) || continue
MARK=$((1000+UIDN))
echo "$IP $SPORT $PORT $MARK" >> "$TMP"
if [ "$SPORT" = "22" ]; then
echo "$PORT $MARK" >> "$LIVE"
fi
done
sort -u "$TMP" 2>/dev/null | while read -r IP SPORT PORT MARK; do
iptables -t mangle -A $CHAIN -p tcp -d "$IP" --sport "$SPORT" --dport "$PORT" -j MARK --set-mark "$MARK"
echo "SSH $IP:$PORT sport $SPORT -> mark $MARK"
done
if [ -s "$MAP" ]; then
STL=$(mktemp)
ACC=$(mktemp)
CON=$(mktemp)
for LOG in /var/log/syslog /var/log/syslog.1; do
[ -f "$LOG" ] || continue
grep -h "stunnel: LOG5" "$LOG" 2>/dev/null | grep -E "accepted connection from|connected remote server from 127.0.0.1:" >> "$STL"
done
if [ -s "$STL" ]; then
grep "accepted connection from" "$STL" | sed -E 's/.*LOG5\[([0-9]+)\]: Service \[ws\] accepted connection from ([0-9.]+):([0-9]+).*/\1 \2 \3/' | tac | awk '!seen[$1]++' | sort -k1,1 > "$ACC"
grep "connected remote server from 127.0.0.1:" "$STL" | sed -E 's/.*LOG5\[([0-9]+)\]: Service \[ws\] connected remote server from 127.0.0.1:([0-9]+).*/\1 \2/' | tac | awk '!seen[$1]++' | sort -k1,1 > "$CON"
join -j 1 "$ACC" "$CON" 2>/dev/null | while read -r ID PHONEIP PHONEPORT PS; do
PP=$(grep "^$PS " "$MAP" 2>/dev/null | tail -1 | awk '{print $2}')
[ -n "$PP" ] || continue
MARK=$(grep "^$PP " "$LIVE" 2>/dev/null | head -1 | awk '{print $2}')
[ -n "$MARK" ] || continue
iptables -t mangle -A $CHAIN -p tcp -d "$PHONEIP" --sport 443 --dport "$PHONEPORT" -j MARK --set-mark "$MARK"
echo "TLS $PHONEIP:$PHONEPORT -> mark $MARK"
done
fi
rm -f "$STL" "$ACC" "$CON"
LIVE2=$(mktemp)
ss -tnp state established 2>/dev/null | awk '{for(i=1;i<=NF;i++) if ($i ~ /^users:/) {print $(i-2), $(i-1), $i; break}}' | while read -r LOCAL PEER REST; do
SPORT=${LOCAL##*:}
[ "$SPORT" = "22" ] || continue
echo "${PEER##*:}" >> "$LIVE2"
done
PRUNED=$(mktemp)
while read -r PS PP; do
grep -q "^$PP$" "$LIVE2" 2>/dev/null && echo "$PS $PP" >> "$PRUNED"
done < "$MAP"
sort -u "$PRUNED" 2>/dev/null > "$MAP"
rm -f "$PRUNED" "$LIVE2"
fi
rm -f "$TMP" "$LIVE" "$AUTHDB"
