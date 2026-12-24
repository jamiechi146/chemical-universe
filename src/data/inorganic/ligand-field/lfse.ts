// IN-K52 配体场稳定化能与水合焓的双峰曲线（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PropertyData } from '../../../knowledge/property.ts';
import { BOOK, M2, SRC, baseline, hydration, lfseAqua, lfseOct } from '../../../knowledge/property-ions.ts';

const D = Array.from({ length: 11 }, (_, n) => n);
const ION = ['Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn'];
const id = (n: number) => `d${n}`;
const DN = D.map(id);
const byN = (f: (n: number) => number | undefined) => Object.fromEntries(D.map((n) => [id(n), f(n)] as const).filter((x): x is [string, number] => x[1] !== undefined));
const known = (n: number) => M2.some((m) => m[1] === n);
/** read from the marker coordinates of Miessler figure 10.12 (vector drawing), kJ/mol, rounded to 10 */
const FIG2 = [-2440, null, null, -2900, -2830, -2760, -2890, -2940, -2990, -3020, -2960];
const FIG3: [string, number, number][] = [['Sc', 0, -5340], ['V', 2, -5710], ['Cr', 3, -5900], ['Mn', 4, -5920], ['Fe', 5, -5750], ['Co', 6, -6000], ['Ga', 10, -6030]];
const missing = { d1: '没有可靠的 Sc²⁺、Ti²⁺ 水溶液数据', d2: '没有可靠的 Sc²⁺、Ti²⁺ 水溶液数据' };
const flag = { d3: 'V²⁺ 的数值待核实：Miessler 图 10.12 读出约 −2900 kJ/mol' };

const data: PropertyData = {
  keyKind: 'ion',
  sources: {
    count: '中性原子失去两个电子后的 d 电子数',
    rule: '八面体场中 t₂g 为 −2/5 Δₒ、e_g 为 +3/5 Δₒ，按电子填充规则求和（与“高自旋与低自旋”页用同一段程序）',
    delta: SRC.delta,
    lf: `LFSE = 系数 × Δₒ，1 cm⁻¹ = 0.01196 kJ/mol；Δₒ 取自 ${BOOK.mi}：表 10.6（Mn²⁺ 的 Δₒ 是估计值，不影响结果）`,
    hyd: `ΔH = ΔHf(M²⁺, aq) − ΔHf(M²⁺, g)。气态原子的生成焓取自 ${BOOK.br}：附录 C；电离能取自 NIST；水溶液离子的生成焓取自 CHNOSZ 的 OBIGT 数据库（原始文献：Shock 与 Helgeson 1988；Shock 等 1997；Zn²⁺ 为标记 AT14 的文献）`,
    fig: `${BOOK.mi}：图 10.12。由图上点的位置读出，误差约 ±20 kJ/mol（原始数据：D. A. Johnson, P. G. Nelson, Inorg. Chem. 1995, 34, 5666；1999, 38, 4949，未读原文）`,
    base: '作图构造：过 Ca²⁺（d⁰）、Mn²⁺（d⁵）、Zn²⁺（d¹⁰）三点的抛物线，不是测量值',
    corr: '水合焓减去 LFSE',
    dev: '水合焓减去平滑基线',
  },
  keys: [...D.map((n) => ({ id: id(n), label: `${ION[n]}²⁺`, name: `d${'⁰¹²³⁴⁵⁶⁷⁸⁹'[n] ?? '¹⁰'} 离子` })), ...FIG3.map(([s]) => ({ id: `${s}3`, label: `${s}³⁺` }))],
  quantities: [
    { id: 'dn', label: 'd 电子数', unit: '', digits: 0, src: 'count', values: { ...byN((n) => n), ...Object.fromEntries(FIG3.map(([s, n]) => [`${s}3`, n])) } },
    { id: 'hs', label: '弱场（高自旋）LFSE', unit: 'Δₒ', digits: 1, src: 'rule', calc: true, values: byN((n) => lfseOct(n, 'high')), condition: '只计轨道能，不含成对能和交换能。' },
    { id: 'ls', label: '强场（低自旋）LFSE', unit: 'Δₒ', digits: 1, src: 'rule', calc: true, values: byN((n) => lfseOct(n, 'low')) },
    { id: 'delta', label: 'Δₒ', unit: 'cm⁻¹', digits: 0, src: 'delta', values: byN((n) => M2.find((m) => m[1] === n)?.[4] || undefined), missing: { d0: 'Ca²⁺ 没有 d 电子，表中没有列', d1: '表中没有列', d2: '表中没有列', d10: 'd 轨道全满，没有 d–d 跃迁，表中写为 0' }, flag: { d5: '原表注明是估计值' } },
    { id: 'hyd', label: '实验水合焓', unit: 'kJ/mol', digits: 0, src: 'hyd', calc: true, values: byN((n) => (known(n) ? hydration(ION[n]) : undefined)), missing, flag, condition: '反应写成 M²⁺(g) + 2H⁺(aq) + 2e⁻(g) → M²⁺(aq) + H₂(g)，与 Miessler 图 10.12 相同。它与绝对水合焓只差一个对所有 M²⁺ 都相同的常数，不影响曲线形状。' },
    { id: 'base', label: '平滑基线（构造）', unit: 'kJ/mol', digits: 0, src: 'base', calc: true, values: byN(baseline) },
    { id: 'corr', label: '扣除 LFSE 后', unit: 'kJ/mol', digits: 0, src: 'corr', calc: true, values: byN((n) => (known(n) ? hydration(ION[n]) - (lfseAqua(ION[n]) ?? 0) : undefined)), missing, flag },
    { id: 'lf', label: '由 Δₒ 算出的 LFSE', unit: 'kJ/mol', digits: 0, src: 'lf', calc: true, values: byN((n) => (known(n) ? lfseAqua(ION[n]) : undefined)), missing: { d1: '没有 Δₒ 数据', d2: '没有 Δₒ 数据' } },
    { id: 'dev', label: '实验水合焓与基线之差', unit: 'kJ/mol', digits: 0, src: 'dev', calc: true, values: byN((n) => (known(n) ? hydration(ION[n]) - baseline(n) : undefined)), missing, flag },
    { id: 'fig2', label: 'Miessler 图 10.12（读图）', unit: 'kJ/mol', digits: 0, src: 'fig', values: byN((n) => FIG2[n] ?? undefined), missing: { d1: missing.d1, d2: missing.d2 } },
    { id: 'fig3', label: 'M³⁺ 的水合焓（读图）', unit: 'kJ/mol', digits: 0, src: 'fig', values: Object.fromEntries(FIG3.map(([s, , h]) => [`${s}3`, h])), condition: '反应写成 M³⁺(g) + 3H⁺(aq) + 3e⁻ → M³⁺(aq) + 3/2 H₂(g)。图中没有 Ti³⁺、Ni³⁺ 等离子。' },
  ],
  sets: [
    { id: 'lfse', label: '计算的 LFSE：弱场与强场', x: ['dn'], yLabel: 'LFSE', series: [{ id: 'hs', label: '弱场（高自旋）', q: 'hs', keys: DN }, { id: 'ls', label: '强场（低自旋）', q: 'ls', keys: DN }] },
    { id: 'hyd', label: 'M²⁺ 的水合焓', x: ['dn'], yLabel: '水合焓', series: [{ id: 'exp', label: '实验', q: 'hyd', keys: DN }, { id: 'base', label: '平滑基线（构造）', q: 'base', keys: DN }, { id: 'corr', label: '实验值扣除 LFSE', q: 'corr', keys: DN, line: false }] },
    { id: 'cmp', label: '偏离基线多少，LFSE 是多少', x: ['dn'], yLabel: '能量', series: [{ id: 'dev', label: '实验值 − 基线', q: 'dev', keys: DN }, { id: 'lf', label: 'LFSE（由 Δₒ 计算）', q: 'lf', keys: DN }] },
    { id: 'm3', label: 'M³⁺ 的水合焓', x: ['dn'], y: ['fig3'], series: [{ id: 'a', label: 'M³⁺', keys: FIG3.map(([s]) => `${s}3`), line: false }] },
    { id: 'src', label: '两组 M²⁺ 数据的对照', x: ['dn'], yLabel: '水合焓', series: [{ id: 'exp', label: '由生成焓计算', q: 'hyd', keys: DN }, { id: 'fig', label: 'Miessler 图 10.12（读图）', q: 'fig2', keys: DN }] },
    { id: 'delta', label: '水合离子的 Δₒ', x: ['dn'], y: ['delta'], series: [{ id: 'a', label: 'M²⁺(aq)', keys: DN.slice(3, 10) }] },
  ],
  notes: [
    { set: 'lfse', text: '弱场曲线有两个低谷，在 d³ 和 d⁸（−1.2 Δₒ）；d⁰、d⁵、d¹⁰ 都是 0。强场曲线只有一个低谷，在 d⁶（−2.4 Δₒ）。d¹ 到 d³ 和 d⁸ 到 d¹⁰ 只有一种排法，两条线重合。' },
    { set: 'hyd', text: '实验曲线有两个“驼峰”（这里向下）：V²⁺ 附近和 Ni²⁺、Cu²⁺ 附近。逐个扣除 LFSE 后，点大体回到平滑的基线上。基线的下降来自离子半径变小、有效核电荷变大。' },
    { set: 'cmp', text: '两条线形状相似，大小也相近：偏离基线的部分主要就是 LFSE。Cr²⁺ 和 Cu²⁺ 多出来的稳定化主要来自 Jahn–Teller 畸变，按正八面体计算时没有包括。' },
    { set: 'm3', text: 'M³⁺ 也有同样的起伏，整体约为 M²⁺ 的两倍，因为电荷更高。Fe³⁺（d⁵）没有 LFSE，比两侧的 Mn³⁺ 和 Co³⁺ 高出 170 到 250 kJ/mol。Co³⁺ 的水合离子是低自旋。' },
    { set: 'src', text: '两组数据都有双峰，大多数点相差不到 45 kJ/mol。V²⁺ 相差最大，约 85 kJ/mol，所以它的数值标为待核实。' },
    { set: 'delta', text: '水是弱场配体，M²⁺ 的 Δₒ 在 8000 到 12000 cm⁻¹ 左右，所以这些水合离子都是高自旋的。' },
    { set: 'hyd', key: 'd5', text: '高自旋 d⁵ 每个轨道一个电子，电子云球形对称，LFSE 为 0，所以 Mn²⁺ 落在两个驼峰之间。' },
    { set: 'cmp', key: 'd4', text: 'Cr²⁺ 偏离约 124 kJ/mol，而正八面体的 LFSE 只有 66 kJ/mol。它的 e_g 轨道只有一个电子，会发生明显的 Jahn–Teller 畸变。' },
    { set: 'cmp', key: 'd8', text: 'Ni²⁺ 偏离约 119 kJ/mol，LFSE 是 123 kJ/mol，两者几乎相等。' },
    { set: 'lfse', key: 'd6', text: 'd⁶ 的差别最大：低自旋比高自旋多稳定 2 Δₒ，但要多配两对电子。Co³⁺ 的配合物多为低自旋，原因就在这里。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'lfse',
  title: '配体场稳定化能与水合焓的双峰曲线（Ligand field stabilization energy）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'hyd', x: 'dn', y: '', key: 'd8' },
  formulas: [
    { tex: String.raw`\mathrm{LFSE}=\left(-\tfrac25\,n_{t_{2g}}+\tfrac35\,n_{e_g}\right)\Delta_o`, note: '正八面体场。零点是五个 d 轨道能量的平均值。负值表示稳定。只计轨道能，成对能和交换能要另外加。' },
    { tex: String.raw`\Delta H_{\text{hyd}}(n)\approx\Delta H_{\text{平滑}}(n)+\mathrm{LFSE}(n)`, note: '近似式。平滑部分来自静电作用和一般的共价成键，随核电荷增大而变得更负。严格处理还要加上自旋–轨道耦合、键长收缩和电子间排斥的变化，这几项加起来可达几十 kJ/mol。' },
    { tex: String.raw`\Delta H=\Delta_\mathrm fH^\circ(\mathrm M^{2+},\mathrm{aq})-\left[\Delta_\mathrm fH^\circ(\mathrm M,\mathrm g)+IE_1+IE_2+5RT\right]`, note: '298 K。约定 H⁺(aq) 的生成焓为 0。5RT 是两个气态电子的热焓（每个 5RT/2，共 12.4 kJ/mol）。' },
  ],
  conventions: [
    'LFSE 取负值表示稳定化。有的书取正值，比较时注意符号。',
    '基线是人为构造：假设没有 LFSE 的三个离子（d⁰、d⁵、d¹⁰）落在同一条平滑曲线上。选抛物线只是因为三点正好确定一条。',
    '所有水合离子都按高自旋的正八面体 [M(H₂O)₆]²⁺ 计算。Cr²⁺ 和 Cu²⁺ 实际是拉长的八面体。',
    'V²⁺ 的数值待核实，图中用空心点。其余离子与 Miessler 图 10.12 上的位置相差不超过约 45 kJ/mol。Cr²⁺ 的生成焓在不同数据库中相差约 20 kJ/mol。',
    '数据表“晶格焓与水合焓”用 NBS 的生成焓计算同一个量，与这里相差不到 20 kJ/mol；那里还可以看到 MCl₂ 晶格焓的同一种起伏。',
    'd¹、d² 的 Sc²⁺、Ti²⁺ 在水中不稳定，曲线在这里断开，不插值。',
  ],
  steps: [
    { title: '先看实验', text: '默认图是 Ca²⁺ 到 Zn²⁺ 的水合焓。如果只有静电作用，曲线应当平稳下降；实际却有两个驼峰，中间在 Mn²⁺ 处回升。' },
    { title: '算出 LFSE', text: '显示范围选“计算的 LFSE”。t₂g 每个电子贡献 −2/5 Δₒ，e_g 每个贡献 +3/5 Δₒ。弱场曲线在 d³、d⁸ 最低，正好与驼峰对应。' },
    { title: '为什么 d³ 和 d⁸ 最稳定', text: 'd³ 只填 t₂g，全部降低能量。d⁴、d⁵ 的电子进入 e_g，抵消掉这部分好处。d⁶ 到 d¹⁰ 重复同样的过程。' },
    { title: '扣除 LFSE', text: '回到“M²⁺ 的水合焓”，看三角形的点：扣除后它们靠近虚构的平滑基线。这说明双峰主要来自 LFSE。' },
    { title: '定量比较', text: '选“偏离基线多少，LFSE 是多少”。Ni²⁺ 几乎完全吻合，Cr²⁺ 差得最多，因为还有 Jahn–Teller 畸变。' },
    { title: '强场会怎样', text: '再看“计算的 LFSE”中的强场线，高亮 d⁶。低自旋时只有一个低谷。水的场不够强，所以水合焓是双峰而不是单峰。' },
  ],
  crossLinks: ['inorganic/octahedral-substitution/water-exchange', 'inorganic/ligand-field/irving-williams'],
  prerequisites: ['inorganic/ligand-field/spin-states'],
  sources: [`${BOOK.mi}：第 10 章，10.3.3 Ligand Field Stabilization Energy（表 10.6、10.7，图 10.12）；10.6（图 10.31）`, `${BOOK.br}：附录 C`, 'J. M. Dick 等, CHNOSZ，OBIGT 热力学数据库，github.com/jedick/CHNOSZ', SRC.nistIon],
};

export default item;
