#!/bin/bash
set -e

OPENPATH_PID="/tmp/openpath.pid"

if [ -f "$OPENPATH_PID" ]; then
  PID=$(cat "$OPENPATH_PID")
  if ps -p "$PID" >/dev/null 2>&1; then
    kill "$PID"
    rm -f "$OPENPATH_PID"
    echo "OpenPath 已停止。"
    exit 0
  fi
fi

PID=$(lsof -tiTCP:5180 -sTCP:LISTEN || true)
if [ -n "$PID" ]; then
  kill $PID
  rm -f "$OPENPATH_PID"
  echo "OpenPath 已停止。"
else
  echo "OpenPath 当前没有运行。"
fi
