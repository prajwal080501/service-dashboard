#!/usr/bin/env bash

set -euo pipefail

project_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
web_app="${project_root}/apps/web"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required. Install Node.js 20 or newer and try again." >&2
  exit 1
fi

if [[ ! -d "${web_app}/node_modules" ]]; then
  echo "Installing dependencies..."
  npm --prefix "${web_app}" ci
fi

echo "Starting dashboard and API..."
exec npm --prefix "${web_app}" run dev -- "$@"
