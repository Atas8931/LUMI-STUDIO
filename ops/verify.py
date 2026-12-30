"""从公网对照本次构建，验证 HTTPS、静态文件和生产 API。"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlencode

SITE = "https://profile.atasworks.xyz"


def get(path, status=200):
    data = subprocess.check_output([
        "curl", "--silent", "--show-error", "--max-time", "20", "--retry", "2",
        "--write-out", "%{http_code}", SITE + path,
    ])
    if int(data[-3:]) != status:
        raise RuntimeError(f"{path} HTTP {data[-3:].decode()}，预期 {status}")
    return data[:-3]


def check_file(file):
    path = "/" + file.relative_to(out).as_posix()
    if path.endswith("/index.html"):
        path = path[:-len("index.html")]
    if get(quote(path)) != file.read_bytes():
        raise RuntimeError(f"{path} 与构建不符")


def check_detail(photo):
    if json.loads(get("/api/photos/" + quote(photo["id"], safe=""))) != photo:
        raise RuntimeError(f"详情不符 {photo['id']}")
    if not (out / photo["src"].lstrip("/")).is_file():
        raise RuntimeError(f"缺少图片 {photo['src']}")


if __name__ == "__main__":
    out = Path(sys.argv[1])
    redirect = subprocess.check_output([
        "curl", "-sS", "--max-time", "15", "-o", "/dev/null", "-w",
        "%{http_code} %{redirect_url}", "http://profile.atasworks.xyz/",
    ], text=True)
    if redirect != "301 " + SITE + "/":
        raise RuntimeError(redirect)
    home = json.loads(get("/api/home"))
    portfolio = json.loads(get("/api/photos"))
    photos = portfolio["photos"]
    if not (home["studio"]["name"] and home["slides"] and home["selected"] and photos):
        raise RuntimeError("首页或作品集数据为空")
    for category in portfolio["categories"]:
        filtered = json.loads(get("/api/photos?" + urlencode({"category": category})))
        if filtered["photos"] != [p for p in photos if category in ("全部", p["category"])]:
            raise RuntimeError(f"分类不符 {category}")
    get("/api/photos/not-found", 404)
    get("/api/photos?category=__invalid__", 422)
    files = [out / route / "index.html" for route in ("", "portfolio", "about", "contact")]
    files += list((out / "photos").glob("*.webp"))
    files += [p for p in (out / "_next").rglob("*") if p.is_file()]
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(check_file, files))
        list(pool.map(check_detail, photos))
    print(f"HTTPS 验收通过，{len(files)} 个静态文件，{len(photos)} 张作品，分类 {portfolio['categories']}")
