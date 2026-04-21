#!/bin/bash
set -e

OPENPATH_DIR="$HOME/Documents/PASCO Capstone Files/openpath"
OPENPATH_URL="http://127.0.0.1:5180"
OPENPATH_LOG="/tmp/openpath.log"
OPENPATH_PID="/tmp/openpath.pid"

if lsof -iTCP:5180 -sTCP:LISTEN >/dev/null 2>&1; then
  open "$OPENPATH_URL"
  echo "OpenPath 已在后台运行，已为你打开浏览器。"
  exit 0
fi

nohup python3 "$OPENPATH_DIR/server.py" > "$OPENPATH_LOG" 2>&1 &
echo $! > "$OPENPATH_PID"
sleep 2
open "$OPENPATH_URL"

echo "OpenPath 已启动。"
echo "浏览器地址: $OPENPATH_URL"
echo "日志文件: $OPENPATH_LOG"
