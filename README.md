# CP33 逛摊助手

**[在线试用](https://cp33.mary-go-round.workers.dev/)**　手机、电脑都能用，免安装、免注册。

展前列心愿单，现场按路线逛摊。同一摊的制品会排在一起，方便一次买齐。

## 三步上手

| ① 制品筛选 | ② 心愿单 | ③ 逛摊路线 |
| :---: | :---: | :---: |
| [![搜索 MyGO 并筛选图本，点爱心收藏][screen-filter]](docs/mobile/filter.png) | [![在心愿单给制品打星，点「规划路线」][screen-wishlist]](docs/mobile/wishlist.png) | [![逛摊路线：同摊合并，勾选已逛][screen-booth-route]](docs/mobile/booth-route.png) |

[screen-filter]: https://cdn.jsdelivr.net/gh/a9mary/comicup33-wishlist-planner@86b4bab1505cb9985db8f237fccd55b6ab8c3b2b/docs/mobile/filter.png
[screen-wishlist]: https://cdn.jsdelivr.net/gh/a9mary/comicup33-wishlist-planner@86b4bab1505cb9985db8f237fccd55b6ab8c3b2b/docs/mobile/wishlist.png
[screen-booth-route]: https://cdn.jsdelivr.net/gh/a9mary/comicup33-wishlist-planner@86b4bab1505cb9985db8f237fccd55b6ab8c3b2b/docs/mobile/booth-route.png

1. **搜制品**　搜「MyGO」找本子和吧唧，也能搜作者、社团或摊位号。
2. **加心愿单**　点爱心收藏，越想要就打越多星。点「计划」可记价格、数量和开摊时间。
3. **逛摊**　打开「心愿单」→「规划路线」。逛完勾「已逛」，买到就「盖戳」。

首摊建议参考星级、热度和首发情况。你也可以在「计划」里自己选首摊。排队和库存以现场为准。

## 逛展小贴士

- **换设备**　清单默认只保存在当前浏览器。开启[云存档](个人云存档说明.md)，等「已同步」后，用密钥在新设备恢复。
- **分头买**　点「协作」生成协作码，和朋友同步进度。**只分享协作码，别分享云存档密钥。**
- **怕没信号**　出发前点「备好离线版」或「导出 Excel」。同步进度需要联网。

---

## 在自己的电脑上运行（可选）

只想查制品、做清单，直接用[在线版](https://cp33.mary-go-round.workers.dev/)即可。以下步骤供想在本机运行或自行部署的人使用。

### 选择数据

- **默认示例**　仓库附带 36 件虚构制品和示例地图。启动后搜索「月光邮局」可看到 6 条结果。示例摊位不能用于现场导航。
- **CP33 完整数据包**　从 [v14.0.0 Release](https://github.com/a9mary/comicup33-wishlist-planner/releases/tag/v14.0.0) 下载 `CP33-Full-Data-v14.zip`。克隆仓库后、构建前，按照包内《README-数据包安装说明.md》解压到与 `package.json` 同级的目录，覆盖 `client/venue.js`。数据包含 116,803 件制品、12,468 条扩展详情及场馆分区、街道、企业摊位和设施配置。

### 安装和启动

安装 Node.js 22 或更新版本及 npm。旧版历史包含大文件，首次下载建议浅克隆。

```sh
git clone --depth 1 https://github.com/a9mary/comicup33-wishlist-planner.git
cd comicup33-wishlist-planner
npm ci
npm run build
npm run check
npm run db:migrate:local
npm run dev
```

打开终端显示的地址，通常是 [http://localhost:8787](http://localhost:8787)。本地预览使用独立的 D1 模拟数据库，无需 Cloudflare 账号。按 Ctrl+C 停止。

Windows 用户执行一次 `npm ci` 后，可以双击 `01-local-preview.bat`。如需测试协作，在端口 8787 上运行预览，另开终端执行 `node test-team.cjs`。测试会创建并关闭一个本地房间。

构建后执行 `npm test` 可检查搜索、逛摊建议、数据库迁移和云存档。浏览器测试需要 Microsoft Edge 和 Playwright，先执行 `npm install --no-save playwright`，再运行 `npm run test:browser`。这些测试使用随仓库附带的示例数据或上述完整数据包。

## 替换为自己的数据

1. 按 [示例目录](examples/catalog.json) 准备根目录下的 `catalog.local.json`。每条制品的 `id` 需为唯一正整数，`count` 与 `list` 长度一致。类型范围见 [build.cjs](build.cjs)。不提供封面时用空字符串。
2. 可选的 `details.local.json` 参照 [详情示例](examples/details.json)，通过相同的 `id` 关联。当前图片和外链按 CPP 的路径规则处理，替换数据源时请同步更新 `client/field.js`、`client/app.js`、`client/workbook.js` 和 `import-details.cjs`。
3. 在 [client/venue.js](client/venue.js) 修改场馆分区和企业摊信息。运行 `npm run build` 重新生成索引，再启动预览。构建会重写 `dist/` 中的生成文件，请保留原始输入。

`*.local.json` 已被 Git 忽略。**部署后，构建出的制品数据可被公开下载**，只使用有权公开分享的内容。完整制品目录、扩展详情和真实场馆配置通过 GitHub Releases 的数据包分发，真实协作数据库和个人云存档均不包含在内。

## 部署与数据说明

完整功能使用 Cloudflare Workers + D1，见 [部署指南](README-CLOUDFLARE.md)。提交到 GitHub 本身不会执行部署脚本。

个人清单默认保存在当前浏览器中。开启协作后，共享清单内容会写入部署者的 D1，持有协作码的人可以读写。房间在创建或最后一次成功写入后 30 天过期，过期记录后续分批清理。请勿公开协作码、邀请链接和含有私人信息的截图。

开启个人云存档后，清单、路线和偏好会保存到服务器，持有密钥的人可以读取、修改或删除存档。搜索时，服务器会收到关键词和相关筛选条件。站点按日汇总打开次数及清单、路线、地图使用次数，可在页脚关闭匿名统计。访问外部图片和详情时会连接相应的第三方站点。

## 开发与许可

前端源文件位于 `client/`，后端入口位于 `worker/index.js`。数据库迁移见 `drizzle/`。修改源文件后重新构建。欢迎通过 [Issues](https://github.com/a9mary/comicup33-wishlist-planner/issues) 报告问题，或从功能分支提交 Pull Request。

项目原创代码按 [MIT 许可证](LICENSE) 发布。内置二维码库保留[原作者声明](THIRD_PARTY_NOTICES.md)。第三方图片、作品、商标和展会资料不属于项目的 MIT 授权范围。

© 2026 mary-go-round（a9mary）
