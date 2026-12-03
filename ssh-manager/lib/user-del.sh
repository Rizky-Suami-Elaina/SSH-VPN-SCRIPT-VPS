#!/bin/bash
BASE=/root/ssh-manager
USER_NAME=$1
if [ -z "$USER_NAME" ]; then
echo "Penggunaan: $0 <username>"
exit 1
fi
if [ "$USER_NAME" = "root" ]; then
echo "Tidak boleh menghapus root"
exit 1
fi
if ! id "$USER_NAME" >/dev/null 2>&1; then
echo "User tidak ditemukan: $USER_NAME"
exit 1
fi
UIDN=$(id -u "$USER_NAME")
BWL=$(grep "^$USER_NAME:" "$BASE/bw.db" 2>/dev/null | tail -1)
MARK=$(printf "%s" "$BWL" | cut -d: -f4)
pkill -u "$USER_NAME" 2>/dev/null
userdel -r "$USER_NAME" 2>/dev/null || userdel "$USER_NAME" || exit 1
if [ -n "$MARK" ]; then
IFACE=$(ip route | grep default | cut -d" " -f5 | head -1)
if [ -n "$IFACE" ]; then
tc filter del dev "$IFACE" parent 1: prio 1 handle "$MARK" fw 2>/dev/null
tc class del dev "$IFACE" parent 1: classid 1:"$MARK" 2>/dev/null
fi
iptables -t mangle -D OUTPUT -m owner --uid-owner "$UIDN" -j MARK --set-mark "$MARK" 2>/dev/null
fi
sed -i "/^$USER_NAME:/d" "$BASE/users.db"
sed -i "/^$USER_NAME:/d" "$BASE/bw.db"
sed -i "/^$USER_NAME:/d" "$BASE/bw-auto.db"
rm -f "$BASE/state/viol-$USER_NAME-"*
"$BASE/lib/bw-auto.sh" >/dev/null 2>&1 || true
"$BASE/lib/bw-ssh-mark.sh" >/dev/null 2>&1 || true
echo "Akun dihapus: $USER_NAME"
exit 0
