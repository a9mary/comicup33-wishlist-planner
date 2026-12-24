# CP33 制品筛选页 · 心愿单功能规格（2026-12-24 小年确认）

数据来源：CPP 接口 GET /api/doujinshi/search.do?eventId=8244，需登录，total 截顶 10000，pageSize 上限 40。
全量抓取脚本：fetch-cp33-console.js（按 16 类型拆分，触顶按售卖状态/排序再拆，去重下载 cp33-doujinshi.json）。

## 已确认需求
- 卡片显示 hotCount（官网卡片 ❤ 数字；与心愿单人数是否完全一致待详情页抽查验证），可按此排序。
- 卡片有跳转 CPP 原详情页按钮：https://www.allcpp.cn/d/<doujinshiId>.do（去 CPP 加心愿单）。
  小页面内一键加入 CPP 心愿单不做（写操作需登录态，静态页跨站不可行）。
- 小页面自带心愿单：加入/移除，本地持久化，刷新不丢；独立心愿单视图。
- 每件心愿单制品可打 1–5 星迫切度（用户自定，可改）。
- 心愿单按「馆+排字母」分组排序（小年 2026-12-24 确认，就是走路顺序），
  如摊位号 贰T40 → 分组 贰馆 T 排；组内按迫切度降序、摊位号升序。
- 建议小图标三档，由迫切度 + hotCount + sellStatus + 是否首发（标题/标签含首发/首贩）组合：
  - 首摊必冲：迫切度 4–5 星且热度高，或仅供现场+首发。
  - 建议获取：迫切度 ≥3 星、热度中等。
  - 随缘看看：迫切度低、热度低。
  hotCount 阈值不用绝对值，按导入数据在同类型中的百分位定，规则定稿前给小年确认分布。
- 增量更新：全量为基线；之后用增量脚本抓 orderBy=0 最新创建 / orderBy=2 最近更新前几页，
  按 doujinshiId 合并（新增加入，老件更新 hotCount/摊位/状态），报告新增数与关注 IP 新品。
  增量发现不了下架/删除，需全量重跑对账。建议周六上午增量一次。

## 字段映射
doujinshiId→id/链接，doujinshiName→标题，type→类型，tag→标签(|分隔)，themeAlias→IP，
circleName→社团，authorList[].authorName→作者，eventList[0].position→摊位号，
eventList[0].positionName→摊位名，hotCount→热度，sellStatus/sellStatusCode→状态，
coverPicUrl→封面（前缀 https://imagecdn3.allcpp.cn/upload）。
无首发结构化字段，靠标题/标签文本识别。

## 小年确认全部用上的字段（2026-12-24）
doujinshiName 标题、type 类型、themeAlias 原作IP、tag 标签串、authorList 作者、
coverPicUrl 封面、hotCount 热度、sellStatus/Code 售卖状态、eventList 摊位号/摊位名。
doujinshiId 隐藏保留（链接/去重/增量），circleName 一并保留显示（找摊/同社团聚合）。

## 数据到手（2026-12-24 12:13 并行 v2）
115691 件（App 显示 117079，差 1388；仅卡片/状态4 分区触顶 10000，其余分区未触顶）。
原始 workspace/cp33/cp33-raw.json，瘦身 workspace/cp33/cp33-slim.json。
hot 分布：中位13 p80=69 p90=161 p95=304 p99=935 max=20341；首发文本识别 6286 件；无封面217；无摊位17。
关注 IP 件数与主馆：Ave Mujica 59（捌M/N）、超时空辉夜姬 56（捌N）、少女歌剧 74（捌M）、
哈利波特 773（肆L）、金牌得主 326（贰C/D）、任天堂 165（贰W/X）、迷宫饭 983（壹R/S）、
燕云十六声 2792（贰甲乙丙丁戊己）、人狼村之谜 44（肆G）、叶修 821（叁甲乙丙）、
罗小黑 1751（捌）、洛克王国 347（捌J）、棋魂 410（贰Q/R）、海猫 70（贰T/肆I）、
电锯人 68（贰U）、玛奇玛 24（贰U）、日车宽见仅 1 件（贰U）。
