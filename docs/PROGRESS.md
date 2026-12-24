# 进度（PROGRESS）

每次新会话先读本文件，从“下一步”继续。整体阶段顺序见 `docs/ROADMAP.md`。

## 当前阶段（2026-11-26）

- 路线图阶段 1“结构调整”已完成：首页（临时样式：标题、化学库入口、全站搜索、语言切换）、化学库 `#/library`（N₂ 价层分子轨道能级图，8 个学科入口，样式和可点击宽度一致）、学科总览分“反应 / 知识”两部分、注册表登记全部 8 个学科（目录为空的部分显示“建设中”）、关于页 `#/about`、页脚（关于入口）、保留路由词的“建设中”占位页。
- 路线图阶段 2“公开基础”已完成（未推送、未部署）：
  - 仓库：https://github.com/jamiechi146/chemical-universe（公开，2026-12-22 确认）；部署平台：GitHub Pages（`.github/workflows/pages.yml`，只能手动触发）。
  - `LICENSE`（MIT）、`LICENSE-CONTENT`（CC BY 4.0，引用官方法律文本链接）、`THIRD_PARTY_LICENSES.md`；中英双语 README、CONTRIBUTING（含翻译规范）；issue 模板（化学错误 / 网站问题）与 PR 模板。
  - 条目页“报告错误”链接（自动带上页面位置和当前关键帧）；审核状态 `src/data/review.ts`（条目页徽标、总览页筛选）；勘误页 `#/errata`（读取 `docs/ERRATA.md`）。
  - 无障碍：3D 视图可用键盘操作（方向键旋转、+ / − 缩放、0 复位）并有文字替代说明；浅色文字调深以满足 WCAG AA 对比度（脚本检查 8 个页面）。
  - CI：`.github/workflows/ci.yml`（validate、build、build:single、站点 e2e、受影响模块的 e2e，见 `scripts/ci-affected.ts`）；推送到 GitHub 后才能确认实际运行。
  - 按维护者要求，页脚不显示 AI 辅助生成声明（只在“关于”页说明）。
- 内容翻译暂停（CLAUDE.md“多语言”）：已有的取代模块译文保留，其余缺译文时显示中文原文。

- 阶段 3 进行中（方案见 `docs/proposals/stage-3.md`，已批准）：
  - 3a 已完成：Markdown（markdown-it 15.0.3）与公式（KaTeX 0.19.1）在构建时渲染，`import x from '….md?note'`（`scripts/notes/`）；支持标题、加粗、列表、表格、callout、行内与独立公式（含 `	ag{}`）、代码块、`[[wikilink]]`、`![[图片]]`；无法渲染的插件语法按代码块显示并列入汇报；公式渲染失败即构建失败。只打包 woff2 字体。示例页 `#/dev/markdown`（不进导航）。
  - 3b 已完成：术语表 `#/glossary`（搜索、按学科筛选、按当前界面语言排序；显示当前语言 + 英文，英文界面显示英文 + 中文）；术语数据 `src/data/glossary/<subject>.ts`，首批有机 42 个（现为有机 143 个、无机 181 个）；机理页分步说明与注意事项中每个术语的第一次出现可悬停、聚焦或点击查看卡片。日文、芬兰语写法多数为 AI 拟定、标“待核实”（见 `docs/UNCERTAIN.md`）。
  - 3c 已完成：知识页框架——数据类型 `Knowledge`（`src/knowledge/types.ts`，与 `Reaction` 并列，已完成的 149 个文件不受影响）、可视化类型注册表（按需加载）、知识页布局（左栏列表、中间可视化、右栏结论 / 公式 / 约定 / 分步说明 / 链接 / 先修 / 出处、底部参数与 PNG 导出；两栏可折叠、可调宽，与机理页共用 `src/pages/panels.ts`）。第一种可视化类型“原子轨道”：类氢实轨道（n ≤ 5，Z ≤ 6），Web Worker 中按公式采样并用 marching cubes 求 ±ψ 等值面，径向节面球面、θ 锥面 / xy 平面、φ 平面，R(r) 与 r²R²(r) 曲线；z 轴朝上。validate 检查径向节面数 n−l−1、角向节面数 l、归一化和有限值。示例页 `#/dev/knowledge`（出处待补）。正式知识条目要等知识目录审批。
  - 3d 已完成：OpenChemLib 9.26.0（BSD-3-Clause，`src/chem/structure.ts`，只在需要的页面按需加载）：SMILES 解析、2D 结构式（SVG）、分子式、规范 SMILES、立体中心 CIP 标记、按 ID code 判断两个结构是否相同（含立体化学）、结构编辑器（CanvasEditor）。示例页 `#/dev/structure`。单文件版因此增大到约 5.9 MB。
  - 3f 已完成：离线安装（PWA，不加依赖，`scripts/pwa/vite-plugin.ts` + `src/pwa.ts`）：构建时生成 manifest、图标（SVG 与 192 / 512 PNG）和 `sw.js`；预缓存首页外壳，按需加载的内容第一次打开后缓存，断网时导航回落到缓存的首页；新版本等用户点击“有新版本，点此刷新”后才接管。开发服务器和单文件版不注册 service worker。e2e：断网后已访问的页面仍能打开。
  - 3e 已完成（只出报告）：`docs/proposals/compute-feasibility.md`。原型（不进网站）在本机实测：RHF/STO-3G H₂ −1.116714 Eₕ（与参考值一致）、H₂O 0.11 s、C₂H₄ 0.88 s、苯 24 s（未优化）；Hückel N=100 0.04 s；OpenChemLib MMFF94s 37 原子 1.35 s。推荐先做浏览器内计算（Hückel / EHT / STO-3G，上限约 40 个基函数；MMFF94s），再做本机服务（PySCF + xtb），等你确认。

## 下一步

- 阶段 4（有机纵线）进行中。
  - 2026-11-26 已批准并实施：有机知识目录 `docs/catalog/organic-knowledge.md`（7 个模块、27 个条目，生成 `src/data/organic/knowledge-catalog.generated.ts`，总览页列出，全部“待添加”）；有机反应目录“学段”列（高中 12、大学 91、研究生 46），总览页可按学段和审核状态筛选。知识目录待确认问题第 5、7 条留待以后决定。
  - 2026-11-26 已批准：扩展方案 `docs/proposals/organic-knowledge-extension.md`（12 种新可视化类型、共用改动、试点 OG-K06 与 OG-K10）。试点已完成，待确认。
- 阶段 4 其余部分的顺序（每一步做完停下等确认）：
  1. 知识目录审批 → 扩展方案（逐一说明 12 种可视化类型）→ 试点 1–2 个条目 → 分批实现。
  2. 学段列：已完成。
  3. 149 个反应补出处：出处放在单独的数据文件（不改已完成的 149 个文件），按教材章节逐条核对，拿不准的标“出处待补”。先交方案。2026-12-22：**已完成**：5 本教材的 PDF 在本机 `课本/`（不进 git）；149 个反应共 399 条出处，全部对照书的目录和正文核对过。原始论文留到第二轮。
  4. 合成库有机分区（`docs/spec/synthesis.md`）：实现方案 → 内容清单 → 试点 → 分批。2026-12-22 暂时搁置：方案未写，内容也要等参考书 PDF。
  5. 数据表：与有机相关的分区及元素与周期表分区（`docs/spec/data-tables.md`）：实现方案 → 内容清单 → 试点 → 分批。2026-12-22 方案 `docs/proposals/data-tables.md` 已全部批准；内容清单 `docs/data/tables-organic.md`（15 张表）已批准；试点 T01 周期表已完成，待确认。
  6. 有机术语表补全（随内容同步补充）：2026-12-22 由 42 个补到 143 个，只收站内实际出现的词；芬兰文 12 个已由 Finto（芬兰国家图书馆词表）核实，其余日文、芬兰文写明佐证并标“待核实”。
  7. 有机学习路径（先修关系生成，审批前显示“草案”）。2026-12-22 方案 `docs/proposals/learning-paths.md` 已批准并实现：5 条路径覆盖 176 个条目；先修条目写在 `docs/catalog.md` 新列；数据 `src/data/paths/organic.ts`，计算 `src/paths.ts`，页面 `src/pages/paths.ts`；“学过了”只存本机浏览器（`cu.learnt`）。各阶段的说明文字待审核。
  8. 开放数据导出（先导出有机内容）。2026-12-22 **已完成**：18 个数据集，各有 JSON 和 CSV；主包 CC BY 4.0，水中 pKa 单独打包（CC BY-NC 4.0）。代码 `scripts/export/`，构建时写到 `dist/open-data/`，单文件版把两个包放在页面里；入口在“关于”页；格式版本 1.0 写在 README。以后新增数据集：在 `scripts/export/datasets.ts` 加一项，并在 README 记一行版本。
- 2026-12-22 已推送到 GitHub（公开仓库）。待确认：首次部署；引用数据的版权条款。

## 站点框架

- 通用引擎：`src/engine/`（关键帧插值、分支路径、催化循环、光激发标记、影响因素切换；切换反应时释放 geometry / material / texture；查看页与 three.js 按需加载）。
- 注册表 `src/registry.ts`：8 个学科，每个学科有反应和知识两部分；数据路径 `src/data/<subject>/<module>/<item>.ts`，反应目录模块 `src/data/<subject>/catalog.generated.ts`，知识目录模块 `src/data/<subject>/knowledge-catalog.generated.ts`（目前只有有机）。
- 多语言：中文 / English / 日本語 / Suomi，右上角下拉切换；首次访问跟随浏览器语言（其余用英语），选择保存在本机。界面词典 `src/i18n/index.ts`，名称 `src/i18n/names.ts`，反应说明的译文 `src/i18n/rx/<lang>/<module>.ts`（按路径对应原文，缺译文时显示中文）。`node scripts/i18n-extract.ts <module> <lang>` 列出未翻译的原文。
- 机理页左右两栏可折叠，三栏宽度可拖动调整（双击分隔条复位），布局保存在本机。
- 校验：`npm run validate`；e2e：`npm run test:e2e`（截图在 `tests/screenshots/`，不提交）；单文件版：`npm run build:single`、`npm run test:single`。

## 有机化学

### 反应（149 / 149，已完成）

取代反应模块 25 / 25 全部完成；加成反应模块 20 / 20 全部完成；消除反应模块 12 / 12 全部完成；重排反应模块 15 / 15 全部完成；周环反应模块 14 / 14 全部完成（含试点 P01）；氧化反应模块 12 / 12 全部完成；还原反应模块 13 / 13 全部完成；羰基缩合与烯醇化学模块 16 / 16 全部完成；自由基反应模块 8 / 8 全部完成；金属有机与过渡金属催化模块 14 / 14 全部完成（含试点 M04）。

| 编号 | id | 名称 | 批次 |
|---|---|---|---|
| S01 | `substitution/sn2` | 双分子亲核取代（SN2） | 阶段 1 |
| S02 | `substitution/sn1` | 单分子亲核取代（SN1，背面 / 正面分支） | 第 1 批 |
| S03 | `substitution/sni` | 分子内亲核取代（SNi） | 第 1 批 |
| S04 | `substitution/sn2-prime` | 烯丙位双分子亲核取代（SN2′） | 第 1 批 |
| S05 | `substitution/sn1-prime` | 烯丙基重排单分子取代（SN1′，C1 / C3 分支） | 第 1 批 |
| S06 | `substitution/ngp` | 邻基参与 | 第 1 批 |
| S07 | `substitution/nitration` | 硝化（Nitration） | 阶段 1 |
| S08 | `substitution/halogenation` | Lewis 酸催化卤代 | 第 2 批 |
| S09 | `substitution/sulfonation` | 磺化（可逆） | 第 2 批 |
| S10 | `substitution/fc-alkylation` | 傅–克烷基化（含 1,2-H 迁移） | 第 2 批 |
| S11 | `substitution/fc-acylation` | 傅–克酰基化 | 第 2 批 |
| S12 | `substitution/ipso` | 本位取代（质子脱硅） | 第 2 批 |
| S13 | `substitution/snar` | 加成–消除芳香亲核取代（SNAr） | 阶段 1 |
| S14 | `substitution/benzyne` | 苯炔机理（C1 / C2 加成分支） | 第 3 批 |
| S15 | `substitution/srn1` | 自由基链式芳香亲核取代（SRN1） | 第 3 批 |
| S16 | `substitution/sn1-ar` | 芳基重氮盐经芳基正离子取代（SN1(Ar)） | 第 3 批 |
| S17 | `substitution/sandmeyer` | 桑德迈尔反应 | 第 3 批 |
| S18 | `substitution/vns` | 替代亲核取代（VNS） | 第 3 批 |
| S19 | `substitution/radical-halogenation` | 烷烃自由基卤代（链引发 / 增长 / 终止） | 第 4 批 |
| S20 | `substitution/nbs` | NBS 烯丙位溴代 | 第 4 批 |
| S21 | `substitution/acyl-substitution` | 亲核酰基取代（碱促进 / 酸催化分支） | 第 4 批 |
| S22 | `substitution/alpha-halogenation` | 酮的 α-卤代（碱 / 酸分支） | 第 4 批 |
| S23 | `substitution/se2` | 双分子亲电取代（SE2，前面进攻） | 第 4 批 |
| S24 | `substitution/se1` | 单分子亲电取代（SE1，两面分支） | 第 4 批 |
| S25 | `substitution/si-substitution` | 硅中心亲核取代 | 第 4 批 |
| A01 | `addition/hx-addition` | 烯烃加卤化氢（Markovnikov） | 加成第 1 批 |
| A02 | `addition/acid-hydration` | 烯烃酸催化水合 | 加成第 1 批 |
| A03 | `addition/halogen-addition` | 卤素加成（溴鎓离子，反式） | 加成第 1 批 |
| A04 | `addition/halohydrin` | 卤醇生成（区域选择性） | 加成第 1 批 |
| A05 | `addition/oxymercuration` | 羟汞化–脱汞（两阶段分支） | 加成第 1 批 |
| A06 | `addition/hydroboration` | 硼氢化–氧化（两阶段分支） | 加成第 2 批 |
| A07 | `addition/diene-hx` | 共轭二烯 1,2-/1,4-加成（动力学 / 热力学分支） | 加成第 2 批 |
| A08 | `addition/radical-hbr` | HBr 自由基加成（链增长两步） | 加成第 2 批 |
| A09 | `addition/alkyne-hx` | 炔烃加卤化氢（乙烯基正离子） | 加成第 2 批 |
| A10 | `addition/alkyne-hydration` | 炔烃水合（Hg²⁺；汞催化加水 / 互变两阶段） | 加成第 3 批 |
| A11 | `addition/alkyne-hydroboration` | 炔烃硼氢化（硼氢化 / 烯醇→醛两阶段） | 加成第 3 批 |
| A12 | `addition/cyanohydrin` | 氰醇生成（碱催化） | 加成第 3 批 |
| A13 | `addition/acetal` | 缩醛生成（酸催化，7 个基元步骤） | 加成第 3 批 |
| A14 | `addition/imine` | 亚胺生成（pH 4–5，6 个基元步骤） | 加成第 4 批 |
| A15 | `addition/felkin-anh` | Felkin–Anh 与螯合控制（主 / 次 / 螯合三分支） | 加成第 4 批 |
| A16 | `addition/michael` | 迈克尔加成 | 加成第 4 批 |
| A17 | `addition/corey-chaykovsky` | 硫叶立德环氧化 | 加成第 4 批 |
| A18 | `addition/simmons-smith` | Simmons–Smith 环丙烷化 | 加成第 5 批 |
| A19 | `addition/dichlorocarbene` | 二氯卡宾加成 | 加成第 5 批 |
| A20 | `addition/carbene-spin` | 单线态 / 三线态卡宾（两分支） | 加成第 5 批 |
| E01 | `elimination/e2` | E2（新薄荷基氯 / 薄荷基氯，三分支） | 消除第 1 批 |
| E02 | `elimination/e1` | E1（2-甲基-2-丁醇脱水，两分支） | 消除第 1 批 |
| E03 | `elimination/e1cb` | E1cB（羟醛产物脱水） | 消除第 1 批 |
| E04 | `elimination/zaitsev-hofmann` | Zaitsev / Hofmann（EtO⁻ / t-BuO⁻，四分支） | 消除第 1 批 |
| E05 | `elimination/hofmann-elimination` | 霍夫曼消除（两分支） | 消除第 2 批 |
| E06 | `elimination/cope-elimination` | Cope 消除 | 消除第 2 批 |
| E07 | `elimination/ester-pyrolysis` | 酯热解（两分支） | 消除第 2 批 |
| E08 | `elimination/chugaev` | Chugaev 消除 | 消除第 2 批 |
| E09 | `elimination/selenoxide` | 硒氧化物消除 | 消除第 3 批 |
| E10 | `elimination/alpha-elimination` | α-消除（卡宾生成） | 消除第 3 批 |
| E11 | `elimination/dehalogenation` | 邻二卤代物脱卤（反式） | 消除第 3 批 |
| E12 | `elimination/alkyne-formation` | 双重脱卤化氢生成炔（三步） | 消除第 3 批 |
| R01 | `rearrangement/wagner-meerwein` | Wagner–Meerwein 重排（新戊基，Ag⁺ 促进） | 重排第 1 批 |
| R02 | `rearrangement/pinacol` | 频哪醇重排 | 重排第 1 批 |
| R03 | `rearrangement/tiffeneau-demjanov` | Tiffeneau–Demjanov 扩环 | 重排第 1 批 |
| R04 | `rearrangement/benzilic-acid` | 二苯乙醇酸重排 | 重排第 1 批 |
| R05 | `rearrangement/favorskii` | Favorskii 重排（环丙酮中间体，5 个基元步骤） | 重排第 2 批 |
| R06 | `rearrangement/wolff` | Wolff 重排（光解，协同迁移至烯酮） | 重排第 2 批 |
| R07 | `rearrangement/beckmann` | Beckmann 重排（环己酮肟 → 己内酰胺） | 重排第 2 批 |
| R08 | `rearrangement/hofmann-rearrangement` | Hofmann 重排（N-溴代酰胺 → 异氰酸酯） | 重排第 2 批 |
| R09 | `rearrangement/curtius` | Curtius 重排（热，协同） | 重排第 3 批 |
| R10 | `rearrangement/schmidt` | Schmidt 反应（亚胺重氮离子 → 己内酰胺） | 重排第 3 批 |
| R11 | `rearrangement/baeyer-villiger` | Baeyer–Villiger 氧化（Criegee 中间体） | 重排第 3 批 |
| R12 | `rearrangement/hock` | Hock 重排（异丙苯法，6 个基元步骤） | 重排第 3 批 |
| R13 | `rearrangement/fries` | Fries 重排（邻位，AlCl₃） | 重排第 4 批 |
| R14 | `rearrangement/stevens` | [1,2]-Stevens 重排（自由基对） | 重排第 4 批 |
| R15 | `rearrangement/wittig-12` | [1,2]-Wittig 重排（自由基对） | 重排第 4 批 |
| P01 | `pericyclic/diels-alder` | Diels–Alder 反应（内型 / 外型分支） | 阶段 1 |
| P02 | `pericyclic/diels-alder-regio` | Diels–Alder 区域选择性（“邻位”、内型） | 周环第 1 批 |
| P03 | `pericyclic/electrocyclic-4pi` | 4π 电环化（热顺旋 / 光对旋，两分支） | 周环第 1 批 |
| P04 | `pericyclic/electrocyclic-6pi` | 6π 电环化（热对旋 / 光顺旋，两分支） | 周环第 1 批 |
| P05 | `pericyclic/nazarov` | Nazarov 环化（5 个基元步骤） | 周环第 1 批 |
| P06 | `pericyclic/photo-2plus2` | 光化学 [2+2]（三线态双自由基） | 周环第 2 批 |
| P07 | `pericyclic/ketene-2plus2` | 烯酮 [2+2]（[π2s+π2a]） | 周环第 2 批 |
| P08 | `pericyclic/dipolar-cycloaddition` | 1,3-偶极环加成（Huisgen） | 周环第 2 批 |
| P09 | `pericyclic/cope` | Cope 重排（椅式过渡态） | 周环第 2 批 |
| P10 | `pericyclic/claisen` | Claisen 重排（芳香 Claisen + 互变） | 周环第 3 批 |
| P11 | `pericyclic/sigmatropic-15h` | [1,5]-H 迁移（同面） | 周环第 3 批 |
| P12 | `pericyclic/wittig-23` | [2,3]-Wittig 重排（信封式过渡态） | 周环第 3 批 |
| P13 | `pericyclic/ene` | 烯反应（1-丁烯 + 马来酸酐） | 周环第 3 批 |
| P14 | `pericyclic/cheletropic` | 螯变反应（丁二烯 + SO₂） | 周环第 3 批 |
| O01 | `oxidation/chromium-oxidation` | 铬(VI) 氧化醇（铬酸酯类 E2 消除） | 氧化第 1 批 |
| O02 | `oxidation/swern` | Swern 氧化（硫叶立德五元环消除） | 氧化第 1 批 |
| O03 | `oxidation/dess-martin` | Dess–Martin 氧化（三步） | 氧化第 1 批 |
| O04 | `oxidation/epoxidation` | 过氧酸环氧化（蝴蝶过渡态） | 氧化第 1 批 |
| O05 | `oxidation/sharpless-epoxidation` | Sharpless 不对称环氧化（单体简化模型，含催化循环） | 氧化第 2 批 |
| O06 | `oxidation/osmium-dihydroxylation` | OsO₄ 双羟基化（[3+2] + 两步水解，含催化循环） | 氧化第 2 批 |
| O07 | `oxidation/permanganate` | 高锰酸钾双羟基化 | 氧化第 2 批 |
| O08 | `oxidation/ozonolysis` | 臭氧化（Criegee 机理 + Me₂S 还原，4 个基元步骤） | 氧化第 2 批 |
| O09 | `oxidation/wacker` | Wacker 氧化（反式 / 顺式羟基钯化分支，含催化循环） | 氧化第 3 批 |
| O10 | `oxidation/periodate` | 高碘酸断裂邻二醇（环状高碘酸酯） | 氧化第 3 批 |
| O11 | `oxidation/riley` | Riley 氧化（ene → [2,3]-σ 迁移 → 水解） | 氧化第 3 批 |
| O12 | `oxidation/benzylic-oxidation` | 苄位侧链氧化（HAT + 氧回弹） | 氧化第 3 批 |
| D01 | `reduction/nabh4` | 硼氢化钠还原与 Luche 还原（环己酮 / 烯酮 1,4 / Luche 1,2 三分支） | 还原第 1 批 |
| D02 | `reduction/lialh4` | 氢化铝锂还原酯和酰胺（酯 / 酰胺两分支） | 还原第 1 批 |
| D03 | `reduction/dibal` | DIBAL-H 部分还原酯成醛（铝半缩醛 + 后处理） | 还原第 1 批 |
| D04 | `reduction/stereoselective-hydride` | 环己酮的立体选择还原（直立 / 平伏进攻两分支） | 还原第 1 批 |
| D05 | `reduction/catalytic-hydrogenation` | 多相催化氢化（Horiuti–Polanyi，表面示意，含循环图） | 还原第 2 批 |
| D06 | `reduction/lindlar` | Lindlar 部分氢化（顺式烯烃） | 还原第 2 批 |
| D07 | `reduction/dissolving-metal-alkyne` | 溶解金属还原炔烃（反式烯烃） | 还原第 2 批 |
| D08 | `reduction/birch` | 伯奇还原（苯甲醚） | 还原第 2 批 |
| D09 | `reduction/clemmensen` | Clemmensen 还原（有机锌 / 锌卡宾路径，存在争议） | 还原第 3 批 |
| D10 | `reduction/wolff-kishner` | Wolff–Kishner 还原（从腙开始，黄鸣龙改良） | 还原第 3 批 |
| D11 | `reduction/mpv-oppenauer` | MPV 还原 / Oppenauer 氧化（六元环负氢转移，含循环图） | 还原第 3 批 |
| D12 | `reduction/cbs` | CBS 不对称还原（简化催化剂骨架，含循环图） | 还原第 3 批 |
| D13 | `reduction/reductive-amination` | 还原胺化（NaBH₃CN，pH ≈ 6） | 还原第 3 批 |
| C01 | `carbonyl/enolate-control` | 烯醇负离子的生成：动力学与热力学控制 | 羰基第 1 批 |
| C02 | `carbonyl/enolate-c-o-alkylation` | 烯醇负离子的 C-烷基化与 O-硅基化 | 羰基第 1 批 |
| C03 | `carbonyl/aldol` | 羟醛加成与缩合（乙醛 → 巴豆醛，E1cB 脱水） | 羰基第 1 批 |
| C04 | `carbonyl/claisen-schmidt` | Claisen–Schmidt 交叉羟醛缩合（丙酮 + 苯甲醛） | 羰基第 1 批 |
| C05 | `carbonyl/zimmerman-traxler` | 硼烯醇羟醛反应（椅式过渡态；Z → syn，E → anti） | 羰基第 2 批 |
| C06 | `carbonyl/claisen-condensation` | Claisen 酯缩合（乙酸乙酯 → 乙酰乙酸乙酯） | 羰基第 2 批 |
| C07 | `carbonyl/dieckmann` | Dieckmann 缩合（己二酸二乙酯 → 2-氧代环戊烷甲酸乙酯） | 羰基第 2 批 |
| C08 | `carbonyl/malonic-acetoacetic` | 丙二酸酯合成（烷基化；六元环脱羧） | 羰基第 2 批 |
| C09 | `carbonyl/knoevenagel` | Knoevenagel 缩合（烯醇负离子路径；哌啶画成 NH₃） | 羰基第 3 批 |
| C10 | `carbonyl/mannich` | Mannich 反应（酸催化，烯醇进攻亚胺离子） | 羰基第 3 批 |
| C11 | `carbonyl/robinson` | Robinson 环化（Michael 加成；分子内羟醛缩合） | 羰基第 3 批 |
| C12 | `carbonyl/wittig` | Wittig 反应（无盐、非稳定叶立德，cis-OPA → Z） | 羰基第 3 批 |
| C13 | `carbonyl/hwe` | Horner–Wadsworth–Emmons（trans-OPA → E；膦酸酯乙基画成甲基） | 羰基第 4 批 |
| C14 | `carbonyl/stork-enamine` | Stork 烯胺反应（烯胺 + 丙烯腈，水使碳质子化） | 羰基第 4 批 |
| C15 | `carbonyl/cannizzaro` | Cannizzaro 反应（负氢转移；SET 路径存在争议） | 羰基第 4 批 |
| C16 | `carbonyl/benzoin` | 安息香缩合（CN⁻ 催化，极性反转） | 羰基第 4 批 |
| X01 | `radical/radical-cyclization` | 5-exo-trig 自由基环化（Bu₃SnH 链反应） | 自由基第 1 批 |
| X02 | `radical/barton-mccombie` | Barton–McCombie 脱氧（异丙基黄原酸酯） | 自由基第 1 批 |
| X03 | `radical/barton-decarboxylation` | Barton 脱羧（硫羟肟酸酯，芳构化驱动 N–O 断裂） | 自由基第 1 批 |
| X04 | `radical/kolbe` | Kolbe 电解（Pt 阳极记账，自由基偶联） | 自由基第 1 批 |
| X05 | `radical/pinacol-coupling` | 频哪醇偶联（Mg 两次单电子转移，螯合偶联） | 自由基第 2 批 |
| X06 | `radical/acyloin` | 偶姻缩合（Na，分子内偶联成环；二酮中间体存在争议） | 自由基第 2 批 |
| X07 | `radical/autoxidation` | 自动氧化（枯烯，链传递两步） | 自由基第 2 批 |
| X08 | `radical/hlf` | Hofmann–Löffler–Freytag（hν 均裂、1,5-HAT、C–Cl 形成） | 自由基第 2 批 |
| M01 | `organometallic/grignard` | 格氏试剂（对丙酮加成；Mg 表面生成分支） | 金属有机第 1 批 |
| M02 | `organometallic/organolithium` | 有机锂（锂–卤交换经 ate 络合物；对苯甲醛加成分支） | 金属有机第 1 批 |
| M03 | `organometallic/gilman` | Gilman 试剂共轭加成（π 络合 → Cu(III) → 还原消除） | 金属有机第 1 批 |
| M04 | `organometallic/suzuki` | 铃木偶联（含催化循环） | 阶段 1 |
| M05 | `organometallic/sonogashira` | 薗头偶联（钯循环 / 铜循环切换） | 金属有机第 1 批 |
| M06 | `organometallic/heck` | Heck 反应（中性路径：膦解离、顺式插入、旋转、顺式 β-H 消除，得 E 产物） | 金属有机第 2 批 |
| M07 | `organometallic/buchwald-hartwig` | Buchwald–Hartwig C–N 偶联（单膦 L·Pd，胺配位–去质子化–还原消除） | 金属有机第 2 批 |
| M08 | `organometallic/metathesis` | 烯烃复分解（Chauvin 机理，1,7-辛二烯关环） | 金属有机第 2 批 |
| M09 | `organometallic/wilkinson` | Wilkinson 氢化（氢化物路径，顺式加成） | 金属有机第 2 批 |
| M10 | `organometallic/noyori` | Noyori 不对称氢化（β-酮酯，内层单氢化物，(R)-BINAP → (R)-醇） | 金属有机第 3 批 |
| M11 | `organometallic/tsuji-trost` | Tsuji–Trost 烯丙基取代（两次翻转、净保持） | 金属有机第 3 批 |
| M12 | `organometallic/hydroformylation` | 氢甲酰化（Heck–Breslow，直链醛） | 金属有机第 3 批 |
| M13 | `organometallic/reformatsky` | Reformatsky 反应（锌烯醇盐，六元椅式过渡态） | 金属有机第 3 批 |
| M14 | `organometallic/monsanto` | 甲醇羰基化（Monsanto，SN2 式氧化加成决速） | 金属有机第 3 批 |

### 知识（27 / 27，已完成）

- 目录 `docs/catalog/organic-knowledge.md` 已批准（2026-11-26）：7 个模块、27 个条目。
- 扩展方案已批准（2026-11-26）。
- 试点已完成（待确认）：OG-K06 芳香性（`huckel`，`src/data/organic/structure-bonding/aromaticity.ts`）、OG-K10 手性与 CIP 规则（`molecule-3d`，`src/data/organic/stereochemistry/chirality-cip.ts`）。
  - 共用改动：知识条目路由 `#/organic/<module>/<item>`、总览页链接、全站搜索覆盖知识条目、`Knowledge.data`、`select` / `action` 参数、报错链接与审核状态。
  - 分子库：`src/knowledge/molecules/list.ts`（SMILES）→ `node scripts/gen-molecules.ts` 生成三维坐标；校验脚本用 OpenChemLib 核对 R/S。
  - 知识模块名和 27 个条目名补了英文名（供搜索和英文界面），日文、芬兰文暂缺（内容翻译暂停）。
- 试点已确认（2026-11-27）。
- 第 1 批已完成：K01 杂化轨道（`hybrid-orbital`）、K02 σ 键与 π 键（`mo-diagram` 双中心模式，重叠积分数值计算并与 Mulliken 解析式核对）、K03 超共轭（`mo-diagram` 超共轭模式）、K04 烯丙基、K05 直链共轭多烯（`huckel` 直链模式，π 电荷与键级）。结构与成键模块已完成 7 / 8（剩 K07、K08）。
- 学科总览页：反应、知识两部分和每个模块卡片都可以折叠，默认折叠；模块分列排布，展开一个模块不移动其他列。（2026-12-24 起被下面的新版取代）
- 2026-12-24 总览页和条目页左栏改版（样稿经维护者同意）：总览页左边是常驻目录（反应 / 知识 › 模块，带条目数），右边一次只列一个模块；顶部输入框同时查找反应、知识和模块名（按 / 键聚焦，回车打开第一条，搜索词写进地址 `?q=`，返回时还在）；学段改为按钮，审核状态筛选保留；最近看过的 5 个条目存在 localStorage `cu.recent`。条目页左栏是整个学科的目录（当前模块展开），底部有上一条 / 下一条；窄屏下目录收进“切换模块”按钮。共用代码在 `src/pages/tree.ts`；网址和 `?m=` 链接不变。
- 第 2 批已完成：K07 杂环芳香性（`huckel` 分子模式，Streitwieser 杂原子参数）、K08 前线轨道（`mo-diagram` FMO 模式）、K09 影响酸性的结构因素（新类型 `pka-ladder`，pKa 为文献值，部分标“待核实”）、K11 对映体 / 非对映体 / 内消旋体、K12 楔形式 / Newman / Fischer 投影（`molecule-3d` 的 isomers、projections 模式）。结构与成键、酸碱两个模块完成；立体化学完成 3 / 4。
- 第 3 批已完成：K13 前手性（`molecule-3d` prochiral 模式：Re/Si 面、pro-R/pro-S、氢负离子加成，结果与 OpenChemLib 核对）、K14 乙烷与丁烷构象、K15 环己烷与 A 值、K16 小环张力（新类型 `conformer-energy`，能量为文献值）、K17 势能面与 Hammond 假说（新类型 `energy-surface`，LEPS 模型体系）。立体化学、构象两个模块完成；反应性与机理研究完成 1 / 6。
- 第 4 批已完成：K18 Curtin–Hammett（`energy-surface` 动力学模式，一级反应体系精确解）、K19 Hammett 方程（新类型 `lfer-plot`，σ 取 Hansch–Leo–Taft 综述）、K20 动力学同位素效应（零点能模型）、K21 立体电子效应（`mo-diagram` 立体电子模式，异头效应标“存在争议”）、K22 Woodward–Hoffmann 规则（`huckel` 电环化模式）。反应性与机理研究模块完成。
- 第 5 批已完成：K23 ¹H NMR、K24 ¹³C NMR 与 DEPT（新类型 `nmr-spectrum`：一级多重峰、AB 精确解、DEPT 相位）、K25 红外光谱（新类型 `ir-spectrum`：H₂O、CO₂ 振动模式与红外活性，官能团特征吸收与 Hooke 估算）、K26 质谱（新类型 `ms-fragmentation`：m/z 与同位素峰簇由分子式计算）、K27 电子计数（新类型 `electron-count`：共价法与离子法）。
- 有机知识部分 27 / 27 全部完成（2026-11-27）。下一步按阶段 4 的顺序：149 个反应补出处——方案 `docs/proposals/reaction-sources.md` 已批准（2026-11-27）。已完成：书目登记 `src/data/sources/books.ts`（5 本，目录待填）、出处文件 `src/data/organic/reaction-sources.ts`（暂空）、机理页“出处”一节（无出处时显示“出处待补”）和校验。等你提供教材 PDF 路径或目录后，按模块填写，第一批为取代反应。

## 无机化学

- 2026-12-22 目录已批准：反应 124 个（12 个模块，`docs/catalog/inorganic-reactions.md`），知识 89 个（13 个模块，`docs/catalog/inorganic-knowledge.md`，逐章对照 Miessler 5e、Cotton 3e、Albright 2e、Crabtree 7e）。
- 2026-12-22 扩展方案已批准：`docs/proposals/inorganic-extension.md`（引擎改动 10 项、新可视化类型 17 种、站点改动；每批 5–9 个条目）。
- 2026-12-22 试点完成，等确认：IN-R062 内层机理（Taube 实验）、IN-K53 八面体配合物的分子轨道。
  - 引擎已做：E1 金属状态与自动核对、E2 d 轨道小图（`src/engine/dlevels.ts` 角重叠模型）、E4 环形轨道瓣、E5 旁观配体、E6 简化标记、E9 元素配色、E10 跨学科跳转。E3 的三中心键部分已随第 2 批完成，其余部分（金属–金属键、η 配位、σ 配合物）已在第 13 批之前完成，E8 已随第 3 批完成，E7 随第 18 批做。
  - 站点已做：目录解析、校验、出处、学习路径、数据导出和测试都按学科循环（`scripts/catalogs.ts`）；无机条目有英文名。
  - 计算：扩展 Hückel（`src/knowledge/eht.ts`），重叠积分与解析式一致到 10⁻⁷ 以内，O_h 对称性自动归类。
- 2026-12-22 反应第 1 批完成，**酸碱与加合反应模块 8 / 8**：质子转移、质子接力、Lewis 加合、水合离子水解、Al(OH)₃ 两性、CO₂ 水合、超强酸、受阻酸碱对。反应部分共 9 / 124。
  - 新增 `ionic` 字段（主族原子按离子法计数，用于 Al³⁺）；出处新登记 Brown 第 12 版、Lehninger 第 8 版。
  - 修正：中间画面窄于 640 像素时，图例框被拉长、盖住分子（样式次序错误，有机页面同样受影响）。
- 2026-12-22 反应第 2 批完成，**主族中心的取代与水解模块 9 / 9**：BCl₃、SiCl₄、PCl₃（含亚磷酸互变异构）、NCl₃、PCl₅ 的水解，B₂H₆ 的对称与不对称断裂，SO₃ 水合，亚硫酸根打开 S₈ 环，XeF₂ 给出 F⁻。反应部分共 18 / 124。
  - 引擎 E3（第一部分）：新增可选字段 `special`，标注三中心二电子键和三中心四电子键，画成紫色并列入图例；校验按三个原子共用的电子数核对。电荷标签支持“½−”。金属–金属、抓氢、η 配位随第 13–15 批做。
  - 修正：标签只在后面的帧出现时，三帧以上的反应会报错（以前没有数据触发过）。
- 2026-12-22 反应第 3 批完成，主族元素的氧化还原模块 8 / 16（IN-R018–IN-R025）：钠与水、溶剂化电子、卤素置换、I₃⁻、氯气歧化、次氯酸氧化碘离子、一氯胺、过氧化氢与碘离子（含催化循环图）。反应部分共 26 / 124。
  - 引擎 E8：元素 `e` 表示溶剂化电子的位置，画成半透明的球；轨道瓣新增形状 `s`（s 轨道）；校验允许标注为自由基的 H 原子。
- 2026-12-23 反应第 4 批完成，主族元素的氧化还原模块 16 / 16（IN-R026–IN-R033）：碘与硫代硫酸根、亚硝化生成 N₂、NO 的氧化（经 N₂O₂ / 经 OONO 两条路径）、NO₂ 二聚、NO₂ 与水（经 ONONO₂ / 经对称 N₂O₄）、O₃ 与 NO、H₂ 与 Cl₂ 链反应、Cl 催化分解 O₃（后两个含循环图）。反应部分共 34 / 124。从这一批起可以用子代理分工写数据文件。
  - 修正：页面出现催化循环图、折叠侧栏或切换路径后，默认视角没有按新的画面大小重算，两侧原子会被裁掉。现在只要用户没有动过视角，就重新适配；用户转动或缩放过的视角保持不变。
- 2026-12-23 反应第 5–12 批完成（IN-R034–IN-R084，共 50 个，另有 IN-R062 为试点）。反应部分共 84 / 124：
  - 第 5 批 缩合与多核化 7 / 7；第 6 批 平面四方形取代 6 / 6；第 7、8 批 八面体取代 12 / 12；第 9、10 批 电子转移 11 / 11；第 11 批 异构化与流变分子 9 / 9；第 12 批 配位配体的反应 6 / 6。
  - 校验：金属体系的未成对电子奇偶检查现在把自由基也算进去（以前只数金属上的 d 电子，Fenton 反应这类体系会误报）。
  - e2e：“切换反应释放 GPU 资源”的上限放宽到 40 分钟，因为它要把全部反应走两遍，耗时随反应数增长。
  - 引擎 E3（其余部分，2026-12-23）：新增可选字段 `links`（关键帧里用 `link`），标注 η 配位、金属–金属键、σ 配合物 / 抓氢，画成绿色并列入图例；校验把它们算进价电子数，金属–金属键两边各配对一个 d 电子。IN-R076–IN-R078 已改用这个字段，三个条目的金属状态都由程序核对。
  - 已知不足：IN-R076 的 μ-CO 仍画成两条虚线（一对电子由三个原子共用，没有专门的画法）。有金属–金属键的金属不能画 d 轨道小图。
- 2026-12-23 反应第 13–15 批完成（IN-R085–IN-R104，有机金属基元反应 20 / 20）。反应部分共 104 / 124：
  - 全部使用 `links` 标注 η 配位、σ 配合物和抓氢（没有这类键的条目除外），金属状态由程序核对。
  - 说明文字里的 `**粗体**` 现在正常显示（`src/dom.ts` 的 `richText`），以前会露出星号。
  - 已知问题：Schrock 卡宾（IN-R099）的 Ta–Cα 键全程按共价键画，所以 Ta 旁的电荷标签与氧化态不同，页面上已说明。
- 2026-12-23 反应第 16–18 批完成（IN-R105–IN-R124）：小分子活化与催化 14 / 14，配合物的光化学 6 / 6。**无机化学反应部分 124 / 124，全部完成。**
  - 引擎 E7：能量图新增“激发态”点（`type: 'X'`，不加 ‡），`via` 标出怎样到达（`hv` 光激发、`isc` 系间窜越、`ic` 内转换），关键帧 `excited` 写明状态和多重度。都是可选字段；有机的光化学反应没有改动。
  - 修正：切换到分支路径后，能量图以前仍画默认路径的曲线，现在画分支自己的曲线。步骤相同时，默认曲线以虚线保留作对照；步骤不同时，不再比较高低。涉及有机和无机约 50 个分支。
  - 修正：画面较窄时图例在底部，会盖住原子；默认视角现在把分子放在标题和图例之间。
  - 校验新增一条：影响因素的默认选项不能带 `dE`（默认条件就是能量图本身）。钒酸根缩聚、钴的氯配合物、Hieber 碱反应的能量图已按此改写，默认状态下的高低不变。
- 2026-12-24 知识部分 89 / 89 全部完成（13 个模块）。**无机化学的反应和知识都已完成。**
  - 17 种新可视化类型都已实现：渲染组件在 `src/knowledge/viz/`，纯计算模块在 `src/knowledge/`，各类型的专用校验在 `scripts/checks/<类型>.ts`，由 `scripts/validate.ts` 自动载入。
  - 曲线、轨道、谱图、晶胞、物种分布都由代码按写明的公式计算；文献数据写明出处，这类条目显示“数据有出处”（可选字段 `sourced`）。
  - 知识页：太宽的公式自动缩小（最多缩到 70%），再放不下才出现滚动条。
  - 公用部分：`orbital-mesh`、`mo-diagram`、`eht`、`energy-surface`、`ir-spectrum`、`nmr-spectrum`、`pka-ladder`、`molecule-3d` 增加了可选功能，有机知识条目的数据没有改动。
  - 修正（全部知识页）：参数控件以前每次更新都整个重建，用键盘调滑块会失去焦点，拖动时停顿一下就中断；现在只更新有变化的控件。“对称操作”页选到没有对称元素的分子（CHFClBr）时不再报错。
  - 测试：知识页通用测试改为逐项检查 NaN 和无穷大（空值表示“此处不适用”，允许）；中途才出现的控件也会试到。
  - 已知不足：扩展 Hückel 只给定性的能级高低；待核实项见 `docs/UNCERTAIN.md` 的“无机知识条目”。
- 2026-12-24 无机化学术语（方案 `docs/proposals/inorganic-glossary.md`，已批准）：新增 181 个，写在 `src/data/glossary/inorganic.ts`；与有机共用的词不重复收录，只补无机条目的链接。
  - 术语表按学科筛选时，共用的词在两个学科下都会列出；开放数据导出改为读取全部学科的术语（格式不变）；校验新增一条：每个术语至少在一个条目或模块名里出现。
  - 悬停标记对全部 389 个条目逐句看过，会标错的词组加入 `NOT_TERMS`（两个术语文件末尾）。以后新增条目或术语时，同样要看一遍。
- 2026-12-24 无机学习路径（方案 `docs/proposals/inorganic-learning-paths.md`，已批准并实现）：6 条路径、38 个阶段，覆盖 213 个条目，数据在 `src/data/paths/inorganic.ts`。
  - 目录的先修关系按方案改了 11 个条目（R017、R021、R065、R080、R081、R083、R084、R110、R119、K76，以及数据文件里的 `metal-carbonyls`）。
  - 路径页“进入前要会的”改为按所在路径分组；校验新增一条：同一学段的路径不能互相依赖。

## 物理化学 · 分析化学 · 高分子与超分子化学 · 生物化学 · 药物化学 · 材料化学

- 反应、知识：均未开始（路线图阶段 6）。

## 书库

- 未开始（路线图阶段 3a 之后，随笔记提供开始）。

## 数据表

- 2026-12-22 试点完成：`elements/periodic-table`（T01）。数据由 `scripts/fetch-tables.ts` 从 CIAAW、NIST ASD、Wikidata（中文名）读取生成；页面 `src/pages/data.ts`，计算 `src/tables/elements.ts`，分区登记 `src/data/tables/registry.ts`。
- 按反馈修改：默认按 s、p、d、f 区上色（格子里写区的字母；La、Lu、Ac、Lr 标 d/f）；点元素在本页显示卡片（宽屏在表上方空白处，窄屏在屏幕底部），不跳页；总表默认折叠；第 3 族保持留空。
- 抽查：10 个元素的原子量、电离能、电子排布与来源逐字一致；与 PubChem 比对，原子量只差修约位数，电离能有 24 个元素不同（NIST 的数值更新、更精确，采用 NIST）。
- 未完成：电负性和共价半径两列（等 Allred 1961 与 Dalton Trans. 2008 两篇论文）。
- 2026-12-22 第 1 批完成：T02 `elements/isotopes`（84 种元素、289 个同位素）、T03 `constants/constants`（28 个，CODATA 2022）、T04 `constants/units`（6 组）、T05 `equilibria/pka-water`（62 种化合物、72 个数值）。页面 `src/pages/data-tables.ts`；选值清单 `src/data/tables/equilibria/pka-picks.ts`。pKa 数据采用 CC BY-NC 4.0，`LICENSE-CONTENT`、README、“关于”页和表页都已注明；做开放数据导出时要单独打包。
- 抽查：T02–T05 每张表随机 10 个数值与来源逐字一致（T04 为 9 个已知换算值）。
- 知识页 OG-K09 的乙醇、二氯乙酸、三氯乙酸已改成和 T05 一致；3-氯丁酸（4.05 / 4.2）按决定保留不同。
- 2026-12-22 第 2 批完成（数据改从网上找）：T07、T08、T09、T10、T11、T12、T13、T14、T15，共 9 张。来源登记 `src/data/tables/organic-sources.ts`，页面 `src/pages/data-organic.ts`（一份描述同时生成图和表），来源取舍见 `docs/data/tables-organic.md` 末尾。
- 核对：98 个化学位移逐个在原表中找到；MS 全部分子式的质量数由程序核对；σ 与知识页一致；键解离能和键长的次序由校验脚本检查。
- 2026-12-24 无机数据表第 1 批完成（方案 `docs/proposals/inorganic-data-tables.md`，已批准）：`equilibria/solubility-products`（68 种盐的 Ksp，14 种硫化物的酸溶平衡）、`equilibria/aqua-ion-pka`（35 种离子）、`equilibria/stability-constants`（91 组、200 个 βₙ）。
  - 数值取自 NIST SRD 46 第 8 版；Be²⁺、Co³⁺ 的 pKa 取自 USGS minteq.v4.dat。选值清单 `*-picks.ts` 写明数据库行号和印出的数值，`scripts/fetch-srd46.ts` 逐行核对，不一致就报错。
  - 页面 `src/pages/data-inorganic.ts`，计算 `src/tables/inorganic.ts`；条目页的“相关数据表”由 `scripts/gen-item-links.ts` 从选值清单生成。
  - 校验新增 2n：数值等于数据库行、平衡式的原子和电荷守恒、pKa = 13.997 − lg K₁、数值在标尺内、链接双向一致。每张表另随机抽查 10 个数值，与原始文件一致。
  - 与其他来源相差较大的数值逐条写在 `docs/UNCERTAIN.md`。
- 2026-12-24 无机数据表第 2 批完成：`electrochemistry/standard-potentials`（122 个电对，酸性和碱性）、`structure/lattice-enthalpies`（48 种卤化物的晶格焓、31 种离子的水合焓）。
  - 数值由 NBS 热力学数据表（1982，NIST 数字版）的生成焓和生成吉布斯能算出；铬、钒、锰的 7 个电对由 USGS minteq.v4.dat 的 lg K 换算。选值清单 `couple-picks.ts`、`lattice-picks.ts`；`scripts/fetch-nbs.ts` 逐行核对后生成 `src/data/tables/nbs/nbs.generated.ts`。
  - 页面 `src/pages/data-potentials.ts`、`data-lattice.ts`（公用部件在 `data-parts.ts`），计算 `src/tables/{half-reactions,potentials,lattice,formula}.ts`。每行可以展开看每个物种的数据、NBS 行号和算式。
  - 校验 2n 增加：半反应的原子和电荷守恒、同一元素各电对的 nE° 加和闭合、晶格焓与水合焓之和、数值范围、链接双向一致、没有闲置的 NBS 行。
  - 方案第 8 节的 4 处小修正已完成，记入 `docs/ERRATA.md`；`latimer-frost`、`pourbaix`、`born-haber`、`lattice-energy`、`lfse` 各加一条说明，写明与数据表数值不同的原因。
- 下一步：无机数据表第 3 批（磁矩、离子半径），等用户看过第 2 批的效果后开始。
- 未完成：T06 DMSO 中的 pKa（等 Bordwell 1977 的 PDF）；周期表的电负性和共价半径两列。
- 用户的待处理事项记录在 Obsidian：`CHEMICAL-UNIVERSE-待处理事项.md`，每次有变化都要同步更新。

## 术语表

- 有机 143 个、无机 181 个，共 324 个；芬兰文已核实 23 个，日文都待核实。

## 练习库 · 合成库 · 计算工具

- 未开始。

## 翻译

- 内容翻译暂停。已完成：取代模块（S01–S25，1233 条 × 英 / 日 / 芬）。

## 已知问题

- OpenChemLib 的结构编辑器基本只能用鼠标或触屏操作；键盘用户可以改用 SMILES 输入框（同一结构双向同步）。练习库正式使用编辑器前，需要再评估无障碍方案。

- 翻译后能量剖面图中较长的点标签可能与 ΔG‡ 标注轻微重叠（如英文 S14 “Benzyne”），中文不受影响。

- Suzuki：顺式 L₂Pd 示意结构较拥挤，转金属化前后几帧仍有短的非键 H···H 接触（界面说明中已注明）。
- 3D 默认视角：沿数据给出的方向，按所有关键帧原子的投影范围自动居中并取最小距离（数据中的 target / dist 只作起点）。离去基团走得远的反应分子仍会偏小，可用滚轮放大。
- 校验脚本在移植中发现并修正的原型问题：卤代、傅–克烷基化 / 酰基化、自由基卤代（终止步）、亲核酰基取代（酸）、α-卤代（酸）的能量图有过渡态却没有对应关键帧，已补上过渡态帧；亲核酰基取代（酸）有两个过渡态低于相邻中间体，已改正。
- 亲核酰基取代（酸催化）原型中 H₃O⁺ 在两次质子转移之间直接穿过分子；现改为经自动选择的绕行点移动，并增加了中间帧。
- 引擎规定弯箭头必须从孤对电子或键出发、指向原子或键。原型中 SRN1、Sandmeyer、NBS 有从环中心或原子出发的箭头，已改为从键或不画出的单电子位点出发。
- 1440 px 宽度下催化循环图在能量剖面图下方；≥1500 px 时两图并排。
- `helpers.ts` 的 `SUBST.grow`、`XH2` 新增的可选参数默认值保持原构象，已完成反应不受影响。
- 加成反应新增 `helpers.ts` 的 `alkenePair`（双键在 xz 平面、π 法向 +y 的 sp²→sp³ 构建器）；`SUBST` 增加 Bu。环己烯构建器 `cyclohexene` / `CYHEX_ATOMS` / `cyhexBonds` 已移到 helpers（A03、A06 共用）。
- 部分视角下仍有原子前后遮挡（如 A02 C1 上的一个 H、A03 溴鎓离子中 C1 与 C6），可拖动旋转查看。
- 第 3 批原计划 A10–A14，A13 缩醛步骤多（21 个关键帧），A14 亚胺生成移到下一批。
- `helpers.ts` 新增 `cisButene`（顺-2-丁烯，可选 C2 取代基旋转 / 反式）与 `cyclohexene`；仅新增导出，已完成反应不受影响。
- `elimination/e2.ts` 导出了椅式构建函数（`ring`、`axEq`、`build`、`MEN_A`、`ATOMS`），供 E08 复用。
- R03 的七元环由六元椅式与起伏七边形线性插值得到，中间帧键角为示意。
- `rearrangement/beckmann.ts` 额外导出了环几何（`BECKMANN_POS`、`beckmannRing`、`BECKMANN_N6`），供 R10、R11 复用；R07 数据本身不变。
- 校验规则调整（重排第 4 批）：鱼钩箭头现在也可以从孤对电子出发（表示其中一个电子移动，用于均裂 / 单电子转移步骤）；改为检查“双电子箭头不能从单电子出发”。已完成反应全部重新通过校验，无需修改。
- e2e 中“切换反应释放 GPU 资源”测试会两次遍历所有已实现反应的所有关键帧，耗时随目录增长；周环第 2 批时超过原来的 180 s 上限，已把该测试单独放宽到 600 s。全套 e2e 偶尔因机器负载出现个别超时，单独重跑可通过。
- 氧化第 2 批：O06 / O07 的四中心水解过渡态、O08 的环状中间体用数据文件内的小型几何松弛（键长 + 理想键角）生成，过渡态几何为示意；O05 的 Ti 位置由网格搜索确定。催化循环图在最后一帧回到起点节点（表示催化剂再生），而三维画面停在 Os(VI) / 产物配合物，说明文字中已写明。
- 氧化第 3 批：`helpers.ts` 新增导出 `relax`（重原子键长 / 键角松弛）、`addH`（按邻接自动加氢、跨帧保持 H 编号连续）、`lerpPos`、`DistC`，仅新增导出，已完成反应不受影响（O08 仍用文件内自带的同等实现）。
- O12 只画到第一次苄位 C–H 氧化（苄醇），后续氧化到苯甲酸只在说明中描述；O09 的 η²-烯烃配位用两根半键（虚线）表示。
- 修正 O07 影响因素文字：“末端 =CH₂ 变成 CO₂”改为“若是末端烯烃”。
- 还原第 1 批：`helpers.ts` 的 `addH` 修正——两个 H 的交换判断只在两者都有记忆方向时进行（之前缺一个时会报错），已完成反应不受影响。
- 用 `relax` 时环上的 H 不能放进去（会被非键排斥推开），D02 / D03 只松弛重原子。
- D02 酰胺分支：N,N-二甲基苯甲酰胺的酰基平面相对苯环扭转约 70°（N-甲基与邻位 H 的位阻），与实际情况一致。
- 还原第 2 批：`CycleNode.e` 改为可选（金属表面没有有意义的价电子数），循环图在缺省时只显示氧化态；已完成反应无需修改。
- D05 导出了 Pd 表面构建件（`PD`、`PD_ATOMS`、`H2_SITES`、`methylMemo`、`SURFACE_CYCLE`），D06 复用。
- 还原第 3 批：校验脚本新增一条检查——键的 `ref: '@名称'` 必须有对应的 `centers.名称`（D13 曾因写成 `ph` 导致播放时渲染报错，e2e 超时）；已完成反应全部通过。
- 本批 e2e 期间电脑曾进入睡眠，单项测试显示耗时 5.8 h，重跑正常（keep-awake 设置是关闭的）。
- 羰基第 1 批：C03 / C04 共用 `aldolBody()`（`carbonyl/aldol.ts` 导出），几何由内坐标（NeRF）构建，二面角约定见文件注释。
- 孤对电子方向修正（羰基第 1 批后）：sp² 氧（羰基、酯羰基、臭氧端基 O、SeO₂ 的 O）的两对孤对电子原写成 `az: 90/270`（垂直于 π 平面），已改为 `az: 0/180`（σ 平面内），涉及 17 个文件；CBS 中与 B 配位的酮氧改为平面内、与 B 反侧。金属 / 碘的端基氧（MnO₄⁻、OsO₄、IO₄⁻、DMP 的 I）方向本身不确定，未改；Riley 中烯丙基亚硒酸的 Se–O 未改；Curtius / Hofmann 的异氰酸酯 O 本来就应垂直于 R–N=C 平面，只把 ref 改为迁移后的芳基碳，避免与 O=C=N 轴共线时方向不确定。
- 羰基第 2 批：C05 的 syn / anti 由三维几何计算（`synAnti()`，比较两个手性中心相对锯齿链的取向），不是手写标签；C06 / C07 共用 `claisenBody()`（`carbonyl/claisen-condensation.ts`），C07 的成环链 C3–C5 每帧单独松弛。
- 羰基第 3 批：`aldolBody()` 增加了 `ra: 'OEt'`、`h1: 'CO2Et'`（丙二酸酯）、`base: 'pip'`（胺碱，画成 NH₃ / NH₄⁺）三个选项；C03 / C04 不受影响（已重新校验并通过 e2e）。C11 的分子内羟醛阶段对 C1–OH 加了距离约束，使它在 E1cB 一步与碳负离子 p 轨道近似平行（约 17°）。
- 羰基第 3 批 e2e：全量运行耗时 1.1 h（电脑较慢），“切换反应释放 GPU 资源”一项超时（10 min 上限）；单独重跑 4.3 min 通过。该测试耗时随反应数增长，后续可能需要放宽上限或分段。
- 羰基第 4 批：C16 原计划用一个水分子同时完成 O-质子化与 C-去质子化（协同接力），但 1,2-关系的两个 H 在过渡态中相距仅 0.7 Å，改为教材的两步溶剂质子转移。
- M05 Sonogashira 只有一个 `cycle` 字段：铜循环做成只覆盖 `cycle` 的变体（影响因素“显示的催化循环”），动画与能量图两者共用。
- M05 转金属化后增加了一个稳定帧（炔基转入 Pd 平面），避免炔基长棒在一次插值中转过约 95° 而变短。
- M06 / M09：插入后的 σ-烷基 / 烷基氢化物的构象（构型）变化各画了额外的稳定帧（同一中间体），不对应能量图上的点。
- M07：胺配位用 Pd–N 共价键加 Lewis 形式电荷 N⁺ / Pd⁻ 记账（同一对原子之间只能有一个键对象，无法从配位键切换成共价键）。
- M10 / M13：金属–氧键（Ru–O、Zn–O）按配位键画，烷氧基 / 烯醇氧的 O⁻ 与金属的 + 只用于记账；M12 / M14：CO 画成 ⁻C≡O⁺，酰基碳–金属键按配位键记账（Cb⁻）。
- e2e：全部反应实现后，site 测试中“尚未实现”页面的检查改为在没有未实现反应时跳过。
- 交付：除多文件版 dist/ 外，新增单文件版 release/chemical-universe.html（npm run build:single，全部 JS/CSS 内联，可双击用 file:// 打开）；npm run test:single 用 file:// 逐个打开 149 个反应测试（150 项通过）。
