#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  exec python3 qwen.py
else
  echo 'Canlı bağlantı için Python 3 gerekir. Tek dosya sürümünü açın.'
fi
