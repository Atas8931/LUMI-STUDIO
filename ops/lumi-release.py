#!/usr/bin/python3 -I
"""由管理员安装到 /usr/local/sbin/lumi-release。只接收标准输入的发布包。"""
import fcntl
import hashlib
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

ROOT = Path("/home/lumi-studio")
LIVE = ROOT / "src"
RELEASES = ROOT / "releases"
BACKUPS = Path("/var/backups/lumi-studio")
SERVICE = "lumi-studio-backend"
LIMIT = 128 * 1024 * 1024


def run(*args, **kwargs):
    subprocess.run(args, check=True, stdin=subprocess.DEVNULL, **kwargs)


def unpack(dest):
    # 不使用归档内的权限、属主、链接或特殊文件。
    with tempfile.TemporaryFile() as buf:
        while block := sys.stdin.buffer.read(65536):
            if buf.tell() + len(block) > LIMIT:
                raise ValueError("发布包超过 128 MiB")
            buf.write(block)
        buf.seek(0)
        with tarfile.open(fileobj=buf, mode="r:") as archive:
            for entry in archive:
                name = entry.name
                if not entry.isfile() or not re.fullmatch(
                    r"REVISION|backend/(?:[\w-]+\.py|requirements\.txt|migrations/[\w-]+\.sql)"
                    r"|frontend/out/(?:[\w@+~-][\w.@+~-]*/)*[\w@+~-][\w.@+~-]*", name
                ) or entry.sparse is not None:
                    raise ValueError(f"非法文件 {name!r}")
                path = dest / name
                path.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(entry) as src, path.open("xb") as out:
                    shutil.copyfileobj(src, out)
    signal.alarm(0)
    signal.signal(signal.SIGHUP, signal.SIG_IGN)
    revision = (dest / "REVISION").read_text().strip()
    if not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("缺少提交编号")
    for name in ("backend/database.py", "backend/server.py", "backend/migrate.py",
                 "backend/requirements.txt", "frontend/out/index.html"):
        if not (dest / name).stat().st_size:
            raise ValueError(name)
    for old in (LIVE / "backend/migrations").glob("*.sql"):
        if old.read_bytes() != (dest / "backend/migrations" / old.name).read_bytes():
            raise ValueError(f"禁止修改已发布迁移 {old.name}")
    return revision


def prepare_env(backend):
    requirements = backend / "requirements.txt"
    venv = ROOT / "envs" / hashlib.sha256(requirements.read_bytes()).hexdigest()
    if not (venv / ".ready").exists():
        # 仅依赖变化时安装，限制内存，安装进程不能提权。
        if venv.exists():
            shutil.rmtree(venv)
        venv.mkdir()
        try:
            shutil.chown(venv, user="lumi-deploy")
            run("systemd-run", "--wait", "--collect", "--pipe", "--uid=lumi-deploy",
                "-p", "MemoryMax=150M", "-p", "NoNewPrivileges=yes", "-p", "RuntimeMaxSec=300",
                "/bin/sh", "-ec",
                '/usr/local/bin/python3.15 -m venv "$1" && "$1/bin/python" -m pip install '
                '--no-cache-dir --only-binary=:all: -r "$2"', "install", venv, requirements)
            run("chown", "-Rh", "root:root", venv)
            (venv / ".ready").touch(exist_ok=False)
        except BaseException:
            shutil.rmtree(venv)
            raise
    (backend / ".venv").symlink_to(venv)


def switch(target):
    link = ROOT / ".next-release"
    link.unlink(missing_ok=True)
    link.symlink_to(target)
    link.replace(LIVE)
    run("systemctl", "restart", SERVICE)
    for _ in range(20):
        try:
            with urlopen("http://127.0.0.1:8001/api/home", timeout=3) as response:
                if json.load(response)["slides"]:
                    break
        except (OSError, ValueError, KeyError):
            pass
        time.sleep(1)
    else:
        raise RuntimeError("首页 API 未恢复")
    for route in ("/", "/portfolio/", "/about/", "/contact/", "/api/home", "/api/photos"):
        run("curl", "-fsS", "--max-time", "6", "--resolve", "profile.atasworks.xyz:443:127.0.0.1",
            "-o", "/dev/null", "https://profile.atasworks.xyz" + route)


def deploy():
    previous = LIVE.resolve(strict=True)
    if previous.parent != RELEASES:
        raise RuntimeError("请先初始化发布目录")
    dest = Path(tempfile.mkdtemp(prefix="release-", dir=RELEASES))
    try:
        revision = unpack(dest)
        dest.chmod(0o755)
        backend = dest / "backend"
        prepare_env(backend)
        with (BACKUPS / (dest.name + ".dump")).open("xb") as dump:
            run("runuser", "-u", "postgres", "--", "pg_dump", "-Fc", "lumi", stdout=dump)
        run("runuser", "-u", "lumi-prod", "--", "env", "APP_ENV=production",
            "DATABASE_URL=postgresql:///lumi", "PGOPTIONS=-c lock_timeout=5s -c statement_timeout=90s",
            backend / ".venv/bin/python", "-B", "migrate.py", cwd=backend, timeout=120)
        try:
            switch(dest)
        except BaseException:
            print("服务验证失败，恢复上个版本", file=sys.stderr)
            switch(previous)
            raise
    except BaseException:
        if LIVE.resolve() != dest:
            shutil.rmtree(dest)
        raise
    print("已发布", revision, dest.name)
    for folder, pattern, count in [(RELEASES, "release-*", 5), (BACKUPS, "release-*.dump", 10)]:
        for item in sorted(folder.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)[count:]:
            if item not in (previous, dest):
                shutil.rmtree(item) if item.is_dir() else item.unlink()


if __name__ == "__main__":
    os.chdir(ROOT)
    os.umask(0o022)
    os.environ.clear()
    os.environ.update(PATH="/usr/local/bin:/usr/sbin:/usr/bin:/bin", LANG="C.UTF-8")
    with (ROOT / ".deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        signal.alarm(180)
        deploy()
