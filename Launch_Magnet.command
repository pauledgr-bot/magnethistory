#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  exec python3 launch.py
fi
printf 'Python 3 is not available. Open index.html in your browser, or install Python 3 to use the local launcher.\n'
read -r dummy
