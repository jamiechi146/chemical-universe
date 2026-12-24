# CHEMICAL UNIVERSE · 无机化学反应目录（2026-12-22 已批准）

本文件是无机化学“反应”部分收录范围的唯一依据。增加或删除条目要先征得同意。

## 约定

- 路由：`#/inorganic/<模块 ID>/<反应 ID>`。反应模块与知识模块的 ID 不重复。全部条目都是机理页。
- 编号：反应为 `IN-R001`……，知识为 `IN-K01`……（见 [无机化学知识目录](inorganic-knowledge.md)）。反应超过 100 个，所以用三位序号。
- 列与有机反应目录相同。“争议”：**否** = 主流教材说法一致；**是** = 存在主要的不同观点；**部分** = 主干一致，细节有讨论。
- “先修条目”只写直接的一层，学段不高于条目本身；`OG-` 开头和不带前缀的（如 S01）是有机化学条目。
- “学段”按该反应最早出现的学段填写。高中以人教版 2019 年版教材为参照，具体章节待核实。
- 有金属的条目，实现时每一步都标出氧化态、d 电子数和价电子数（统一用离子法），并给出相关的 d 轨道分裂图。
- 固体和表面只画有限的原子簇，标注“简化”。代表性体系的取代基可以简化，不改变化学本质。
- 出处不写进本目录；实现时逐条写教材的书名、版次和章节，找不到的标“出处待补”。

## 机理类别清单

划分原则：先按反应中心分（主族、配位化合物、有机金属），再按机理分（取代、电子转移、异构化、插入等）。一个类别就是一个模块。

| 类别 | 模块 ID | 反应数 | 包含什么 |
|---|---|---|---|
| 酸碱与加合反应 | `acid-base` | 8 | 质子或电子对的给出和接受，金属氧化态不变 |
| 主族中心的取代与水解 | `main-group-substitution` | 9 | 主族原子（B、Si、P、S、N、Xe）上的配体被取代或加合 |
| 主族元素的氧化还原 | `main-group-redox` | 16 | 主族元素之间的原子转移、电子转移和自由基反应 |
| 缩合与多核化 | `condensation` | 7 | 失去水或小分子，单核物种连接成多核 |
| 平面四方形配合物的取代 | `square-planar-substitution` | 6 | d⁸ 平面四方形配合物，主要是缔合机理 |
| 八面体配合物的取代 | `octahedral-substitution` | 12 | 六配位配合物，从解离到缔合的整个范围 |
| 电子转移 | `electron-transfer` | 11 | 金属离子之间、金属离子与小分子之间的电子转移 |
| 异构化与流变分子 | `isomerization` | 9 | 组成不变，只改变构型或连接方式 |
| 配位配体的反应 | `coordinated-ligands` | 6 | 反应发生在配体上，金属只起活化或模板作用 |
| 有机金属基元反应 | `organometallic-steps` | 20 | 含 M–C 键或 M–H 键的单步反应，是催化循环的组成单元 |
| 小分子活化与催化 | `small-molecule-catalysis` | 14 | N₂、O₂、CO、CO₂、H₂ 等小分子的活化和催化循环 |
| 配合物的光化学 | `photochemistry` | 6 | 由光激发引起的配合物反应 |
| **合计** | | **124** | 高中 25 / 大学 64 / 研究生 35 |

### 没有收录的类别

| 类别 | 原因 |
|---|---|
| 交叉偶联、烯烃复分解、均相氢化、氢甲酰化、甲醇羰基化、Wacker 氧化 | 已在有机反应目录（M04–M14、O09），这里只收录组成它们的基元步骤，并用链接指过去 |
| 金属酶反应（血红蛋白、P450、固氮酶、氢化酶、碳酸酐酶） | 属于生物化学；这里只收录对应的小分子模型 |
| 顺铂与 DNA 的结合、金属药物 | 属于药物化学 |
| 烯烃聚合（Ziegler–Natta、茂金属） | 属于高分子与超分子化学 |
| 电极反应、腐蚀、电解冶炼 | 属于物理化学（电化学） |
| 固相反应、插层、沉淀的成核与生长 | 没有单一的分子机理；属于材料化学 |
| 核反应 | 不涉及化学键的变化，不适合机理页 |
| 只有总反应式、机理没有可靠依据的元素化学反应（例如 P₄ 与碱、Cu 与硝酸、铝热反应） | 不能给出可信的逐步机理，不编造 |

---

## 1. 酸碱与加合反应（`acid-base`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R001 | `proton-transfer` | 质子转移（Proton transfer） | HCl + H₂O → H₃O⁺ + Cl⁻；H₃O⁺ + NH₃ → NH₄⁺ + H₂O | organic/OG-K09 | 否 | 高中 | — |
| IN-R002 | `grotthuss` | 质子在水中的接力传递（Grotthuss mechanism） | H₃O⁺ 与相邻水分子（取 H₉O₄⁺ 片段） | — | 部分（Eigen 与 Zundel 结构的主次） | 大学 | IN-R001 |
| IN-R003 | `lewis-adduct` | Lewis 酸碱加合（Lewis adduct formation） | BF₃ + NH₃ → H₃N–BF₃ | inorganic/IN-K27 | 否 | 高中 | IN-K07 |
| IN-R004 | `aqua-hydrolysis` | 水合金属离子的水解（Hydrolysis of aqua cations） | [Fe(H₂O)₆]³⁺ + H₂O ⇌ [Fe(H₂O)₅(OH)]²⁺ + H₃O⁺ | inorganic/IN-K25、inorganic/IN-R034 | 否 | 高中 | IN-R001 |
| IN-R005 | `aluminium-amphoterism` | 氢氧化铝的两性（Amphoterism） | [Al(H₂O)₃(OH)₃] + OH⁻ → [Al(OH)₄]⁻ + 3H₂O；+ 3H₃O⁺ → [Al(H₂O)₆]³⁺ + 3H₂O | — | 部分（溶液中铝物种的配位数变化） | 高中 | IN-R004 |
| IN-R006 | `co2-hydration` | 二氧化碳的水合（Hydration of CO₂） | CO₂ + OH⁻ → HCO₃⁻；CO₂ + H₂O ⇌ H₂CO₃ | biochemistry（碳酸酐酶，待建） | 部分（参与的水分子数） | 高中 | IN-R001 |
| IN-R007 | `superacid` | 超强酸的生成（Superacid formation） | 2HF + SbF₅ → H₂F⁺ + SbF₆⁻ | inorganic/IN-K26 | 部分（溶液中多聚阴离子的组成） | 大学 | IN-R003 |
| IN-R008 | `flp-hydrogen` | 受阻 Lewis 酸碱对活化 H₂（Frustrated Lewis pair） | t-Bu₃P + B(C₆F₅)₃ + H₂ → [t-Bu₃PH]⁺[HB(C₆F₅)₃]⁻（取代基简化） | organic/D05 | 是（电子转移模型与电场模型） | 研究生 | IN-R003 |

## 2. 主族中心的取代与水解（`main-group-substitution`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R009 | `boron-hydrolysis` | 三氯化硼的水解 | BCl₃ + 3H₂O → B(OH)₃ + 3HCl | inorganic/IN-K27 | 否 | 大学 | IN-R003 |
| IN-R010 | `diborane-cleavage` | 乙硼烷的对称与不对称断裂（Cleavage of diborane） | B₂H₆ + 2NMe₃ → 2Me₃N·BH₃；B₂H₆ + 2NH₃ → [BH₂(NH₃)₂]⁺[BH₄]⁻ | organic/A06 | 部分（第二步进攻的取向） | 大学 | IN-R003、IN-K18 |
| IN-R011 | `silicon-hydrolysis` | 四氯化硅的水解（与 CCl₄ 对照） | SiCl₄ + 4H₂O → Si(OH)₄ + 4HCl | organic/S25、inorganic/IN-R036 | 部分（五配位物种是中间体还是过渡态） | 大学 | S01 |
| IN-R012 | `pcl3-hydrolysis` | 三氯化磷的水解与亚磷酸互变异构 | PCl₃ + 3H₂O → HPO(OH)₂ + 3HCl | inorganic/IN-R013 | 否 | 大学 | S01 |
| IN-R013 | `ncl3-hydrolysis` | 三氯化氮的水解（与 PCl₃ 对照） | NCl₃ + 3H₂O → NH₃ + 3HOCl | inorganic/IN-K74 | 部分（逐步反应的细节） | 大学 | IN-R012 |
| IN-R014 | `pcl5-hydrolysis` | 五氯化磷的部分水解 | PCl₅ + H₂O → POCl₃ + 2HCl | inorganic/IN-R071 | 部分（分子型与离子型 PCl₅ 的参与） | 大学 | IN-R012 |
| IN-R015 | `so3-hydration` | 三氧化硫的水合（六元环质子接力） | SO₃ + 2H₂O → H₂SO₄ + H₂O | inorganic/IN-R106 | 部分（参与的水分子数） | 高中 | IN-R003 |
| IN-R016 | `sulfur-sulfite` | 亚硫酸根打开 S₈ 环生成硫代硫酸根 | S₈ + 8SO₃²⁻ → 8S₂O₃²⁻（画出开环和第一次断链） | inorganic/IN-R026 | 否 | 大学 | S01 |
| IN-R017 | `xenon-fluoride-cation` | XeF₂ 作氟负离子给体 | XeF₂ + SbF₅ → [XeF]⁺[SbF₆]⁻ | inorganic/IN-K19 | 否 | 大学 | IN-R003、IN-K18 |

## 3. 主族元素的氧化还原（`main-group-redox`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R018 | `sodium-water` | 钠与水反应 | 2Na + 2H₂O → 2NaOH + H₂（金属取小原子簇，简化） | inorganic/IN-R019 | 部分（表面电子转移的细节） | 高中 | — |
| IN-R019 | `solvated-electron` | 溶剂化电子（Solvated electron） | Na + NH₃(l) → Na⁺(am) + e⁻(am) | organic/D08、organic/D07 | 否 | 大学 | IN-R018 |
| IN-R020 | `halogen-displacement` | 卤素间的置换 | Cl₂ + 2Br⁻ → Br₂ + 2Cl⁻（经 BrCl） | — | 部分（中间物种） | 高中 | — |
| IN-R021 | `triiodide` | 三碘负离子的生成（Triiodide） | I₂ + I⁻ ⇌ I₃⁻ | inorganic/IN-K29、inorganic/IN-K19 | 否 | 大学 | IN-R003、IN-K18 |
| IN-R022 | `chlorine-hydrolysis` | 氯气的歧化（Disproportionation） | Cl₂ + OH⁻ → HOCl + Cl⁻；HOCl + OH⁻ → OCl⁻ + H₂O | inorganic/IN-K69 | 否 | 高中 | IN-R020 |
| IN-R023 | `hypochlorite-iodide` | 次氯酸氧化碘离子（卤正离子转移） | HOCl + I⁻ → HOI + Cl⁻ | — | 部分（氧原子转移与 Cl⁺ 转移两种描述） | 大学 | IN-R022 |
| IN-R024 | `chloramine` | 一氯胺的生成 | NH₃ + HOCl → NH₂Cl + H₂O | — | 否 | 大学 | IN-R022 |
| IN-R025 | `peroxide-iodide` | 过氧化氢氧化碘离子（O 上的亲核取代） | H₂O₂ + I⁻ → HOI + OH⁻；接着 HOI 氧化 H₂O₂，构成催化分解 | inorganic/IN-R068 | 否 | 大学 | S01 |
| IN-R026 | `iodine-thiosulfate` | 碘与硫代硫酸根 | I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻（经 S₂O₃I⁻） | analytical（碘量法，待建） | 否 | 大学 | IN-R021 |
| IN-R027 | `nitrite-ammonia` | 亚硝化生成 N₂ | HNO₂ + NH₄⁺ → N₂ + H₂O + H₃O⁺（经 NO⁺ 载体） | organic/S16、organic/S17 | 部分（亚硝化试剂的形式） | 大学 | IN-R001 |
| IN-R028 | `no-oxidation` | 一氧化氮的氧化 | 2NO + O₂ → 2NO₂ | physical（反应级数与机理，待建） | 是（经 N₂O₂ 还是经 NO₃） | 高中 | — |
| IN-R029 | `no2-dimer` | 二氧化氮的二聚 | 2NO₂ ⇌ N₂O₄ | — | 否 | 高中 | — |
| IN-R030 | `no2-water` | 二氧化氮与水反应 | 2NO₂ + H₂O → HNO₃ + HNO₂；3HNO₂ → HNO₃ + 2NO + H₂O | inorganic/IN-R107 | 部分（N₂O₄ 异构体的作用） | 高中 | IN-R029 |
| IN-R031 | `ozone-no` | 臭氧与一氧化氮的氧原子转移 | NO + O₃ → NO₂ + O₂ | inorganic/IN-R033 | 否 | 大学 | IN-R028 |
| IN-R032 | `hydrogen-chlorine` | 氢气与氯气的光引发链反应 | H₂ + Cl₂ → 2HCl（hν） | organic/S19 | 否 | 高中 | — |
| IN-R033 | `ozone-chlorine` | 氯原子催化分解臭氧 | Cl· + O₃ → ClO· + O₂；ClO· + O → Cl· + O₂ | physical（链反应动力学，待建） | 否 | 大学 | IN-R032 |

## 4. 缩合与多核化（`condensation`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R034 | `iron-olation` | 羟桥化（Olation） | 2[Fe(H₂O)₅(OH)]²⁺ → [(H₂O)₄Fe(μ-OH)₂Fe(H₂O)₄]⁴⁺ + 2H₂O | inorganic/IN-K60 | 部分（单桥中间体） | 大学 | IN-R004 |
| IN-R035 | `chromate-dichromate` | 铬酸根与重铬酸根的互变 | 2CrO₄²⁻ + 2H⁺ ⇌ Cr₂O₇²⁻ + H₂O | organic/O01 | 否 | 高中 | IN-R001 |
| IN-R036 | `silicate-condensation` | 硅酸的缩合（酸催化与碱催化两条路径） | 2Si(OH)₄ → (HO)₃Si–O–Si(OH)₃ + H₂O | inorganic/IN-K36、materials（溶胶–凝胶，待建） | 部分（酸催化路径的中间体） | 大学 | IN-R011 |
| IN-R037 | `phosphate-condensation` | 磷酸根的缩合与焦磷酸根的水解 | 2H₂PO₄⁻ ⇌ H₂P₂O₇²⁻ + H₂O | biochemistry（ATP 水解，待建） | 部分（缔合与解离极限） | 大学 | IN-R012 |
| IN-R038 | `vanadate-oligomers` | 钒酸根的寡聚 | 4H₂VO₄⁻ ⇌ V₄O₁₂⁴⁻ + 4H₂O | — | 部分（加成顺序） | 研究生 | IN-R035 |
| IN-R039 | `keggin-assembly` | Keggin 型杂多酸的组装 | PO₄³⁻ + 12MoO₄²⁻ + 24H⁺ → [PMo₁₂O₄₀]³⁻ + 12H₂O（简化，只画关键聚合步骤） | — | 是（组装顺序没有定论） | 研究生 | IN-R038 |
| IN-R040 | `carborane-synthesis` | 碳硼烷的合成 | B₁₀H₁₂(SMe₂)₂ + HC≡CH → 1,2-C₂B₁₀H₁₂ + 2SMe₂ + H₂ | inorganic/IN-K88 | 是（骨架重组步骤） | 研究生 | IN-R010、IN-K88 |

## 5. 平面四方形配合物的取代（`square-planar-substitution`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R041 | `associative-substitution` | 缔合取代与两项速率方程 | [Pt(dien)Br]⁺ + I⁻ → [Pt(dien)I]⁺ + Br⁻（直接路径与溶剂路径） | — | 否 | 大学 | IN-K50 |
| IN-R042 | `cisplatin-synthesis` | 反位效应：顺铂的合成（trans effect） | [PtCl₄]²⁻ + 2NH₃ → cis-[PtCl₂(NH₃)₂] + 2Cl⁻ | medicinal（顺铂，待建） | 部分（反位效应的 σ 与 π 解释的比重） | 大学 | IN-R041 |
| IN-R043 | `transplatin-synthesis` | 反位效应：反铂的合成 | [Pt(NH₃)₄]²⁺ + 2Cl⁻ → trans-[PtCl₂(NH₃)₂] + 2NH₃ | inorganic/IN-R042 | 否 | 大学 | IN-R042 |
| IN-R044 | `cisplatin-aquation` | 顺铂的水合 | cis-[PtCl₂(NH₃)₂] + H₂O ⇌ cis-[PtCl(H₂O)(NH₃)₂]⁺ + Cl⁻ | medicinal（顺铂与 DNA，待建） | 否 | 大学 | IN-R041 |
| IN-R045 | `platinum-cis-trans` | 膦催化的顺反异构化 | cis-[PtCl₂(PR₃)₂] ⇌ trans-[PtCl₂(PR₃)₂]（PR₃ 催化） | inorganic/IN-R071 | 是（五配位假旋转与连续置换） | 研究生 | IN-R041 |
| IN-R046 | `dissociative-platinum` | 平面四方形的解离取代 | cis-[PtMe₂(dmso)₂] + L–L → [PtMe₂(L–L)] + 2dmso | — | 部分（三配位中间体的溶剂化） | 研究生 | IN-R041 |

## 6. 八面体配合物的取代（`octahedral-substitution`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R047 | `water-exchange` | 水交换（D、I、A 机理的判别） | [M(H₂O)₆]ⁿ⁺ + H₂¹⁷O（V²⁺、Mn²⁺、Ni²⁺、Cr³⁺ 对比） | inorganic/IN-K52 | 部分（Iₐ 与 I_d 的界限） | 大学 | IN-K52 |
| IN-R048 | `eigen-wilkins` | Eigen–Wilkins 机理 | [Ni(H₂O)₆]²⁺ + NH₃ → [Ni(H₂O)₅(NH₃)]²⁺ + H₂O | — | 否 | 大学 | IN-R047 |
| IN-R049 | `copper-ammine` | 铜氨配离子的生成 | [Cu(H₂O)₆]²⁺ + 4NH₃ → [Cu(NH₃)₄(H₂O)₂]²⁺ + 4H₂O | inorganic/IN-K56、inorganic/IN-K46 | 否 | 高中 | IN-K43 |
| IN-R050 | `iron-thiocyanate` | 硫氰酸铁配离子的生成 | [Fe(H₂O)₆]³⁺ + SCN⁻ ⇌ [Fe(NCS)(H₂O)₅]²⁺ + H₂O | analytical（显色检验，待建） | 部分（[Fe(H₂O)₆]³⁺ 与共轭碱两条路径） | 高中 | IN-K43 |
| IN-R051 | `cobalt-chloride` | 钴(II) 的八面体–四面体转变 | [Co(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CoCl₄]²⁻ + 6H₂O | inorganic/IN-K50 | 部分（中间物种的配位数） | 高中 | IN-K43 |
| IN-R052 | `silver-ammine` | 氯化银溶于氨水 | AgCl + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻（固体取小片段，简化） | inorganic/IN-K46 | 否 | 高中 | IN-K43 |
| IN-R053 | `aquation` | 酸性水解（Aquation） | [Co(NH₃)₅Cl]²⁺ + H₂O → [Co(NH₃)₅(H₂O)]³⁺ + Cl⁻ | inorganic/IN-R055 | 否 | 大学 | IN-R047 |
| IN-R054 | `associative-chromium` | 铬(III) 的缔合交换 | [Cr(H₂O)₆]³⁺ + NCS⁻ → [Cr(NCS)(H₂O)₅]²⁺ + H₂O | — | 部分（Iₐ 的归属） | 大学 | IN-R047 |
| IN-R055 | `conjugate-base` | 共轭碱机理（D_cb） | [Co(NH₃)₅Cl]²⁺ + OH⁻ → [Co(NH₃)₅(OH)]²⁺ + Cl⁻ | organic/E03 | 否 | 大学 | IN-R053 |
| IN-R056 | `octahedral-stereochemistry` | 八面体取代的立体化学 | trans-[Co(en)₂Cl₂]⁺ + H₂O → cis/trans-[Co(en)₂Cl(H₂O)]²⁺ + Cl⁻ | inorganic/IN-K44 | 部分（五配位中间体的构型） | 大学 | IN-R053、IN-K44 |
| IN-R057 | `carbonato-acidolysis` | 碳酸根配合物的酸解（Co–O 键保留） | [Co(NH₃)₅(CO₃)]⁺ + 2H₃O⁺ → [Co(NH₃)₅(H₂O)]³⁺ + CO₂ + 2H₂O | inorganic/IN-R006 | 否 | 大学 | IN-R053 |
| IN-R058 | `chelation` | 螯合环的形成 | [Ni(H₂O)₆]²⁺ + en → [Ni(en)(H₂O)₄]²⁺ + 2H₂O | inorganic/IN-K47 | 否 | 大学 | IN-R048 |

## 7. 电子转移（`electron-transfer`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R059 | `outer-self-exchange` | 外层自交换 | [Fe(H₂O)₆]²⁺ + [*Fe(H₂O)₆]³⁺ → [Fe(H₂O)₆]³⁺ + [*Fe(H₂O)₆]²⁺ | inorganic/IN-K72 | 部分（水合离子中外层与氢桥路径） | 大学 | IN-K51 |
| IN-R060 | `outer-cross` | 外层交叉反应 | [Fe(CN)₆]⁴⁻ + [IrCl₆]²⁻ → [Fe(CN)₆]³⁻ + [IrCl₆]³⁻ | inorganic/IN-K72 | 否 | 大学 | IN-R059 |
| IN-R061 | `cobalt-ammine-exchange` | 自旋态与慢的电子转移 | [Co(NH₃)₆]²⁺ + [*Co(NH₃)₆]³⁺ 自交换 | inorganic/IN-K51 | 是（自旋变化和重组能各占多少） | 研究生 | IN-R059、IN-K72 |
| IN-R062 | `inner-sphere` | 内层机理：Taube 实验 | [Co(NH₃)₅Cl]²⁺ + [Cr(H₂O)₆]²⁺ + 5H₃O⁺ → [Co(H₂O)₆]²⁺ + [Cr(H₂O)₅Cl]²⁺ + 5NH₄⁺ | inorganic/IN-R053 | 否 | 大学 | IN-R059、IN-R053 |
| IN-R063 | `bridging-ligand` | 桥联配体与远程进攻 | [Co(NH₃)₅(异烟酰胺)]³⁺ + [Cr(H₂O)₆]²⁺ | inorganic/IN-K73 | 部分（化学机理与共振传递） | 研究生 | IN-R062 |
| IN-R064 | `two-electron-platinum` | Pt(II)/Pt(IV) 双电子内层转移 | trans-[Pt(NH₃)₄Cl₂]²⁺ + [*Pt(NH₃)₄]²⁺（Cl⁻ 催化） | — | 否 | 研究生 | IN-R062 |
| IN-R065 | `iron-iodide` | 铁(III) 氧化碘离子 | 2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂（经 [FeI]²⁺ 与 I₂·⁻） | inorganic/IN-R021 | 部分（内层与外层） | 高中 | IN-K43 |
| IN-R066 | `permanganate-iron` | 高锰酸根氧化亚铁离子 | MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O（画第一次单电子转移，其余简化） | analytical（高锰酸钾法，待建） | 部分（中间价态锰的去向） | 高中 | — |
| IN-R067 | `permanganate-oxalate` | 高锰酸根与草酸的自催化反应 | 2MnO₄⁻ + 5H₂C₂O₄ + 6H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O | inorganic/IN-R123 | 是（Mn(III) 草酸配合物之前的步骤） | 高中 | IN-R066 |
| IN-R068 | `fenton` | Fenton 反应 | Fe²⁺ + H₂O₂ → Fe³⁺ + OH⁻ + ·OH | biochemistry（氧化应激，待建） | 是（·OH 还是 Fe(IV)=O） | 大学 | IN-R062 |
| IN-R069 | `pcet` | 质子耦合电子转移（PCET） | [Ru(bpy)₂(py)(OH₂)]²⁺ + [Ru(bpy)₂(py)(O)]²⁺ → 2[Ru(bpy)₂(py)(OH)]²⁺ | inorganic/IN-R118 | 部分（协同与分步） | 研究生 | IN-R059、IN-K72 |

## 8. 异构化与流变分子（`isomerization`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R070 | `ammonia-inversion` | 氨的伞形翻转（Pyramidal inversion） | NH₃（对照 PH₃） | inorganic/IN-K23 | 否 | 大学 | IN-K07 |
| IN-R071 | `berry` | Berry 假旋转 | PF₅（对照 Fe(CO)₅） | organic/S25 | 部分（与 turnstile 机理的关系） | 大学 | IN-K07 |
| IN-R072 | `linkage-isomerization` | 键合异构化 | [Co(NH₃)₅(ONO)]²⁺ → [Co(NH₃)₅(NO₂)]²⁺ | inorganic/IN-K44 | 否 | 大学 | IN-K44 |
| IN-R073 | `trigonal-twist` | 三角扭转：Bailar 与 Ray–Dutt | [M(L–L)₃] 的 Δ ⇌ Λ | inorganic/IN-K45 | 部分（两种扭转的比重随配体变化） | 大学 | IN-K45 |
| IN-R074 | `dissociative-racemization` | 解离式外消旋化 | [Ni(phen)₃]²⁺ ⇌ [Ni(phen)₂(H₂O)₂]²⁺ + phen | inorganic/IN-R073 | 否 | 大学 | IN-K45、IN-R058 |
| IN-R075 | `planar-tetrahedral-isomerization` | 平面四方形–四面体异构化 | [NiBr₂(PR₃)₂] | inorganic/IN-K61 | 否 | 研究生 | IN-K51、IN-K61 |
| IN-R076 | `carbonyl-scrambling` | 羰基的桥–端交换 | [Cp₂Fe₂(CO)₄] | inorganic/IN-K86 | 否 | 研究生 | IN-K76 |
| IN-R077 | `ring-whizzing` | η¹-环戊二烯基的金属迁移（Ring whizzing） | [Fe(η⁵-Cp)(η¹-Cp)(CO)₂] | organic/P11、inorganic/IN-K86 | 否 | 研究生 | IN-K79 |
| IN-R078 | `alkene-rotation` | 配位烯烃的旋转 | [Rh(η⁵-Cp)(C₂H₄)₂] | inorganic/IN-K86 | 否 | 研究生 | IN-K78 |

## 9. 配位配体的反应（`coordinated-ligands`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R079 | `nitrile-hydration` | 配位腈的水合 | [Co(NH₃)₅(NCCH₃)]³⁺ + OH⁻ → [Co(NH₃)₅(NHCOCH₃)]²⁺ | — | 否 | 大学 | IN-R004 |
| IN-R080 | `metal-ester-hydrolysis` | 配位氨基酸酯的水解 | [Co(en)₂(H₂NCH₂CO₂R)]³⁺ + OH⁻ → [Co(en)₂(H₂NCH₂CO₂)]²⁺ + ROH | organic/S21、biochemistry（金属肽酶，待建） | 部分（分子内与分子间路径） | 大学 | S21、IN-K43 |
| IN-R081 | `acac-bromination` | 乙酰丙酮配合物的溴代 | [Cr(acac)₃] + 3Br₂ → [Cr(3-Br-acac)₃] + 3HBr | organic/S08 | 否 | 大学 | S08、IN-K43 |
| IN-R082 | `nitroprusside-hydroxide` | 硝普根中 NO⁺ 的亲核加成 | [Fe(CN)₅(NO)]²⁻ + 2OH⁻ → [Fe(CN)₅(NO₂)]⁴⁻ + H₂O | inorganic/IN-K83 | 否 | 大学 | IN-K76 |
| IN-R083 | `thiolate-alkylation` | 配位硫醇根的烷基化 | [Ni(SCH₂CH₂NH₂)₂] + 2CH₃I | organic/S01 | 否 | 研究生 | S01、IN-K43 |
| IN-R084 | `template-macrocycle` | 模板合成大环配体（Curtis 反应） | [Ni(en)₃]²⁺ + 丙酮 → 四氮大环镍配合物 | organic/A14、organic/C03 | 部分（缩合顺序） | 研究生 | A14、IN-K43 |

## 10. 有机金属基元反应（`organometallic-steps`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R085 | `mond` | 羰基镍的生成与分解（Mond 法） | Ni + 4CO ⇌ Ni(CO)₄（表面取小原子簇，简化） | inorganic/IN-K76 | 部分（表面步骤） | 大学 | IN-K76 |
| IN-R086 | `carbonyl-substitution` | 羰基的解离取代 | Ni(CO)₄ + PPh₃ → Ni(CO)₃(PPh₃) + CO | inorganic/IN-K85 | 否 | 大学 | IN-K76、OG-K27 |
| IN-R087 | `ferrocene-synthesis` | 二茂铁的生成 | FeCl₂ + 2C₅H₅⁻ → Fe(η⁵-C₅H₅)₂ + 2Cl⁻ | inorganic/IN-K79 | 部分（滑移步骤） | 大学 | IN-K79 |
| IN-R088 | `vaska-hydrogen` | 协同氧化加成 | trans-[IrCl(CO)(PPh₃)₂] + H₂ → [IrH₂Cl(CO)(PPh₃)₂] | organic/M09 | 否 | 大学 | OG-K27 |
| IN-R089 | `vaska-methyl-iodide` | SN2 型氧化加成 | trans-[IrCl(CO)(PPh₃)₂] + CH₃I | organic/S01、organic/M14 | 否 | 大学 | IN-R088、S01 |
| IN-R090 | `carbonyl-insertion` | 羰基插入：甲基迁移 | [Mn(CO)₅(CH₃)] + CO → [Mn(CO)₅(COCH₃)] | organic/M12、organic/M14 | 否 | 大学 | IN-K76 |
| IN-R091 | `alkene-insertion` | 烯烃的 1,2-插入（锆氢化） | [Cp₂ZrHCl] + RCH=CH₂ → [Cp₂Zr(CH₂CH₂R)Cl] | organic/A06、organic/M06 | 否 | 大学 | IN-K78 |
| IN-R092 | `beta-hydride` | β-氢消除 | [Pt(PPh₃)₂(n-C₄H₉)₂] → 1-丁烯 + 丁烷 + [Pt(PPh₃)₂] | organic/M06 | 否 | 大学 | IN-R091 |
| IN-R093 | `hieber-base` | 羰基上的亲核加成（Hieber 碱反应） | [Fe(CO)₅] + 3OH⁻ → [HFe(CO)₄]⁻ + CO₃²⁻ + H₂O | inorganic/IN-R109 | 否 | 大学 | IN-K76 |
| IN-R094 | `fischer-carbene-synthesis` | Fischer 卡宾的合成 | W(CO)₆ + CH₃Li，再加 Me₃O⁺ → (CO)₅W=C(OMe)CH₃ | inorganic/IN-K80 | 否 | 大学 | IN-R093、IN-K80 |
| IN-R095 | `ring-slip` | 茚基环滑移与缔合取代 | [(η⁵-C₉H₇)Rh(CO)₂] + PPh₃ → [(η⁵-C₉H₇)Rh(CO)(PPh₃)] + CO | inorganic/IN-R086 | 部分（η³ 中间体的寿命） | 研究生 | IN-R086、IN-K79 |
| IN-R096 | `seventeen-electron` | 17 电子配合物的缔合取代 | V(CO)₆ + PR₃ → V(CO)₅(PR₃) + CO | inorganic/IN-R086 | 否 | 研究生 | IN-R086 |
| IN-R097 | `radical-oxidative-addition` | 自由基型氧化加成 | 2[Co(CN)₅]³⁻ + CH₃I → [Co(CN)₅(CH₃)]³⁻ + [Co(CN)₅I]³⁻ | organic/S19 | 否 | 研究生 | IN-R089 |
| IN-R098 | `reductive-elimination` | 还原消除（配体先解离） | [PtMe₃I(dppe)] → C₂H₆ + [PtMeI(dppe)] | organic/M04、inorganic/IN-R089 | 否 | 研究生 | IN-R088 |
| IN-R099 | `schrock-carbene` | α-氢消除：Schrock 卡宾 | TaCl₂(CH₂t-Bu)₃ + 2LiCH₂t-Bu → Ta(=CHt-Bu)(CH₂t-Bu)₃ + CMe₄ + 2LiCl | organic/M08 | 部分（消除发生在哪一级烷基化之后） | 研究生 | IN-K80 |
| IN-R100 | `sigma-metathesis` | σ 键复分解 | [Cp*₂LuCH₃] + ¹³CH₄ ⇌ [Cp*₂Lu¹³CH₃] + CH₄ | inorganic/IN-R102 | 否 | 研究生 | IN-K82 |
| IN-R101 | `dihydrogen-complex` | η²-H₂ 配合物的生成与 H–H 断裂 | [W(CO)₃(PCy₃)₂] + H₂ ⇌ [W(CO)₃(PCy₃)₂(η²-H₂)] | inorganic/IN-K82 | 否 | 研究生 | IN-R088、IN-K82 |
| IN-R102 | `ch-activation` | C–H 键活化 | [Cp*Ir(PMe₃)H₂]（hν，−H₂）+ C₆H₁₂ → [Cp*Ir(PMe₃)(H)(C₆H₁₁)] | inorganic/IN-R100 | 部分（σ 配合物中间体的寿命） | 研究生 | IN-R101 |
| IN-R103 | `arene-nucleophile` | η⁶-芳烃上的亲核进攻 | [Cr(CO)₃(η⁶-C₆H₅Cl)] + CH₃O⁻ → [Cr(CO)₃(η⁶-C₆H₅OCH₃)] + Cl⁻ | organic/S13 | 否 | 研究生 | S13、IN-K76 |
| IN-R104 | `oxidative-coupling` | 炔烃的氧化偶联：钴杂环戊二烯 | [CpCo(PPh₃)₂] + 2RC≡CR → [CpCo(PPh₃)(C₄R₄)] + PPh₃ | organic/P01 | 否 | 研究生 | IN-R088、IN-K78 |

## 11. 小分子活化与催化（`small-molecule-catalysis`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R105 | `haber-bosch` | 合成氨（Haber–Bosch） | N₂ + 3H₂ → 2NH₃（Fe 表面取小原子簇，简化） | inorganic/IN-R110、biochemistry（固氮酶，待建） | 部分（N₂ 解离前的吸附态） | 高中 | — |
| IN-R106 | `contact-process` | 二氧化硫的催化氧化（接触法） | 2SO₂ + O₂ → 2SO₃（V₂O₅，简化） | inorganic/IN-R015 | 是（活性钒物种与价态） | 高中 | — |
| IN-R107 | `ammonia-oxidation` | 氨的催化氧化（Ostwald 法） | 4NH₃ + 5O₂ → 4NO + 6H₂O（Pt 表面，简化） | inorganic/IN-R028、inorganic/IN-R030 | 部分（表面中间体） | 高中 | — |
| IN-R108 | `dioxygen-binding` | 双氧的配位：超氧与过氧 | [Co(salen)(py)] + O₂ → [Co(salen)(py)(O₂)]；再与另一个 Co 生成 μ-过氧物种 | biochemistry（血红蛋白，待建） | 部分（Co(II)–O₂ 与 Co(III)–O₂⁻ 的描述） | 大学 | IN-K15 |
| IN-R109 | `water-gas-shift` | 均相水煤气变换 | CO + H₂O → CO₂ + H₂（[Fe(CO)₅] / OH⁻） | inorganic/IN-R093 | 部分（H₂ 的释放步骤） | 大学 | IN-R093 |
| IN-R110 | `n2-cleavage` | N₂ 的断裂 | 2[Mo(N[t-Bu]Ar)₃] + N₂ → 2[N≡Mo(N[t-Bu]Ar)₃] | inorganic/IN-R105 | 否 | 研究生 | IN-K87 |
| IN-R111 | `schrock-nitrogen` | 钼配合物催化 N₂ 还原（Chatt / Schrock 循环） | [Mo] + N₂ + 6H⁺ + 6e⁻ → 2NH₃ | inorganic/IN-R110、biochemistry（固氮酶，待建） | 部分（远端与交替路径） | 研究生 | IN-R110 |
| IN-R112 | `fischer-tropsch` | Fischer–Tropsch 链增长 | CO + H₂ → 烃（金属表面，简化） | inorganic/IN-R090、polymer（待建） | 是（表面卡宾、CO 插入与羟基卡宾机理） | 研究生 | IN-R090 |
| IN-R113 | `hydrosilylation` | 硅氢加成（Chalk–Harrod） | RCH=CH₂ + HSiR′₃ → RCH₂CH₂SiR′₃（Pt） | organic/A06 | 部分（与改良 Chalk–Harrod 路径） | 研究生 | IN-R091、IN-R098 |
| IN-R114 | `hydrocyanation` | 烯烃的氢氰化 | C₂H₄ + HCN → CH₃CH₂CN（Ni[P(OAr)₃]₄） | organic/A01 | 否 | 研究生 | IN-R091、IN-R098 |
| IN-R115 | `alkene-isomerization` | 烯烃的双键迁移 | 1-丁烯 → 2-丁烯（M–H 路径与烯丙基路径） | organic/M12 | 否 | 研究生 | IN-R092 |
| IN-R116 | `co2-hydrogenation` | 二氧化碳加氢成甲酸根 | CO₂ + H₂ + OH⁻ → HCO₂⁻ + H₂O（Ir–PNP） | organic/M10 | 部分（外层氢负离子转移与插入） | 研究生 | IN-R088 |
| IN-R117 | `hydrogen-evolution` | 钴肟催化析氢 | 2H⁺ + 2e⁻ → H₂（[Co(dmgBF₂)₂]，简化） | inorganic/IN-R101、biochemistry（氢化酶，待建） | 是（单金属与双金属路径） | 研究生 | IN-R069 |
| IN-R118 | `water-oxidation` | 钌配合物催化水氧化 | 2H₂O → O₂ + 4H⁺ + 4e⁻（单核 Ru 的水亲核进攻） | inorganic/IN-R069、biochemistry（光系统 II，待建） | 部分（水亲核进攻与两个 M–O 偶联） | 研究生 | IN-R069 |

## 12. 配合物的光化学（`photochemistry`）

| 编号 | 反应 ID | 名称 | 代表性体系 | 交叉链接 | 争议 | 学段 | 先修条目 |
|---|---|---|---|---|---|---|---|
| IN-R119 | `silver-halide` | 卤化银的光解 | 2AgBr → 2Ag + Br₂（hν，固体取小片段，简化） | — | 部分（潜影形成的步骤） | 高中 | IN-K31 |
| IN-R120 | `carbonyl-photosubstitution` | 羰基的光取代 | Cr(CO)₆ + L → Cr(CO)₅L + CO（hν） | inorganic/IN-R086 | 部分（起始激发态的归属） | 大学 | IN-R086 |
| IN-R121 | `manganese-homolysis` | 金属–金属键的光均裂 | Mn₂(CO)₁₀ + 2CCl₄ → 2Mn(CO)₅Cl + 2·CCl₃（hν） | inorganic/IN-K81 | 否 | 大学 | IN-K81 |
| IN-R122 | `photoaquation` | 光水合反应 | [Cr(NH₃)₆]³⁺ + H₂O → [Cr(NH₃)₅(H₂O)]³⁺ + NH₃（hν） | inorganic/IN-R053 | 部分（反应激发态是四重态还是二重态） | 大学 | IN-R053、IN-K66 |
| IN-R123 | `ferrioxalate` | 草酸合铁(III) 的光还原（LMCT） | 2[Fe(C₂O₄)₃]³⁻ → 2[Fe(C₂O₄)₂]²⁻ + C₂O₄²⁻ + 2CO₂（hν） | physical（化学光量计，待建） | 部分（先电子转移还是先断 Fe–O 键） | 大学 | IN-K67 |
| IN-R124 | `rubpy-quenching` | [Ru(bpy)₃]²⁺ 激发态的氧化猝灭 | [Ru(bpy)₃]²⁺* + MV²⁺ → [Ru(bpy)₃]³⁺ + MV⁺· | inorganic/IN-R118、materials（染料敏化电池，待建） | 否 | 大学 | IN-K67、IN-R059 |

---

## 收录问题的处理（2026-12-22 按下面的建议办理）

1. **数量**：124 个，有机是 149 个。无机里机理可靠的反应较少，没有为凑数增加条目。
2. **简化程度高的条目**：IN-R018、IN-R085、IN-R105、IN-R106、IN-R107、IN-R112、IN-R119 发生在表面或固体上，IN-R039、IN-R040 的步骤很多。它们只能画关键步骤。建议保留并标“简化”，有争议的步骤写明不同观点。
3. **与有机重叠**：IN-R088、IN-R090、IN-R092、IN-R098 在有机催化循环里作为一步出现过。建议保留，因为这里讲单步的立体化学和轨道原因。
4. **小分子动力学**：IN-R028、IN-R033、IN-R032 也可以归物理化学。建议机理放在这里，速率方程的推导放在物理化学。
5. **没有收录、可以补充的反应**：硫代硫酸根遇酸分解（高中常见，但机理复杂）、CO 在 Pt 上的氧化（可归物理化学）、肼的合成、Au(III) 的取代、锕系元素的反应。
6. **f 区元素**：反应部分只有镥的 σ 键复分解；其余放在知识部分（镧系光谱与磁性、镧系收缩）。
