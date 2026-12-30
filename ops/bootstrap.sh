#!/usr/bin/env bash
# 由管理员在已有手动部署的主机执行一次，参数为部署公钥文件。
set -euo pipefail
cd /home/lumi-studio
test -d src/backend/.venv && test -f src/frontend/out/index.html || exit 1
test ! -L src
test ! -e releases/manual
test -x /usr/local/sbin/lumi-release
ssh-keygen -lf "$1"
key=$(awk 'NR == 1 && $1 == "ssh-ed25519" { print $1, $2 }' "$1")
test -n "$key"
install -d -m 700 /var/backups/lumi-studio
runuser -u postgres -- pg_dump -Fc lumi > /var/backups/lumi-studio/manual.dump
pg_restore -l /var/backups/lumi-studio/manual.dump >/dev/null
install -d -m 755 releases envs
envdir="envs/$(sha256sum src/backend/requirements.txt | cut -d' ' -f1)"
cp -a src/backend/.venv "$envdir"
touch "$envdir/.ready"

# Peer 认证让迁移与 API 进程使用不同角色。
useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin lumi-prod
runuser -u lumi-prod -- psql -X -d lumi -Atc 'select current_user, count(*) from schema_migrations'
useradd --system --no-create-home --home-dir /var/lib/lumi-deploy --shell /bin/sh lumi-deploy
install -d -o root -g root -m 755 /var/lib/lumi-deploy{,/.ssh}
printf 'restrict,command="/usr/bin/sudo -n /usr/local/sbin/lumi-release" %s\n' "$key" > /var/lib/lumi-deploy/.ssh/authorized_keys
chmod 644 /var/lib/lumi-deploy/.ssh/authorized_keys
printf 'lumi-deploy ALL=(root) NOPASSWD: /usr/local/sbin/lumi-release ""\n' > /etc/sudoers.d/lumi-deploy
chmod 440 /etc/sudoers.d/lumi-deploy
visudo -cf /etc/sudoers.d/lumi-deploy

# Linux 交换目录与软链接，已有服务和 Nginx 路径保持不变。
python3 - <<'PY'
import ctypes
import os
os.symlink('/home/lumi-studio/releases/manual', 'releases/manual')
libc = ctypes.CDLL(None, use_errno=True)
if libc.renameat2(-100, b'src', -100, b'releases/manual', 2):
    os.unlink('releases/manual')
    raise OSError(ctypes.get_errno(), 'renameat2')
PY
readlink -f src
curl --fail --silent --show-error http://127.0.0.1:8001/api/home >/dev/null
