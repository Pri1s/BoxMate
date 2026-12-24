#!/bin/sh
# Renders architecture.html to a single-page architecture.pdf with headless Chrome.
set -e
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
  --no-pdf-header-footer --virtual-time-budget=5000 \
  --print-to-pdf=architecture.pdf "file://$PWD/architecture.html" 2>/dev/null
