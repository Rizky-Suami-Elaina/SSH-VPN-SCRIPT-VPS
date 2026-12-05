#!/bin/bash
SITE=/etc/nginx/sites-available/agent
TPL=/root/ssh-manager/lib/loc-injector.txt
echo "== Perbaiki Injector 443 (400/404) =="
if [ ! -f "$SITE" ]; then echo "Site nginx agent tidak ditemukan."; exit 1; fi
cp "$SITE" "$SITE.bak-fix"
if grep -q "proxy_pass http://127.0.0.1:8080;" "$SITE"; then
  echo "location / sudah proxy ke ws-ssh-proxy."
else
  if sed -n "11p" "$SITE" | grep -q "location / {" && sed -n "12p" "$SITE" | grep -q "return 404;"; then
    head -10 /etc/nginx/sites-enabled/agent > /tmp/agent.new
    cat "$TPL" >> /tmp/agent.new
    tail -n +14 /etc/nginx/sites-enabled/agent >> /tmp/agent.new
    cp /tmp/agent.new "$SITE"
    echo "location / diperbaiki."
  else
    echo "Struktur file tidak dikenali, batal."
    sed -n "11,13p" "$SITE"
    exit 1
  fi
fi
nginx -t || exit 1
systemctl restart nginx
DOMAIN=$(grep "^DOMAIN=" /root/ssh-manager/config 2>/dev/null | cut -d= -f2)
[ -z "$DOMAIN" ] && DOMAIN=vps-99144.stacksp.com
echo "Tes https://$DOMAIN/ ..."
if curl -s -i --max-time 6 --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" -H "Connection: Upgrade" -H "Upgrade: websocket" -H "X-Pass: VzGgY1" | head -1 | grep -q "101"; then
  echo "BERHASIL: 101 Switching Protocols. Coba konek lagi di HTTP Injector."
else
  echo "GAGAL: tidak dapat 101."
fi
