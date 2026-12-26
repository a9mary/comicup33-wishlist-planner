# 部署到自己的 Cloudflare 账号

先按 [README](README.md) 完成本地预览。需要 Node.js 22+ 和一个可使用 Workers 与 D1 的 Cloudflare 账号。

## 首次部署

1. 在项目根目录运行以下命令，确认登录的是目标账号。如果已存在同名库，先核对用途，避免对其他应用的数据库执行迁移。

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 create cp33-db
```

2. 复制 `wrangler.jsonc` 为 `wrangler.production.jsonc`，仅在副本里把全零的 `database_id` 改成上一步返回的 ID。将 `name` 改成自己账号内未使用的 Worker 名。保留绑定名 `DB` 和 `ASSETS`。如果更改了数据库名，同时更新 `package.json` 中的远端迁移命令。

3. 确认要公开的制品数据和部署账号。以下最后两条命令会修改远端数据库结构并发布网站。已有数据时请先备份。

```sh
npm run build
npm run check
npm run db:migrate:remote
npm run deploy
```

4. 打开 Wrangler 返回的网址，检查搜索、加入心愿单、路线和协作。Windows 下也可在准备好生产配置后使用 `02-deploy-cloudflare.bat` 构建、迁移和发布。

## 日常维护

- 修改代码或数据后重新构建、检查和预览。后续部署沿用同一数据库，无需重复创建。
- 本地端口被占用时可运行 `npm run dev -- --port 8899`，另开终端使用 `node test-team.cjs 8899` 测试。
- 本地使用 `wrangler.jsonc` 中的占位 ID。远程脚本只读 `wrangler.production.jsonc`。勿提交生产配置、API 令牌、协作码、数据库或私有输入。
- `dist/client/` 是公开资源目录。线上数据与本地模拟库独立。同步代码不会复制协作房间。
- 原有两份迁移创建协作和统计表。第三份迁移 `0002_personal_archives.sql` 新增个人云存档、历史版本和失败计数表。升级已有站点时，保留原域名和数据库绑定，备份后执行待应用的迁移，再发布新版。无需重新建库。
- 可选统计后台位于 `/admin/`。统计接口默认关闭。如需启用，用 `npx wrangler secret put ADMIN_KEY --config wrangler.production.jsonc` 设置至少 32 个字符的随机管理密钥。仅在本地查看统计可在本地迁移后运行 `node admin-local.cjs`，按终端提示访问。
