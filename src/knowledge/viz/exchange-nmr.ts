// "nmr-spectrum", mode "exchange": line shapes under chemical exchange (calculation: ../exchange.ts).
//   view "two": two sites (barrier, temperature, field, shift difference, populations);
//   view "ring": metal migration round an η¹-C₅H₅ ring, 1,2- or 1,3-shifts;
//   view "coup": two sites coupled to a metal nucleus, intramolecular or dissociative exchange.
// Drawn: spectra at several temperatures, the selected one below them, and k(T) with the coalescence line.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { barrier, coupledSites, eyring, isExchange, kCoal, leaving, lineShape, maxima, meanHz, regime, ringSites, tempFor, twoSite, W0, type ExchangeData, type ExSystem } from '../exchange.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, LINE, MUTED, plotCanvas, RED, richFill } from './plot2d.ts';

const T = dict({
  zh: {
    view: '视图', two: '两位点交换', ring: 'η¹-C₅H₅ 环上的迁移', coup: '偶合是否保留', temp: '温度 T（K）', dG: 'ΔG‡（kJ/mol）', field: '磁场（¹H 频率，MHz）', dd: 'Δδ（ppm）', pA: 'A 的布居', go: '到合并温度',
    mech: '迁移方式', m12: '1,2-迁移', m13: '1,3-迁移', way: '交换方式', intra: '分子内', diss: '解离再结合', axis: '化学位移 δ / ppm', axisRel: '相对两峰中点的位移 / ppm', kAxis: 'lg(k / s⁻¹)', tAxis: 'T / K', kc: '合并所需的 k', kcR: 'π(δ_B−δ_A)/√2（量级）',
    leg1: '红色：所选温度', leg2: '灰色竖线：没有交换时的峰位', rk: '速率常数 k', rdv: 'Δν', rkc: '合并时的 k', rTc: '合并温度 T꜀', rG: '由 T꜀ 求得的 ΔG‡', rn: '谱图中的峰数', rw: '无交换的线宽', rkB: 'H_B 换位置的速率', rkC: 'H_C 换位置的速率', unit: 's⁻¹',
    c0: '{T} K（{C} °C）时 k = {k} s⁻¹。', rDv: 'H_A 与 H_B、H_C 的平均位置相差 {dv} Hz，要等 k 达到约 {kc} s⁻¹ 才能合并。',
    c1: '{T} K（{C} °C）时 k = {k} s⁻¹，合并需要 {kc} s⁻¹。', slow: '交换很慢，两个峰分开，只略有变宽。', below: '交换还不够快，两个峰明显变宽并开始靠拢。', at: '正处在合并附近：两峰之间的凹陷刚好消失。', above: '已经合并成一个峰，但还比较宽。', fast: '交换很快，只看到位于加权平均处的尖峰。',
    c2: 'T꜀ = {Tc} K（{C} °C）。', cun: '两个位置的布居不相等，k꜀ = πΔν/√2 只是近似；布居少的 B 峰更早变宽。', c3: '磁场越强，以 Hz 计的 Δν 越大，T꜀ 越高。',
    r12: '1,2-迁移：每次迁移 H_B 一定换位置，H_C 只有一半机会，所以 H_B 先变宽。这与实验一致。', r13: '1,3-迁移：每次迁移 H_C 一定换位置，H_B 只有一半机会，所以 H_C 先变宽。这与实验不符。', rn1: '谱图中有 {n} 个峰。', rFast: '五个 H 已经平均成一个峰。',
    j1: '交换时 P 始终连在同一个金属原子上，偶合保留：快交换得到双峰，间隔是两个 J 的平均值（{J} Hz）。', j2: 'P 离开后会与别的金属原子结合，金属核的自旋可能不同，偶合被平均掉：快交换得到单峰。', jn: '现在谱图中有 {n} 个峰。', aria: '{v}，{T} K 时的谱图，有 {n} 个峰',
  },
  en: {
    view: 'View', two: 'Two-site exchange', ring: 'Migration round an η¹-C₅H₅ ring', coup: 'Is the coupling kept?', temp: 'Temperature T (K)', dG: 'ΔG‡ (kJ/mol)', field: 'Field (¹H frequency, MHz)', dd: 'Δδ (ppm)', pA: 'Population of A', go: 'Go to coalescence',
    mech: 'Kind of shift', m12: '1,2-shift', m13: '1,3-shift', way: 'Kind of exchange', intra: 'intramolecular', diss: 'dissociation and return', axis: 'Chemical shift δ / ppm', axisRel: 'Shift from the midpoint / ppm', kAxis: 'lg(k / s⁻¹)', tAxis: 'T / K', kc: 'k at coalescence', kcR: 'π(δ_B−δ_A)/√2 (order of magnitude)',
    leg1: 'Red: selected temperature', leg2: 'Grey lines: positions without exchange', rk: 'Rate constant k', rdv: 'Δν', rkc: 'k at coalescence', rTc: 'Coalescence temperature T꜀', rG: 'ΔG‡ from T꜀', rn: 'Peaks in the spectrum', rw: 'Width without exchange', rkB: 'Rate at which H_B changes place', rkC: 'Rate at which H_C changes place', unit: 's⁻¹',
    c0: 'At {T} K ({C} °C) k = {k} s⁻¹.', rDv: 'H_A lies {dv} Hz from the mean of H_B and H_C; they merge only when k reaches about {kc} s⁻¹.',
    c1: 'At {T} K ({C} °C) k = {k} s⁻¹; coalescence needs {kc} s⁻¹.', slow: 'Exchange is slow: two separate peaks, only slightly broadened.', below: 'Exchange is not yet fast enough: the two peaks are clearly broadened and begin to approach each other.', at: 'This is close to coalescence: the dip between the peaks has just disappeared.', above: 'The peaks have merged into one that is still broad.', fast: 'Exchange is fast: one sharp peak at the weighted average.',
    c2: 'T꜀ = {Tc} K ({C} °C).', cun: 'The populations are not equal, so k꜀ = πΔν/√2 is only approximate; the less populated site B broadens first.', c3: 'A stronger field makes Δν in Hz larger and T꜀ higher.',
    r12: '1,2-shift: every step moves H_B to another kind of position but H_C only half of the time, so H_B broadens first. This agrees with experiment.', r13: '1,3-shift: every step moves H_C but H_B only half of the time, so H_C broadens first. This disagrees with experiment.', rn1: 'The spectrum shows {n} peak(s).', rFast: 'The five H atoms have averaged to one peak.',
    j1: 'P stays on the same metal atom during the exchange and keeps its coupling: fast exchange gives a doublet with the mean of the two J values ({J} Hz).', j2: 'After leaving, P binds to another metal atom whose nuclear spin may differ, so the coupling is averaged out: fast exchange gives a singlet.', jn: 'The spectrum now shows {n} peak(s).', aria: '{v}, spectrum at {T} K with {n} peak(s)',
  },
  ja: {
    view: '表示', two: '2 サイト交換', ring: 'η¹-C₅H₅ 環上の移動', coup: 'カップリングは残るか', temp: '温度 T（K）', dG: 'ΔG‡（kJ/mol）', field: '磁場（¹H 周波数、MHz）', dd: 'Δδ（ppm）', pA: 'A の占有率', go: '融合温度へ',
    mech: '移動の種類', m12: '1,2-移動', m13: '1,3-移動', way: '交換の種類', intra: '分子内', diss: '解離と再結合', axis: '化学シフト δ / ppm', axisRel: '中点からのシフト / ppm', kAxis: 'lg(k / s⁻¹)', tAxis: 'T / K', kc: '融合に必要な k', kcR: 'π(δ_B−δ_A)/√2（目安）',
    leg1: '赤：選んだ温度', leg2: '灰色の線：交換がないときの位置', rk: '速度定数 k', rdv: 'Δν', rkc: '融合時の k', rTc: '融合温度 T꜀', rG: 'T꜀ から求めた ΔG‡', rn: 'スペクトルのピーク数', rw: '交換がないときの線幅', rkB: 'H_B が位置を変える速度', rkC: 'H_C が位置を変える速度', unit: 's⁻¹',
    c0: '{T} K（{C} °C）で k = {k} s⁻¹。', rDv: 'H_A は H_B と H_C の平均位置から {dv} Hz 離れており、k が約 {kc} s⁻¹ になって初めて融合する。',
    c1: '{T} K（{C} °C）で k = {k} s⁻¹。融合には {kc} s⁻¹ が必要。', slow: '交換は遅く、2 本のピークは分かれていて、わずかに広がるだけ。', below: '交換はまだ十分速くなく、2 本のピークははっきり広がって近づき始める。', at: '融合の付近：2 本のピークの間のくぼみがちょうど消える。', above: '1 本に融合したが、まだ幅が広い。', fast: '交換は速く、加重平均の位置に鋭いピークが 1 本見える。',
    c2: 'T꜀ = {Tc} K（{C} °C）。', cun: '占有率が等しくないので、k꜀ = πΔν/√2 は近似にすぎない。占有率の小さい B が先に広がる。', c3: '磁場が強いほど Hz 単位の Δν が大きくなり、T꜀ が高くなる。',
    r12: '1,2-移動：1 回の移動で H_B は必ず位置を変え、H_C は半分の確率で変えるので、H_B が先に広がる。実験と一致する。', r13: '1,3-移動：1 回の移動で H_C は必ず位置を変え、H_B は半分の確率で変えるので、H_C が先に広がる。実験と合わない。', rn1: 'スペクトルのピークは {n} 本。', rFast: '5 個の H は平均されて 1 本になった。',
    j1: '交換中も P は同じ金属原子に結合したままで、カップリングが残る。速い交換では 2 つの J の平均（{J} Hz）をもつ二重線になる。', j2: 'P は離れたあと、核スピンが異なるかもしれない別の金属原子に結合するので、カップリングが平均化される。速い交換では一重線になる。', jn: '現在のピークは {n} 本。', aria: '{v}、{T} K のスペクトル、ピーク {n} 本',
  },
  fi: {
    view: 'Näkymä', two: 'Kahden paikan vaihto', ring: 'Siirtyminen η¹-C₅H₅-renkaalla', coup: 'Säilyykö kytkentä?', temp: 'Lämpötila T (K)', dG: 'ΔG‡ (kJ/mol)', field: 'Kenttä (¹H-taajuus, MHz)', dd: 'Δδ (ppm)', pA: 'A:n osuus', go: 'Yhtymislämpötilaan',
    mech: 'Siirtymän laji', m12: '1,2-siirtymä', m13: '1,3-siirtymä', way: 'Vaihdon laji', intra: 'molekyylinsisäinen', diss: 'irtoaminen ja paluu', axis: 'Kemiallinen siirtymä δ / ppm', axisRel: 'Siirtymä keskikohdasta / ppm', kAxis: 'lg(k / s⁻¹)', tAxis: 'T / K', kc: 'k yhtymiskohdassa', kcR: 'π(δ_B−δ_A)/√2 (suuruusluokka)',
    leg1: 'Punainen: valittu lämpötila', leg2: 'Harmaat viivat: paikat ilman vaihtoa', rk: 'Nopeusvakio k', rdv: 'Δν', rkc: 'k yhtymiskohdassa', rTc: 'Yhtymislämpötila T꜀', rG: 'ΔG‡ T꜀:stä laskettuna', rn: 'Piikkejä spektrissä', rw: 'Leveys ilman vaihtoa', rkB: 'H_B:n paikanvaihdon nopeus', rkC: 'H_C:n paikanvaihdon nopeus', unit: 's⁻¹',
    c0: 'Lämpötilassa {T} K ({C} °C) k = {k} s⁻¹.', rDv: 'H_A on {dv} Hz:n päässä H_B:n ja H_C:n keskiarvosta; ne yhtyvät vasta, kun k on noin {kc} s⁻¹.',
    c1: 'Lämpötilassa {T} K ({C} °C) k = {k} s⁻¹; yhtymiseen tarvitaan {kc} s⁻¹.', slow: 'Vaihto on hidasta: kaksi erillistä piikkiä, vain hieman leventyneitä.', below: 'Vaihto ei ole vielä tarpeeksi nopeaa: piikit ovat selvästi leventyneet ja alkavat lähestyä toisiaan.', at: 'Ollaan lähellä yhtymiskohtaa: piikkien välinen notko on juuri kadonnut.', above: 'Piikit ovat yhtyneet yhdeksi, joka on vielä leveä.', fast: 'Vaihto on nopeaa: yksi terävä piikki painotetun keskiarvon kohdalla.',
    c2: 'T꜀ = {Tc} K ({C} °C).', cun: 'Osuudet eivät ole yhtä suuret, joten k꜀ = πΔν/√2 on vain likiarvo; pienempi piikki B levenee ensin.', c3: 'Voimakkaampi kenttä suurentaa hertseinä mitattua Δν:tä ja nostaa T꜀:tä.',
    r12: '1,2-siirtymä: jokaisessa askeleessa H_B vaihtaa paikkaa varmasti mutta H_C vain puolessa tapauksista, joten H_B levenee ensin. Tämä vastaa koetta.', r13: '1,3-siirtymä: jokaisessa askeleessa H_C vaihtaa paikkaa varmasti mutta H_B vain puolessa tapauksista, joten H_C levenee ensin. Tämä ei vastaa koetta.', rn1: 'Spektrissä on {n} piikki(ä).', rFast: 'Viisi H-atomia on keskiarvoistunut yhdeksi piikiksi.',
    j1: 'P pysyy vaihdon aikana samassa metalliatomissa ja kytkentä säilyy: nopea vaihto antaa dubletin, jonka jako on J-arvojen keskiarvo ({J} Hz).', j2: 'Irrottuaan P sitoutuu toiseen metalliatomiin, jonka ydinspin voi olla eri, joten kytkentä keskiarvoistuu pois: nopea vaihto antaa singletin.', jn: 'Spektrissä on nyt {n} piikki(ä).', aria: '{v}, spektri lämpötilassa {T} K, {n} piikki(ä)',
  },
});
/** "H_B" and "T꜀" in canvas markup */
const mk = (s: string) => s.replace(/(H|δ)_([ABC])/g, '$1_{$2}').replace(/([Tk])꜀/g, '$1_{c}');
const plainText = (s: string) => s.replace(/(H|δ)_([ABC])/g, '$1($2)').replace(/([Tk])꜀/g, '$1c');
const htmlText = (s: string) => esc(s).replace(/(H|δ)_([ABC])/g, '$1<sub>$2</sub>').replace(/([Tk])꜀/g, '$1<sub>c</sub>');

const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const sig = (x: number) => (x >= 1e5 || x < 0.01 ? x.toExponential(1).replace(/e([+-])(\d+)/, (_, s, n: string) => ` × 10${(s === '-' ? '⁻' : '') + n.replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`) : x >= 100 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toFixed(2));
const deg = (t: number) => (t - 273.15).toFixed(0).replace('-', '−');
/** ³¹P resonates at 0.405 times the ¹H frequency */
const P31 = 0.405;

export function mountExchange(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as ExchangeData;
  if (!isExchange(data)) throw new Error('nmr-spectrum: exchange data');
  const { cv, ctx, begin } = plotCanvas(host);
  cv.className = 'lowleg';

  type View = 'two' | 'ring' | 'coup';
  const constrain = (p: ParamValues): ParamValues => ({
    view: p.view === 'ring' || p.view === 'coup' ? p.view : 'two',
    T2: Math.round(clamp(p.T2, 150, 400, 298)), G2: clamp(p.G2, 30, 90, 60), F2: Math.round(clamp(p.F2, 60, 800, 400)), dd: clamp(p.dd, 0.1, 2, 0.5), pA: clamp(p.pA, 0.5, 0.95, 0.5),
    Tr: Math.round(clamp(p.Tr, 150, 400, 209)), Gr: clamp(p.Gr, 30, 90, 45), Fr: Math.round(clamp(p.Fr, 60, 800, 60)), mech: p.mech === '13' ? '13' : '12',
    Tc: Math.round(clamp(p.Tc, 150, 400, 250)), Gc: clamp(p.Gc, 30, 90, 55), Fc: Math.round(clamp(p.Fc, 60, 800, 400)), way: p.way === 'diss' ? 'diss' : 'intra',
  });
  const suffix = (v: View) => (v === 'two' ? '2' : v === 'ring' ? 'r' : 'c');
  let v = constrain(item.defaults ?? {});

  /** numbers for a set of values */
  const state = (p: ParamValues) => {
    const view = p.view as View;
    const s = suffix(view);
    const [temp, dG, mhz] = [p[`T${s}`], p[`G${s}`], p[`F${s}`]] as number[];
    const f = view === 'coup' ? mhz * P31 : mhz;
    const r = data.ring;
    const dv = view === 'two' ? (p.dd as number) * f : view === 'ring' ? ((2 * r.B + 2 * r.C) / 4 - r.A) * f : data.coupled.dd * f;
    const system = (k: number): ExSystem =>
      view === 'two' ? twoSite(dv, p.pA as number, k)
        : view === 'ring' ? ringSites({ A: r.A * f, B: r.B * f, C: r.C * f }, p.mech === '13' ? 2 : 1, k)
          : coupledSites(dv, data.coupled.JA, data.coupled.JB, p.way === 'diss', k);
    const pad = view === 'two' ? 0.7 * (p.dd as number) + 12 / f : 0.35 * data.coupled.dd + (2 * data.coupled.JA) / f;
    const [lo, hi] = view === 'ring' ? [2.8, 7] : [-dv / 2 / f - pad, dv / 2 / f + pad];
    const kc = kCoal(dv);
    return { view, temp, dG, mhz, f, dv, system, lo, hi, kc, Tc: tempFor(kc, dG), k: eyring(temp, dG) };
  };
  let st = state(v);
  let peaks = 0;

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const view = c.view as View;
    const s = suffix(view);
    const out: ParamSpec[] = [
      { id: 'view', label: T('view'), type: 'select', options: (['two', 'ring', 'coup'] as const).map((x) => ({ value: x, label: T(x) })) },
      { id: `T${s}`, label: T('temp'), type: 'int', min: 150, max: 400, step: 1 },
      { id: `G${s}`, label: T('dG'), type: 'range', min: 30, max: 90, step: 0.5 },
      { id: `F${s}`, label: T('field'), type: 'int', min: 60, max: 800, step: 1 },
    ];
    if (view === 'two') out.push({ id: 'dd', label: T('dd'), type: 'range', min: 0.1, max: 2, step: 0.05 }, { id: 'pA', label: T('pA'), type: 'range', min: 0.5, max: 0.95, step: 0.05 });
    if (view === 'ring') out.push({ id: 'mech', label: T('mech'), type: 'select', options: [{ value: '12', label: T('m12') }, { value: '13', label: T('m13') }] });
    if (view === 'coup') out.push({ id: 'way', label: T('way'), type: 'select', options: [{ value: 'intra', label: T('intra') }, { value: 'diss', label: T('diss') }] });
    if (view !== 'ring') { const tc = state(c).Tc; out.push({ id: 'go', label: T('go'), type: 'action', disabled: tc < 150 || tc > 400 }); }
    return out;
  };

  /* ---------- drawing ---------- */
  const spectra = (x0: number, y0: number, x1: number, y1: number, few = false) => {
    const { lo, hi, f } = st;
    const X = (hz: number) => x0 + ((hi - hz / f) / (hi - lo)) * (x1 - x0);
    const mainH = Math.min((y1 - y0) * 0.36, 190);
    const base = y1 - 6;
    // lines without exchange
    ctx.strokeStyle = LINE; ctx.lineWidth = 1;
    const at = st.system(0).sites;
    for (const s of at) { ctx.beginPath(); ctx.moveTo(X(s.hz), y0 + 18); ctx.lineTo(X(s.hz), y1); ctx.stroke(); }
    if (st.view === 'coup') for (const id of ['A', 'B']) richFill(ctx, id, X(at.filter((s) => s.id === id).reduce((t, s) => t + s.hz / 2, 0)), y0 + 8, 12, { align: 'center', color: MUTED });
    else {
      const seen = new Set<string>();
      for (const s of at) if (!seen.has(s.id)) {
        seen.add(s.id);
        // B and C of the ring are close together: labels to the outside
        const shift = st.view === 'ring' && s.id !== 'A' ? (s.id === 'B' ? -9 : 9) : 0;
        richFill(ctx, st.view === 'ring' ? `H_{${s.id}}` : s.id, X(s.hz) + shift, y0 + 8, 12, { align: 'center', color: MUTED });
      }
    }
    const curve = (temp: number, b: number, h: number, color: string, w: number) => {
      const l = lineShape(st.system(eyring(temp, st.dG)), lo * f, hi * f);
      const top = Math.max(...l.y);
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath();
      l.hz.forEach((x, i) => (i ? ctx.lineTo(X(x), b - (l.y[i] / top) * h) : ctx.moveTo(X(x), b - (l.y[i] / top) * h)));
      ctx.stroke();
      richFill(ctx, `${temp} K`, x0 + 4, b - 9, 11, { color, bold: w > 1.5, halo: true });
      return l;
    };
    const all = st.view === 'ring' ? data.ring.temps : [-60, -25, 0, 30, 80].map((d) => Math.round(Math.min(600, Math.max(60, st.Tc + d))));
    const temps = few ? [all[0], all[Math.floor(all.length / 2)], all[all.length - 1]] : all;
    const rowTop = y0 + 22;
    const rowH = (base - mainH - 16 - rowTop) / temps.length;
    // coldest at the bottom, as in the textbooks
    temps.forEach((tt, i) => curve(tt, base - mainH - 16 - i * rowH, rowH * 0.82, MUTED, 1.2));
    const main = curve(st.temp, base, mainH, RED, 2.2);
    peaks = maxima(main).length;
    ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    const span = hi - lo;
    const step = [0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((q) => span / q <= 8) ?? 10;
    for (let q = Math.ceil(lo / step - 1e-9); q * step <= hi + 1e-9; q++) {
      const x = X(q * step * f);
      ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y1 + 5); ctx.stroke();
      richFill(ctx, (q * step).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0).replace('-', '−'), x, y1 + 15, 11, { align: 'center', color: MUTED });
    }
    richFill(ctx, T(st.view === 'ring' ? 'axis' : 'axisRel'), (x0 + x1) / 2, y1 + 32, 12, { align: 'center', color: MUTED });
  };
  const rates = (x0: number, y0: number, x1: number, y1: number) => {
    const [t0, t1, a, b] = [150, 400, -2, 10];
    const X = (t: number) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0);
    const Y = (lg: number) => y1 - ((lg - a) / (b - a)) * (y1 - y0);
    ctx.lineWidth = 1;
    for (let q = a; q <= b; q += y1 - y0 < 150 ? 4 : 2) { ctx.strokeStyle = GRID; ctx.beginPath(); ctx.moveTo(x0, Y(q)); ctx.lineTo(x1, Y(q)); ctx.stroke(); richFill(ctx, String(q).replace('-', '−'), x0 - 6, Y(q), 11, { align: 'right', color: MUTED }); }
    for (let q = t0; q <= t1; q += x1 - x0 < 220 ? 100 : 50) richFill(ctx, String(q), X(q), y1 + 14, 11, { align: 'center', color: MUTED });
    ctx.strokeStyle = LINE; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    richFill(ctx, T('kAxis'), x0 - 4, y0 - 12, 11, { color: MUTED });
    richFill(ctx, T('tAxis'), (x0 + x1) / 2, y1 + 30, 12, { align: 'center', color: MUTED });
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let t = t0; t <= t1; t += 5) { const y = Y(Math.log10(eyring(t, st.dG))); if (t === t0) ctx.moveTo(X(t), y); else ctx.lineTo(X(t), y); }
    ctx.stroke();
    const yc = Y(Math.log10(st.kc));
    ctx.setLineDash([5, 4]); ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke();
    if (st.view !== 'ring' && st.Tc >= t0 && st.Tc <= t1) {
      ctx.beginPath(); ctx.moveTo(X(st.Tc), yc); ctx.lineTo(X(st.Tc), y1); ctx.stroke();
      const right = X(st.Tc) > x1 - 80;
      richFill(ctx, `T_{c} = ${st.Tc.toFixed(0)} K`, X(st.Tc) + (right ? -6 : 6), y1 - 12, 11, { color: ACCENT, halo: true, align: right ? 'right' : 'left' });
    }
    ctx.setLineDash([]);
    // the label goes to the side where the curve is far from the line
    const left = st.Tc > (t0 + t1) / 2;
    richFill(ctx, mk(T(st.view === 'ring' ? 'kcR' : 'kc')), left ? x0 + 6 : x1 - 6, yc + (left ? -11 : 12), 11, { color: ACCENT, halo: true, align: left ? 'left' : 'right' });
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(X(st.temp), Y(Math.log10(st.k)), 5, 0, 2 * Math.PI); ctx.fill();
    ctx.restore();
  };
  const draw = () => {
    const { W, H, narrow } = begin();
    ctx.textBaseline = 'middle';
    if (narrow) {
      const split = 90 + (H - 90) * 0.48;
      spectra(12, 90, W - 12, split, true);
      rates(34, split + 62, W - 16, H - 104);
    } else {
      spectra(20, 72, W * 0.6, H - 50);
      rates(W * 0.6 + 60, Math.min(170, H * 0.35), W - 22, H - 90);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideHtml = () => {
    const rows: [string, string][] = [[T('rk'), `${sig(st.k)} ${T('unit')}`]];
    if (st.view === 'ring') {
      const s = st.system(st.k);
      rows.push([T('rkB'), `${sig(leaving(s, 'B'))} ${T('unit')}`], [T('rkC'), `${sig(leaving(s, 'C'))} ${T('unit')}`]);
    } else rows.push([T('rdv'), `${st.dv.toFixed(0)} Hz`], [T('rkc'), `${sig(st.kc)} ${T('unit')}`], [T('rTc'), `${st.Tc.toFixed(0)} K（${deg(st.Tc)} °C）`], [T('rG'), `${barrier(st.Tc, st.kc).toFixed(1)} kJ/mol`]);
    rows.push([T('rn'), String(peaks)], [T('rw'), `${W0} Hz`]);
    const src = st.view === 'ring' ? `${data.ring.name}：${data.ring.source}` : st.view === 'coup' ? `J_A = ${data.coupled.JA} Hz，J_B = ${data.coupled.JB} Hz，Δδ = ${data.coupled.dd} ppm；${data.coupled.note}` : '';
    side.innerHTML = `<table class="ktab"><tbody>${rows.map(([a, b]) => `<tr><th>${htmlText(a)}</th><td>${htmlText(b)}</td></tr>`).join('')}</tbody></table>${src ? `<p class="kfig">${esc(src).replace(/J_([AB])/g, 'J<sub>$1</sub>')}</p>` : ''}`;
  };

  return {
    params, constrain,
    set: async (p: ParamValues) => {
      v = constrain(p);
      st = state(v);
      draw();
      sideHtml();
      cv.setAttribute('aria-label', T('aria', { v: T(st.view), T: st.temp, n: peaks }));
    },
    action: (_id: string, p: ParamValues) => {
      const c = constrain(p);
      return { ...c, [`T${suffix(c.view as View)}`]: Math.round(state(c).Tc) };
    },
    conclusion: () => {
      const c1 = T('c1', { T: st.temp, C: deg(st.temp), k: sig(st.k), kc: sig(st.kc) });
      const tc = T('c2', { Tc: st.Tc.toFixed(0), C: deg(st.Tc) });
      let out: string[];
      if (st.view === 'two') out = [c1, T(regime(st.k, st.kc)), tc, (v.pA as number) > 0.5 ? T('cun') : '', T('c3')];
      else if (st.view === 'ring') out = [T('c0', { T: st.temp, C: deg(st.temp), k: sig(st.k) }), T('rDv', { dv: st.dv.toFixed(0), kc: sig(st.kc) }), T(v.mech === '13' ? 'r13' : 'r12'), peaks === 1 && st.k > 5 * st.kc ? T('rFast') : T('rn1', { n: peaks })];
      else out = [c1, T(v.way === 'diss' ? 'j2' : 'j1', { J: (data.coupled.JA + data.coupled.JB) / 2 }), T('jn', { n: peaks }), tc];
      return plainText(out.filter(Boolean).join(' '));
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${esc(T('leg1'))}</div><div>${esc(T('leg2'))}</div>`,
    canvas: () => cv,
    debug: () => ({ view: st.view, T: st.temp, k: st.k, dv: st.dv, kc: st.kc, Tc: st.Tc, dG: barrier(st.Tc, st.kc), peaks, mean: meanHz(st.system(st.k)) / st.f }),
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
