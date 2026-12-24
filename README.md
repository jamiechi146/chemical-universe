# CHEMICAL UNIVERSE

[English](README.en.md) · 中文

CHEMICAL UNIVERSE 是一个开源的化学学习网站，目的是打破知识付费，让每个人都能公平地获得优质的化学教育。网站最看重化学正确性，以及能直观看出“为什么”：反应在轨道层面为什么能发生，一个规律怎样从第一性原理推出来。

网站内容由 AI 辅助生成，尚未全部经过人工审核，可能有错误；发现错误请按下文“报告错误”提交。

- 源代码仓库：https://github.com/jamiechi146/chemical-universe
- 整体路线：`docs/ROADMAP.md`；进度：`docs/PROGRESS.md`

## 当前内容

- 首页 `#/`（临时样式）→ 化学库 `#/library`：N₂ 价层分子轨道能级图，每条能级对应一个学科（能级高低只是布局，不代表学科的重要程度）。
- 8 个学科都已注册，每个学科分“反应”和“知识”两部分；目录为空的部分显示“建设中”。
- 有机化学：反应 10 个模块、149 个反应全部完成（以 `docs/catalog.md` 为准）：取代 25、加成 20、消除 12、重排 15、周环 14、氧化 12、还原 13、羰基缩合与烯醇化学 16、自由基 8、金属有机与过渡金属催化 14。每个反应都有 3D 机理动画、轨道示意、弯箭头、能量剖面图（催化反应另有催化循环图）、分步说明、影响因素切换和 PNG 导出，并注明教材出处（书名、版次、章节）。
- 有机化学：知识 7 个模块、27 个条目全部完成（以 `docs/catalog/organic-knowledge.md` 为准）：结构与成键 8、酸碱 1、立体化学 4、构象 3、反应性与机理研究 6、结构测定 4、金属有机概念 1。每个条目是一个可交互的知识页（杂化轨道、Hückel 分子轨道、CIP 规则、构象能量、势能面、Hammett 图、NMR/IR/MS 谱图、电子计数等），曲线和数值由代码按写明的公式计算，文献数据注明出处。
- 无机化学：目录已定（反应 124 个、知识 89 个，见 `docs/catalog/inorganic-reactions.md` 和 `docs/catalog/inorganic-knowledge.md`），124 个反应已全部完成（12 个模块：酸碱与加合、主族中心的取代与水解、主族元素的氧化还原、缩合与多核化、平面四方形取代、八面体取代、电子转移、异构化与流变分子、配位配体的反应、有机金属基元反应、小分子活化与催化、配合物的光化学）；89 个知识条目也已全部完成（13 个模块：原子结构与周期性 6、分子的空间结构 2、对称性与群论 6、分子轨道 9、酸碱概念 6、晶体与固体 13、配合物的结构与稳定性 6、配体场理论 13、电子光谱 7、氧化还原与电子转移理论 5、主族元素的规律 2、有机金属成键 11、金属–金属键与簇合物 3）。
- 学科总览页左边是常驻的模块目录，右边一次只列一个模块；输入文字可以同时查找反应、知识和模块名，也可以按学段和审核状态筛选。条目页的左栏是整个学科的目录，带“上一条 / 下一条”。最近看过的 5 个条目只保存在本机。
- 学习路径 `#/paths`：有机化学 5 条（高中 1、大学 1、研究生 3）、无机化学 6 条（高中 1、大学 2、研究生 3），覆盖两科全部 389 个条目，按先修关系排序，每一步写明先学什么、后面哪里会用到；“学过了”的勾选只存在本机浏览器。
- 数据表 `#/data`：12 个分区已列出，目前完成 19 张表：元素周期表（含 118 个元素详情页）、同位素丰度、物理常数、单位换算、水中 pKa、¹H 与 ¹³C 化学位移、偶合常数、IR、MS、键解离能、键长、Hammett σ、环己烷 A 值、溶度积、水合阳离子的 pKa、配合物稳定常数、标准电极电势、晶格焓与水合焓；每张表都注明来源。前五张的数值来自 CIAAW、NIST、CODATA 和 IUPAC，由 `node scripts/fetch-tables.ts` 读取生成；溶度积、水合阳离子的 pKa、配合物稳定常数取自 NIST SRD 46，选值清单在 `src/data/tables/equilibria/*-picks.ts`，由 `node scripts/fetch-srd46.ts <解压后的数据库目录>` 逐行核对生成，电极电势、晶格焓由 NBS 热力学数据表算出，由 `node scripts/fetch-nbs.ts <nbs.csv> <minteq.v4.dat>` 核对生成。改动链接后再运行 `node scripts/gen-item-links.ts`；其余分区显示“建设中”。
- 关于 `#/about`、勘误记录 `#/errata`。
- 待核实与存在争议的内容见 `docs/UNCERTAIN.md`，已改正的错误见 `docs/ERRATA.md`。

## 本地运行

需要 Node.js 26 或更高版本（脚本直接用 `node` 运行 `.ts` 文件）。

```powershell
npm install        # 安装依赖（版本已锁定）
npm run dev        # 开发服务器 http://localhost:5173
npm run validate   # 数据校验
npm run test:e2e   # Playwright 端到端测试（会先构建；截图保存在 tests/screenshots/）
npm run catalog    # 修改 docs/catalog.md 后重新生成目录数据
```

第一次运行 e2e 前需要安装浏览器：`npx playwright install chromium`。

## 构建

```powershell
npm run build          # 类型检查并构建到 dist/
npm run preview        # 预览构建结果
npm run build:single   # 单文件版 release/chemical-universe.html（不进 git）
npm run test:single    # 用 file:// 打开单文件版逐个测试
```

`dist/` 使用相对路径和 hash 路由，可以放在任意静态服务器上运行，不需要联网，例如 `python -m http.server -d dist`。直接双击 `dist/index.html`（file:// 协议）时浏览器会阻止按需加载的模块；需要双击打开时用单文件版：它把全部 JS / CSS（含 three.js 和全部数据）内联进一个文件，代价是首次打开时一次性加载全部内容。

## 部署

部署平台是 GitHub Pages：`.github/workflows/pages.yml` 构建 `dist/` 并发布，只能在 GitHub 的 Actions 页面手动触发（workflow_dispatch）。发布前需要在仓库设置中把 Pages 的来源设为“GitHub Actions”。

每次提交和每个拉取请求都会运行 CI（`.github/workflows/ci.yml`）：`npm run validate`、`npm run build`、`npm run build:single`，以及站点 e2e 和受影响部分的 e2e。CI 不通过的不能合并。

## 语言

界面支持中文、English、日本語、Suomi，右上角下拉菜单切换；首次打开跟随浏览器语言（不在这四种之内时用英语）。网站名称 CHEMICAL UNIVERSE 不翻译。内容先只写中文，内容翻译暂停，缺译文时显示中文原文。翻译规范见 `CONTRIBUTING.md`。

## 报告错误与参与贡献

- 报告错误：在仓库的 Issues 中新建，选择“化学错误”或“网站问题”模板。网站的每个条目页都有“报告错误”链接，会自动带上页面位置。
- 参与贡献：见 [CONTRIBUTING.md](CONTRIBUTING.md)。外部贡献要先通过全部验证，并经维护者同意后合并。

## 开放数据

构建时（`npm run build`）把站内数据写到 `dist/open-data/`，也可以在“关于”页下载：

| 文件 | 内容 | 许可证 |
|---|---|---|
| `chemical-universe-open-data.zip` | 除水中 pKa 表以外的全部数据 | CC BY 4.0 |
| `chemical-universe-pka-water-cc-by-nc.zip` | 水中 pKa 表（选自 IUPAC 数据集） | CC BY-NC 4.0，不得商用 |
| `index.json` | 全部数据集的清单 | — |
| `<数据集>.json`、`<数据集>.csv` | 单个数据集：`reactions`、`knowledge`、`glossary`、`learning-paths`、`table-<表 ID>` | 见文件内 `licence` |

- **JSON**：`format`（格式版本）、`id`、`name`、`licence`、`licence_url`、`attribution`、`sources`（来源及其版权归属）、`columns`（每列的键名和中英文说明）、`rows`（每行一个对象，没有数据的为 `null`）。
- **CSV**：UTF-8（带 BOM），逗号分隔，第一行是列的键名，与 JSON 的 `columns` 相同；没有数据的为空；一格里有多个值时用 ` | ` 隔开。少数文字以 `=` 开头（例如 `=CH₂`），用 Excel 打开时请按“文本”导入，否则会被当成公式。
- 引自其他出版物的实测值（`table-*`）仍受原来源的条款约束。
- 代码在 `scripts/export/`；`npm run validate` 会把每个文件读回来与站内数据比较。

格式版本：

- **1.0**（2026-12-22）：首个版本，18 个数据集。以后数据集会随内容增加（目前 23 个），格式不变时版本号不变。

## 许可证

- **代码**：MIT，见 [LICENSE](LICENSE)。包括 `src/`（下列内容文件除外）、`scripts/`、`tests/`、配置文件，以及界面词典 `src/i18n/index.ts`。
- **内容**：CC BY 4.0，见 [LICENSE-CONTENT](LICENSE-CONTENT)。包括：
  - `src/data/**`：反应与知识的数据、目录、审核状态、勘误；
  - `src/i18n/names.ts`、`src/i18n/rx/**`：名称与反应说明的译文；
  - `docs/catalog.md`、`docs/catalog/**`、`docs/UNCERTAIN.md`、`docs/ERRATA.md`、`docs/books/**`；
  - `content/**`：书库笔记与图片（文件另有声明的除外）；
  - 由以上内容导出的开放数据（JSON / CSV）。
  - 例外：水中 pKa 表（`src/data/tables/equilibria/pka-water.generated.ts`）选自 IUPAC Digitized pKa Dataset，采用 CC BY-NC 4.0，不得商用。
- 第三方依赖及其许可证见 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)。

## 隐私

网站不使用任何统计、追踪或 cookie，运行时不向外部发送请求。语言、界面布局等设置只保存在用户本机的浏览器里。

## 新增内容

- 新增反应：在 `src/data/<subject_id>/<module_id>/<item_id>.ts` 新建一个文件，默认导出符合 `src/engine/types.ts` 中 `Reaction` 类型的对象；条目必须已在对应目录中（有机为 `docs/catalog.md`）。页面和引擎代码不用改。
- 审核状态记在 `src/data/review.ts`；只有维护者或其指定的审核人能把条目改为“已审核”。

## 文档

- `CLAUDE.md`：项目规则
- `docs/ROADMAP.md`：路线图
- `docs/spec/`：练习库、合成库、数据表、计算工具、术语表的规格
- `docs/catalog.md`：有机反应目录
- `docs/PROGRESS.md`：进度
- `docs/UNCERTAIN.md`：待核实事项
- `docs/ERRATA.md`：勘误记录
