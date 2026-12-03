#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/bw.db
USER_NAME=$1
DOWN=$2
UP=$3
MODE=${4:-manual}
AUTODB=$BASE/bw-auto.db
if [ -z "$USER_NAME" ] || [ -z "$DOWN" ] || [ -z "$UP" ]; then
echo "Penggunaan: $0 <username> <down_Mbps> <up_Mbps>"
exit 1
fi
if ! id "$USER_NAME" >/dev/null 2>&1; then
echo "User tidak ditemukan: $USER_NAME"
exit 1
fi
UIDN=$(id -u "$USER_NAME")
MARK=$((1000 + UIDN))
IFACE=$(ip route | grep default | awk '{print $5}' | head -1)
if [ -z "$IFACE" ]; then
echo "Interface utama tidak ditemukan"
exit 1
fi
tc qdisc add dev lo root handle 1: htb default 999 2>/dev/null || true
tc class add dev lo parent 1: classid 1:999 htb rate 1000mbit ceil 1000mbit 2>/dev/null || true
if [ "$DOWN" = "0" ] && [ "$UP" = "0" ]; then
tc filter del dev "$IFACE" parent 1: prio 1 handle $MARK fw 2>/dev/null
tc class del dev "$IFACE" parent 1: classid 1:$MARK 2>/dev/null
tc filter del dev lo parent 1: prio 1 handle $MARK fw 2>/dev/null || true
tc class del dev lo parent 1: classid 1:$MARK 2>/dev/null || true
iptables -t mangle -D OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK" 2>/dev/null
touch "$DB" "$AUTODB"
sed -i "/^$USER_NAME:/d" "$DB"
sed -i "/^$USER_NAME:/d" "$AUTODB"
echo "Limit $USER_NAME dihapus (tanpa limit)."
[ "$MODE" = "auto" ] || "$BASE/lib/bw-auto.sh" >/dev/null 2>&1 || true
"$BASE/lib/bw-ssh-mark.sh" >/dev/null 2>&1 || true
exit 0
fi
if ! tc qdisc show dev "$IFACE" 2>/dev/null | grep -q "htb 1:"; then
echo "TC_TIDAK_TERSEDIA"
touch "$DB"
sed -i "/^$USER_NAME:/d" "$DB"
echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
exit 2
fi
tc qdisc add dev "$IFACE" root handle 1: htb default 999 2>/dev/null
tc class add dev "$IFACE" parent 1: classid 1:999 htb rate 1000mbit ceil 1000mbit 2>/dev/null
tc filter del dev "$IFACE" parent 1: prio 1 handle $MARK fw 2>/dev/null
iptables -t mangle -D OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK" 2>/dev/null
if ! tc class replace dev "$IFACE" parent 1: classid 1:$MARK htb rate "${DOWN}mbit" ceil "${DOWN}mbit" 2>/dev/null; then
echo "TC_ERROR: tc menolak class untuk $USER_NAME di $IFACE"
touch "$DB"
sed -i "/^$USER_NAME:/d" "$DB"
echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
exit 3
fi
tc filter add dev "$IFACE" parent 1: protocol ip prio 1 handle $MARK fw flowid 1:$MARK
tc filter del dev lo parent 1: prio 1 handle $MARK fw 2>/dev/null || true
tc class replace dev lo parent 1: classid 1:$MARK htb rate "${DOWN}mbit" ceil "${DOWN}mbit" 2>/dev/null || true
tc filter add dev lo parent 1: protocol ip prio 1 handle $MARK fw flowid 1:$MARK 2>/dev/null || true
iptables -t mangle -A OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK"
touch "$DB"
sed -i "/^$USER_NAME:/d" "$DB"
echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
if [ "$MODE" = "auto" ]; then
touch "$AUTODB"
sed -i "/^$USER_NAME:/d" "$AUTODB"
echo "$USER_NAME:$DOWN" >> "$AUTODB"
else
sed -i "/^$USER_NAME:/d" "$AUTODB" 2>/dev/null
"$BASE/lib/bw-auto.sh" >/dev/null 2>&1 || true
fi
"$BASE/lib/bw-ssh-mark.sh" >/dev/null 2>&1 || true
echo "Bandwidth $USER_NAME: down ${DOWN} Mbps, up ${UP} Mbps (mark $MARK, iface $IFACE)"
exit 0
