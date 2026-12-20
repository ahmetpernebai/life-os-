#!/bin/zsh
# Запускает локальный сервер «Ясно» (если ещё не запущен) и открывает его в браузере.
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8765
URL="http://127.0.0.1:${PORT}/#today"

if ! lsof -iTCP:${PORT} -sTCP:LISTEN >/dev/null 2>&1; then
  nohup python3 -m http.server ${PORT} --bind 127.0.0.1 --directory "${DIR}" >/tmp/yasno-server.log 2>&1 &
  sleep 0.6
fi

open "${URL}"
