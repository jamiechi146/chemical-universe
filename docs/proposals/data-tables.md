# 数据表：实现方案（2026-12-22 已全部批准：12 个分区、第 3 节来源、水中 pKa 选 A 单独标注许可、第 3 族主表留空并标注争议）

对应 `docs/spec/data-tables.md` 和路线图阶段 4。本阶段只做两部分：元素与周期表，以及和有机相关的分区。其余分区在各学科铺开时再做。

## 1. 先说结论

- **现在就能做**：元素与周期表、同位素丰度、物理常数与单位换算。来源公开，2026-12-22 已逐一打开确认能读到数据。
- **要你先定许可**：水中 pKa。IUPAC 的数据集很合适，但它的许可是 CC BY-NC 4.0（禁止商用），和本站内容的 CC BY 4.0 不一致，见第 4 节。
- **要等资料**：NMR、IR、MS、DMSO 中的 pKa、键能。可靠的数据在书和论文里，需要你提供 PDF。
- 不新增依赖，不改已完成的 149 个反应和 27 个知识条目。

## 2. 分区（请审批）

分区一次定好，覆盖 8 个学科；标“本阶段”的先做，其余显示“建设中”。

| 分区 ID | 名称 | 包含的表 | 主要相关学科 | 何时做 |
|---|---|---|---|---|
| `elements` | 元素与周期表 | `periodic-table` 周期表与趋势热图；`isotopes` 同位素丰度 | 全部 | **本阶段** |
| `constants` | 物理常数与单位换算 | `constants` 物理常数；`units` 单位换算 | 全部 | **本阶段** |
| `equilibria` | 酸碱、溶解与配位平衡 | `pka-water`；`pka-dmso`；以后：溶解性、溶度积、稳定常数 | 有机、分析、无机 | **本阶段**只做两张 pKa 表 |
| `spectroscopy` | 谱学 | `h1-shifts`、`c13-shifts`、`j-couplings`、`ir-bands`、`ms-fragments` | 有机、分析 | **本阶段** |
| `structure` | 结构与键 | `bond-energies` 键解离能；`bond-lengths` 键长；以后：离子半径 | 有机、无机 | **本阶段**做键能、键长 |
| `substituents` | 取代基参数 | `hammett-sigma`（σ、σ⁺）；`a-values`（环己烷 A 值） | 有机、药化 | **本阶段** |
| `thermodynamics` | 热力学 | 标准生成焓、标准熵、标准生成吉布斯能 | 物化 | 物化学科 |
| `electrochemistry` | 电化学 | 标准电极电势 | 物化、分析 | 物化学科 |
| `polymers` | 高分子性质 | 玻璃化转变温度、熔点 | 高分子 | 高分子学科 |
| `biomolecules` | 生物分子 | 氨基酸性质与侧链 pKa、遗传密码 | 生化 | 生化学科 |
| `drug-properties` | 类药性参数 | 类药性规则与示例药物的参数 | 药化 | 药化学科 |
| `solids` | 晶体与能带 | 晶体结构、晶格参数、带隙 | 材料 | 材料学科 |

`substituents` 不在规格的参考划分里，是我建议新增的：Hammett σ 和 A 值在知识页 OG-K15、OG-K19 中已经用到，单独成表便于查找。

## 3. 数据来源（请审批）

### 可以直接用的

| 表 | 来源 | 核实情况 |
|---|---|---|
| 原子量 | IUPAC CIAAW 标准原子量表；报告为 *Pure Appl. Chem.* 2022, 94, 573–600（doi:10.1515/pac-2019-0603），加上 2024 年对 Gd、Lu、Zr 的修订 | 已打开；网页的表中已含 2024 年的新值（Zr 91.222、Gd 157.249） |
| 同位素丰度 | CIAAW 同位素组成表；报告为 *Pure Appl. Chem.* 2016, 88, 293–306 | 已打开；有的元素给的是区间（如 Cl） |
| 电子排布、第一电离能 | NIST Atomic Spectra Database | 已打开；数据到 108 号（Hs），109–118 号显示“暂无数据”。部分数值在库中带圆括号或方括号（不是直接测得的），界面照样标出 |
| 电负性（Pauling 标度） | A. L. Allred, *J. Inorg. Nucl. Chem.* 1961, 17, 215–221 | 论文信息已用 DOI 核对；**数值要等 PDF** |
| 共价半径 | “Covalent radii revisited”, *Dalton Trans.* 2008, 2832（doi:10.1039/b801115j） | 同上 |
| 物理常数 | CODATA 2022（NIST 发布的完整列表） | 已打开 |
| 单位换算 | 由 SI 定义和 CODATA 常数计算，不抄表 | — |

### 要等资料的

| 表 | 建议来源 | 需要你提供 |
|---|---|---|
| ¹H、¹³C 位移，偶合常数，IR，MS 碎片 | Pretsch 等《Structure Determination of Organic Compounds》；Silverstein 等《Spectrometric Identification of Organic Compounds》 | 任意一本的 PDF |
| DMSO 中的 pKa | F. G. Bordwell, *Acc. Chem. Res.* 1988, 21, 456–463（DOI 已核对） | 论文 PDF |
| 键能 | Luo《Comprehensive Handbook of Chemical Bond Energies》 | PDF |
| 键长、A 值 | Anslyn & Dougherty，或 Eliel & Wilen | PDF |
| σ、σ⁺ | Hansch, Leo, Taft, *Chem. Rev.* 1991, 91, 165–195（DOI 已核对；知识页 OG-K19 已引用） | 论文 PDF |

氘代溶剂中的残留峰和常见杂质也可以加一张表，来源是 *Organometallics* 2010, 29, 2176–2179（DOI 已核对），同样需要 PDF。

### 不采用的

- **SDBS**：网站的说明写明，未经许可不得商用；没有写明能否再分发。只在页面上放链接，不收录它的数据。
- **organicchemistrydata.org（Reich 数据）**：版权归 ACS 有机化学分会，网站上没找到许可说明。它是二手汇编，直接用原始论文更可靠。
- **PubChem 周期表**：能下载，但它也是汇编，只用来交叉核对，不当来源。

## 4. 版权与许可（请审批）

单个数值是事实，但整套数据库在一些国家（包括欧盟）受保护。所以：

1. **只抄需要的列，不整库搬运**，每个数值带来源。NIST 的标准参考数据声明保留版权，CIAAW 网站标有版权声明，所以原子量、电离能只取本表要用的那一列，并在表下注明出处和版权归属。
2. **水中 pKa 的处理**（IUPAC Digitized pKa Dataset v2.4a，doi:10.5281/zenodo.7236452，CC BY-NC 4.0），三选一：
   - **A（推荐）单独标注许可**：这张表单独放一个文件，标明 CC BY-NC 4.0 和 IUPAC 要求的署名；`LICENSE-CONTENT` 加一条例外说明，开放数据导出时单独打包。好处是现在就能做，数据可靠。
   - B 等你提供书籍 PDF，从书里取少量数值，全站许可保持统一。
   - C 只放链接，不收录数值。

   这会给内容许可加一条例外，所以必须由你决定。

以上是我的理解，不是法律意见；公开发布前如果有疑虑，可以写信向 IUPAC 或 NIST 确认。

## 5. 页面

| 路由 | 页面 |
|---|---|
| `#/data` | 分区列表；没做的显示“建设中” |
| `#/data/<分区>` | 该分区的表，附一句话说明 |
| `#/data/<分区>/<表>` | 图在上，表在下；表可以排序、筛选、搜索 |
| `#/data/elements/<元素符号>` | 元素详情 |

- 元素详情和表共用一段路由。约定：先按元素符号匹配（区分大小写，如 `Na`）；表的 ID 一律小写，至少 3 个字母，不会撞上。
- 点击一行，在表下方展开详情：条件、来源、相关的反应或知识条目。
- 首页加“数据表”入口；全站搜索覆盖表名、元素（符号、中文名、英文名）和各行名称，结果写成“数据表 · 谱学 · ¹H 化学位移”。
- 每页有审核状态、来源、“报告错误”链接，和其他页面一样。

**图形**（都用 SVG 绘制，不加依赖，手机上可以横向滚动）：

| 图 | 用在 | 要点 |
|---|---|---|
| 周期表 | `periodic-table` | 切换原子量、电负性、电离能、共价半径的热图；方格里同时写数值，不只靠颜色区分；没有数据的格子画斜线。旁边是所选性质随原子序数变化的折线 |
| 标尺 | 两张 pKa 表 | 横轴 pKa，点击一点跳到该行；水和 DMSO 分开画，不混在一条轴上 |
| 范围图 | NMR、IR | 横条表示范围，横轴按谱图惯例从大到小 |
| 棒状图 | `isotopes` | 天然丰度 |

**周期表的画法**：主表 18 列，镧系和锕系放在下方。第 3 族有争议（Sc、Y 下面是 La、Ac 还是 Lu、Lr）。默认画成主表留空格“57–71”“89–103”，并标注“存在争议”，简述两种观点。

## 6. 数据格式

```ts
interface Table {
  id: string; section: string; name: string; en: string;
  subjects: string[];              // related subjects
  columns: Column[];               // key, label, unit, range | typical | exact, plausible [min, max]
  rows: Row[];
  sources: TableSource[];          // title, version or year, URL or DOI, access date, licence
  conditions?: string;             // conditions shared by the whole table
}
interface Value {
  v: number | [number, number] | null;   // null = "no data"
  text?: string;                         // as printed in the source, e.g. "157.249(2)"
  source?: string;                       // only when it differs from the table's source
  T?: number; solvent?: string; reference?: string; ionicStrength?: number;
  flag?: 'theoretical' | 'tbd';
}
```

- 文件放在 `src/data/tables/<分区>/<表>.ts`，按需加载。`src/data/tables/registry.ts` 登记所有分区。
- **数值不手抄**：公开来源由脚本 `scripts/fetch-tables.ts` 读取后生成数据文件，并记下日期和版本。只在更新数据时手动运行；网站运行时和 CI 都不联网。PDF 里的数值由我读取后录入，逐条写明表号。
- 保留来源的有效数字和不确定度，不四舍五入。
- 没有标准原子量的元素（如 Tc）显示“—”，不拿某个同位素的质量代替。

**与知识页的重复数据**：pKa、σ、A 值、化学位移和红外谱带在知识条目 OG-K09、K15、K19、K23–K25 里已有少量。知识页暂不改；校验脚本比较同一化合物、同一条件的数值，不一致就报告给你，由你决定改哪边。

## 7. 校验与测试

`npm run validate` 新增：
- 每张表、每个数值都有来源；列都有单位；pKa 必须写溶剂和温度，NMR 必须写参比和溶剂。
- 数值都在该列的合理范围内；范围数据的下限不大于上限。
- 元素恰好 118 个，编号连续；电子排布的电子数等于原子序数。
- 同位素丰度之和为 1（给区间的元素，检查 1 落在区间之和以内）。
- 单位换算来回换算后数值不变；能由其他常数算出的常数（如 R = N_A·k）算出来要一致。
- 所有链接都有目标。

**抽查**：每张表随机抽 10 个数值（不足 10 个的全查），重新对照来源，在汇报中列出结果。原子量、电离能再和 PubChem 交叉比对，列出差异。

e2e：每个分区打开、排序、筛选、展开详情；元素详情页；1440 和 390 px 截图逐张看；单文件版同样检查。

## 8. 步骤

| 步骤 | 内容 | 前提 |
|---|---|---|
| 内容清单 | `docs/data/tables-organic.md`：每张表的行、列和逐列来源 | 本方案批准 |
| 试点 | 周期表（含热图）和元素详情 | 清单批准 |
| 第 1 批 | 同位素丰度、物理常数、单位换算、水中 pKa（选 A 时） | 试点确认 |
| 第 2 批 | ¹H、¹³C、偶合常数、IR、MS 碎片 | 谱学书 PDF |
| 第 3 批 | DMSO pKa、键能、键长、σ、A 值 | 对应的 PDF |

试点时如果还没有电负性和共价半径的论文，这两个热图先显示“暂无数据”，原子量和电离能照常可用。

## 9. 对已完成内容的影响

- 新增数据表页面、数据和样式；首页加一个入口，搜索加一类结果，路由加一个分支。
- 反应页、知识页、引擎和注册表的数据都不改。
- 新界面文字 4 种语言同时补齐；元素和化合物名称属于内容，先只写“中文（English）”。

## 10. 请你审批

1. 12 个分区的划分，包括新增的 `substituents`（第 2 节）。
2. 数据来源（第 3 节）。
3. 水中 pKa 的许可：A 单独标注（推荐）、B 等 PDF、C 只放链接。
4. 第 3 族的画法：主表留空并标注争议（推荐）。
