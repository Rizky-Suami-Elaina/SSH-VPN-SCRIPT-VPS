#!/bin/bash
BASE=/root/ssh-manager
CFG=$BASE/config
DOMAIN=""
[ -f "$CFG" ] && . "$CFG"
CUR=${DOMAIN:-}
CRC=$(printf "\r")
IPVPS=$(ip -4 -o addr show dev eth0 2>/dev/null | awk "{print \$4}" | cut -d/ -f1 | head -1)
[ -z "$IPVPS" ] && IPVPS=$(hostname -I 2>/dev/null | awk "{print \$1}")
printf "Domain saat ini: %s\nIP VPS: %s\n" "${CUR:- (belum diatur)}" "$IPVPS"
printf "Domain baru (kosong = batal): "
read -r ND
ND=${ND//$CRC/}
ND=$(printf "%s" "$ND" | tr -d " \t")
[ -z "$ND" ] && printf "Dibatalkan.\n" && exit 0
[ "$ND" = "$CUR" ] && printf "Domain sudah %s, tidak ada perubahan.\n" "$ND" && exit 0
if ! printf "%s" "$ND" | grep -Eq "^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$"; then printf "GAGAL: Format domain tidak valid: %s\n" "$ND"; exit 1; fi
simpan() {
if grep -q "^DOMAIN=" "$CFG" 2>/dev/null; then sed -i "s|^DOMAIN=.*|DOMAIN=$1|" "$CFG"; else printf "DOMAIN=%s\n" "$1" >> "$CFG"; fi
}
RES=$(dig +short "$ND" A @8.8.8.8 2>/dev/null | grep -E "^[0-9.]+$" | sort -u)
[ -z "$RES" ] && RES=$(dig +short "$ND" A @1.1.1.1 2>/dev/null | grep -E "^[0-9.]+$" | sort -u)
[ -z "$RES" ] && RES=$(dig +short "$ND" A 2>/dev/null | grep -E "^[0-9.]+$" | sort -u)
DNSOK=0
for IP in $RES; do [ "$IP" = "$IPVPS" ] && DNSOK=1; done
[ -z "$RES" ] && printf "PERINGATAN: Domain %s tidak bisa di-resolve (tidak ada DNS).\n" "$ND"
[ "$DNSOK" = "1" ] && printf "DNS OK: %s mengarah ke %s.\n" "$ND" "$IPVPS"
[ -n "$RES" ] && [ "$DNSOK" != "1" ] && printf "PERINGATAN: DNS %s mengarah ke %s (bukan %s).\n" "$ND" "$(printf "%s" "$RES" | tr "\n" " ")" "$IPVPS"
if [ "$DNSOK" != "1" ]; then
printf "Layanan yang sedang jalan TIDAK diubah.\nTetap simpan domain ini di config? (Y/N): "
read -r Y
Y=${Y//$CRC/}
if [ "$Y" != "y" ] && [ "$Y" != "Y" ]; then printf "Dibatalkan. Domain tidak diubah.\n"; exit 0; fi
simpan "$ND"
printf "Domain disimpan: %s (layanan tetap memakai sertifikat lama).\n" "$ND"
exit 0
fi
if [ ! -f "/etc/letsencrypt/live/$ND/fullchain.pem" ]; then
printf "Sertifikat untuk %s belum ada.\nTerbitkan sertifikat Lets Encrypt sekarang? (Y/N): " "$ND"
read -r Y
Y=${Y//$CRC/}
if [ "$Y" = "y" ] || [ "$Y" = "Y" ]; then
certbot certonly --webroot -w /var/www/html -d "$ND" --non-interactive --agree-tos --register-unsafely-without-email
if [ ! -f "/etc/letsencrypt/live/$ND/fullchain.pem" ]; then printf "GAGAL: certbot tidak berhasil menerbitkan sertifikat.\nDomain tetap disimpan, layanan tidak diubah.\n"; simpan "$ND"; exit 1; fi
printf "Sertifikat berhasil diterbitkan untuk %s.\n" "$ND"
else
printf "Sertifikat tidak diterbitkan. Layanan tetap memakai sertifikat lama.\n"
simpan "$ND"
exit 0
fi
else
printf "Sertifikat untuk %s sudah ada.\n" "$ND"
fi
simpan "$ND"
if [ -f "/etc/letsencrypt/live/$ND/fullchain.pem" ] && [ -f "/etc/letsencrypt/live/$ND/privkey.pem" ]; then
cat "/etc/letsencrypt/live/$ND/fullchain.pem" "/etc/letsencrypt/live/$ND/privkey.pem" > /etc/stunnel/stunnel.pem
chmod 600 /etc/stunnel/stunnel.pem
systemctl restart stunnel4 2>/dev/null || systemctl restart stunnel 2>/dev/null
printf "Stunnel diperbarui dan di-restart.\n"
fi
if [ -n "$CUR" ] && [ -f /etc/nginx/sites-available/v2ray ]; then
  sed -i "s|$CUR|$ND|g" /etc/nginx/sites-available/v2ray
  nginx -t 2>/dev/null && systemctl reload nginx 2>/dev/null
  printf "Nginx V2Ray diperbarui dan di-reload.\n"
fi
if [ -n "$CUR" ] && [ -f /usr/local/etc/v2ray/config.json ]; then
sed -i "s|$CUR|$ND|g" /usr/local/etc/v2ray/config.json
systemctl restart v2ray 2>/dev/null
printf "V2Ray diperbarui dan di-restart.\n"
fi
printf "Domain diubah ke %s dan layanan diperbarui.\n" "$ND"
