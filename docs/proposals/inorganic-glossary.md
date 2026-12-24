# 无机化学术语方案（已批准并实施）

2026-12-24。按推荐方案批准：181 个全收，与有机共用的词不重复收录，一次做完。依据 `docs/spec/glossary.md`。目标：无机的 213 个条目（124 个反应、89 个知识条目）里出现的专业术语，都能在术语表里查到，也能悬停看释义。

## 一、要你决定的事

| 序号 | 问题 | 推荐 | 其他选择 |
|---|---|---|---|
| 1 | 收多少个术语 | **181 个全收**（清单见第六节） | 只收在 2 个以上条目出现的 134 个 |
| 2 | 有机术语表里已有的词（配体、氧化态、18 电子规则等）怎么办 | **共用同一条**，只补上无机条目的链接，不重复收录 | 无机另写一条（会违反“同一语言里没有重复的术语”） |
| 3 | 怎么分批 | **一次做完，提交一次** | 分两批，完整测试要跑两遍 |

## 二、收录标准

- 只收无机条目正文里实际出现的词，按规格不做大词表。每个词都用程序在 213 个数据文件里数过。
- 原来还想收“多酸”和“电极电势”，站内没有这两种写法，去掉。
- 有机术语表现有 143 个，其中约 80 个在无机条目里也出现，直接共用。

## 三、四种语言的依据

| 语言 | 依据 | 现状 |
|---|---|---|
| 中文 | 站内现有写法 | 没有逐个对照全国科学技术名词审定委员会的《化学名词》，会记入 `docs/UNCERTAIN.md` |
| 英文 | 课本：Miessler 5e、Crabtree 7e、Hartwig、Albright 2e，以及 Levine、Zumdahl 等 | 181 个里 169 个在这些书里找到原词。其余 12 个里，有的只是写法不同（如 Miessler 用 oxyacid），有的这些书没有讲（如 Schottky 缺陷），实施时逐个补依据 |
| 日文 | AI 拟定，与日文维基百科的条目名比对 | 69 个有对应条目；全部标“待核实” |
| 芬兰文 | 芬兰国家图书馆的 Finto 词表 | 实施后 11 个能核实：配合物、茂金属、硼烷、固氮、Lewis 碱、光电子能谱、硅酸盐、半导体、磁化率、晶胞、萤石结构；其余由 AI 拟定，标“待核实” |

- 维基百科不是术语标准，只当佐证，不算核实。
- 程序找到的对应词要逐个看含义。这次就遇到三个错的：“微态”对到了“微型国家”，“物种分布”对到了生物学的“物种形成”，“含氧酸”对到了“酮酸”。
- IUPAC Gold Book 有防机器人验证，程序读不了，我不绕过。你如果愿意在浏览器里核对，我可以列出最值得查的词。

## 四、释义怎么写

- 每个术语一句中文定义，写清适用条件，对照课本相应章节。
- 容易误解的，在定义里点明。例如“惰性”指配体交换很慢，不等于稳定；“氧化态”是记账方式，不是真实电荷。
- 每个术语链接 1–2 个最能说明它的条目。

### 一词多义的处理

悬停释义按字面匹配，下面这些要防止标错：

| 词 | 会混淆的用法 | 处理 |
|---|---|---|
| 四面体 | 有机的“四面体中间体” | 加入“不标记”清单 |
| 两性 | “两性离子” | 加入“不标记”清单 |
| 惰性 | 惰性气体、惰性电子对 | “惰性气体”加入“不标记”清单；惰性电子对效应自己是一条，较长的词优先 |
| 简并 | 有机的“简并重排” | 加入“不标记”清单 |
| 屏蔽 | 核磁共振里的屏蔽 | 定义同时写明两种含义：电子对核电荷的屏蔽，以及核磁共振中对外磁场的屏蔽 |
| σ 配合物 | 有机的“σ 络合物”（芳基正离子） | 分成两条，定义里互相说明区别 |
| 三重态 | 有机条目写作“三线态” | 同一条，两种写法都能匹配 |
| 路易斯酸 | 站内正文多写作“Lewis 酸” | 给有机的那一条加上同义写法 |

## 五、实施和验证

**要改的地方**

| 文件 | 改动 |
|---|---|
| `src/data/glossary/inorganic.ts` | 新文件，181 个术语 |
| `src/data/glossary/organic.ts` | 共用的词补上无机条目链接和同义写法；定义原则上不动，只有讲得偏有机的才改，改动逐条列给你 |
| `src/pages/glossary.ts` | 学科筛选改为：术语本身属于该学科，或链接到该学科的条目，都算 |
| `scripts/export/datasets.ts` | 现在只导出有机术语，改为导出全部学科 |
| `scripts/validate.ts` | 新增检查：每个术语至少在一个条目里出现 |

不需要新依赖，不改数据类型，不影响已完成的条目数据。网页会多加载约 15 KB（压缩后）。

**步骤**

1. 写 181 个术语，逐个对照课本和词表。
2. 用程序列出每个术语在站内第一次出现的句子，逐句看有没有标错。
3. 数据校验；测试术语表页和悬停卡片，4 种语言各一遍；完整测试一遍（今天实测约 1 小时），因为悬停标记会影响所有条目页。
4. 提交到本机，汇报。推送另外征得你同意。

## 六、术语清单

“条目数”是出现这个词（含其他写法）的无机条目数。


### 1. 配合物与配位方式（20 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 配合物 | coordination complex | 配位化合物 | 107 |
| 配位数 | coordination number |  | 14 |
| 配位键 | coordinate bond | 给体键 | 1 |
| 双齿 | bidentate ligand | 双齿配体 | 6 |
| 螯合效应 | chelate effect |  | 2 |
| 大环效应 | macrocyclic effect |  | 1 |
| 桥联配体 | bridging ligand | 桥连配体，桥基 | 4 |
| 两可配体 | ambidentate ligand |  | 2 |
| 键合异构 | linkage isomerism | 键合异构体 | 2 |
| 几何异构 | geometric isomerism | 顺反异构 | 4 |
| 面式 | facial isomer |  | 3 |
| 经式 | meridional isomer |  | 1 |
| 八面体 | octahedral geometry |  | 50 |
| 平面四方形 | square planar geometry | 平面四方 | 23 |
| 四面体 | tetrahedral geometry |  | 43 |
| 三角双锥 | trigonal bipyramid |  | 24 |
| 四方锥 | square pyramid |  | 16 |
| 水合离子 | aqua ion | 水合阳离子 | 11 |
| 稳定常数 | stability constant | 逐级稳定常数 | 5 |
| 物种分布 | speciation |  | 1 |

### 2. 配合物的反应机理（21 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 配体取代 | ligand substitution |  | 1 |
| 缔合机理 | associative mechanism | 缔合途径 | 8 |
| 解离机理 | dissociative mechanism |  | 9 |
| 交换机理 | interchange mechanism |  | 3 |
| 反位效应 | trans effect |  | 6 |
| 反位影响 | trans influence |  | 2 |
| 惰性 | inert complex |  | 18 |
| 水交换 | water exchange |  | 3 |
| 共轭碱机理 | conjugate base mechanism |  | 2 |
| 假旋转 | pseudorotation | Berry 假旋转 | 3 |
| 流变分子 | fluxional molecule | 流变性 | 1 |
| 内层机理 | inner-sphere mechanism | 内层电子转移，内层途径 | 4 |
| 外层机理 | outer-sphere mechanism | 外层电子转移，外层途径 | 10 |
| 自交换 | self-exchange |  | 4 |
| 前体配合物 | precursor complex |  | 2 |
| 重组能 | reorganization energy |  | 1 |
| 混合价 | mixed valence |  | 2 |
| Marcus 理论 | Marcus theory | Marcus 电子转移理论 | 2 |
| 活化体积 | volume of activation |  | 3 |
| 活化熵 | entropy of activation |  | 2 |
| 隧穿 | tunneling |  | 3 |

### 3. 有机金属与簇（24 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 羰基配合物 | metal carbonyl | 金属羰基 | 2 |
| 反馈 π 键 | back-donation | 反馈键，π 反馈，反馈 | 30 |
| σ 给体 | sigma donor |  | 8 |
| π 受体 | pi acceptor |  | 8 |
| π 给体 | pi donor |  | 3 |
| 金属–金属键 | metal–metal bond |  | 2 |
| 等瓣类似 | isolobal analogy | 等瓣 | 1 |
| Fischer 卡宾 | Fischer carbene |  | 4 |
| Schrock 卡宾 | Schrock carbene | 亚烷基配合物 | 3 |
| 卡拜 | carbyne |  | 1 |
| 茂金属 | metallocene |  | 2 |
| 环戊二烯基 | cyclopentadienyl |  | 3 |
| 抓氢键 | agostic interaction | 抓氢 | 3 |
| σ 配合物 | σ-bond complex |  | 4 |
| 亚硝酰 | nitrosyl |  | 2 |
| β-氢消除 | β-hydride elimination | β-H 消除，β 氢消除 | 5 |
| σ 键复分解 | σ-bond metathesis |  | 2 |
| 迁移插入 | migratory insertion | 插入反应 | 1 |
| 配位不饱和 | coordinative unsaturation |  | 1 |
| 金属簇 | metal cluster | 簇合物，原子簇，羰基簇 | 4 |
| 骨架电子对 | skeletal electron pair |  | 2 |
| Wade 规则 | Wade's rules |  | 3 |
| 硼烷 | borane |  | 3 |
| 固氮 | nitrogen fixation |  | 1 |

### 4. 酸碱、主族与氧化还原（25 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| Lewis 碱 | Lewis base | 路易斯碱 | 2 |
| 加合物 | adduct |  | 10 |
| 受阻 Lewis 酸碱对 | frustrated Lewis pair | 受阻酸碱对，受阻路易斯酸碱对 | 1 |
| 软硬酸碱 | hard and soft acids and bases | HSAB | 1 |
| 卤键 | halogen bond |  | 1 |
| 超强酸 | superacid |  | 3 |
| 酸度函数 | acidity function |  | 2 |
| 拉平效应 | leveling effect |  | 1 |
| 含氧酸 | oxoacid |  | 4 |
| 酸酐 | acid anhydride |  | 3 |
| 两性 | amphoterism |  | 2 |
| 三中心两电子键 | three-center two-electron bond | 三中心二电子键，三中心两电子 | 5 |
| 三中心四电子键 | three-center four-electron bond | 三中心四电子 | 11 |
| 超价 | hypervalence | 超价分子 | 1 |
| 惰性电子对效应 | inert pair effect |  | 1 |
| 镧系收缩 | lanthanide contraction |  | 3 |
| 相对论效应 | relativistic effect |  | 3 |
| 同素异形体 | allotrope |  | 2 |
| 溶剂化电子 | solvated electron |  | 2 |
| 羟桥 | hydroxo bridge |  | 2 |
| 归中反应 | comproportionation | 归中 | 1 |
| Latimer 图 | Latimer diagram |  | 1 |
| Frost 图 | Frost diagram |  | 1 |
| Pourbaix 图 | Pourbaix diagram |  | 1 |
| Ellingham 图 | Ellingham diagram |  | 1 |

### 5. 原子结构与周期性（14 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 有效核电荷 | effective nuclear charge |  | 7 |
| 屏蔽 | shielding | 屏蔽效应 | 5 |
| 钻穿 | penetration | 钻穿效应 | 2 |
| Slater 规则 | Slater's rules |  | 2 |
| 径向分布函数 | radial distribution function | 径向分布 | 2 |
| 交换能 | exchange energy |  | 2 |
| 成对能 | pairing energy |  | 7 |
| 电离能 | ionization energy |  | 12 |
| 电子亲和能 | electron affinity |  | 4 |
| 离子半径 | ionic radius |  | 6 |
| 谱项 | term symbol | 光谱项 | 5 |
| 微态 | microstate |  | 1 |
| 自旋–轨道耦合 | spin–orbit coupling | 自旋轨道耦合，旋轨耦合 | 12 |
| Hund 规则 | Hund's rules | 洪特规则 | 4 |

### 6. 分子结构与对称性（21 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 价层电子对互斥 | valence shell electron pair repulsion | VSEPR | 2 |
| Walsh 图 | Walsh diagram |  | 1 |
| 偶极矩 | dipole moment |  | 5 |
| 点群 | point group |  | 13 |
| 对称元素 | symmetry element |  | 3 |
| 对称操作 | symmetry operation |  | 5 |
| 映轴 | improper rotation axis |  | 1 |
| 对称中心 | inversion center | 反演中心 | 12 |
| 特征标表 | character table |  | 3 |
| 不可约表示 | irreducible representation |  | 4 |
| 可约表示 | reducible representation |  | 5 |
| 投影算符 | projection operator |  | 2 |
| 对称性匹配线性组合 | symmetry-adapted linear combination | SALC | 1 |
| 直积 | direct product |  | 2 |
| 互斥规则 | mutual exclusion rule |  | 2 |
| 简并 | degeneracy | 简并度 | 21 |
| 非键轨道 | nonbonding orbital |  | 13 |
| s–p 混合 | s–p mixing |  | 2 |
| 配体群轨道 | group orbital | 群轨道 | 1 |
| 片段轨道 | fragment orbital |  | 1 |
| 光电子能谱 | photoelectron spectroscopy |  | 5 |

### 7. 配体场与磁性（19 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 晶体场 | crystal field theory | 晶体场理论 | 5 |
| 配体场 | ligand field theory | 配体场理论 | 22 |
| 角重叠模型 | angular overlap model |  | 7 |
| 分裂能 | ligand field splitting |  | 2 |
| 光谱化学序列 | spectrochemical series |  | 4 |
| 高自旋 | high spin |  | 33 |
| 低自旋 | low spin |  | 33 |
| 自旋交叉 | spin crossover |  | 1 |
| 配体场稳定化能 | ligand field stabilization energy | LFSE，CFSE，晶体场稳定化能 | 8 |
| Jahn–Teller 效应 | Jahn–Teller effect | Jahn–Teller 畸变 | 12 |
| Irving–Williams 序列 | Irving–Williams series |  | 2 |
| 水合焓 | hydration enthalpy |  | 2 |
| 自旋磁矩 | spin-only magnetic moment | 有效磁矩 | 1 |
| 顺磁 | paramagnetism | 顺磁性 | 6 |
| 抗磁 | diamagnetism | 抗磁性，反磁性 | 5 |
| 铁磁 | ferromagnetism | 铁磁性，铁磁耦合 | 3 |
| 反铁磁 | antiferromagnetism | 反铁磁性，反铁磁耦合 | 3 |
| 超交换 | superexchange |  | 1 |
| 磁化率 | magnetic susceptibility |  | 2 |

### 8. 电子光谱与光化学（15 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| d–d 跃迁 | d–d transition |  | 6 |
| 电荷转移 | charge transfer | 电荷转移跃迁 | 6 |
| 金属到配体的电荷转移 | metal-to-ligand charge transfer | MLCT | 3 |
| 配体到金属的电荷转移 | ligand-to-metal charge transfer | LMCT | 3 |
| 选律 | selection rule | 光谱选律 | 4 |
| Laporte 选律 | Laporte | 宇称选律，Laporte 禁阻 | 3 |
| 自旋禁阻 | spin-forbidden | 自旋选律 | 5 |
| 振动耦合 | vibronic coupling | 振动–电子耦合 | 2 |
| Orgel 图 | Orgel diagram |  | 1 |
| Tanabe–Sugano 图 | Tanabe–Sugano diagram |  | 3 |
| Racah 参数 | Racah parameter |  | 3 |
| 激发态 | excited state |  | 10 |
| 三重态 | triplet state |  | 17 |
| 内转换 | internal conversion |  | 1 |
| 量子产率 | quantum yield |  | 2 |

### 9. 固体（22 个）

| 中文 | 英文 | 其他写法 | 条目数 |
|---|---|---|---|
| 晶胞 | unit cell |  | 10 |
| 晶格能 | lattice energy | 晶格焓 | 3 |
| Madelung 常数 | Madelung constant |  | 2 |
| Born–Haber 循环 | Born–Haber cycle |  | 2 |
| 密堆积 | close packing |  | 5 |
| 八面体空隙 | octahedral hole |  | 3 |
| 四面体空隙 | tetrahedral hole |  | 4 |
| 半径比 | radius ratio |  | 1 |
| 钙钛矿 | perovskite |  | 1 |
| 尖晶石 | spinel |  | 1 |
| 萤石 | fluorite |  | 3 |
| 容忍因子 | tolerance factor |  | 1 |
| 硅酸盐 | silicate |  | 1 |
| 空间群 | space group |  | 1 |
| 晶体缺陷 | crystal defect |  | 1 |
| Schottky 缺陷 | Schottky defect |  | 1 |
| Frenkel 缺陷 | Frenkel defect |  | 1 |
| F 中心 | F center | 色心 | 1 |
| 非整比化合物 | nonstoichiometric compound | 非整比 | 1 |
| 能带 | energy band |  | 4 |
| 半导体 | semiconductor |  | 1 |
| Peierls 畸变 | Peierls distortion |  | 1 |
