# CP33 制品检索、心愿单与逛摊路线

把想买的制品放进心愿单，按场馆、摊位和优先级规划路线。和朋友分头逛时，可以用协作码同步购买进度。

**开源版附带 36 条虚构制品和一张示例地图。** 运行后搜索「月光邮局」可以看到 6 条结果。打开第一件制品，加入心愿单并打星，再进入「心愿单」查看路线。示例摊位不能用于现场导航。

## CP33 完整数据包

仓库代码默认附带 36 条虚构示例制品和示例地图。需要使用完整版时，请到 [v14.0.0 Release](https://github.com/a9mary/comicup33-wishlist-planner/releases/tag/v14.0.0) 下载 `CP33-Full-Data-v14.zip`，并按压缩包内的《README-数据包安装说明.md》解压到仓库根目录。完整数据包含 116803 件制品、12468 条扩展详情和真实场馆地图。

数据包包含 116803 条制品基础数据、12468 条扩展详情，以及真实场馆分区、街道、企业摊位和设施配置。把 ZIP 的全部内容解压到仓库根目录，也就是与 `package.json` 同级，解压时覆盖 `client/venue.js`，再按下方“在本机运行”的步骤构建和启动。构建成功时应显示制品 116803 条、扩展详情 12468 条。

## 有哪些功能

- 按关键词、IP、类型、首发、场馆和售卖状态筛选，支持关注和屏蔽 IP。
- 记录优先级、购买数量、预算、实付、开售时间和备注。可导出 Excel 和备份清单。
- 查看场馆分区、按摊位安排行程、标记已逛和购买状态，可选离线缓存。
- 通过二维码或链接加入共享清单，显示近期活跃人数，支持并发修改和房主关闭房间。

## 在本机运行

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

## 替换为自己的数据

1. 按 [示例目录](examples/catalog.json) 准备根目录下的 `catalog.local.json`。每条制品的 `id` 需为唯一正整数，`count` 与 `list` 长度一致。类型范围见 [build.cjs](build.cjs)。不提供封面时用空字符串。
2. 可选的 `details.local.json` 参照 [详情示例](examples/details.json)，通过相同的 `id` 关联。当前图片和外链按 CPP 的路径规则处理，替换数据源时请同步更新 `client/field.js`、`client/app.js`、`client/workbook.js` 和 `import-details.cjs`。
3. 在 [client/venue.js](client/venue.js) 修改场馆分区和企业摊信息。运行 `npm run build` 重新生成索引，再启动预览。构建会重写 `dist/` 中的生成文件，请保留原始输入。

`*.local.json` 已被 Git 忽略。**部署后，构建出的制品数据可被公开下载**，只使用有权公开分享的内容。完整制品目录、扩展详情和真实场馆配置通过 GitHub Releases 的数据包分发，不直接提交到代码仓库；真实协作数据库不在数据包内。

## 部署与数据说明

完整功能使用 Cloudflare Workers + D1，见 [部署指南](README-CLOUDFLARE.md)。提交到 GitHub 本身不会执行部署脚本。

个人清单默认保存在当前浏览器中。开启协作后，共享清单内容会写入部署者的 D1，持有协作码的人可以读写。房间在创建或最后一次成功写入后 30 天过期，过期记录后续分批清理。请勿公开协作码、邀请链接和含有私人信息的截图。

站点按日汇总打开次数及清单、路线、地图使用次数。可在页脚关闭匿名统计。访问外部图片和详情时会连接相应的第三方站点。

## 开发与许可

前端源文件位于 `client/`，后端入口位于 `worker/index.js`。数据库迁移见 `drizzle/`。修改源文件后重新构建。欢迎通过 [Issues](https://github.com/a9mary/comicup33-wishlist-planner/issues) 报告问题，或从功能分支提交 Pull Request。

项目原创代码按 [MIT 许可证](LICENSE) 发布。内置二维码库保留[原作者声明](THIRD_PARTY_NOTICES.md)。第三方图片、作品、商标和展会资料不属于项目的 MIT 授权范围。

© 2026 mary-go-round（a9mary）
