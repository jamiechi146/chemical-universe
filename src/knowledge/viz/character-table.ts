// Visualization type "character-table" (2D canvas), three modes given by the item data (src/knowledge/chartable.ts):
//   reduce   a basis on a molecule, its characters class by class, the character table, and the reduction formula
//   salc     projection operator: running sum over the classes, then the normalised combinations with their phases
//   product  direct product Γi × Γ(operator) × Γf and the integral it is about, shown as a map of the integrand
// Everything is computed from the operation matrices (src/knowledge/characters.ts); no character is typed in.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { activity, basisFunctions, charGroup, characters, charMol, evalPoly, GROUP_LABEL, product, projectionSteps, reduce, salcs, sumText, vibrations, type CharGroup, type CharMol } from '../characters.ts';
import { allowedComponents, aoLobes, basisOf, centralAos, checkCharData, comboText, integrand, nameIn, operatorChi, overlapSign, rawText, VIEWS, type BasisId, type CharData, type MolBasis, type OperatorId } from '../chartable.ts';
import { classify } from '../symmetry.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { MINUS, PLUS, Turn, type Lobe, type MolPicture } from './mol2d.ts';
import { ACCENT, html, INK, LINE, MUTED, num, plain, plotCanvas, RED, richFill, richWidth } from './plot2d.ts';

const T = dict({
  zh: {
    mol: '分子', basis: '基函数', cls: '第几类操作', irrep: '不可约表示', step: '累加到第几类', pick: '第几个组合', ao: '中心原子轨道', none: '不显示',
    b_xyz: 'x、y、z', b_d: '中心原子的五个 d', b_all: '每个原子的 x、y、z（3N）', b_s: '外围原子的 σ 函数（s 型）', b_sH: '两个 H 的 1s', b_pz: '外围原子的 p（沿 z）', b_pt: '外围原子的 p（面内切向）', b_pi: '外围原子的 p（垂直于键）',
    gi: '始态 Γᵢ', op: '算符', gf: '终态 Γf', vib: '同时激发的振动', noVib: '无', mu: '电偶极 μ', quad: '极化率（拉曼）', one: '全对称（重叠、能量）',
    head: '类', gamma: 'Γ', fn: '所属函数', count: '次数', sum: '求和', image: '该类操作作用在 φ₁ 上的总和', result: '归一化', total: '累加', prod: '乘积',
    legR: '蓝：不动（贡献 +1）；红：反号（−1）', legR2: '灰：换了位置（0）；紫：其他值', legS: '蓝 + 、橙 − ：系数的符号', legS2: '圆的大小随系数增大', legP: '蓝：被积函数为正；橙：为负', legP2: '已沿视线积分，定性示意',
    cR: '{mol} 属于 {g}，有 {h} 个操作，分成 {k} 类。基是{b}，共 {n} 个函数。', cR0: '{c} 这一类有 {m} 个操作，取其中一个：矩阵的迹 χ = {x}。', cR1: '{i} 出现的次数是 {n} = {s} / {h}。', cR2: '约化结果：Γ = {r}，维数之和 {d}，与函数个数相同。',
    cS0: '{mol}（{g}）：用 {i} 的特征标作投影，从 φ₁ 出发。', cS1: '已累加 {k} / {n} 类操作，得到 {s}。', cS2: '全部累加后是 {s}。', cSz: '这组函数不含 {i}，投影必定为零，得不到组合。', cS3: '第 {k} 个归一化的组合：{s}。', cS4: '中心原子上对称性相同的轨道：{a}。只有它们能与这个组合重叠。', cS5: '中心原子的 s、p、d 中没有对称性相同的轨道，所以这个组合是非键的。', cS6: '图中的 {a} 与它同相重叠。',
    cP0: '{g}：{a} × {o} × {b} = {r}。', cP1: '其中含全对称表示 {n} 次，积分可以不为零，跃迁对称性允许。', cP2: '其中不含全对称表示，积分必定为零，跃迁对称性禁阻。', cP3: '可用的偏振方向：{p}。', cP4: '图中的例子：正的部分 {x}，负的部分 {y}，总和 {z}。', cP5: '两个态都是 {q}，μ 是 u，所以被积函数是奇函数（Laporte 选律）。', cP6: '如果同时激发 {v} 振动，乘积里就含有全对称表示，跃迁可以借振动出现（振动耦合）。', cP7: '已把 {v} 振动乘进去。', cP8: '全对称算符只连接同一种对称性的函数。',
    aria: '{g} 的特征标表和分子图。', matrix: '这个操作的矩阵', keep: '不动或只反号的函数', hint: '拖动或方向键旋转分子', view: '横轴 {u}，纵轴 {v}', perm: '全对称表示的次数', comps: '方向', ok: '允许', no: '禁阻', norm: '归一化组合',
  },
  en: {
    mol: 'Molecule', basis: 'Basis', cls: 'Class of operations', irrep: 'Irreducible representation', step: 'Add up to class', pick: 'Combination no.', ao: 'Central orbital', none: 'hidden',
    b_xyz: 'x, y, z', b_d: 'five d orbitals of the centre', b_all: 'x, y, z on every atom (3N)', b_s: 'σ functions of the outer atoms (s type)', b_sH: '1s of the two H atoms', b_pz: 'p of the outer atoms (along z)', b_pt: 'p of the outer atoms (in plane, tangential)', b_pi: 'p of the outer atoms (perpendicular to the bond)',
    gi: 'Initial Γᵢ', op: 'Operator', gf: 'Final Γf', vib: 'Vibration excited with it', noVib: 'none', mu: 'electric dipole μ', quad: 'polarisability (Raman)', one: 'totally symmetric (overlap, energy)',
    head: 'Class', gamma: 'Γ', fn: 'Functions', count: 'Times', sum: 'Sum', image: 'Sum of the images of φ₁ in the class', result: 'Normalised', total: 'Running sum', prod: 'Product',
    legR: 'blue: unchanged (+1); red: sign reversed (−1)', legR2: 'grey: moved away (0); violet: other values', legS: 'blue +, orange −: sign of the coefficient', legS2: 'size grows with the coefficient', legP: 'blue: integrand positive; orange: negative', legP2: 'integrated along the line of sight, qualitative',
    cR: '{mol} belongs to {g}, with {h} operations in {k} classes. The basis is {b}: {n} functions.', cR0: 'The class of {c} has {m} operations; for one of them the trace of the matrix is χ = {x}.', cR1: '{i} occurs {n} = {s} / {h} times.', cR2: 'Result: Γ = {r}; the dimensions add up to {d}, the number of functions.',
    cS0: '{mol} ({g}): projection with the characters of {i}, starting from φ₁.', cS1: 'After {k} of {n} classes the sum is {s}.', cS2: 'The complete sum is {s}.', cSz: 'This set does not contain {i}: the projection must vanish and there is no combination.', cS3: 'Normalised combination no. {k}: {s}.', cS4: 'Central orbitals of the same symmetry: {a}. Only these can overlap with the combination.', cS5: 'No s, p or d orbital of the centre has this symmetry, so the combination is non-bonding.', cS6: 'The {a} orbital in the picture overlaps with it in phase.',
    cP0: '{g}: {a} × {o} × {b} = {r}.', cP1: 'It contains the totally symmetric species {n} time(s): the integral can be non-zero and the transition is symmetry-allowed.', cP2: 'It does not contain the totally symmetric species: the integral must be zero and the transition is symmetry-forbidden.', cP3: 'Possible polarisation: {p}.', cP4: 'Example in the picture: positive part {x}, negative part {y}, total {z}.', cP5: 'Both states are {q} and μ is u, so the integrand is odd (Laporte rule).', cP6: 'If a vibration of species {v} is excited at the same time, the product does contain it: the transition can appear by vibronic coupling.', cP7: 'The vibration {v} is included in the product.', cP8: 'A totally symmetric operator connects only functions of the same species.',
    aria: 'Character table of {g} and picture of the molecule.', matrix: 'Matrix of this operation', keep: 'Functions that stay or only change sign', hint: 'Drag or use the arrow keys to turn the molecule', view: 'horizontal {u}, vertical {v}', perm: 'Totally symmetric species', comps: 'Direction', ok: 'allowed', no: 'forbidden', norm: 'Normalised combinations',
  },
  ja: {
    mol: '分子', basis: '基底関数', cls: '操作の類', irrep: '既約表現', step: '何番目の類まで足すか', pick: '何番目の組合せ', ao: '中心原子の軌道', none: '表示しない',
    b_xyz: 'x、y、z', b_d: '中心原子の五つの d', b_all: '各原子の x、y、z（3N）', b_s: '外側の原子の σ 関数（s 型）', b_sH: '二つの H の 1s', b_pz: '外側の原子の p（z 方向）', b_pt: '外側の原子の p（面内接線方向）', b_pi: '外側の原子の p（結合に垂直）',
    gi: '始状態 Γᵢ', op: '演算子', gf: '終状態 Γf', vib: '同時に励起する振動', noVib: 'なし', mu: '電気双極子 μ', quad: '分極率（ラマン）', one: '全対称（重なり、エネルギー）',
    head: '類', gamma: 'Γ', fn: '属する関数', count: '回数', sum: '和', image: 'その類の操作を φ₁ に施した和', result: '規格化', total: '累計', prod: '積',
    legR: '青：不変（+1）、赤：符号反転（−1）', legR2: '灰：移動（0）、紫：その他の値', legS: '青 +、橙 −：係数の符号', legS2: '円の大きさは係数とともに増す', legP: '青：被積分関数が正、橙：負', legP2: '視線方向に積分済み、定性的',
    cR: '{mol} は {g} に属し、{h} 個の操作が {k} 類に分かれます。基底は{b}で、関数は {n} 個です。', cR0: '{c} の類には {m} 個の操作があり、その一つの行列の跡は χ = {x} です。', cR1: '{i} の現れる回数は {n} = {s} / {h} です。', cR2: '簡約の結果：Γ = {r}。次元の和は {d} で、関数の数と同じです。',
    cS0: '{mol}（{g}）：{i} の指標で φ₁ を射影します。', cS1: '{n} 類のうち {k} 類まで足すと {s} です。', cS2: 'すべて足すと {s} です。', cSz: 'この関数の組は {i} を含まないので、射影は必ず零になります。', cS3: '規格化した {k} 番目の組合せ：{s}。', cS4: '中心原子で同じ対称性の軌道：{a}。この組合せと重なるのはこれらだけです。', cS5: '中心原子の s、p、d に同じ対称性の軌道はなく、この組合せは非結合性です。', cS6: '図の {a} はこれと同位相で重なります。',
    cP0: '{g}：{a} × {o} × {b} = {r}。', cP1: '全対称表現を {n} 回含むので、積分は零でない値を取れます。遷移は対称許容です。', cP2: '全対称表現を含まないので、積分は必ず零です。遷移は対称禁制です。', cP3: '可能な偏光方向：{p}。', cP4: '図の例：正の部分 {x}、負の部分 {y}、合計 {z}。', cP5: '二つの状態はどちらも {q}、μ は u なので、被積分関数は奇関数です（Laporte の選択律）。', cP6: '{v} の振動を同時に励起すると積に全対称表現が含まれ、振電結合によって遷移が現れます。', cP7: '{v} の振動を積に含めています。', cP8: '全対称な演算子は同じ対称種の関数だけを結びます。',
    aria: '{g} の指標表と分子の図。', matrix: 'この操作の行列', keep: '不変または符号だけ変わる関数', hint: 'ドラッグまたは矢印キーで分子を回転', view: '横軸 {u}、縦軸 {v}', perm: '全対称表現の回数', comps: '方向', ok: '許容', no: '禁制', norm: '規格化した組合せ',
  },
  fi: {
    mol: 'Molekyyli', basis: 'Kantafunktiot', cls: 'Operaatioluokka', irrep: 'Redusoitumaton esitys', step: 'Summaa luokkaan asti', pick: 'Yhdistelmä nro', ao: 'Keskusatomin orbitaali', none: 'ei näytetä',
    b_xyz: 'x, y, z', b_d: 'keskusatomin viisi d-orbitaalia', b_all: 'x, y, z jokaisessa atomissa (3N)', b_s: 'ulompien atomien σ-funktiot (s-tyyppi)', b_sH: 'kahden H-atomin 1s', b_pz: 'ulompien atomien p (z-suunta)', b_pt: 'ulompien atomien p (tasossa, tangentiaalinen)', b_pi: 'ulompien atomien p (kohtisuorassa sidosta vastaan)',
    gi: 'Alkutila Γᵢ', op: 'Operaattori', gf: 'Lopputila Γf', vib: 'Samalla virittyvä värähtely', noVib: 'ei mitään', mu: 'sähköinen dipoli μ', quad: 'polarisoituvuus (Raman)', one: 'täyssymmetrinen (peitto, energia)',
    head: 'Luokka', gamma: 'Γ', fn: 'Funktiot', count: 'Kertaa', sum: 'Summa', image: 'φ₁:n kuvien summa luokassa', result: 'Normitettu', total: 'Kertymä', prod: 'Tulo',
    legR: 'sininen: ennallaan (+1); punainen: merkki vaihtuu (−1)', legR2: 'harmaa: siirtyy pois (0); violetti: muu arvo', legS: 'sininen +, oranssi −: kertoimen merkki', legS2: 'koko kasvaa kertoimen mukana', legP: 'sininen: integrandi positiivinen; oranssi: negatiivinen', legP2: 'integroitu katselusuunnassa, kvalitatiivinen',
    cR: '{mol} kuuluu ryhmään {g}: {h} operaatiota, {k} luokkaa. Kantana on {b}, {n} funktiota.', cR0: 'Luokassa {c} on {m} operaatiota; yhden matriisin jälki on χ = {x}.', cR1: '{i} esiintyy {n} = {s} / {h} kertaa.', cR2: 'Tulos: Γ = {r}; dimensioiden summa on {d}, sama kuin funktioiden määrä.',
    cS0: '{mol} ({g}): projektio esityksen {i} karaktereilla lähtien φ₁:stä.', cS1: 'Kun {k}/{n} luokkaa on laskettu, summa on {s}.', cS2: 'Koko summa on {s}.', cSz: 'Joukko ei sisällä esitystä {i}: projektio on väistämättä nolla.', cS3: 'Normitettu yhdistelmä nro {k}: {s}.', cS4: 'Keskusatomin saman symmetrian orbitaalit: {a}. Vain ne voivat peittyä yhdistelmän kanssa.', cS5: 'Millään keskusatomin s-, p- tai d-orbitaalilla ei ole tätä symmetriaa, joten yhdistelmä on sitomaton.', cS6: 'Kuvan {a} peittyy sen kanssa samassa vaiheessa.',
    cP0: '{g}: {a} × {o} × {b} = {r}.', cP1: 'Tulo sisältää täyssymmetrisen esityksen {n} kertaa: integraali voi poiketa nollasta ja siirtymä on symmetriasallittu.', cP2: 'Tulo ei sisällä täyssymmetristä esitystä: integraali on nolla ja siirtymä on symmetriakielletty.', cP3: 'Mahdollinen polarisaatio: {p}.', cP4: 'Kuvan esimerkki: positiivinen osa {x}, negatiivinen osa {y}, yhteensä {z}.', cP5: 'Molemmat tilat ovat {q} ja μ on u, joten integrandi on pariton (Laporten sääntö).', cP6: 'Jos samalla virittyy värähtely {v}, tulo sisältää täyssymmetrisen esityksen: siirtymä voi näkyä vibronisen kytkennän kautta.', cP7: 'Värähtely {v} on mukana tulossa.', cP8: 'Täyssymmetrinen operaattori yhdistää vain saman symmetrian funktioita.',
    aria: 'Ryhmän {g} karakteritaulu ja molekyylin kuva.', matrix: 'Operaation matriisi', keep: 'Funktiot, jotka pysyvät tai vaihtavat vain merkkiä', hint: 'Käännä molekyyliä vetämällä tai nuolinäppäimillä', view: 'vaaka-akseli {u}, pystyakseli {v}', perm: 'Täyssymmetrinen esitys', comps: 'Suunta', ok: 'sallittu', no: 'kielletty', norm: 'Normitetut yhdistelmät',
  },
});

const VIOLET = '#7a4fb5';
const GREY = '#8b96a1';
const H = (s: string) => html(s, esc);
const neg = (x: number) => (x < 0 ? `(${val(x)})` : val(x));
const val = (x: number) => (Number.isInteger(x) ? num(x) : num(x, 2));
const int = (v: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(typeof v === 'number' && Number.isFinite(v) ? v : d)));
type Ctx = CanvasRenderingContext2D;
interface Area { x: number; y: number; w: number; h: number }

/** picture and table side by side, or above each other on a narrow stage */
function split(W: number, Hh: number, narrow: boolean, share: number): [Area, Area] {
  if (narrow) { const top = 62, bot = Hh - 52, h1 = Math.round((bot - top) * share); return [{ x: 6, y: top, w: W - 12, h: h1 }, { x: 6, y: top + h1 + 4, w: W - 12, h: bot - top - h1 - 4 }]; }
  const w1 = Math.round(W * 0.42);
  return [{ x: 14, y: 84, w: w1 - 20, h: Math.min(Hh - 130, w1 * 1.1) }, { x: w1 + 4, y: 84, w: W - w1 - 18, h: Hh - 130 }];
}
interface Row { name: string; cells: string[]; end?: string; on?: boolean; bold?: boolean; color?: string }
/** a table with rich labels; returns the y below it */
function table(ctx: Ctx, a: Area, first: number, cols: string[], end: string | null, endW: number, rows: Row[], col: number): number {
  const n = cols.length;
  const cw = (a.w - first - (end === null ? 0 : endW)) / n;
  const rh = Math.max(16, Math.min(28, (a.h - 60) / (rows.length + 1)));
  const fs = Math.min(14, rh * 0.62, cw * 0.42);
  let y = a.y;
  if (col >= 0) { ctx.fillStyle = '#e1edf2'; ctx.fillRect(a.x + first + col * cw, y, cw, rh * (rows.length + 1)); }
  const line = (yy: number, c = LINE) => { ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, yy); ctx.lineTo(a.x + a.w, yy); ctx.stroke(); };
  const hs = Math.min(fs, ...cols.map((c) => (fs * (cw - 3)) / richWidth(ctx, c, fs, true)));
  cols.forEach((c, i) => richFill(ctx, c, a.x + first + (i + 0.5) * cw, y + rh / 2, Math.max(8.5, hs), { align: 'center', bold: true, color: INK }));
  if (end) richFill(ctx, end, a.x + a.w - endW + 6, y + rh / 2, Math.min(12, fs), { color: MUTED });
  y += rh;
  line(y, MUTED);
  for (const r of rows) {
    if (r.on) { ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.strokeRect(a.x + 1, y + 1, a.w - 2, rh - 2); }
    const color = r.color ?? INK;
    richFill(ctx, r.name, a.x + 5, y + rh / 2, Math.min(fs, (fs * (first - 6)) / richWidth(ctx, r.name, fs, true)), { bold: true, color });
    r.cells.forEach((c, i) => richFill(ctx, c, a.x + first + (i + 0.5) * cw, y + rh / 2, Math.min(fs, (fs * (cw - 4)) / Math.max(1, richWidth(ctx, c, fs))), { align: 'center', bold: r.bold, color }));
    if (r.end) richFill(ctx, r.end, a.x + a.w - endW + 6, y + rh / 2, Math.min(12, fs, (fs * (endW - 10)) / Math.max(1, richWidth(ctx, r.end, fs))), { color: r.bold ? color : MUTED, bold: r.bold });
    y += rh;
    line(y);
  }
  return y;
}
/** rich text broken at " + " / " − " to the width of the area */
function para(ctx: Ctx, s: string, x: number, y: number, w: number, size: number, color = INK): number {
  let row = '';
  for (const p of s.split(/(?= [+−=] )/)) {
    if (row && richWidth(ctx, row + p, size) > w) { richFill(ctx, row, x, y, size, { color }); y += size * 1.5; row = p.trimStart(); } else row += p;
  }
  richFill(ctx, row, x, y, size, { color });
  return y + size * 1.5;
}
const clsLabel = (g: CharGroup, k: number) => `${g.classes[k].ops.length > 1 ? g.classes[k].ops.length : ''}${g.classes[k].label}`;
/** mirror plane or axis of an operation for the picture */
function elementOf(g: CharGroup, op: number, label: string): Pick<MolPicture, 'axis' | 'plane' | 'labels'> {
  const o = classify(g.ops[op]);
  const s = plain(label);
  if (o.kind === 'i') return { labels: [{ at: [0, 0, 0], text: 'i', color: ACCENT }] };
  if (o.kind === 's') return { plane: { n: o.axis!, label: s } };
  if (!o.axis) return {};
  return { axis: { dir: o.axis, label: s }, ...(o.kind === 'S' ? { plane: { n: o.axis, label: s } } : {}) };
}

interface Mode {
  params(p: ParamValues): ParamSpec[];
  constrain(p: ParamValues): ParamValues;
  draw(ctx: Ctx, W: number, H: number, narrow: boolean): void;
  side(): string;
  conclusion(): string;
  legend: [string, string];
  debug(): Record<string, unknown>;
  /** atoms of the current molecule, for the default view */
  mol(): CharMol;
}

function reduceMode(list: MolBasis[], v: ParamValues, turn: Turn): Mode {
  const entry = (p: ParamValues) => list.find((m) => m.mol === p.mol) ?? list[0];
  const state = () => {
    const m = charMol(v.mol as string), g = charGroup(m.group), b = basisOf(m, v.basis as BasisId);
    const chi = characters(g, b.D), red = reduce(g, chi);
    const k = (v.cls as number) - 1, i = (v.irrep as number) - 1, op = g.classes[k].ops[0];
    return { m, g, b, chi, red, k, i, op };
  };
  const stat = (x: number) => (Math.abs(x - 1) < 1e-6 ? ACCENT : Math.abs(x + 1) < 1e-6 ? RED : Math.abs(x) < 1e-6 ? GREY : VIOLET);
  return {
    legend: ['legR', 'legR2'],
    mol: () => charMol(v.mol as string),
    constrain: (p) => {
      const e = entry(p), g = charGroup(charMol(e.mol).group);
      return { mol: e.mol, basis: e.bases.includes(p.basis as BasisId) ? p.basis : e.bases[0], cls: int(p.cls, 1, 1, g.classes.length), irrep: int(p.irrep, 1, 1, g.irreps.length) };
    },
    params: (p) => {
      const e = entry(p), g = charGroup(charMol(e.mol).group);
      return [
        { id: 'mol', label: T('mol'), type: 'select', options: list.map((m) => { const c = charMol(m.mol); return { value: m.mol, label: `${c.name}　${plain(GROUP_LABEL[c.group])}` }; }) },
        { id: 'basis', label: T('basis'), type: 'select', options: e.bases.map((b) => ({ value: b, label: T(`b_${b}`) })) },
        { id: 'cls', label: T('cls'), type: 'int', min: 1, max: g.classes.length, step: 1 },
        { id: 'irrep', label: T('irrep'), type: 'int', min: 1, max: g.irreps.length, step: 1 },
      ];
    },
    draw(ctx, W, Hh, narrow) {
      const { m, g, b, chi, red, k, i, op } = state();
      const [L, R] = split(W, Hh, narrow, 0.36);
      const len = b.id === 'all' ? 0.62 : 0.95;
      const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as [number, number, number][];
      const dia = (n: number) => b.D[op][n][n];
      const pic: MolPicture = { atoms: m.atoms, bonds: m.bonds, ...elementOf(g, op, g.classes[k].label) };
      if (b.id === 'xyz') pic.arrows = E.map((e, n) => ({ from: [0, 0, 0], v: e.map((x) => x * 1.5) as [number, number, number], color: stat(dia(n)), label: b.names[n] }));
      else if (b.id !== 'd') {
        pic.arrows = b.fns.flatMap((f, n) => (f.v ? [{ from: [m.atoms[f.atom].x, m.atoms[f.atom].y, m.atoms[f.atom].z] as [number, number, number], v: f.v.map((x) => x * len) as [number, number, number], color: stat(dia(n)) }] : []));
        if (!b.fns[0].v) pic.labels = [...(pic.labels ?? []), ...b.fns.map((f, n) => { const a = m.atoms[f.atom], r = Math.hypot(a.x, a.y, a.z), s = 1 + 0.5 / r; return { at: [a.x * s, a.y * s, a.z * s] as [number, number, number], text: `φ${plain(`_{${n + 1}}`)}`, color: stat(dia(n)) }; })];
      }
      turn.draw(ctx, L, pic);
      const f = basisFunctions(g);
      const wide = !narrow && R.w > 430;
      const rows: Row[] = g.irreps.map((x, j) => ({ name: x.name, cells: x.chi.map(val), end: wide ? [...f.lin[j], ...f.quad[j]].join(', ') : undefined, on: j === i }));
      rows.push({ name: 'Γ', cells: chi.map(val), bold: true, color: RED });
      let y = table(ctx, R, narrow ? 34 : 52, g.classes.map((_, c) => clsLabel(g, c)), wide ? T('fn') : null, Math.min(230, R.w * 0.36), rows, k) + 14;
      const r = red[i];
      const fs = narrow ? 12 : 14;
      y = para(ctx, `n(${g.irreps[i].name}) = (${r.terms.map((t) => `${t.g}·${neg(t.chi)}·${neg(t.chiI)}`).join(' + ')}) / ${g.ops.length} = ${r.n}`, R.x + 4, y, R.w - 8, fs);
      para(ctx, `Γ = ${sumText(g, red.map((x) => x.n))}`, R.x + 4, y, R.w - 8, fs + 1, RED);
    },
    side() {
      const { g, b, red, i, op, k } = state();
      const D = b.D[op];
      const mat = D.length <= 5
        ? `<table class="ktab"><thead><tr><th>${H(g.classes[k].label)}</th>${b.names.map((n) => `<th>${H(n)}</th>`).join('')}</tr></thead><tbody>${D.map((r, n) => `<tr><td><b>${H(b.names[n])}</b></td>${r.map((x, c) => `<td>${c === n ? '<b>' : ''}${val(x)}${c === n ? '</b>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        : `<p class="kfig">${esc(T('keep'))}：${b.names.map((n, j) => (Math.abs(D[j][j]) > 1e-6 ? `${H(n)} (${val(D[j][j])})` : '')).filter(Boolean).join('，') || '—'}</p>`;
      return `<table class="ktab"><thead><tr><th>${esc(T('irrep'))}</th><th>${esc(T('sum'))}</th><th>${esc(T('count'))}</th></tr></thead><tbody>${red.map((r, j) => `<tr${j === i ? ' class="cur"' : ''}><td>${H(g.irreps[j].name)}</td><td>${val(r.sum)} / ${g.ops.length}</td><td>${r.n}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(T('matrix'))}（${H(g.classes[k].label)}）</p>${mat}`;
    },
    conclusion() {
      const { m, g, b, chi, red, k, i } = state();
      return [
        T('cR', { mol: m.name, g: plain(GROUP_LABEL[m.group]), h: g.ops.length, k: g.classes.length, b: T(`b_${b.id}`), n: b.names.length }), T('cR0', { c: plain(g.classes[k].label), m: g.classes[k].ops.length, x: val(chi[k]) }),
        T('cR1', { i: plain(g.irreps[i].name), n: red[i].n, s: val(red[i].sum), h: g.ops.length }), T('cR2', { r: plain(sumText(g, red.map((x) => x.n))), d: red.reduce((s, r) => s + r.n * g.irreps[r.irrep].dim, 0) }),
      ].join(' ');
    },
    debug: () => { const { g, chi, red, i, m } = state(); return { mode: 'reduce', mol: m.id, group: g.name, order: g.ops.length, chi, n: red.map((r) => r.n), irrep: g.irreps[i].name, sum: sumText(g, red.map((r) => r.n)) }; },
  };
}

function salcMode(list: MolBasis[], v: ParamValues, turn: Turn): Mode {
  const entry = (p: ParamValues) => list.find((m) => m.mol === p.mol) ?? list[0];
  const at = (p: ParamValues) => {
    const e = entry(p), m = charMol(e.mol), g = charGroup(m.group);
    const b = basisOf(m, e.bases.includes(p.basis as BasisId) ? (p.basis as BasisId) : e.bases[0]);
    const i = Math.max(0, g.irreps.findIndex((x) => x.name === p.irrep));
    const S = salcs(g, b.D, i).flatMap((c) => c.map((w, part) => ({ w, part })));
    const pick = int(p.pick, 1, 1, Math.max(1, S.length));
    const aos = S.length ? centralAos(g, i, S[pick - 1].part) : [];
    return { e, m, g, b, i, S, pick, aos };
  };
  const cur = () => {
    const s = at(v);
    const n = s.g.classes.length;
    const k = v.step as number;
    const steps = projectionSteps(s.g, s.b.D, s.i, 0);
    const done = Math.min(k, n);
    const ops = s.g.classes.slice(0, done).reduce((t, c) => t + c.ops.length, 0);
    const sum = steps[ops - 1].sum;
    const final = k > n;
    return { ...s, n, k, steps, sum, final, coef: final ? (s.S[s.pick - 1]?.w ?? sum.map(() => 0)) : sum };
  };
  const shown = (c: ReturnType<typeof cur>) => (c.final ? c.aos.find((a) => a.name === v.ao) : undefined);
  const full = (w: number[], names: string[]) => { const t = comboText(w, names); return t.norm ? `(${t.norm})(${t.sum})` : t.sum; };
  return {
    legend: ['legS', 'legS2'],
    mol: () => charMol(v.mol as string),
    constrain: (p) => {
      const s = at(p);
      const n = s.g.classes.length;
      return { mol: s.e.mol, basis: s.b.id, irrep: s.g.irreps[s.i].name, step: int(p.step, n + 1, 1, n + 1), pick: s.pick, ao: s.aos.some((a) => a.name === p.ao) ? p.ao : 'none' };
    },
    params: (p) => {
      const s = at(p);
      const final = (p.step as number) > s.g.classes.length;
      return [
        { id: 'mol', label: T('mol'), type: 'select', options: list.map((m) => { const c = charMol(m.mol); return { value: m.mol, label: `${c.name}　${plain(GROUP_LABEL[c.group])}` }; }) },
        { id: 'basis', label: T('basis'), type: 'select', options: s.e.bases.map((b) => ({ value: b, label: T(`b_${b}`) })) },
        { id: 'irrep', label: T('irrep'), type: 'select', options: s.g.irreps.map((x) => ({ value: x.name, label: plain(x.name) })) },
        { id: 'step', label: T('step'), type: 'int', min: 1, max: s.g.classes.length + 1, step: 1 },
        ...(final ? [{ id: 'pick', label: T('pick'), type: 'int', min: 1, max: Math.max(1, s.S.length), step: 1 } as ParamSpec, { id: 'ao', label: T('ao'), type: 'select', options: [{ value: 'none', label: T('none') }, ...s.aos.map((a) => ({ value: a.name, label: plain(a.name) }))] } as ParamSpec] : []),
      ];
    },
    draw(ctx, W, Hh, narrow) {
      const c = cur();
      const { m, g, b } = c;
      const [L, R] = split(W, Hh, narrow, 0.42);
      const top = Math.max(1e-9, ...c.coef.map(Math.abs));
      const lobes: Lobe[] = b.fns.map((f, n) => { const a = m.atoms[f.atom]; return { at: [a.x, a.y, a.z], v: f.v, c: c.coef[n] / top }; });
      const ao = shown(c);
      if (ao) lobes.push(...aoLobes(ao, overlapSign(ao, m, b, c.coef) || 1));
      const pic: MolPicture = {
        atoms: m.atoms, bonds: m.bonds, lobes,
        labels: b.fns.flatMap((f, n) => { if (b.fns.length > 6 && Math.abs(c.coef[n]) < 1e-6) return []; const a = m.atoms[f.atom], r = Math.hypot(a.x, a.y, a.z); const o = f.v ? f.v.map((x) => x * 1.02) : [a.x / r, a.y / r, a.z / r].map((x) => x * 0.72); return { at: [a.x + o[0], a.y + o[1], a.z + o[2]] as [number, number, number], text: `φ${plain(`_{${n + 1}}`)}` }; }),
      };
      turn.draw(ctx, L, pic, 1.15);
      // one row per class: character, images of phi1
      const rh = Math.max(16, Math.min(28, (R.h - 66) / (g.classes.length + 1)));
      const fs = Math.min(14, rh * 0.6);
      const [c1, c2] = narrow ? [46, 74] : [76, 116];
      let y = R.y;
      richFill(ctx, T('head'), R.x + 4, y + rh / 2, Math.min(12, fs), { color: MUTED });
      richFill(ctx, 'χ', R.x + c1 + 12, y + rh / 2, fs, { color: MUTED });
      richFill(ctx, T('image'), R.x + c2, y + rh / 2, Math.min(12, fs), { color: MUTED });
      y += rh;
      let o = 0;
      g.classes.forEach((k, j) => {
        const im = b.names.map(() => 0);
        for (const s of c.steps.slice(o, o + k.ops.length)) s.image.forEach((x, n) => (im[n] += x));
        o += k.ops.length;
        const on = j < c.k;
        if (j === c.k - 1) { ctx.fillStyle = '#e1edf2'; ctx.fillRect(R.x, y, R.w, rh); }
        const color = on ? INK : '#66717d';
        const lab = clsLabel(g, j);
        richFill(ctx, lab, R.x + 4, y + rh / 2, Math.min(fs, (fs * (c1 - 4)) / richWidth(ctx, lab, fs, on)), { color, bold: on });
        richFill(ctx, val(g.irreps[c.i].chi[j]), R.x + c1 + 10, y + rh / 2, fs, { color, bold: on });
        const t = rawText(im, b.names);
        richFill(ctx, t, R.x + c2, y + rh / 2, Math.max(8, Math.min(fs, (fs * (R.w - c2 - 4)) / richWidth(ctx, t, fs))), { color });
        ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(R.x, y + rh); ctx.lineTo(R.x + R.w, y + rh); ctx.stroke();
        y += rh;
      });
      y += 14;
      const s2 = narrow ? 12 : 14;
      y = para(ctx, `Σ = ${rawText(c.sum, b.names)}`, R.x + 4, y, R.w - 8, s2);
      if (c.final && c.S.length) para(ctx, `${g.irreps[c.i].name}：${full(c.coef, b.names)}`, R.x + 4, y, R.w - 8, s2 + 1, RED);
    },
    side() {
      const c = cur();
      const red = reduce(c.g, characters(c.g, c.b.D));
      return `<p class="kfig">Γ = ${H(sumText(c.g, red.map((r) => r.n)))}</p>${c.S.length ? `<table class="ktab"><thead><tr><th>${H(c.g.irreps[c.i].name)}</th><th>${esc(T('norm'))}</th></tr></thead><tbody>${c.S.map((s, j) => `<tr${c.final && j === c.pick - 1 ? ' class="cur"' : ''}><td>${j + 1}</td><td>${H(full(s.w, c.b.names))}</td></tr>`).join('')}</tbody></table>` : ''}`;
    },
    conclusion() {
      const c = cur();
      const i = plain(c.g.irreps[c.i].name);
      const out = [T('cS0', { mol: c.m.name, g: plain(GROUP_LABEL[c.m.group]), i })];
      const s = plain(rawText(c.sum, c.b.names));
      out.push(c.k < c.n ? T('cS1', { k: c.k, n: c.n, s }) : T('cS2', { s }));
      if (!c.S.length) out.push(T('cSz', { i }));
      else if (c.final) {
        out.push(T('cS3', { k: c.pick, s: plain(full(c.coef, c.b.names)) }));
        const list = c.aos.filter((a) => overlapSign(a, c.m, c.b, c.coef));
        out.push(list.length ? T('cS4', { a: list.map((a) => plain(a.name)).join('、') }) : T('cS5'));
        const ao = shown(c);
        if (ao && overlapSign(ao, c.m, c.b, c.coef)) out.push(T('cS6', { a: plain(ao.name) }));
      }
      return out.join(' ');
    },
    debug: () => { const c = cur(); return { mode: 'salc', mol: c.m.id, group: c.g.name, irrep: c.g.irreps[c.i].name, count: c.S.length, sum: c.sum, coef: c.coef, text: full(c.coef, c.b.names), aos: c.aos.map((a) => a.name) }; },
  };
}

function productMode(list: string[], v: ParamValues): Mode {
  const at = (p: ParamValues) => {
    const m = charMol(list.includes(p.mol as string) ? (p.mol as string) : list[0]), g = charGroup(m.group);
    const find = (x: unknown, d: number) => { const j = g.irreps.findIndex((q) => q.name === x); return j < 0 ? d : j; };
    const i = find(p.gi, 0), f = find(p.gf, 0);
    const vibs = vibrations(g, m.atoms).vib;
    const vj = g.irreps.findIndex((q, j) => q.name === p.vib && vibs[j] > 0);
    const op = (['mu', 'quad', 'one'].includes(p.op as string) ? p.op : 'mu') as OperatorId;
    return { m, g, i, f, op, vibs, vj };
  };
  const cur = () => {
    const s = at(v);
    const ochi = operatorChi(s.g, s.op);
    const bare = product(s.g, s.i, s.f).map((x, k) => x * ochi[k]);
    const chi = s.vj < 0 ? bare : bare.map((x, k) => x * s.g.irreps[s.vj].chi[k]);
    const red = reduce(s.g, chi);
    const helpers = reduce(s.g, bare)[0].n ? [] : s.vibs.map((n, j) => (n && reduce(s.g, bare.map((x, k) => x * s.g.irreps[j].chi[k]))[0].n ? j : -1)).filter((j) => j >= 0);
    return { ...s, ochi, bare, chi, red, n: red[0].n, helpers, it: integrand(s.g, s.i, s.op, s.f) };
  };
  const opName = (o: OperatorId) => (o === 'mu' ? 'Γ_{μ}' : o === 'quad' ? 'Γ_{α}' : 'Γ_{1}');
  return {
    legend: ['legP', 'legP2'],
    mol: () => charMol(v.mol as string),
    constrain: (p) => { const s = at(p); return { mol: s.m.id, gi: s.g.irreps[s.i].name, op: s.op, gf: s.g.irreps[s.f].name, vib: s.vj < 0 ? 'none' : s.g.irreps[s.vj].name }; },
    params: (p) => {
      const s = at(p);
      const irr = s.g.irreps.map((x) => ({ value: x.name, label: plain(x.name) }));
      return [
        { id: 'mol', label: T('mol'), type: 'select', options: list.map((x) => { const c = charMol(x); return { value: x, label: `${plain(GROUP_LABEL[c.group])}　${c.name}` }; }) },
        { id: 'gi', label: T('gi'), type: 'select', options: irr },
        { id: 'op', label: T('op'), type: 'select', options: (['mu', 'quad', 'one'] as const).map((o) => ({ value: o, label: T(o) })) },
        { id: 'gf', label: T('gf'), type: 'select', options: irr },
        { id: 'vib', label: T('vib'), type: 'select', options: [{ value: 'none', label: T('noVib') }, ...s.g.irreps.filter((_, j) => s.vibs[j] > 0).map((x) => ({ value: x.name, label: plain(x.name) }))] },
      ];
    },
    draw(ctx, W, Hh, narrow) {
      const c = cur();
      const { g } = c;
      const [L, R] = split(W, Hh, narrow, 0.46);
      // map of the integrand, already integrated along the line of sight
      const S = Math.min(L.w, L.h - 24), x0 = L.x + (L.w - S) / 2, y0 = L.y + (narrow ? 0 : Math.max(0, (L.h - 24 - S) / 2)), N = 150, lim = 2.9;
      const grid = Array.from({ length: N * N }, (_, q) => { const u = -lim + ((q % N) + 0.5) * (2 * lim) / N, w = lim - (Math.floor(q / N) + 0.5) * (2 * lim) / N; return evalPoly(c.it.map, [u, w, 0]) * Math.exp(-u * u - w * w); });
      const top = Math.max(1e-12, ...grid.map(Math.abs));
      const pix = document.createElement('canvas');
      pix.width = pix.height = N;
      const pc = pix.getContext('2d')!, img = pc.createImageData(N, N);
      const rgb = [PLUS, MINUS].map((h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16)));
      grid.forEach((z, q) => { const a = Math.sqrt(Math.abs(z) / top); rgb[z > 0 ? 0 : 1].forEach((x, o) => (img.data[4 * q + o] = 255 + (x - 255) * a)); img.data[4 * q + 3] = 255; });
      pc.putImageData(img, 0, 0);
      ctx.drawImage(pix, x0, y0, S, S);
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, S, S);
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x0, y0 + S / 2); ctx.lineTo(x0 + S, y0 + S / 2); ctx.moveTo(x0 + S / 2, y0); ctx.lineTo(x0 + S / 2, y0 + S); ctx.stroke();
      ctx.setLineDash([]);
      const w = VIEWS[c.it.view];
      richFill(ctx, T('view', { u: w.u, v: w.v }), x0 + S / 2, y0 + S + 13, 12, { align: 'center', color: MUTED });
      const rows: Row[] = [{ name: g.irreps[c.i].name, cells: g.irreps[c.i].chi.map(val) }, { name: opName(c.op), cells: c.ochi.map(val) }, { name: g.irreps[c.f].name, cells: g.irreps[c.f].chi.map(val) }];
      if (c.vj >= 0) rows.push({ name: `ν ${g.irreps[c.vj].name}`, cells: g.irreps[c.vj].chi.map(val), color: VIOLET });
      rows.push({ name: '×', cells: c.chi.map(val), bold: true, color: RED });
      let y = table(ctx, { ...R, h: Math.min(R.h, 330) }, narrow ? 40 : 62, g.classes.map((_, k) => clsLabel(g, k)), null, 0, rows, -1) + 16;
      const fs = narrow ? 12 : 14;
      y = para(ctx, `× = ${sumText(g, c.red.map((r) => r.n))}`, R.x + 4, y, R.w - 8, fs + 1, RED);
      para(ctx, `n(${g.irreps[0].name}) = (${c.red[0].terms.map((t) => `${t.g}·${neg(t.chi)}`).join(' + ')}) / ${g.ops.length} = ${c.n}`, R.x + 4, y + 2, R.w - 8, fs);
    },
    side() {
      const c = cur();
      if (c.op !== 'mu') return `<p class="kfig">${esc(T('perm'))}：${c.n}</p>`;
      return `<table class="ktab"><thead><tr><th>${esc(T('comps'))}</th><th>${esc(T('irrep'))}</th><th>${esc(T('perm'))}</th><th></th></tr></thead><tbody>${allowedComponents(c.g, c.i, c.op, c.f, c.vj < 0 ? undefined : c.vj).map((a) => `<tr><td>${a.comp}</td><td>${H(c.g.irreps[a.irrep].name)}</td><td>${a.n}</td><td>${esc(T(a.n ? 'ok' : 'no'))}</td></tr>`).join('')}</tbody></table>`;
    },
    conclusion() {
      const c = cur();
      const nm = (j: number) => plain(c.g.irreps[j].name);
      const out = [T('cP0', { g: plain(GROUP_LABEL[c.m.group]), a: nm(c.i), o: `Γ(${plain(sumText(c.g, reduce(c.g, c.ochi).map((r) => r.n)))})${c.vj >= 0 ? ` × ${nm(c.vj)}` : ''}`, b: nm(c.f), r: plain(sumText(c.g, c.red.map((r) => r.n))) })];
      if (c.vj >= 0) out.push(T('cP7', { v: nm(c.vj) }));
      out.push(c.n ? T('cP1', { n: c.n }) : T('cP2'));
      if (c.op === 'mu' && c.n) out.push(T('cP3', { p: allowedComponents(c.g, c.i, 'mu', c.f, c.vj < 0 ? undefined : c.vj).filter((a) => a.n).map((a) => a.comp).join('、') }));
      const par = (j: number) => c.g.irreps[j].name.match(/([gu])\}$/)?.[1];
      if (c.op === 'mu' && c.vj < 0 && par(c.i) && par(c.i) === par(c.f)) out.push(T('cP5', { q: par(c.i)! }));
      if (c.vj < 0 && c.op === 'mu' && !c.n && c.helpers.length) out.push(T('cP6', { v: c.helpers.map(nm).join('、') }));
      if (c.op === 'one') out.push(T('cP8'));
      if (c.vj < 0) out.push(T('cP4', { x: num(c.it.plus, 2), y: num(c.it.minus, 2), z: num(c.it.I, 2) }));
      return out.join(' ');
    },
    debug: () => { const c = cur(); return { mode: 'product', group: c.g.name, chi: c.chi, n: c.n, sum: sumText(c.g, c.red.map((r) => r.n)), I: c.it.I, helpers: c.helpers.map((j) => c.g.irreps[j].name), active: activity(c.g)[c.f] }; },
  };
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as CharData;
  if (!data?.molecules?.length) throw new Error(checkCharData(data).join('; '));
  const { cv, ctx, begin } = plotCanvas(host);
  cv.className = 'lowleg';
  const v: ParamValues = {};
  let shown = '';
  const draw = () => { if (!shown) return; const { W, H: h, narrow } = begin(); mode.draw(ctx, W, h, narrow); };
  const turn = new Turn(cv, draw);
  const mode = data.mode === 'reduce' ? reduceMode(data.molecules, v, turn) : data.mode === 'salc' ? salcMode(data.molecules, v, turn) : productMode(data.molecules, v);
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  return {
    params: mode.params,
    constrain: mode.constrain,
    set: async (p) => {
      Object.assign(v, mode.constrain(p));
      const m = mode.mol();
      if (m.id !== shown) { shown = m.id; turn.reset(m.atoms); }
      draw();
      side.innerHTML = mode.side();
      cv.setAttribute('aria-label', T('aria', { g: `${plain(GROUP_LABEL[m.group])} (${nameIn(undefined, charGroup(m.group), 0) && m.name})` }));
    },
    conclusion: mode.conclusion,
    hint: () => (data.mode === 'product' ? '' : T('hint')),
    legend: () => mode.legend.map((k) => `<div>${esc(T(k as 'legR'))}</div>`).join(''),
    canvas: () => cv,
    debug: mode.debug,
    destroy() {
      ro.disconnect();
      turn.destroy();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
