"""将生产前端和后端运行代码写入标准输出，排除环境文件及测试代码。"""
import io
import subprocess
import sys
import tarfile
from pathlib import Path

src = Path(__file__).resolve().parents[1] / "src"
backend = src / "backend"
out = src / "frontend/out"
revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=src)
files = [backend / "requirements.txt", *(backend / "migrations").glob("*.sql")]
files.extend(p for p in backend.glob("*.py") if not p.name.startswith("test_"))
files.extend(p for p in out.rglob("*") if p.is_file())
if not (out / "index.html").is_file():
    raise SystemExit("缺少生产构建")

with tarfile.open(mode="w|", fileobj=sys.stdout.buffer) as archive:
    entry = tarfile.TarInfo("REVISION")
    entry.size = len(revision)
    archive.addfile(entry, io.BytesIO(revision))
    for path in sorted(files):
        if path.is_symlink() or any(part.startswith(".") for part in path.relative_to(src).parts):
            raise ValueError(f"禁止发布链接或隐藏文件 {path}")
        archive.add(path, arcname=str(path.relative_to(src)), recursive=False)
