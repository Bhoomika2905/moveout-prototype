#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -s index.html ]; then
  echo "index.html is missing or empty" >&2
  exit 1
fi
echo "Standalone Part C index.html is present; no build step is needed."
