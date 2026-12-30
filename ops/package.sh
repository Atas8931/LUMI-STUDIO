#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../src"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git rev-parse HEAD > "$tmp/REVISION"
test -s frontend/out/index.html
# 只打包运行代码和生产静态文件，不读取本地 .env 或虚拟环境。
{
  printf '%s\0' backend/requirements.txt backend/migrations/*.sql
  for file in backend/*.py; do
    [[ $file == backend/test_* ]] || printf '%s\0' "$file"
  done
  find frontend/out -type f -print0
} | tar -cf - --null -T - -C "$tmp" REVISION
