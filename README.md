# CP33 逛摊助手｜查制品、列心愿单、排路线

**[点这里在线试用](https://cp33.mary-go-round.workers.dev/)**　手机、电脑都能打开，无需安装或注册。

去 CP33 之前，可以用它查喜欢的本子、徽章和其他周边在哪个摊位卖。把想买的东西放进心愿单，它会把同一摊位的制品排在一起，帮你决定先去哪一摊。到了现场，买完一件就能做个标记。

## 第一次用，试试这三步

1. **搜一搜**　在搜索框输入作品名，比如「崩铁」，也可以搜作者、社团或摊位号。只想找徽章？依次点「周边」→「徽章」。
2. **点爱心，打星**　点制品卡片上的爱心就能加入心愿单。越想要就打越多星，点「计划」还能记下价格、数量和开摊时间。
3. **排路线**　打开「心愿单」→「规划路线」，按场馆和摊位查看行程。逛完一摊就勾选「已逛」，也可以用「盖戳」标记「买到了」或「已买待取」。

**先去哪一摊？** 工具会结合你的星级、制品热度和首发情况给出建议。「首摊」就是建议最先去的摊位。你可以在「计划」里查看理由或自己指定首摊。热度无法反映实时排队人数和库存，摊位、价格和余量请以摊主及现场公告为准。

## 换手机、和朋友分头逛，或担心现场没信号？

- **电脑上选，手机上看**　个人清单默认只保存在当前浏览器。在心愿单点「开启或恢复云存档」，创建后保存密钥或密钥卡。等显示「已同步」，再用手机打开同一网址恢复。[查看云存档说明](个人云存档说明.md)
- **和朋友分头买**　点「协作」→「生成协作码」，把协作码或二维码发给同行的朋友。大家能一起更新购买进度，避免买重。**个人云存档密钥请自己保管，别当作协作码分享。**
- **现场信号不好**　出发前点「备好离线版」，也可以点「导出 Excel」，把心愿单和逛摊路线存到手机里。云存档和协作同步需要联网。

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
