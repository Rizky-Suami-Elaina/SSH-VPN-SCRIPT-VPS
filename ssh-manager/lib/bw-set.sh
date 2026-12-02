#!/bin/bash
BASE=/root/ssh-manager
DB=$BASE/bw.db
USER_NAME=$1
DOWN=$2
UP=$3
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
if ! command -v tc >/dev/null 2>&1; then
  echo "TC_TIDAK_TERSEDIA: tc tidak ditemukan, limit hanya dicatat di bw.db"
  touch "$DB"
  sed -i "/^$USER_NAME:/d" "$DB"
  echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
  exit 2
fi
tc qdisc show dev "$IFACE" | grep -q "htb" || tc qdisc add dev "$IFACE" root handle 1: htb default 999 2>/dev/null
tc class show dev "$IFACE" | grep -q "1:999" || tc class add dev "$IFACE" parent 1: classid 1:999 htb rate 1000mbit ceil 1000mbit 2>/dev/null
tc class del dev "$IFACE" parent 1: classid 1:$MARK 2>/dev/null
tc filter del dev "$IFACE" parent 1: prio 1 handle $MARK fw 2>/dev/null
iptables -t mangle -D OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK" 2>/dev/null
if ! tc class add dev "$IFACE" parent 1: classid 1:$MARK htb rate "${DOWN}mbit" ceil "${DOWN}mbit"; then
  echo "TC_ERROR: tc menolak class untuk $USER_NAME di $IFACE"
  touch "$DB"
  sed -i "/^$USER_NAME:/d" "$DB"
  echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
  exit 3
fi
tc filter add dev "$IFACE" parent 1: protocol ip prio 1 handle $MARK fw flowid 1:$MARK 2>/dev/null
iptables -t mangle -A OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK"
touch "$DB"
sed -i "/^$USER_NAME:/d" "$DB"
echo "$USER_NAME:$DOWN:$UP:$MARK" >> "$DB"
echo "Bandwidth $USER_NAME: down ${DOWN} Mbps, up ${UP} Mbps (mark $MARK, iface $IFACE)"
exit 0
