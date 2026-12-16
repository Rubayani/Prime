#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Installing hardened prime-hr-api systemd service ==="
cat <<'EOF' > /etc/systemd/system/prime-hr-api.service
[Unit]
Description=Prime HR SQLite API Server (Hardened)
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/prime/prime-hr-api
ExecStart=/usr/bin/node /home/prime/prime-hr-api/server.mjs
Restart=always
RestartSec=3
User=prime
Environment=PORT=3005
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/home/prime/prime-hr-api

[Install]
WantedBy=multi-user.target
EOF

chmod 600 /home/prime/prime-hr-api/.env /home/prime/prime-hr-api/prime-hr.db* 2>/dev/null || true
systemctl daemon-reload
systemctl enable prime-hr-api.service
systemctl restart prime-hr-api.service
systemctl status prime-hr-api.service --no-pager -l | head -n 12

echo ""
echo "=== 2. Hardening nginx /HR/ proxy, headers, gzip & cache control ==="
NGINX_CID=$(docker ps --format '{{.ID}} {{.Image}} {{.Ports}}' | grep -E '8080->|nginx' | head -n 1 | awk '{print $1}')
if [ -z "$NGINX_CID" ]; then
  echo "Could not find running nginx container automatically. Please check 'docker ps'."
  exit 1
fi

NET_MODE=$(docker inspect -f '{{.HostConfig.NetworkMode}}' "$NGINX_CID")
if [ "$NET_MODE" = "host" ]; then
  UPSTREAM="http://127.0.0.1:3005"
else
  HOST_GW=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.Gateway}}{{end}}' "$NGINX_CID" | head -n 1)
  UPSTREAM="http://${HOST_GW:-172.17.0.1}:3005"
fi

# Ensure security headers, gzip, and no-cache on /HR/src/*.js so updates never get stuck in browser cache
if ! docker exec "$NGINX_CID" grep -q "location /HR/src/" /etc/nginx/conf.d/default.conf 2>/dev/null; then
  docker exec "$NGINX_CID" sh -c "sed -i '/^}/i \    gzip on;\n    gzip_types text/plain text/css application/javascript text/javascript application/json;\n    add_header X-Content-Type-Options nosniff always;\n    add_header X-Frame-Options SAMEORIGIN always;\n    add_header Referrer-Policy strict-origin-when-cross-origin always;\n    location /HR/src/ {\n        add_header Cache-Control \"no-cache, must-revalidate\" always;\n    }' /etc/nginx/conf.d/default.conf"
fi

if ! docker exec "$NGINX_CID" grep -q "location /HR/api/" /etc/nginx/conf.d/default.conf 2>/dev/null; then
  docker exec "$NGINX_CID" sh -c "sed -i '/^}/i \    location /HR/api/ {\n        proxy_pass ${UPSTREAM}/api/;\n        proxy_set_header Host \$host;\n        proxy_set_header X-Real-IP \$remote_addr;\n        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;\n    }' /etc/nginx/conf.d/default.conf"
fi

docker exec "$NGINX_CID" nginx -t
docker exec "$NGINX_CID" nginx -s reload
sleep 1

echo ""
echo "=== 3. Verifying proxy & security headers ==="
curl -fsSI http://127.0.0.1:8080/HR/api/health
echo ""
echo "Done! Hardened Prime HR API & nginx proxy are live."
