# CHEMICAL UNIVERSE · 有机化学知识目录（2026-11-26 已批准）

本文件是有机化学“知识”部分收录范围的唯一依据。增加或删除条目要先征得同意。2026-11-26 批准了对照教材、编号方案、全部 27 个条目，以及“待确认的收录问题”第 1–4、6 条的处理办法；第 5 条（杂环合成模块）和第 7 条（改用书库教材）留待以后决定。12 种新可视化类型在扩展方案中逐一审批。

## 约定

- 路由：`#/organic/<模块 ID>/<条目 ID>`。知识模块的 ID 与反应模块（`substitution`、`addition`……）不重复。
- **编号方案（提议）**：`<学科前缀>-<部分><两位序号>`。有机知识为 `OG-K01`……；以后其他学科例如无机反应 `IN-R01`、物化知识 `PC-K01`。有机反应的编号（S01、A01……）保持不变。
- 列：编号、条目 ID、名称、页面类型、可视化类型、对应教材章节、学段、先修条目、交叉链接、争议。
- 交叉链接写成 `organic/<编号>`，便于审阅；写数据文件时换成 `organic/<条目 ID>`（跨学科链接格式 `<subject_id>/<item_id>`）。
- 学段：该条目最早出现在哪个学段（高中 / 大学 / 研究生 / 博士）。“高中”以人教版高中化学选择性必修 3《有机化学基础》（2019 年版）为参照（待核实具体章节）。

## 对照教材

优先用书库中登记的有机教材；书库目前还没有登记任何书，所以先用以下两本主流教材，**请审批**：

| 简称 | 书名 | 作者 | 版次 | 学段 |
|---|---|---|---|---|
| Clayden | *Organic Chemistry* | J. Clayden, N. Greeves, S. Warren | 第 2 版（Oxford University Press, 2012） | 大学 |
| Anslyn | *Modern Physical Organic Chemistry* | E. V. Anslyn, D. A. Dougherty | 第 1 版（University Science Books, 2006） | 研究生 |

下面两张对照表中的章名凭记忆整理，章节编号和章名都**待核实**（拿到书或目录后逐章核对）。生成目录数据时只读取“条目”表，对照表不参与校验。

## 逐章对照：Clayden（第 2 版）

| 章 | 章名（待核实） | 对应的知识条目 | 已由反应部分覆盖 | 说明 |
|---|---|---|---|---|
| 1 | What is organic chemistry? | — | — | 导论，没有可视化价值 |
| 2 | Organic structures | OG-K12 | — | 结构式的画法与表示 |
| 3 | Determining organic structures | OG-K23、OG-K25、OG-K26 | — | |
| 4 | Structure of molecules | OG-K01、OG-K02 | — | |
| 5 | Organic reactions | OG-K08、OG-K17 | S01（弯箭头示例） | |
| 6 | Nucleophilic addition to the carbonyl group | — | A12、A13、D01、M01 | |
| 7 | Delocalization and conjugation | OG-K04、OG-K05 | — | |
| 8 | Acidity, basicity, and pKa | OG-K09 | — | |
| 9 | Using organometallic reagents to make C–C bonds | — | M01、M02 | |
| 10 | Nucleophilic substitution at the carbonyl group | — | S21 | |
| 11 | Nucleophilic substitution at C=O with loss of carbonyl oxygen | — | A13、A14 | |
| 12 | Equilibria, rates, and mechanisms | OG-K17 | A07、C01（动力学 / 热力学控制） | |
| 13 | ¹H NMR | OG-K23 | — | |
| 14 | Stereochemistry | OG-K10、OG-K11 | — | |
| 15 | Nucleophilic substitution at saturated carbon | — | S01、S02 | |
| 16 | Conformational analysis | OG-K14、OG-K15 | — | |
| 17 | Elimination reactions | — | E01–E04 | |
| 18 | Review of spectroscopic methods | OG-K24、OG-K25、OG-K26 | — | |
| 19 | Electrophilic addition to alkenes | — | A01–A06 | |
| 20 | Formation and reactions of enols and enolates | — | C01、S22 | |
| 21 | Electrophilic aromatic substitution | OG-K06 | S07–S11 | |
| 22 | Conjugate addition and nucleophilic aromatic substitution | — | A16、S13 | |
| 23 | Chemoselectivity and protecting groups | — | — | 保护基属于合成库，不在化学库重复 |
| 24 | Regioselectivity | — | A01、P02、E04 | |
| 25 | Alkylation of enolates | — | C02、C08 | |
| 26 | Reactions of enolates with carbonyl compounds | — | C03–C07 | |
| 27 | Sulfur, silicon, and phosphorus in organic chemistry | — | C12、A17、S12、S25 | |
| 28 | Retrosynthetic analysis | — | — | 逆合成分析属于合成库 |
| 29 | Aromatic heterocycles 1: reactions | OG-K07 | — | |
| 30 | Aromatic heterocycles 2: synthesis | — | — | 杂环的合成属于合成库；反应目录中目前没有杂环合成反应，见“待确认的收录问题” |
| 31 | Saturated heterocycles and stereoelectronics | OG-K21 | — | |
| 32 | Stereoselectivity in cyclic molecules | OG-K15 | D04 | |
| 33 | Diastereoselectivity | OG-K13 | A15、C05 | |
| 34 | Pericyclic reactions 1: cycloadditions | OG-K08、OG-K22 | P01、P02、P06–P08 | |
| 35 | Pericyclic reactions 2: sigmatropic and electrocyclic reactions | OG-K22 | P03–P05、P09–P12 | |
| 36 | Participation, rearrangement, and fragmentation | — | S06、R01–R15 | |
| 37 | Radical reactions | OG-K03 | S19、S20、X01–X08 | 自由基的稳定性由超共轭条目说明 |
| 38 | Synthesis and reactions of carbenes | — | A18–A20、E10 | |
| 39 | Determining reaction mechanisms | OG-K18、OG-K19、OG-K20 | — | |
| 40 | Organometallic chemistry | OG-K27 | M04–M12 | |
| 41 | Asymmetric synthesis | OG-K13 | O05、D12、M10 | |
| 42 | Organic chemistry of life | — | — | 属于生物化学，以后用跨学科链接 |
| 43 | Organic chemistry today | — | — | 综述，没有可视化价值 |

## 逐章对照：Anslyn & Dougherty（第 1 版）

| 章 | 章名（待核实） | 对应的知识条目 | 已由反应部分覆盖 | 说明 |
|---|---|---|---|---|
| 1 | Introduction to structure and models of bonding | OG-K01–OG-K05、OG-K21 | — | |
| 2 | Strain and stability | OG-K15、OG-K16 | — | |
| 3 | Solutions and non-covalent binding forces | — | — | 溶剂化与非共价作用属于物理化学 / 超分子化学，见“待确认的收录问题” |
| 4 | Molecular recognition and supramolecular chemistry | — | — | 属于高分子与超分子化学 |
| 5 | Acid–base chemistry | OG-K09 | — | |
| 6 | Stereochemistry | OG-K10–OG-K13 | — | |
| 7 | Energy surfaces and kinetic analyses | OG-K17、OG-K18 | — | |
| 8 | Experiments related to thermodynamics and kinetics | OG-K19、OG-K20 | — | |
| 9 | Catalysis | — | A02、S21（酸碱催化）、M 模块 | 一般催化理论属于物理化学 |
| 10 | Organic reaction mechanisms, part 1 | — | 加成、消除模块 | |
| 11 | Organic reaction mechanisms, part 2 | — | 取代、重排模块 | |
| 12 | Organotransition metal reaction mechanisms and catalysis | OG-K27 | M04–M14 | |
| 13 | Organic polymer and materials chemistry | — | — | 属于高分子化学 |
| 14 | Advanced concepts in electronic structure theory | OG-K05、OG-K06、OG-K08 | — | |
| 15 | Thermal pericyclic reactions | OG-K22 | P 模块 | |
| 16 | Photochemistry | — | P03、P04、P06 | 激发态与 Jablonski 图属于物理化学，见“待确认的收录问题” |
| 17 | Electronic organic materials | — | — | 属于材料化学 |

## 模块

| 模块 | 模块 ID | 条目数 |
|---|---|---|
| 结构与成键 | `structure-bonding` | 8 |
| 酸碱 | `acids-bases` | 1 |
| 立体化学 | `stereochemistry` | 4 |
| 构象 | `conformation` | 3 |
| 反应性与机理研究 | `physical-organic` | 6 |
| 结构测定 | `structure-determination` | 4 |
| 金属有机概念 | `organometallic-concepts` | 1 |
| **合计** | | **27** |

## 条目

可视化类型：除 `atomic-orbital` 外都是**新类型**，每种都要单独审批（在扩展方案里逐一说明）。

| 编号 | 条目 ID | 名称 | 页面类型 | 可视化类型 | 对应教材章节 | 学段 | 先修条目 | 交叉链接 | 争议 |
|---|---|---|---|---|---|---|---|---|---|
| OG-K01 | `hybrid-orbitals` | 杂化轨道（sp、sp²、sp³） | 知识页 | `hybrid-orbital` | Clayden 4；Anslyn 1 | 高中 | — | organic/OG-K02 | 部分（杂化模型的适用范围） |
| OG-K02 | `sigma-pi` | σ 键与 π 键：轨道重叠 | 知识页 | `mo-diagram` | Clayden 4 | 高中 | OG-K01 | organic/A03、organic/P01 | 否 |
| OG-K03 | `hyperconjugation` | 超共轭（碳正离子与自由基的稳定性） | 知识页 | `mo-diagram` | Clayden 37；Anslyn 1 | 大学 | OG-K02 | organic/S02、organic/R01、organic/S19 | 否 |
| OG-K04 | `allyl-delocalization` | 共振与离域：烯丙基体系 | 知识页 | `huckel` | Clayden 7 | 大学 | OG-K02 | organic/S05、organic/S20、organic/A07 | 否 |
| OG-K05 | `huckel-polyenes` | 直链共轭多烯的 Hückel 分子轨道 | 知识页 | `huckel` | Clayden 7；Anslyn 14 | 大学 | OG-K04 | organic/P01、organic/P03 | 否 |
| OG-K06 | `aromaticity` | 芳香性：Hückel 规则与 Frost 圆 | 知识页 | `huckel` | Clayden 21；Anslyn 14 | 大学 | OG-K05 | organic/S07、organic/D08 | 否 |
| OG-K07 | `heteroaromatics` | 杂环芳香性：吡啶与吡咯 | 知识页 | `huckel` | Clayden 29 | 大学 | OG-K06 | organic/OG-K09 | 否 |
| OG-K08 | `frontier-orbitals` | 前线轨道与反应性（HOMO–LUMO） | 知识页 | `mo-diagram` | Clayden 5、34；Anslyn 14 | 大学 | OG-K05 | organic/S01、organic/P01、organic/P02 | 否 |
| OG-K09 | `pka-factors` | 影响酸性的结构因素（电负性、共振、诱导、杂化） | 知识页 | `pka-ladder` | Clayden 8；Anslyn 5 | 大学 | OG-K04 | organic/C01、organic/E03 | 否 |
| OG-K10 | `chirality-cip` | 手性与 CIP 顺序规则（R/S） | 知识页 | `molecule-3d` | Clayden 14；Anslyn 6 | 大学 | — | organic/S01 | 否 |
| OG-K11 | `stereoisomers` | 对映体、非对映体与内消旋体 | 知识页 | `molecule-3d` | Clayden 14；Anslyn 6 | 大学 | OG-K10 | organic/A03、organic/O06 | 否 |
| OG-K12 | `structure-projections` | 楔形式、Newman 式与 Fischer 投影 | 知识页 | `molecule-3d` | Clayden 2、14 | 大学 | OG-K10 | organic/OG-K14 | 否 |
| OG-K13 | `prochirality` | 前手性、异位面与面选择性 | 知识页 | `molecule-3d` | Clayden 33、41；Anslyn 6 | 研究生 | OG-K11 | organic/A15、organic/D12、organic/M10 | 否 |
| OG-K14 | `acyclic-conformations` | 乙烷与丁烷的构象和扭转能 | 知识页 | `conformer-energy` | Clayden 16 | 大学 | OG-K12 | organic/E01 | 否 |
| OG-K15 | `cyclohexane` | 环己烷：椅式构象、翻环与 A 值 | 知识页 | `conformer-energy` | Clayden 16、32；Anslyn 2 | 大学 | OG-K14 | organic/D04、organic/E01 | 否 |
| OG-K16 | `ring-strain` | 小环张力（角张力与扭转张力） | 知识页 | `conformer-energy` | Anslyn 2 | 大学 | OG-K15 | organic/A18、organic/R03 | 否 |
| OG-K17 | `energy-surfaces` | 势能面、过渡态与 Hammond 假说 | 知识页 | `energy-surface` | Clayden 12；Anslyn 7 | 大学 | — | organic/S01、organic/S02、organic/S19 | 否 |
| OG-K18 | `curtin-hammett` | Curtin–Hammett 原理 | 知识页 | `energy-surface` | Clayden 39；Anslyn 7 | 研究生 | OG-K17、OG-K14 | organic/A07、organic/C01 | 否 |
| OG-K19 | `hammett` | Hammett 方程（σ、ρ） | 知识页 | `lfer-plot` | Clayden 39；Anslyn 8 | 研究生 | OG-K17、OG-K09 | organic/S07、organic/S21 | 否 |
| OG-K20 | `kinetic-isotope-effect` | 动力学同位素效应 | 知识页 | `energy-surface` | Clayden 39；Anslyn 8 | 研究生 | OG-K17 | organic/S07、organic/S09、organic/E01 | 否 |
| OG-K21 | `stereoelectronics` | 立体电子效应：反式共平面与异头效应 | 知识页 | `mo-diagram` | Clayden 31；Anslyn 1 | 研究生 | OG-K08、OG-K15 | organic/E01、organic/R07 | 部分（异头效应的成因：超共轭与偶极两种解释） |
| OG-K22 | `woodward-hoffmann` | 轨道对称守恒与 Woodward–Hoffmann 规则 | 知识页 | `huckel` | Clayden 34、35；Anslyn 15 | 研究生 | OG-K05、OG-K08 | organic/P03、organic/P04、organic/P06、organic/P09 | 否 |
| OG-K23 | `proton-nmr` | ¹H NMR：化学位移与自旋耦合裂分 | 知识页 | `nmr-spectrum` | Clayden 13 | 高中 | — | — | 否 |
| OG-K24 | `carbon-nmr` | ¹³C NMR 与 DEPT | 知识页 | `nmr-spectrum` | Clayden 3、18 | 大学 | OG-K23 | — | 否 |
| OG-K25 | `ir-modes` | 红外光谱：官能团特征吸收与振动模式 | 知识页 | `ir-spectrum` | Clayden 3、18 | 高中 | — | — | 否 |
| OG-K26 | `mass-spec` | 质谱：分子离子与碎裂 | 知识页 | `ms-fragmentation` | Clayden 3、18 | 高中 | — | — | 否 |
| OG-K27 | `electron-counting` | 金属有机配合物的电子计数（18 电子规则） | 知识页 | `electron-count` | Clayden 40；Anslyn 12 | 大学 | OG-K02 | organic/M04、organic/M09、organic/M14 | 否 |

先修关系没有环：每个条目的先修条目编号都比它自己小。

## 新可视化类型一览（每种都要审批）

| 可视化类型 | 内容 | 用到的条目 |
|---|---|---|
| `hybrid-orbital` | s、p 原子轨道线性组合成杂化轨道，三维等值面与夹角 | OG-K01 |
| `mo-diagram` | 两个或几个片段轨道组合成分子轨道：能级图 + 轨道形状，可切换重叠方式 | OG-K02、OG-K03、OG-K08、OG-K21 |
| `huckel` | Hückel 分子轨道：输入 π 骨架，算能级和系数，在分子上显示相位；Frost 圆；关联图 | OG-K04–OG-K07、OG-K22 |
| `pka-ladder` | pKa 标尺，切换取代基或因素看酸性变化，附共轭碱的电荷分布 | OG-K09 |
| `molecule-3d` | 可旋转的三维分子，标注 CIP 优先级、对称元素、投影式互换 | OG-K10–OG-K13 |
| `conformer-energy` | 二面角扫描的能量曲线与对应构象联动（Newman 式、椅式翻环） | OG-K14–OG-K16 |
| `energy-surface` | 二维势能面（等高线）与反应路径，Hammond 假说、Curtin–Hammett、零点能与同位素效应 | OG-K17、OG-K18、OG-K20 |
| `lfer-plot` | 线性自由能关系作图（log k 对 σ），可选反应改变 ρ | OG-K19 |
| `nmr-spectrum` | 由化学位移与耦合常数模拟一级谱（n+1 规律、积分、DEPT） | OG-K23、OG-K24 |
| `ir-spectrum` | 振动模式动画与谱带位置 | OG-K25 |
| `ms-fragmentation` | 质谱峰与碎裂途径（弯箭头） | OG-K26 |
| `electron-count` | 配体逐个加入的电子计数表（离子法 / 共价法），d 电子数与氧化态 | OG-K27 |

## 待确认的收录问题

1. **谱学的归属**：NMR、IR、MS 的原理也可以放在分析化学。草案把“用谱图解析有机结构”放在有机（OG-K23–OG-K26），把谱学原理（如核磁共振的物理基础）留给分析化学，两边用跨学科链接。是否同意？
2. **原子轨道**：原子轨道（已有可视化类型 `atomic-orbital`）属于无机化学或物理化学的知识部分，有机不重复收录，以后用跨学科链接指向它。
3. **光化学**：激发态、Jablonski 图属于物理化学；有机只在 P03、P04、P06 中显示激发这一步。
4. **非共价作用与超分子识别**（Anslyn 3、4 章）：归高分子与超分子化学。
5. **杂环的合成**（Clayden 30 章）：反应目录目前没有杂环合成反应（如 Hantzsch 吡啶合成、Paal–Knorr 合成、Fischer 吲哚合成）。是否在以后给反应目录补充一个“杂环合成”模块？（增加反应要单独审批。）
6. **保护基与逆合成**：归合成库，化学库不重复收录。
7. **对照教材**：书库登记有机教材后，是否改用书库中的教材重新对照？
