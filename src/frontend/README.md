# Lumi Studio 摄影前端

## 本地联调

使用 Node.js 24、npm 和本机 Chrome。在项目根目录按[后端说明](../backend/README.md)配置开发库并执行迁移。两个终端分别从项目根目录启动服务。服务已运行时直接打开预览。

**终端一 · FastAPI**

```sh
cd src/backend
APP_ENV=development .venv/bin/fastapi run server.py --host 127.0.0.1 --port 8000
```

**终端二 · Next.js**

```sh
cd src/frontend
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3002
```

已安装依赖可跳过 `npm ci`。首次运行时将 `.env.example` 复制为 `.env.development.local`。本地接口地址为 `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`，末尾不加 `/api`。打开[首页](http://127.0.0.1:3002/)或[作品集](http://127.0.0.1:3002/)。修改端口时同步核对后端 `ALLOWED_ORIGINS`。

## 本地静态预览和测试

在 `src/frontend` 下执行。每次修改前端后重新生成 `out/`。

```sh
npm run build:local
npm run typecheck
npm run test:e2e
```

`build:local` 显式指定本机 8000 端口，避免普通构建读取其他环境的地址。Playwright 启动或复用本机 8000 的接口和 3038 的静态预览，需要已迁移的本地开发库和初始示例数据。自动启动的服务随测试退出。要持续浏览，请保持后端运行并执行以下命令。

```sh
python3 -m http.server 3038 --bind 127.0.0.1 --directory out
```

打开[静态预览](http://127.0.0.1:3038/)。浏览器测试会逐项对照真实响应和页面。异常、延迟、空结果及文案变化通过 Playwright 拦截请求模拟，无需改动开发库。

## 数据来源与发布边界

- 浏览器在页面加载后请求 `/api/home`，导航和首页共用响应。作品集按分类请求 `/api/photos`，全屏查看时请求 `/api/photos/{id}`。请求超过 8 秒可重试。详情失败时保留列表信息，可继续翻页。
- 片名、尺寸、类别、首屏文字及排序由 PostgreSQL 提供。修改数据后刷新页面查看。图片仍由 `public/photos/` 提供，文件名与数据库 ID 对应。上线前替换 AI 示例照片、核对裁切焦点、关于页自述和文案。
- 本地构建产物仅供本机预览。公开部署前需单独构建，并核对接口域名和协议。使用同源反向代理时可执行 `NEXT_PUBLIC_API_BASE_URL='' npm run build`，由站点转发 `/api`。
- 联系页仅在浏览器里校验并生成可复制的预约单，不向后台发送或保存表单数据。
