#!/bin/bash
BASE=/root/ssh-manager
C0=$(printf "\033[0m")
CR=$(printf "\033[1;31m")
CG=$(printf "\033[1;32m")
CY=$(printf "\033[1;33m")
CB=$(printf "\033[1;34m")
CC=$(printf "\033[1;36m")
CRC=$(printf "\r")
TEKAN="Tekan Enter untuk kembali..."
while true; do
  printf "%s========== V2Ray / WireGuard ==========%s\n" "$CC" "$C0"
  printf " %s1)%s Buat akun V2Ray\n" "$CY" "$C0"
  printf " %s2)%s Daftar akun V2Ray\n" "$CY" "$C0"
  printf " %s3)%s Hapus akun V2Ray\n" "$CY" "$C0"
  printf " %s4)%s Buat peer WireGuard\n" "$CY" "$C0"
  printf " %s5)%s Daftar peer WireGuard\n" "$CY" "$C0"
  printf " %s6)%s Hapus peer WireGuard\n" "$CY" "$C0"
  printf " %s0)%s Kembali\n" "$CY" "$C0"
  if ! read -r -p "$(printf "%sPilih [0-6]: %s" "$CC" "$C0")" P; then
    printf "\n"
    exit 0
  fi
  P=${P//$CRC/}
  printf "\n"
  case "$P" in
  1)
    read -r -p "Username V2Ray: " U
    U=${U//$CRC/}
    read -r -p "Masa aktif (hari): " H
    H=${H//$CRC/}
    bash "$BASE/lib/v2ray-add.sh" "$U" "$H"
    read -r -p "$TEKAN"
    ;;
  2)
    bash "$BASE/lib/v2ray-list.sh"
    read -r -p "$TEKAN"
    ;;
  3)
    read -r -p "Username V2Ray yang dihapus: " U
    U=${U//$CRC/}
    bash "$BASE/lib/v2ray-del.sh" "$U"
    read -r -p "$TEKAN"
    ;;
  4)
    read -r -p "Username WireGuard: " U
    U=${U//$CRC/}
    read -r -p "Masa aktif (hari): " H
    H=${H//$CRC/}
    bash "$BASE/lib/wg-add.sh" "$U" "$H"
    read -r -p "$TEKAN"
    ;;
  5)
    bash "$BASE/lib/wg-list.sh"
    read -r -p "$TEKAN"
    ;;
  6)
    read -r -p "Username WireGuard yang dihapus: " U
    U=${U//$CRC/}
    bash "$BASE/lib/wg-del.sh" "$U"
    read -r -p "$TEKAN"
    ;;
  0)
    exit 0
    ;;
  *)
    printf "%sGAGAL: Pilihan tidak valid: %s (pilih angka 0-6).%s\n" "$CR" "$P" "$C0"
    read -r -p "$TEKAN"
    ;;
  esac
done
