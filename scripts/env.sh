# Shared by the launchers: run from the project folder, with the Node mise.toml pins,
# and the packages installed (the first run installs them).
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
if command -v mise >/dev/null 2>&1; then eval "$(mise env -s bash)"; fi
command -v npm >/dev/null 2>&1 || { echo "Node isn't installed. Install it with: mise use node@26"; exit 1; }
if [ ! -d node_modules/storybook ] || [ package.json -nt node_modules/.package-lock.json ]; then
  echo "Installing packages (first run, or package.json changed)..."
  npm install --no-fund --no-audit || exit 1
fi
listening() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
open_when_up() { ( for _ in $(seq 1 120); do curl -fs -o /dev/null "$1" && { open "$1"; exit; }; sleep 1; done ) & }
