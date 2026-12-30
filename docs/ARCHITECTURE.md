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
+ 在 GitHub Actions 的 `src/frontend` 运行 `NEXT_PUBLIC_API_BASE_URL='' npm run build`。只上传本次生产构建的 `out/` 内容。Nginx 提供静态页面，浏览器通过同源 HTTPS 请求 `/api`。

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

**GitHub Actions 自动部署**

[私有仓库](https://github.com/Atas8931/LUMI-STUDIO) 的 [deploy.yml](../.github/workflows/deploy.yml) 在推送到 `main` 时触发，也可在 [Actions](https://github.com/Atas8931/LUMI-STUDIO/actions/workflows/deploy.yml) 选择 main 手动运行。发布串行执行，传输前核对提交仍为 main 最新版本。

1. GitHub 托管的 Ubuntu 在临时 PostgreSQL 18 中运行后端测试和迁移，再做前端本地接口构建、类型检查、Chrome 联调。清空测试构建后按同源配置重新导出。
2. [打包程序](../ops/package.py) 只收集静态导出、后端顶层运行模块、依赖清单、SQL 和提交号。通过已固定服务器主机公钥的 SSH 传输。禁止提交 `docs/server.md`、私钥和本地环境配置。
3. [服务器发布程序](../ops/lumi-release.py) 验证路径和迁移历史，按依赖清单摘要复用虚拟环境，变更时限内存安装。备份数据库，以 `lumi-prod` 迁移，再原子切换 `src` 软链接、重启本站后端，检查本机 API 及经 Nginx 的 HTTPS 页面和接口。
4. 本机健康检查失败会恢复上一版代码并重启服务。已提交的数据库变更保留，迁移应向后兼容。最后运行[公网验收](../ops/verify.py)，公网检查失败会使工作流报错，需要检查线上状态，不自动恢复数据库或回切代码。

**部署凭证与维护**

仓库 Settings → Secrets and variables → Actions 已配置以下仓库级项目。

| 类型 | 名称 | 来源 |
| --- | --- | --- |
| Secret | `SSH_PRIVATE_KEY` | 本机专用密钥 `~/.ssh/lumi_studio_github_actions`，对应公钥仅授权固定发布命令 |
| Variable | `SSH_HOST`、`SSH_PORT` | 本机 `docs/server.md` 的 HostName 与 Port |
| Variable | `SSH_USER` | 专用账号 `lumi-deploy` |
| Variable | `SSH_KNOWN_HOSTS` | 从已验证的管理员连接取得服务器 Ed25519 主机公钥，按 known_hosts 格式保存 |

- [初始化脚本](../ops/bootstrap.sh) 仅在原有手动部署上执行一次。服务器执行的是管理员安装的 `/usr/local/sbin/lumi-release`，工作流不能替换这个文件。修改接收程序后需管理员审核并单独同步。
- `/home/lumi-studio/src/REVISION` 记录部署提交。首次手动版保留在 `releases/manual`，之后保留最近 5 次成功发布。迁移前的数据库备份在 `/var/backups/lumi-studio/`，保留手动版及最近 10 个自动备份。
- 回滚前暂停发布，核对旧版本与数据库兼容。管理员在 `/home/lumi-studio` 执行下列命令，按需要将 `manual` 换为核对过的版本目录。恢复数据库可能覆盖新数据，应先另做备份并确认恢复范围。

```sh
cd /home/lumi-studio
target=/home/lumi-studio/releases/manual
test -x "$target/backend/.venv/bin/python" && test -s "$target/frontend/out/index.html" &&
  ln -s "$target" .rollback && mv -Tf .rollback src &&
  systemctl restart lumi-studio-backend
systemctl is-active lumi-studio-backend
curl -fsS --retry 6 --retry-connrefused https://profile.atasworks.xyz/api/home
```

## 域名
+ 域名：profile.atasworks.xyz
+ HTTPS 证书与自动续期：Let's Encrypt + certbot.timer，验证目录 `/var/www/lumi-acme`，续期后先检查 Nginx 配置再重载。

## 服务器项目目录
+ /home/lumi-studio

## 服务器前端部署目录
+ /home/lumi-studio/src/frontend/out

## 服务器后端部署目录
+ /home/lumi-studio/src/backend
