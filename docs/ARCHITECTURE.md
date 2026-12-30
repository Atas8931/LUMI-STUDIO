# 技术架构

## 前端

+ node.js 24.21.0
+ Next.js
+ TypeScript


## 后端

+ Python 3.15.3
+ FastAPI


## 数据库

+ PostgreSQL 18

## 部署

**前端页面**
+ 在本机 `src/frontend` 运行 `NEXT_PUBLIC_API_BASE_URL='' npm run build`。只上传本次生产构建的 `out/` 内容。Nginx 提供静态页面，浏览器通过同源 HTTPS 请求 `/api`。

**后端 API**
+ Nginx 反向代理
    + 后端 API 都以 /api 开头
    + 独立站点 `/etc/nginx/sites-available/profile.atasworks.xyz` 将 `/api` 与 `/api/*` 转交给 `http://127.0.0.1:8001`。服务器上的 8000 由 TextLab 使用。本地开发仍使用 8000。

+ Systemd 常驻服务
    + 在服务器上写一份 lumi-studio-backend.service 文件，存放到 /etc/systemd/system/ 文件夹下。
    + 服务名称：lumi-studio-backend
    + 工作目录：[服务器后端部署目录](#服务器后端部署目录)
    + 运行环境：[服务器后端部署目录](#服务器后端部署目录)/.venv
    + 启动命令：`.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8001 --workers 1 --proxy-headers --forwarded-allow-ips 127.0.0.1`
    + 环境：systemd 设置 `APP_ENV=production`、`DATABASE_URL=postgresql:///lumi` 和本站 HTTPS 来源。服务用户 `lumi-studio` 通过本机 Unix 套接字和 PostgreSQL peer 认证读取 5 张业务表。迁移由库所有者 `lumi-prod` 执行，服务启动时不迁移。不要上传本地环境文件。
    + 其他要求：常驻系统运行、开机自启动

**自动化部署（待配置）**

首次上线通过 SSH 直接发布。后续计划使用 `.github/workflows/deploy.yml`。

+ 执行时机：每次 main 分支合并到新代码时
+ 工作流程：
    + SSH 连接服务器。如需配置 secrets、variables 等 github 环境变量，提供给我配置
    + 前端部署：构建前端页面，拷贝到[服务器前端部署目录](#服务器前端部署目录)
    + 后端部署：更新[服务器后端代码](#服务器后端部署目录)，应用待执行的迁移后运行 `systemctl restart lumi-studio-backend`，核对 `/api/home`。

## 域名
+ 域名：profile.atasworks.xyz
+ HTTPS 证书与自动续期：Let's Encrypt + certbot.timer，验证目录 `/var/www/lumi-acme`，续期后先检查 Nginx 配置再重载。

## 服务器项目目录
+ /home/lumi-studio

## 服务器前端部署目录
+ /home/lumi-studio/src/frontend/out

## 服务器后端部署目录
+ /home/lumi-studio/src/backend
