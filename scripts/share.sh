#!/usr/bin/env bash
# Expone el dev server local con un túnel rápido de Cloudflare.
# Uso: ./scripts/share.sh [puerto]  (por defecto 3000)
set -euo pipefail

PORT="${1:-3000}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLOUDFLARED="${CLOUDFLARED:-$HOME/.local/bin/cloudflared}"
LOG_DIR="${TMPDIR:-/tmp}/opencode"
LOG="$LOG_DIR/cloudflared-$PORT.log"

if ! ss -tln 2>/dev/null | grep -q ":$PORT "; then
  echo "No hay nada escuchando en el puerto $PORT. Arranca el dev server primero." >&2
  exit 1
fi

if [ ! -x "$CLOUDFLARED" ]; then
  echo "cloudflared no está instalado. Ejecuta:" >&2
  echo "  curl -fsSL -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x ~/.local/bin/cloudflared" >&2
  exit 1
fi

mkdir -p "$LOG_DIR"
rm -f "$LOG"
nohup "$CLOUDFLARED" tunnel --url "http://localhost:$PORT" --no-autoupdate > "$LOG" 2>&1 &
TUNNEL_PID=$!
echo "Túnel iniciado (pid $TUNNEL_PID), esperando URL..."

URL=""
for _ in $(seq 1 30); do
  URL=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG" 2>/dev/null | head -1 || true)
  [ -n "$URL" ] && break
  sleep 1
done

if [ -z "$URL" ]; then
  echo "No se pudo obtener la URL del túnel. Revisa $LOG" >&2
  exit 1
fi

if grep -q '^BETTER_AUTH_URL=' "$ROOT/.env" 2>/dev/null; then
  sed -i "s|^BETTER_AUTH_URL=.*|BETTER_AUTH_URL=$URL|" "$ROOT/.env"
else
  echo "BETTER_AUTH_URL=$URL" >> "$ROOT/.env"
fi

cat <<EOF

URL pública: $URL
BETTER_AUTH_URL actualizado en .env

Notas:
- Reinicia el dev server si no recarga el .env por sí solo.
- La URL cambia cada vez que ejecutas este script.
- El túnel sigue activo tras cerrar esta terminal (pid $TUNNEL_PID, log $LOG).
EOF
