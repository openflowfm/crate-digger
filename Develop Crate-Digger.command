#!/bin/bash
# Double-click to work on Crate-Digger: starts the app and Storybook together and opens both.
# Code changes show up on reload (app) or straight away (Storybook).
# Close this window (or press Ctrl+C) to stop everything.
exec "$(dirname "$0")/scripts/dev.sh"
