// Redox couples of the table of standard potentials. Content of this site: the selection and the remarks (CC BY 4.0).
// The potentials are computed (src/tables/potentials.ts) from ΔfG° of the NBS tables, or from lg K of minteq.v4.dat
// for the ions of chromium, vanadium and manganese that the NBS tables lack. Half-reactions are balanced by code.
import type { CoupleGroup, CouplePick, Medium } from '../nbs/types.ts';

export const COUPLE_GROUPS: Record<CoupleGroup, string> = {
  ho: '氢、氧', n: '氮', hal: '卤素', sp: '硫、磷、砷', s: 's 区金属', p: 'p 区金属', d4: '第 4 周期 V 到 Zn', df: '第 5–7 周期 d、f 区',
};

const ITEM = {
  frost: 'redox/latimer-frost', pourbaix: 'redox/pourbaix',
  nitrite: 'main-group-redox/nitrite-ammonia', no2: 'main-group-redox/no2-water', peroxide: 'main-group-redox/peroxide-iodide', fenton: 'electron-transfer/fenton',
  displace: 'main-group-redox/halogen-displacement', chlorine: 'main-group-redox/chlorine-hydrolysis', triiodide: 'main-group-redox/triiodide', hypo: 'main-group-redox/hypochlorite-iodide',
  thio: 'main-group-redox/iodine-thiosulfate', sodium: 'main-group-redox/sodium-water', inert: 'main-group-trends/inert-pair',
  mnfe: 'electron-transfer/permanganate-iron', mnox: 'electron-transfer/permanganate-oxalate', fei: 'electron-transfer/iron-iodide', self: 'electron-transfer/outer-self-exchange', cross: 'electron-transfer/outer-cross',
  pt: 'electron-transfer/two-electron-platinum',
};
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** first species of a side as plain letters and digits, for the row id: "2 NO₃⁻(aq)" → no3m, "Fe³⁺(aq)" → fe3p */
const plain = (side: string) =>
  [...side.split(' + ')[0].replace(/^\d+ /, '').replace(/\(?(aq|s|l|g)\)$/, '')].map((c) => (SUB.includes(c) ? SUB.indexOf(c) : SUP.includes(c) ? SUP.indexOf(c) : c === '⁺' ? 'p' : c === '⁻' ? 'm' : c)).join('').toLowerCase().replace(/[^a-z0-9]/g, '');

const C = (medium: Medium) => (group: CoupleGroup, el: string, pair: string, links = '', note?: string, lgK?: CouplePick['lgK']): CouplePick => {
  const [ox, red] = pair.split(' > ');
  return {
    id: `${medium[0]}-${plain(ox)}-${plain(red)}`, el, group, medium, ox, red, ...(lgK ? { lgK } : {}), ...(note ? { note } : {}),
    links: links ? links.split(' ').map((k) => (k === 'organic' ? 'organic/oxidation/permanganate' : `inorganic/${ITEM[k as keyof typeof ITEM]}`)) : [],
  };
};
const A = C('acid');
const B = C('base');

const FRESH = '固体是新沉淀的氢氧化物。陈化后更稳定，电势会随之改变。';
const CR = '计算用到 Cr(OH)₂⁺ 的水解常数，它是 20 °C、离子强度 0.1 时的值，其余常数是 25 °C、离子强度 0，条件不一致，待核实。';
const CR3: [number, string, string] = [1, 'Cr(OH)2+ + 2 H+ = Cr+3 + 2 H2O', '9.5688'];
const FE = '铁的数据各来源不一致：这里由 NBS 表算得 −0.409 V，Brown、Bard 等教材用 −0.44 V，由 USGS Bulletin 2131（Robie、Hemingway 1995，doi:10.3133/b2131）的数据算得 −0.466 V。站内“Pourbaix 图”用 −0.44 V。哪一个更可靠，待核实。';

export const COUPLE_PICKS: CouplePick[] = [
  A('ho', 'H', '2 H⁺(aq) > H₂(g)', 'sodium', '标准氢电极：规定为 0，其他电势都相对于它。'),
  A('ho', 'O', 'O₂(g) > 2 H₂O(l)', 'frost pourbaix'),
  A('ho', 'O', 'O₂(g) > H₂O₂(aq)', 'frost'),
  A('ho', 'O', 'H₂O₂(aq) > 2 H₂O(l)', 'frost peroxide fenton'),
  A('ho', 'O', 'O₃(g) > O₂(g)'),

  A('n', 'N', '2 NO₃⁻(aq) > N₂O₄(g)', 'frost no2'),
  A('n', 'N', 'NO₃⁻(aq) > HNO₂(aq)', 'frost no2', 'Harris 第 10 版附录 H 是 0.940 V，比这里高 25 mV，因为各来源对 HNO₂ 的生成吉布斯能取值不同。'),
  A('n', 'N', 'NO₃⁻(aq) > NO(g)', 'frost no2'),
  A('n', 'N', 'N₂O₄(g) > 2 HNO₂(aq)', 'frost no2', '站内“Latimer 图与 Frost 图”用 Miessler 的 1.07 V，比这里高约 40 mV，原因同样是 HNO₂ 的数据不同。'),
  A('n', 'N', 'HNO₂(aq) > NO(g)', 'frost', 'Harris 第 10 版附录 H 是 0.984 V，站内“Latimer 图与 Frost 图”用 Miessler 的 0.996 V，都比这里低约 50 mV。差别来自 HNO₂ 的数据。'),
  A('n', 'N', '2 NO(g) > N₂O(g)', 'frost'),
  A('n', 'N', 'N₂O(g) > N₂(g)', 'frost'),
  A('n', 'N', 'N₂(g) > N₂H₅⁺(aq)', 'frost'),
  A('n', 'N', 'N₂H₅⁺(aq) > 2 NH₄⁺(aq)', 'frost'),
  A('n', 'N', 'N₂(g) > 2 NH₄⁺(aq)', 'frost nitrite'),
  A('n', 'N', 'NO₃⁻(aq) > NH₄⁺(aq)', 'frost'),

  A('hal', 'F', 'F₂(g) > 2 F⁻(aq)', 'displace', '产物写成 F⁻。在 pH 0 的溶液中 F⁻ 会结合 H⁺ 成为 HF，还原到 HF 的电势更高。'),
  A('hal', 'Cl', 'ClO₄⁻(aq) > ClO₃⁻(aq)', 'frost'),
  A('hal', 'Cl', 'ClO₃⁻(aq) > HClO₂(aq)', 'frost'),
  A('hal', 'Cl', 'ClO₃⁻(aq) > ClO₂(g)'),
  A('hal', 'Cl', 'HClO₂(aq) > HClO(aq)', 'frost'),
  A('hal', 'Cl', '2 HClO(aq) > Cl₂(g)', 'frost chlorine'),
  A('hal', 'Cl', 'Cl₂(g) > 2 Cl⁻(aq)', 'frost chlorine displace'),
  A('hal', 'Cl', '2 ClO₃⁻(aq) > Cl₂(g)', 'frost'),
  A('hal', 'Br', 'BrO₄⁻(aq) > BrO₃⁻(aq)', 'frost', '比 ClO₄⁻/ClO₃⁻（1.226 V）高约 0.5 V：第 4 周期 p 区元素的最高氧化态往往比上下两个周期的都不稳定。'),
  A('hal', 'Br', 'BrO₃⁻(aq) > HBrO(aq)'),
  A('hal', 'Br', '2 BrO₃⁻(aq) > Br₂(l)'),
  A('hal', 'Br', '2 HBrO(aq) > Br₂(l)', '', 'Harris 第 10 版附录 H 写 1.584 V。用同一套 NBS 数据计算，还原到溶解的 Br₂(aq) 才是 1.584 V，那里可能写错了相态，待核实。'),
  A('hal', 'Br', 'Br₂(l) > 2 Br⁻(aq)', 'displace'),
  A('hal', 'I', '2 IO₃⁻(aq) > I₂(s)'),
  A('hal', 'I', 'IO₃⁻(aq) > HIO(aq)'),
  A('hal', 'I', '2 HIO(aq) > I₂(s)', 'hypo'),
  A('hal', 'I', 'I₂(s) > 2 I⁻(aq)', 'displace peroxide triiodide fei'),
  A('hal', 'I', 'I₃⁻(aq) > 3 I⁻(aq)', 'triiodide thio', '与 I₂(s)/I⁻ 几乎相同：固体 I₂ 与 I⁻ 生成 I₃⁻ 的 ΔG° 接近 0。'),

  A('sp', 'S', 'SO₄²⁻(aq) > SO₂(aq)', '', '教材常把产物写成 H₂SO₃。NBS 表把 H₂SO₃ 当作 SO₂(aq) + H₂O，两种写法的电势相同；水中几乎没有 H₂SO₃ 分子。'),
  A('sp', 'S', '2 SO₂(aq) > S₂O₃²⁻(aq)', '', 'S₂O₃²⁻ 在酸中会分解成 S 和 SO₂，这个值只表示热力学关系。'),
  A('sp', 'S', 'SO₂(aq) > S(s)'),
  A('sp', 'S', 'S(s) > H₂S(aq)'),
  A('sp', 'S', 'S₂O₈²⁻(aq) > 2 SO₄²⁻(aq)', '', '是很强的氧化剂，但 O–O 键断裂很慢，常温下往往要加热、光照或 Ag⁺ 催化才反应。'),
  A('sp', 'S', 'S₄O₆²⁻(aq) > 2 S₂O₃²⁻(aq)', 'thio'),
  A('sp', 'P', 'H₃PO₄(aq) > P(s)', '', '固体是白磷，它是规定为 0 的参考相，但不是最稳定的单质。'),
  A('sp', 'P', 'P(s) > PH₃(g)', '', '固体是白磷。'),
  A('sp', 'As', 'H₃AsO₄(aq) > H₃AsO₃(aq)', 'triiodide', '与 I₂/I⁻（0.534 V）很接近，改变 pH 就能使反应反向：酸中 H₃AsO₄ 氧化 I⁻，近中性时 I₂ 氧化 As(III)。'),

  A('s', 'Li', 'Li⁺(aq) > Li(s)', 'sodium', '在碱金属中最负。Li 的电离能比 Na 高，但 Li⁺ 小，水合放热多得多，补偿有余。'),
  A('s', 'Na', 'Na⁺(aq) > Na(s)', 'sodium'),
  A('s', 'K', 'K⁺(aq) > K(s)', 'sodium'),
  A('s', 'Mg', 'Mg²⁺(aq) > Mg(s)'),
  A('s', 'Ca', 'Ca²⁺(aq) > Ca(s)'),
  A('s', 'Ba', 'Ba²⁺(aq) > Ba(s)'),

  A('p', 'Al', 'Al³⁺(aq) > Al(s)'),
  A('p', 'Tl', 'Tl³⁺(aq) > Tl⁺(aq)', 'inert', 'Tl(III) 是强氧化剂，而 Al 只有 +3 价：6s² 电子对难以失去。'),
  A('p', 'Tl', 'Tl⁺(aq) > Tl(s)', 'inert'),
  A('p', 'Pb', 'Pb²⁺(aq) > Pb(s)', 'inert'),
  A('p', 'Pb', 'PbO₂(s) > Pb²⁺(aq)', 'inert'),

  A('d4', 'V', 'VO₂⁺(aq) > VO²⁺(aq)'),
  A('d4', 'V', 'VO²⁺(aq) > V³⁺(aq)', '', undefined, [[1, 'VO+2 + e- + 2 H+ = V+3 + H2O', '5.696']]),
  A('d4', 'V', 'V³⁺(aq) > V²⁺(aq)', '', undefined, [[1, 'V+3 + e- = V+2', '-4.31']]),
  A('d4', 'V', 'V²⁺(aq) > V(s)', '', undefined, [[-1, 'V = V+3 + 3 e-', '44.0253'], [-1, 'V+3 + e- = V+2', '-4.31']]),
  A('d4', 'Cr', 'Cr₂O₇²⁻(aq) > 2 Cr³⁺(aq)', '', CR, [[-1, '2 CrO4-2 + 2 H+ = Cr2O7-2 + H2O', '14.56'], [2, 'CrO4-2 + 6 H+ + 3 e- = Cr(OH)2+ + 2 H2O', '67.376'], [2, CR3[1], CR3[2]]]),
  A('d4', 'Cr', 'Cr₂O₇²⁻(aq) > Cr₂O₃(s)', '', '产物是固体 Cr₂O₃，与教材常见的 Cr₂O₇²⁻/Cr³⁺ 不是同一个电对。'),
  A('d4', 'Cr', 'Cr³⁺(aq) > Cr²⁺(aq)', '', CR, [[1, 'Cr(OH)2+ + 2 H+ + e- = Cr+2 + 2 H2O', '2.947'], [-1, CR3[1], CR3[2]]]),
  A('d4', 'Cr', 'Cr²⁺(aq) > Cr(s)', '', undefined, [[-1, 'Cr = Cr+2 + 2 e-', '30.4831']]),
  A('d4', 'Mn', 'MnO₄⁻(aq) > MnO₄²⁻(aq)', 'frost organic', '不涉及 H⁺，所以在碱性中电势相同。MnO₄²⁻ 在酸中会歧化。'),
  A('d4', 'Mn', 'MnO₄⁻(aq) > MnO₂(s)', 'frost', 'Harris 第 10 版附录 H 和站内“Latimer 图与 Frost 图”是 1.692 V。'),
  A('d4', 'Mn', 'MnO₄⁻(aq) > Mn²⁺(aq)', 'frost mnfe mnox', 'Harris 第 10 版附录 H 和站内“Latimer 图与 Frost 图”是 1.507 V。'),
  A('d4', 'Mn', 'MnO₂(s) > Mn²⁺(aq)', 'frost'),
  A('d4', 'Mn', 'Mn³⁺(aq) > Mn²⁺(aq)', 'frost mnox', '站内“Latimer 图与 Frost 图”用 Harris 的 1.56 V，比这里高 0.06 V。Mn³⁺ 在水中会歧化和水解，很难测准，待核实。', [[1, 'e- + Mn+3 = Mn+2', '25.35']]),
  A('d4', 'Mn', 'Mn²⁺(aq) > Mn(s)', 'frost'),
  A('d4', 'Fe', 'Fe³⁺(aq) > Fe²⁺(aq)', 'pourbaix mnfe fenton fei self'),
  A('d4', 'Fe', 'Fe²⁺(aq) > Fe(s)', 'pourbaix', FE),
  A('d4', 'Fe', 'Fe³⁺(aq) > Fe(s)', 'pourbaix', '由 Fe²⁺ 的同一套数据算出，所以也受 Fe²⁺/Fe 分歧的影响。'),
  A('d4', 'Fe', '[Fe(CN)₆]³⁻(aq) > [Fe(CN)₆]⁴⁻(aq)', 'cross', '比 Fe³⁺/Fe²⁺ 低 0.41 V：CN⁻ 使 Fe(III) 稳定得更多。两个离子的电荷很高，实际溶液中的电势随离子强度明显变化。'),
  A('d4', 'Co', 'Co³⁺(aq) > Co²⁺(aq)', 'self', '数据表中 Co³⁺ 的 ΔfG° 只给到个位，所以只取两位小数。Co³⁺ 能氧化水，水溶液不稳定。'),
  A('d4', 'Co', 'Co²⁺(aq) > Co(s)'),
  A('d4', 'Ni', 'Ni²⁺(aq) > Ni(s)'),
  A('d4', 'Cu', 'Cu²⁺(aq) > Cu⁺(aq)', 'frost'),
  A('d4', 'Cu', 'Cu⁺(aq) > Cu(s)', 'frost'),
  A('d4', 'Cu', 'Cu²⁺(aq) > Cu(s)', 'frost pourbaix'),
  A('d4', 'Zn', 'Zn²⁺(aq) > Zn(s)'),

  A('df', 'Ag', 'Ag⁺(aq) > Ag(s)'),
  A('df', 'Ag', 'AgCl(s) > Ag(s) + Cl⁻(aq)', '', '比 Ag⁺/Ag 低，因为 AgCl 难溶，溶液中的 Ag⁺ 很少。两者之差就给出溶度积。'),
  A('df', 'Ag', 'AgBr(s) > Ag(s) + Br⁻(aq)'),
  A('df', 'Ag', 'AgI(s) > Ag(s) + I⁻(aq)'),
  A('df', 'Cd', 'Cd²⁺(aq) > Cd(s)', '', '固体取 α 相（NIST 文件中标为 cr2）。该表把 γ 相规定为 0，用 γ 相计算得 −0.402 V。'),
  A('df', 'Pt', 'PtCl₆²⁻(aq) > PtCl₄²⁻(aq) + 2 Cl⁻(aq)', 'pt'),
  A('df', 'Au', 'AuCl₄⁻(aq) > Au(s) + 4 Cl⁻(aq)'),
  A('df', 'Hg', '2 Hg²⁺(aq) > Hg₂²⁺(aq)'),
  A('df', 'Hg', 'Hg₂²⁺(aq) > 2 Hg(l)'),
  A('df', 'Hg', 'Hg²⁺(aq) > Hg(l)'),
  A('df', 'Hg', 'Hg₂Cl₂(s) > 2 Hg(l) + 2 Cl⁻(aq)', '', '甘汞电极。常用的饱和甘汞电极中 Cl⁻ 的浓度更高，电势约 0.241 V。'),
  A('df', 'Ce', 'Ce⁴⁺(aq) > Ce³⁺(aq)', '', 'Harris 第 10 版附录 H 是 1.72 V。Ce⁴⁺ 容易水解，也容易与酸根配位，所以在不同的酸中条件电势从 1.44 到 1.70 V 不等，滴定计算要用条件电势。'),
  A('df', 'U', 'UO₂²⁺(aq) > U⁴⁺(aq)'),

  B('ho', 'H', '2 H₂O(l) > H₂(g)', 'pourbaix sodium', '就是 H⁺/H₂ 在 pH 14 的电势。'),
  B('ho', 'O', 'O₂(g) > 4 OH⁻(aq)', 'pourbaix'),
  B('ho', 'O', 'O₂(g) > HO₂⁻(aq)'),
  B('ho', 'O', 'HO₂⁻(aq) > 3 OH⁻(aq)'),
  B('ho', 'O', 'O₃(g) > O₂(g)'),
  B('n', 'N', 'NO₃⁻(aq) > NO₂⁻(aq)'),
  B('n', 'N', 'NO₂⁻(aq) > NO(g)'),
  B('n', 'N', 'N₂(g) > 2 NH₃(aq)'),
  B('n', 'N', 'N₂(g) > N₂H₄(aq)'),
  B('hal', 'Cl', 'ClO₄⁻(aq) > ClO₃⁻(aq)', 'frost'),
  B('hal', 'Cl', 'ClO₃⁻(aq) > ClO₂⁻(aq)', 'frost'),
  B('hal', 'Cl', 'ClO₂⁻(aq) > ClO⁻(aq)', 'frost'),
  B('hal', 'Cl', '2 ClO⁻(aq) > Cl₂(g)', 'frost chlorine'),
  B('hal', 'Cl', 'ClO⁻(aq) > Cl⁻(aq)', 'frost chlorine hypo'),
  B('hal', 'Br', 'BrO₃⁻(aq) > BrO⁻(aq)'),
  B('hal', 'Br', '2 BrO⁻(aq) > Br₂(l)'),
  B('hal', 'Br', 'BrO⁻(aq) > Br⁻(aq)'),
  B('hal', 'I', 'IO₃⁻(aq) > I⁻(aq)'),
  B('hal', 'I', 'IO⁻(aq) > I⁻(aq)', 'hypo'),
  B('sp', 'S', 'SO₄²⁻(aq) > SO₃²⁻(aq)'),
  B('sp', 'S', '2 SO₃²⁻(aq) > S₂O₃²⁻(aq)'),
  B('sp', 'S', 'S(s) > HS⁻(aq)'),
  B('p', 'Al', '[Al(OH)₄]⁻(aq) > Al(s)', '', 'NBS 表把 [Al(OH)₄]⁻ 当作 AlO₂⁻ + 2 H₂O。它比 Al³⁺/Al 更负，所以铝能与碱溶液反应放出 H₂。'),
  B('d4', 'Mn', 'MnO₄⁻(aq) > MnO₂(s)', 'organic'),
  B('d4', 'Mn', 'MnO₄²⁻(aq) > MnO₂(s)', 'organic'),
  B('d4', 'Mn', 'MnO₂(s) > Mn(OH)₂(s)', '', FRESH),
  B('d4', 'Mn', 'Mn(OH)₂(s) > Mn(s)', '', FRESH),
  B('d4', 'Fe', 'Fe(OH)₃(s) > Fe(OH)₂(s)', 'pourbaix', `${FRESH}它比 O₂/OH⁻（0.401 V）低得多，所以 Fe(OH)₂ 在空气中很快被氧化。`),
  B('d4', 'Fe', 'Fe(OH)₂(s) > Fe(s)', 'pourbaix', FRESH),
  B('d4', 'Zn', '[Zn(OH)₄]²⁻(aq) > Zn(s)'),
];
