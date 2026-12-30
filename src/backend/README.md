# Lumi Studio 首页与作品 API

## 本地运行

在项目根目录执行。已有虚拟环境和依赖时可跳过前两条 Python 命令。

```sh
cd src/backend
python3.15 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

首次配置时，按 `.env.example` 创建 `.env.development.local`，填写本机 PostgreSQL 18 的 `DATABASE_URL` 和逗号分隔的 `ALLOWED_ORIGINS`。数据库需要事先存在，迁移账号需有建表权限。已有本地配置时直接执行以下命令。

```sh
.venv/bin/python migrate.py
.venv/bin/python -m unittest -v
.venv/bin/fastapi run server.py --host 127.0.0.1 --port 8000
```

启动后打开 [Swagger UI](http://127.0.0.1:8000/api/docs) 或 [OpenAPI JSON](http://127.0.0.1:8000/api/openapi.json)。以这里的路径为准，FastAPI 命令行可能显示默认的 `/docs`。

默认读取 `.env.development.local`。只有显式设置 `APP_ENV=production` 才读取 `.env`。进程环境变量优先，执行迁移前应核对目标库。服务启动时不自动迁移。测试使用本机开发库内的临时 schema，运行账号需有数据库 CREATE 权限，结束后清理。

## 只读接口

| GET 路径 | 返回内容 |
| --- | --- |
| [`/api/home`](http://127.0.0.1:8000/api/home) | `studio`、`navigation`、`slides`、`selected`，已按 v2 展示顺序排列 |
| [`/api/photos?category=旅行`](http://127.0.0.1:8000/api/photos?category=旅行) | `categories` 和 `photos`。省略参数或传“全部”返回完整作品集，支持人像、情侣、旅行 |
| [`/api/photos/wind`](http://127.0.0.1:8000/api/photos/wind) | 按作品 ID 返回单张作品，与列表内的对象结构一致 |

作品沿用前端的 `id`、`name`、`category`、`alt`、`w`、`h`，另有 `category_en` 和 `src`。图片由前端站点的 `/photos/{id}.webp` 提供。不存在的作品返回 404，未知分类返回 422，数据库不可用或首页缺少必要内容返回 503。

## 数据维护

[初始迁移](migrations/001_home_v2.sql) 保存 v2 的示意内容。工作室、导航、分类和作品分别存放在 `studio`、`navigation`、`categories` 和 `photos`。作品集按 `photos.position` 排序。首页用 `home_placements` 引用作品，轮播和精选各自按 `position` 排序。“全部”仅用于筛选。

后续变更按文件名顺序追加 `002_*.sql` 等脚本。迁移器用事务锁串行执行，按 `schema_migrations` 中的文件名跳过已执行脚本，失败时整批回滚。已执行的脚本请保留原样。

[前端](../frontend/README.md)已在浏览器中接入上述三个接口。修改数据库后刷新页面查看，图片文件仍由前端静态目录提供。预约单仍由浏览器本地生成。
