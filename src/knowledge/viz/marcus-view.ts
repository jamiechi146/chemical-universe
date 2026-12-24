// Electron-transfer views of the energy-surface type (2D canvas). "marcus": reactant and product parabolas with the
// electronic coupling, and the rate as a function of the driving force (inverted region). "mixed-valence": lower and
// upper surface of a two-centre complex and its intervalence band. Calculation: src/knowledge/marcus.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { CM, EV_KJ, KB, adiabatic, barrier, crossing, g1, g2, lgRel, mvSpectrum, mvState, rateNA, region } from '../marcus.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, MUTED, RED, num, plotCanvas, richFill, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    lam: '重组能 λ（eV）', dG: 'ΔG°（eV）', H: '电子耦合 H_ab（meV）', T: '温度（K）', q: '反应坐标 q', G: '自由能（eV）', R: '反应物', P: '产物', drive: '推动力 −ΔG°（eV）', lgk: 'lg(k / k_max)', normal: '正常区', inverted: '反转区',
    rB: '活化自由能 ΔG‡', rX: '交点位置 q‡', rR: '相对速率 k/k_max', rK: 'k（弱耦合公式）', rS: '交点处能级分裂 2H_ab', out: '耦合太强，公式不适用',
    mMain: 'λ = {l} eV、ΔG° = {g} eV 时，活化自由能是 {b} eV（{kj} kJ/mol）。', mN: '推动力小于 λ，处在正常区：反应越有利，活化自由能越小，电子转移越快。', mA: '推动力等于 λ，活化自由能为零，速率达到最大。', mI: '推动力大于 λ，处在反转区：反应越有利，活化自由能反而越大，速率越慢。', mU: 'ΔG° 大于零，反应不利，活化自由能大于 λ/4。', mH: '耦合使两条曲线在交点处分开 {h} meV。',
    mAria: 'Marcus 抛物线与速率曲线，活化自由能 {b} eV', lD: '虚线：没有耦合的两条抛物线', lA: '实线：有耦合时的两个能面', lP: '红点：交点与当前推动力',
    ratio: '耦合强度 2H_ab/λ', e: '两端的能量差 ΔE（eV）', ex: '激发能（10³ cm⁻¹）', abs: '吸收（归一化）', band: '计算的价间跃迁带',
    cls: 'Robin–Day 类别', cI: 'I 类（无耦合）', cII: 'II 类（定域）', cIII: 'III 类（离域）', sh: '多出的电子在 A / B 上', bar: '热电子转移能垒', gap: '竖直激发能', nmin: '低能面的极小值个数', one: '1 个', two: '2 个',
    vI: '两端没有耦合：电子固定在一端，也没有价间跃迁带。', vII: '2H_ab < λ，低能面有两个极小值：电子主要在一端（A 占 {s}%），热转移要越过 {b} kJ/mol。', vIIa: '两端不等价，低能面只剩一个极小值，但电子偏在 A 一端（A 占 {s}%）。', vIII: '2H_ab ≥ λ，低能面只有一个极小值：两端各分到一半电子，电荷离域。', vIIIa: '耦合很强，但两端不等价，电子仍偏向 A（A 占 {s}%）。',
    vNear: '这里接近 II 类与 III 类的分界，定域还是离域很难判断，存在争议。', vBand: '极小值处的竖直激发能是 {c} cm⁻¹，{w}。', wL: '等于 λ', wH: '等于 2H_ab', wM: '由 λ、H_ab 和 ΔE 共同决定', vCut: '计算的带在 2H_ab = {c} cm⁻¹ 处截断。',
    vAria: '混合价配合物的势能面与价间跃迁带，{c}', lV: '竖直箭头：光激发', lE: '两圆：两个金属中心，深色部分是多出的电子',
  },
  en: {
    lam: 'Reorganization energy λ (eV)', dG: 'ΔG° (eV)', H: 'Electronic coupling H_ab (meV)', T: 'Temperature (K)', q: 'Reaction coordinate q', G: 'Free energy (eV)', R: 'reactants', P: 'products', drive: 'Driving force −ΔG° (eV)', lgk: 'lg(k / k_max)', normal: 'normal region', inverted: 'inverted region',
    rB: 'Activation free energy ΔG‡', rX: 'Crossing point q‡', rR: 'Relative rate k/k_max', rK: 'k (weak-coupling formula)', rS: 'Splitting at the crossing 2H_ab', out: 'coupling too strong for the formula',
    mMain: 'With λ = {l} eV and ΔG° = {g} eV the activation free energy is {b} eV ({kj} kJ/mol).', mN: 'The driving force is smaller than λ: normal region. The more favourable the reaction, the lower the barrier and the faster the transfer.', mA: 'The driving force equals λ: no barrier, maximum rate.', mI: 'The driving force exceeds λ: inverted region. The more favourable the reaction, the higher the barrier and the slower the transfer.', mU: 'ΔG° is positive: the reaction is unfavourable and the barrier exceeds λ/4.', mH: 'The coupling separates the two curves by {h} meV at the crossing.',
    mAria: 'Marcus parabolas and rate curve, activation free energy {b} eV', lD: 'Dashed: the two parabolas without coupling', lA: 'Solid: the two surfaces with coupling', lP: 'Red points: crossing and present driving force',
    ratio: 'Coupling strength 2H_ab/λ', e: 'Energy difference of the ends ΔE (eV)', ex: 'Excitation energy (10³ cm⁻¹)', abs: 'Absorption (normalized)', band: 'computed intervalence band',
    cls: 'Robin–Day class', cI: 'class I (no coupling)', cII: 'class II (localized)', cIII: 'class III (delocalized)', sh: 'Extra electron on A / B', bar: 'Thermal electron-transfer barrier', gap: 'Vertical excitation energy', nmin: 'Minima of the lower surface', one: '1', two: '2',
    vI: 'No coupling between the ends: the electron stays on one side and there is no intervalence band.', vII: '2H_ab < λ, the lower surface has two minima: the electron is mainly on one side ({s}% on A) and thermal transfer has to cross {b} kJ/mol.', vIIa: 'The ends differ; only one minimum is left, with the electron mainly on A ({s}%).', vIII: '2H_ab ≥ λ, the lower surface has one minimum: each end holds half of the electron, the charge is delocalized.', vIIIa: 'The coupling is strong, but the ends differ and the electron still prefers A ({s}%).',
    vNear: 'This is close to the border between classes II and III, where localized or delocalized is hard to decide and disputed.', vBand: 'The vertical excitation energy at the minimum is {c} cm⁻¹, {w}.', wL: 'equal to λ', wH: 'equal to 2H_ab', wM: 'set by λ, H_ab and ΔE together', vCut: 'The computed band is cut off at 2H_ab = {c} cm⁻¹.',
    vAria: 'Surfaces and intervalence band of a mixed-valence complex, {c}', lV: 'Vertical arrow: optical excitation', lE: 'Circles: the two metal centres, dark part = extra electron',
  },
  ja: {
    lam: '再配列エネルギー λ（eV）', dG: 'ΔG°（eV）', H: '電子カップリング H_ab（meV）', T: '温度（K）', q: '反応座標 q', G: '自由エネルギー（eV）', R: '反応物', P: '生成物', drive: '駆動力 −ΔG°（eV）', lgk: 'lg(k / k_max)', normal: '正常領域', inverted: '逆転領域',
    rB: '活性化自由エネルギー ΔG‡', rX: '交点の位置 q‡', rR: '相対速度 k/k_max', rK: 'k（弱結合の式）', rS: '交点での分裂 2H_ab', out: 'カップリングが強すぎて式を使えない',
    mMain: 'λ = {l} eV、ΔG° = {g} eV のとき活性化自由エネルギーは {b} eV（{kj} kJ/mol）。', mN: '駆動力が λ より小さく正常領域にある。反応が有利なほど障壁は低く、電子移動は速い。', mA: '駆動力が λ に等しく、障壁がなく速度は最大。', mI: '駆動力が λ より大きく逆転領域にある。反応が有利なほど障壁が高く、速度は遅い。', mU: 'ΔG° が正で反応は不利、障壁は λ/4 より大きい。', mH: 'カップリングにより交点で二つの曲線が {h} meV 離れる。',
    mAria: 'Marcus の放物線と速度曲線、活性化自由エネルギー {b} eV', lD: '破線：カップリングのない放物線', lA: '実線：カップリングのある二つの面', lP: '赤点：交点と現在の駆動力',
    ratio: 'カップリングの強さ 2H_ab/λ', e: '両端のエネルギー差 ΔE（eV）', ex: '励起エネルギー（10³ cm⁻¹）', abs: '吸収（規格化）', band: '計算した原子価間遷移帯',
    cls: 'Robin–Day の分類', cI: 'クラス I（カップリングなし）', cII: 'クラス II（局在）', cIII: 'クラス III（非局在）', sh: '余分な電子 A / B', bar: '熱的電子移動の障壁', gap: '垂直励起エネルギー', nmin: '下の面の極小の数', one: '1 個', two: '2 個',
    vI: '両端にカップリングがなく、電子は片側に留まり、原子価間遷移帯もない。', vII: '2H_ab < λ で下の面に極小が二つある。電子は主に片側にあり（A に {s}%）、熱的な移動には {b} kJ/mol を越える必要がある。', vIIa: '両端が等価でなく極小は一つだけになり、電子は A に偏る（{s}%）。', vIII: '2H_ab ≥ λ で極小は一つ。両端が電子を半分ずつ持ち、電荷は非局在化する。', vIIIa: 'カップリングは強いが両端が等価でなく、電子は A に偏る（{s}%）。',
    vNear: 'クラス II と III の境界に近く、局在か非局在かの判断は難しく、議論がある。', vBand: '極小での垂直励起エネルギーは {c} cm⁻¹ で、{w}。', wL: 'λ に等しい', wH: '2H_ab に等しい', wM: 'λ、H_ab、ΔE で決まる', vCut: '計算した帯は 2H_ab = {c} cm⁻¹ で切れる。',
    vAria: '混合原子価錯体の面と原子価間遷移帯、{c}', lV: '縦の矢印：光励起', lE: '円：二つの金属中心、濃い部分が余分な電子',
  },
  fi: {
    lam: 'Uudelleenjärjestymisenergia λ (eV)', dG: 'ΔG° (eV)', H: 'Elektroninen kytkentä H_ab (meV)', T: 'Lämpötila (K)', q: 'Reaktiokoordinaatti q', G: 'Vapaaenergia (eV)', R: 'lähtöaineet', P: 'tuotteet', drive: 'Ajava voima −ΔG° (eV)', lgk: 'lg(k / k_max)', normal: 'normaali alue', inverted: 'käänteinen alue',
    rB: 'Aktivoitumisen vapaaenergia ΔG‡', rX: 'Leikkauspiste q‡', rR: 'Suhteellinen nopeus k/k_max', rK: 'k (heikon kytkennän kaava)', rS: 'Jakautuminen leikkauspisteessä 2H_ab', out: 'kytkentä liian vahva kaavalle',
    mMain: 'Kun λ = {l} eV ja ΔG° = {g} eV, aktivoitumisen vapaaenergia on {b} eV ({kj} kJ/mol).', mN: 'Ajava voima on pienempi kuin λ: normaali alue. Mitä edullisempi reaktio, sitä matalampi valli ja nopeampi siirtyminen.', mA: 'Ajava voima on yhtä suuri kuin λ: ei vallia, suurin nopeus.', mI: 'Ajava voima on suurempi kuin λ: käänteinen alue. Mitä edullisempi reaktio, sitä korkeampi valli ja hitaampi siirtyminen.', mU: 'ΔG° on positiivinen: reaktio on epäedullinen ja valli suurempi kuin λ/4.', mH: 'Kytkentä erottaa käyrät leikkauspisteessä {h} meV.',
    mAria: 'Marcusin paraabelit ja nopeuskäyrä, aktivoitumisen vapaaenergia {b} eV', lD: 'Katkoviiva: paraabelit ilman kytkentää', lA: 'Yhtenäinen: pinnat kytkennän kanssa', lP: 'Punaiset pisteet: leikkauspiste ja nykyinen ajava voima',
    ratio: 'Kytkennän voimakkuus 2H_ab/λ', e: 'Päiden energiaero ΔE (eV)', ex: 'Viritysenergia (10³ cm⁻¹)', abs: 'Absorptio (normitettu)', band: 'laskettu intervalenssivyö',
    cls: 'Robin–Day-luokka', cI: 'luokka I (ei kytkentää)', cII: 'luokka II (paikallinen)', cIII: 'luokka III (delokalisoitunut)', sh: 'Ylimääräinen elektroni A / B', bar: 'Termisen elektroninsiirron valli', gap: 'Pystysuora viritysenergia', nmin: 'Alemman pinnan minimit', one: '1', two: '2',
    vI: 'Päiden välillä ei ole kytkentää: elektroni pysyy toisella puolella eikä intervalenssivyötä ole.', vII: '2H_ab < λ, alemmalla pinnalla on kaksi minimiä: elektroni on pääosin toisella puolella (A:lla {s} %) ja terminen siirto vaatii {b} kJ/mol.', vIIa: 'Päät eroavat toisistaan; jäljellä on yksi minimi ja elektroni on pääosin A:lla ({s} %).', vIII: '2H_ab ≥ λ, alemmalla pinnalla on yksi minimi: kummallakin päällä on puolet elektronista, varaus on delokalisoitunut.', vIIIa: 'Kytkentä on vahva, mutta päät eroavat ja elektroni suosii A:ta ({s} %).',
    vNear: 'Ollaan lähellä luokkien II ja III rajaa, jossa paikallisuudesta tai delokalisaatiosta kiistellään.', vBand: 'Pystysuora viritysenergia minimissä on {c} cm⁻¹, {w}.', wL: 'yhtä suuri kuin λ', wH: 'yhtä suuri kuin 2H_ab', wM: 'jonka λ, H_ab ja ΔE yhdessä määräävät', vCut: 'Laskettu vyö katkeaa kohdassa 2H_ab = {c} cm⁻¹.',
    vAria: 'Sekavalenssisen kompleksin pinnat ja intervalenssivyö, {c}', lV: 'Pystynuoli: optinen viritys', lE: 'Ympyrät: metallikeskukset, tumma osa = ylimääräinen elektroni',
  },
});
const UP = '#7a6a9e';
const val = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** "H_ab" and "k_max" with a real subscript on the canvas and in HTML */
const cvs = (s: string) => s.replace(/_(ab|max)/g, '_{$1}');
const htm = (s: string) => esc(s).replace(/_(ab|max)/g, '<sub>$1</sub>');
interface Box { x0: number; x1: number; y0: number; y1: number }
type Ctx = CanvasRenderingContext2D;

/** two plots side by side, or one above the other on narrow stages */
function boxes(W: number, H: number, narrow: boolean): [Box, Box] {
  const top = narrow ? 108 : 122, bottom = H - (narrow ? 186 : 56);
  if (!narrow && W > 700) return [{ x0: 62, x1: W * 0.55, y0: top, y1: bottom }, { x0: W * 0.55 + 74, x1: W - 22, y0: top, y1: bottom }];
  const h = bottom - top - 62;
  return [{ x0: 58, x1: W - 16, y0: top, y1: top + h * 0.56 }, { x0: 58, x1: W - 16, y0: top + h * 0.56 + 60, y1: bottom }];
}
function frame(ctx: Ctx, b: Box, xs: number[], ys: number[], X: (v: number) => number, Y: (v: number) => number, xl: string, yl: string, dx: number, dy: number) {
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const v of xs) { ctx.moveTo(X(v), b.y0); ctx.lineTo(X(v), b.y1); }
  for (const v of ys) { ctx.moveTo(b.x0, Y(v)); ctx.lineTo(b.x1, Y(v)); }
  ctx.stroke();
  ctx.strokeStyle = MUTED;
  ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  for (const v of xs) richFill(ctx, num(v, dx), X(v), b.y1 + 12, 11.5, { align: 'center', color: MUTED });
  for (const v of ys) richFill(ctx, num(v, dy), b.x0 - 6, Y(v), 11.5, { align: 'right', color: MUTED });
  richFill(ctx, xl, (b.x0 + b.x1) / 2, b.y1 + 29, 12, { align: 'center', color: INK });
  ctx.save();
  ctx.translate(b.x0 - 43, (b.y0 + b.y1) / 2);
  ctx.rotate(-Math.PI / 2);
  richFill(ctx, yl, 0, 0, 12, { align: 'center', color: INK });
  ctx.restore();
}
function clip(ctx: Ctx, b: Box, f: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  ctx.clip();
  f();
  ctx.restore();
}
function curve(ctx: Ctx, f: (x: number) => number, lo: number, hi: number, X: (v: number) => number, Y: (v: number) => number, color: string, w: number, dash: number[] = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= 300; i++) { const x = lo + ((hi - lo) * i) / 300; if (i) ctx.lineTo(X(x), Y(f(x))); else ctx.moveTo(X(x), Y(f(x))); }
  ctx.stroke();
  ctx.setLineDash([]);
}
const dot = (ctx: Ctx, x: number, y: number, r = 5.5, c = RED) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
function base(host: HTMLElement, side: HTMLElement, draw: (ctx: Ctx, W: number, H: number, narrow: boolean) => void) {
  const { cv, ctx, begin } = plotCanvas(host);
  const redraw = () => { const { W, H, narrow } = begin(); draw(ctx, W, H, narrow); };
  const ro = new ResizeObserver(redraw);
  ro.observe(host);
  return { cv, redraw, destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; } };
}
const [Q0, Q1] = [-0.55, 1.55];

/* ================================= Marcus ================================= */

export function marcusView(host: HTMLElement, side: HTMLElement): VizInstance {
  let v = { lam: 1, dG: -0.5, H: 20, T: 298 };
  const constrain = (p: ParamValues): ParamValues => ({ lam: clamp(val(p.lam, 1), 0.3, 2), dG: clamp(val(p.dG, -0.5), -2.5, 0.5), H: clamp(Math.round(val(p.H, 20)), 1, 200), T: clamp(val(p.T, 298), 200, 400) });
  const params = (): ParamSpec[] => [
    { id: 'lam', label: T('lam'), type: 'range', min: 0.3, max: 2, step: 0.05 },
    { id: 'dG', label: T('dG'), type: 'range', min: -2.5, max: 0.5, step: 0.05 },
    { id: 'H', label: T('H').replace('_ab', 'ab'), type: 'int', min: 1, max: 200, step: 1 },
    { id: 'T', label: T('T'), type: 'int', min: 200, max: 400, step: 1 },
  ];
  const sh = base(host, side, (ctx, W, H, narrow) => {
    const [a, b] = boxes(W, H, narrow);
    const { lam: l, dG } = v;
    const h = v.H / 1000;
    const qx = crossing(l, dG), gx = g1(l, qx);
    // left: surfaces; the window always holds both minima and the crossing
    const lo = Math.min(0, dG) - 0.12 * l - 0.05;
    const hi = Math.max(1.35 * l, gx + 0.35 * l, dG + 0.6 * l);
    const q0 = Math.min(Q0, qx - 0.25);
    const X = (q: number) => a.x0 + ((q - q0) / (Q1 - q0)) * (a.x1 - a.x0);
    const Y = (g: number) => a.y1 - ((g - lo) / (hi - lo)) * (a.y1 - a.y0);
    frame(ctx, a, [0, 0.5, 1], tickValues(lo, hi, 6), X, Y, T('q'), T('G'), 1, 1);
    clip(ctx, a, () => {
      curve(ctx, (q) => g1(l, q), q0, Q1, X, Y, '#8a96a3', 1.6, [6, 5]);
      curve(ctx, (q) => g2(l, dG, q), q0, Q1, X, Y, '#8a96a3', 1.6, [6, 5]);
      curve(ctx, (q) => adiabatic(l, dG, h, q)[1], q0, Q1, X, Y, UP, 2);
      curve(ctx, (q) => adiabatic(l, dG, h, q)[0], q0, Q1, X, Y, ACCENT, 3);
      dot(ctx, X(qx), Y(gx));
    });
    // λ: vertical distance of the reactant curve between q = 0 and q = 1
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(X(1), Y(0)); ctx.lineTo(X(1), Y(l)); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(0));
    ctx.stroke();
    ctx.setLineDash([]);
    richFill(ctx, 'λ', X(1) + 8, Y(l * 0.62), 14, { bold: true, color: INK, halo: true });
    richFill(ctx, T('R'), X(0), Y(0) + 15, 12.5, { align: 'center', bold: true, color: INK, halo: true });
    richFill(ctx, T('P'), X(1), Y(dG) + 15, 12.5, { align: 'center', bold: true, color: INK, halo: true });
    richFill(ctx, `ΔG‡ = ${num(gx, 2)} eV`, clamp(X(qx), a.x0 + 58, a.x1 - 58), Math.max(a.y0 + 12, Y(gx) - 20), 12.5, { align: 'center', bold: true, color: RED, halo: true });
    // right: rate against driving force
    const D: [number, number] = [-0.5, 2.5];
    const m = -12;
    const X2 = (d: number) => b.x0 + ((d - D[0]) / (D[1] - D[0])) * (b.x1 - b.x0);
    const Y2 = (k: number) => b.y1 - ((k - m) / (0.8 - m)) * (b.y1 - b.y0);
    if (l < D[1]) { ctx.fillStyle = '#f3ebe2'; ctx.fillRect(X2(l), b.y0, b.x1 - X2(l), b.y1 - b.y0); }
    frame(ctx, b, [-0.5, 0, 0.5, 1, 1.5, 2, 2.5], [-12, -9, -6, -3, 0], X2, Y2, T('drive'), cvs(T('lgk')), 1, 0);
    clip(ctx, b, () => { curve(ctx, (d) => lgRel(l, -d, v.T), ...D, X2, Y2, ACCENT, 2.6); dot(ctx, X2(-dG), Math.min(b.y1 - 5, Y2(lgRel(l, dG, v.T)))); });
    if (X2(l) - b.x0 > 60) richFill(ctx, T('normal'), (b.x0 + X2(l)) / 2, b.y0 - 11, 12, { align: 'center', color: INK });
    if (b.x1 - X2(l) > 44) richFill(ctx, T('inverted'), (b.x1 + X2(l)) / 2, b.y0 - 11, 12, { align: 'center', color: '#7a4a12' });
  });
  const sci = (x: number) => { const e = Math.floor(Math.log10(x)); return e >= -2 && e <= 2 ? x.toPrecision(2) : `${(x / 10 ** e).toFixed(1)}×10<sup>${num(e)}</sup>`; };
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      sh.redraw();
      const b = barrier(v.lam, v.dG);
      const ok = v.H / 1000 <= KB * v.T;
      side.innerHTML = `<table class="ktab"><tbody>
        <tr class="cur"><td>${esc(T('rB'))}</td><td>${num(b, 3)} eV = ${num(b * EV_KJ, 1)} kJ/mol</td></tr>
        <tr><td>${esc(T('rX'))}</td><td>${num(crossing(v.lam, v.dG), 2)}</td></tr>
        <tr><td>${htm(T('rR'))}</td><td>${sci(10 ** lgRel(v.lam, v.dG, v.T))}</td></tr>
        <tr><td>${htm(T('rS'))}</td><td>${2 * v.H} meV</td></tr>
        <tr><td>${esc(T('rK'))}</td><td>${ok ? `${sci(rateNA(v.lam, v.dG, v.H / 1000, v.T))} s<sup>−1</sup>` : esc(T('out'))}</td></tr>
      </tbody></table>`;
      sh.cv.setAttribute('aria-label', T('mAria', { b: num(b, 2) }));
    },
    conclusion: () => {
      const b = barrier(v.lam, v.dG);
      const r = region(v.lam, v.dG);
      return [T('mMain', { l: v.lam.toFixed(2), g: num(v.dG, 2), b: num(b, 2), kj: num(b * EV_KJ, 0) }), T(v.dG > 0 ? 'mU' : r === 'normal' ? 'mN' : r === 'inverted' ? 'mI' : 'mA'), T('mH', { h: 2 * v.H })].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${T('lD')}</div><div>${T('lA')}</div><div>${T('lP')}</div>`,
    canvas: () => sh.cv,
    debug: () => ({ ...v, barrier: barrier(v.lam, v.dG), region: region(v.lam, v.dG), lgRel: lgRel(v.lam, v.dG, v.T), q: crossing(v.lam, v.dG) }),
    destroy: sh.destroy,
  };
}

/* ================================= mixed valence ================================= */

export function mixedValenceView(host: HTMLElement, side: HTMLElement): VizInstance {
  let v = { lam: 0.8, ratio: 0.4, e: 0, T: 298 };
  const constrain = (p: ParamValues): ParamValues => ({ lam: clamp(val(p.lam, 0.8), 0.3, 2), ratio: clamp(val(p.ratio, 0.4), 0, 1.6), e: clamp(val(p.e, 0), 0, 0.6), T: clamp(val(p.T, 298), 100, 400) });
  const params = (): ParamSpec[] => [
    { id: 'ratio', label: T('ratio').replace('_ab', 'ab'), type: 'range', min: 0, max: 1.6, step: 0.05 },
    { id: 'lam', label: T('lam'), type: 'range', min: 0.3, max: 2, step: 0.05 },
    { id: 'e', label: T('e'), type: 'range', min: 0, max: 0.6, step: 0.05 },
    { id: 'T', label: T('T'), type: 'int', min: 100, max: 400, step: 1 },
  ];
  const st = () => mvState(v.lam, v.ratio, v.e);
  const cls = () => T(({ I: 'cI', II: 'cII', III: 'cIII' } as const)[st().cls]);
  const sh = base(host, side, (ctx, W, H, narrow) => {
    const [a, b] = boxes(W, H, narrow);
    const { lam: l, e } = v;
    const h = (v.ratio * l) / 2;
    const s = st();
    const m = s.min[0];
    const lo = m.E - 0.14 * l, hi = Math.max(1.4 * l, m.E + m.gap + 0.25 * l);
    const X = (q: number) => a.x0 + ((q - Q0) / (Q1 - Q0)) * (a.x1 - a.x0);
    const Y = (g: number) => a.y1 - ((g - lo) / (hi - lo)) * (a.y1 - a.y0);
    frame(ctx, a, [0, 0.5, 1], tickValues(lo, hi, 6), X, Y, T('q'), T('G'), 1, 1);
    clip(ctx, a, () => {
      curve(ctx, (q) => g1(l, q), Q0, Q1, X, Y, '#8a96a3', 1.4, [6, 5]);
      curve(ctx, (q) => g2(l, e, q), Q0, Q1, X, Y, '#8a96a3', 1.4, [6, 5]);
      curve(ctx, (q) => adiabatic(l, e, h, q)[1], Q0, Q1, X, Y, UP, 2.2);
      curve(ctx, (q) => adiabatic(l, e, h, q)[0], Q0, Q1, X, Y, ACCENT, 3);
      for (const x of s.min) dot(ctx, X(x.q), Y(x.E), 5, ACCENT);
      if (h > 1e-9) {
        const [x, y0, y1] = [X(m.q), Y(m.E) - 7, Y(m.E + m.gap)];
        ctx.strokeStyle = RED;
        ctx.fillStyle = RED;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1 + 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y1); ctx.lineTo(x - 5, y1 + 10); ctx.lineTo(x + 5, y1 + 10);
        ctx.fill();
        richFill(ctx, `${num(m.gap, 2)} eV`, x + 9, (y0 + y1) / 2, 12.5, { bold: true, color: RED, halo: true });
      }
    });
    // the two centres with their share of the extra electron, above the plot
    const cy = a.y0 - (narrow ? 15 : 22), r = narrow ? 10 : 14, cx = (a.x0 + a.x1) / 2;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 60 + r, cy);
    ctx.lineTo(cx + 60 - r, cy);
    ctx.stroke();
    ([[cx - 60, m.share, 'A', -1], [cx + 60, 1 - m.share, 'B', 1]] as const).forEach(([x, f, n, d]) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = ACCENT;
      ctx.fillRect(x - r, cy + r - 2 * r * f, 2 * r, 2 * r * f);
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      richFill(ctx, `${n}  ${(100 * f).toFixed(0)}%`, x + d * (r + 7), cy, 12.5, { align: d < 0 ? 'right' : 'left', bold: true, color: INK });
    });
    // intervalence band
    const eMax = 24000 / CM;
    const n = 120;
    const sp = mvSpectrum(l, v.ratio, e, v.T, eMax, n);
    const X2 = (k: number) => b.x0 + (k / 24) * (b.x1 - b.x0);
    const Y2 = (y: number) => b.y1 - (y / 1.1) * (b.y1 - b.y0);
    frame(ctx, b, narrow ? [0, 8, 16, 24] : [0, 4, 8, 12, 16, 20, 24], [0, 0.5, 1], X2, Y2, T('ex'), T('abs'), 0, 1);
    clip(ctx, b, () => {
      ctx.beginPath();
      ctx.moveTo(X2(0), Y2(0));
      sp.forEach((y, i) => { ctx.lineTo(X2((24 * i) / n), Y2(y)); ctx.lineTo(X2((24 * (i + 1)) / n), Y2(y)); });
      ctx.lineTo(X2(24), Y2(0));
      ctx.fillStyle = 'rgba(21,94,122,0.18)';
      ctx.fill();
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (h > 1e-9) {
        ctx.strokeStyle = RED;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(X2((m.gap * CM) / 1000), b.y0);
        ctx.lineTo(X2((m.gap * CM) / 1000), b.y1);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    richFill(ctx, T('band'), b.x1 - 8, b.y0 + 14, 12, { align: 'right', color: INK, halo: true });
  });
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      sh.redraw();
      const s = st();
      const m = s.min[0];
      side.innerHTML = `<table class="ktab"><tbody>
        <tr class="cur"><td>${esc(T('cls'))}</td><td>${esc(cls())}</td></tr>
        <tr><td>H<sub>ab</sub></td><td>${num((v.ratio * v.lam) / 2, 3)} eV = ${num(((v.ratio * v.lam) / 2) * CM, 0)} cm⁻¹</td></tr>
        <tr><td>${esc(T('nmin'))}</td><td>${esc(T(s.min.length > 1 ? 'two' : 'one'))}</td></tr>
        <tr><td>${esc(T('sh'))}</td><td>${(100 * m.share).toFixed(0)}% / ${(100 - 100 * m.share).toFixed(0)}%</td></tr>
        <tr><td>${esc(T('bar'))}</td><td>${num(s.barrier * EV_KJ, 1)} kJ/mol</td></tr>
        <tr><td>${esc(T('gap'))}</td><td>${num(m.gap * CM, 0)} cm⁻¹</td></tr>
      </tbody></table>`;
      sh.cv.setAttribute('aria-label', T('vAria', { c: cls() }));
    },
    conclusion: () => {
      const s = st();
      const m = s.min[0];
      const sh2 = (100 * m.share).toFixed(0);
      const out = [`${cls()}:`];
      out.push(s.cls === 'I' ? T('vI') : v.e > 0 && s.min.length === 1 ? T(s.cls === 'III' ? 'vIIIa' : 'vIIa', { s: sh2 }) : s.cls === 'II' ? T('vII', { s: sh2, b: num(s.barrier * EV_KJ, 1) }) : T('vIII'));
      if (s.cls !== 'I') out.push(T('vBand', { c: num(m.gap * CM, 0), w: T(v.e > 0 ? 'wM' : s.cls === 'II' ? 'wL' : 'wH') }));
      if (s.cls === 'II' && v.e === 0) out.push(T('vCut', { c: num(v.ratio * v.lam * CM, 0) }));
      if (v.e === 0 && v.ratio > 0.74 && v.ratio < 1.11) out.push(T('vNear'));
      return out.join(' ').replace(/_ab/g, 'ab');
    },
    hint: () => '',
    legend: () => `<div>${T('lD')}</div><div>${T('lA')}</div><div>${T('lV')}</div><div>${T('lE')}</div>`,
    canvas: () => sh.cv,
    debug: () => { const s = st(); return { ...v, cls: s.cls, minima: s.min.length, share: s.min[0].share, barrier: s.barrier, gapCm: s.min[0].gap * CM }; },
    destroy: sh.destroy,
  };
}
