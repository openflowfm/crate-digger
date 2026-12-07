#!/bin/bash
# Development: the app (Ruby helper on PORT, 8417) and Storybook (STORYBOOK_PORT, 6006)
# together, both opened in the browser; Ctrl+C or closing the window stops them all.
#
# With ZEN_SOURCE set to a zen checkout (`npm run dev:zen`): zen is linked from it (hot
# reload of zen's source in Storybook) and zen's own launcher runs on ZEN_STORYBOOK_PORT
# (6022) / ZEN_PREVIEW_PORT (4191), composed into this Storybook. The next plain
# `npm install` puts the pinned GitHub build back.
source "$(dirname "$0")/env.sh"
APP_PORT=${PORT:-8417}
SB_PORT=${STORYBOOK_PORT:-6006}
pids=()
trap 'kill "${pids[@]}" 2>/dev/null; wait 2>/dev/null' EXIT INT TERM

if [ -n "${ZEN_SOURCE:-}" ]; then
  [ -f "$ZEN_SOURCE/package.json" ] || { echo "ZEN_SOURCE ($ZEN_SOURCE) isn't a zen checkout."; exit 1; }
  ZEN_SB=${ZEN_STORYBOOK_PORT:-6022}; ZEN_PV=${ZEN_PREVIEW_PORT:-4191}
  export ZEN_STORYBOOK_URL="http://localhost:$ZEN_SB"
  [ "$(readlink node_modules/@satoramoto/zen)" = "$ZEN_SOURCE" ] || npm install --no-save --no-fund --no-audit "$ZEN_SOURCE"
  if listening "$ZEN_SB"; then echo "Zen's Storybook is already running on $ZEN_SB."; else
    ( cd "$ZEN_SOURCE" && PREVIEW_LABEL="Zen" PREVIEW_PORT=$ZEN_PV STORYBOOK_PORT=$ZEN_SB npm run dev ) & pids+=($!)
  fi
fi

npm run build:desktop-v2 || exit 1
if listening "$APP_PORT"; then echo "The app is already running on $APP_PORT."; else
  /usr/bin/ruby server/server.rb "$APP_PORT" & pids+=($!)
fi
open_when_up "http://localhost:$APP_PORT"

if listening "$SB_PORT"; then echo "Storybook is already running on $SB_PORT."; else
  npx storybook dev -p "$SB_PORT" --no-open & pids+=($!)
fi
open_when_up "http://localhost:$SB_PORT"
wait
