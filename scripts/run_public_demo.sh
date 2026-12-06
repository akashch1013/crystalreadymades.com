#!/usr/bin/env bash
# Run the whole site (Django API + built React app) on one port and, if NGROK_AUTHTOKEN
# is set, publish it through ngrok.
#
#   NGROK_AUTHTOKEN=... NGROK_URL=your-name.ngrok-free.dev scripts/run_public_demo.sh
#
# The React app calls the API on its own origin (/api), and `vite preview` proxies /api to
# Django, so a single public URL serves everything.
# Uses a copy of myproject/db.sqlite3 (demo.sqlite3) so test orders and accounts never
# end up in the committed catalog database.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-4173}"

cd "$ROOT/myproject"
[ -f demo.sqlite3 ] || cp db.sqlite3 demo.sqlite3
export DATABASE_PATH="$ROOT/myproject/demo.sqlite3"
export SECRET_KEY="${SECRET_KEY:-demo-$(head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n')}"
export ALLOWED_HOSTS="${ALLOWED_HOSTS:-*}"
python manage.py migrate --noinput >/dev/null
python manage.py runserver 127.0.0.1:8000 --noreload &
DJANGO_PID=$!

cd "$ROOT/frontend"
[ -d node_modules ] || npm ci
env -u VITE_API_URL npx vite build >/dev/null
env -u VITE_API_URL VITE_PROXY_TARGET=http://127.0.0.1:8000 PORT="$PORT" npx vite preview --port "$PORT" --strictPort &
VITE_PID=$!
trap 'kill $DJANGO_PID $VITE_PID 2>/dev/null' EXIT

if [ -n "${NGROK_AUTHTOKEN:-}" ]; then
  ngrok http ${NGROK_URL:+--url="$NGROK_URL"} "$PORT" --log stdout
else
  echo "Site running at http://localhost:$PORT (set NGROK_AUTHTOKEN to publish it)."
  wait
fi
