#!/usr/bin/env bash
# Запуск Firefox в режиме ANON: отдельный профиль, всё через SOCKS5.
# Обычный профиль Firefox не затрагивается.
#
# Переменные окружения:
#   ANON_SOCKS_HOST  хост SOCKS5 (по умолчанию 127.0.0.1 — это Tor)
#   ANON_SOCKS_PORT  порт SOCKS5 (по умолчанию 9050)
#   ANON_FX          путь к firefox (по умолчанию "firefox" из PATH)
#   ANON_PROFILE     папка профиля (по умолчанию ~/.ff-anon-profile)
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
SOCKS_HOST="${ANON_SOCKS_HOST:-127.0.0.1}"
SOCKS_PORT="${ANON_SOCKS_PORT:-9050}"
FX="${ANON_FX:-firefox}"
PROFILE="${ANON_PROFILE:-$HOME/.ff-anon-profile}"

mkdir -p "$PROFILE"
sed -e "s/__SOCKS_HOST__/$SOCKS_HOST/g" \
    -e "s/__SOCKS_PORT__/$SOCKS_PORT/g" \
    "$DIR/user.js" > "$PROFILE/user.js"

# Красивая тема: chrome/userChrome.css -> профиль
if [ -d "$DIR/chrome" ]; then
  mkdir -p "$PROFILE/chrome"
  cp -f "$DIR/chrome/"*.css "$PROFILE/chrome/" 2>/dev/null || true
fi

# Предупредить, если прокси не слушается (режим останется fail-closed:
# сайты не откроются, реальный IP не задействуется)
if command -v nc >/dev/null 2>&1; then
  if ! nc -z "$SOCKS_HOST" "$SOCKS_PORT" >/dev/null 2>&1; then
    echo "ПРЕДУПРЕЖДЕНИЕ: на $SOCKS_HOST:$SOCKS_PORT ничего не слушает." >&2
    echo "Anon-режим не будет открывать сайты, пока не поднимете Tor/прокси." >&2
    echo "(реальный IP при этом не используется — это безопасно)" >&2
  fi
fi

echo "ANON-режим: профиль=$PROFILE, SOCKS5=$SOCKS_HOST:$SOCKS_PORT"
exec "$FX" -profile "$PROFILE" -no-remote "$@"
