#!/bin/bash
# Storybook only, on STORYBOOK_PORT (6006), opened in the browser once it's up.
source "$(dirname "$0")/env.sh"
PORT=${STORYBOOK_PORT:-6006}
if listening "$PORT"; then echo "Storybook is already running."; open "http://localhost:$PORT"; exit 0; fi
open_when_up "http://localhost:$PORT"
exec npx storybook dev -p "$PORT" --no-open
