// "ir-spectrum", mode "carbonyl": the CO stretches of a metal carbonyl.
//   view "model": geometry and force constants are chosen; view "data": observed bands of real complexes in a series.
// One canvas: the molecule with the selected vibration (drag or arrow keys turn it) and the computed spectrum.
import { esc, reduceMotion } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { atomsOf, compoundLevels, fit, gammaText, geometry, irBands, isCarbonyl, levels, markup, ramanBands, symmetryOf, type CarbonylData, type ForceField, type Level } from '../carbonyl.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, html, INK, LINE, MUTED, plain, plotCanvas, RED, richFill, richWidth } from './plot2d.ts';

const RAMAN = '#6a4fb0';
const LONGER = '#1f6fb2';
const CPK: Record<string, string> = { M: '#7d8894', C: '#4b4f55', O: '#d92b22', L: '#c97a12' };

const T = dict({
  zh: {
    view: '视图', model: '点群与力常数', data: '实测数据', geo: '构型', cmp: '配合物', k1: '力常数 k（N/m）', k1t: 'k₁：与 L 反位的 CO（N/m）', k2t: 'k₂：互为反位的 CO（N/m）', k1a: 'k₁：轴向 CO（N/m）', k2a: 'k₂：赤道 CO（N/m）',
    kc: '相互作用 kᵢ（N/m）', kt: '反位相互作用 kₜ（N/m）', ck: '取 kₜ = 2kᵢ', mode: '振动', anim: '播放振动', axis: '波数 ν̃ / cm⁻¹', trans: '透过率（示意）', free: '游离 CO {nu}',
    legLong: 'C–O 伸长', legShort: 'C–O 缩短', legRaman: '紫色虚线：只有 Raman 活性', pg: '点群', gamma: 'CO 伸缩的表示', nIr: '红外谱带数', nRa: 'Raman 谱带数', sym: '对称类型', calc: '计算', obs: '实测', yes: '✓', no: '—',
    c1: '{name} 的点群是 {pg}。{n} 个 CO 的伸缩分成 {g}，其中红外活性的谱带有 {a} 条，Raman 活性的有 {b} 条。', cOn: '所选振动 {m} 在 {nu} cm⁻¹：各个 CO 的偶极变化没有抵消，红外能看到。', cOff: '所选振动 {m} 在 {nu} cm⁻¹：各个 CO 的偶极变化正好抵消，红外看不到。',
    deg: '它是 {d} 重简并，只算一条谱带。', c2: '{name} 的实测谱带：{o} cm⁻¹。', cFit: '由此解出力常数 {k}，kᵢ = {i} N/m{t}。', cFit2: 'k = {a} N/m', cFit3: 'k₁ = {a}、k₂ = {b} N/m', cT: '，kₜ = {t} N/m', cOne: '只有一条谱带，只能得到差值 k − kₜ = {k} N/m，不能分别求出 k 和 kₜ。',
    low: '平均比游离 CO 低 {d} cm⁻¹：金属的 d 电子反馈到 CO 的 π* 轨道，削弱了 C–O 键。', high: '平均比游离 CO 高 {d} cm⁻¹：反馈很弱，正电荷减小了 C–O 键的极化。', hint: '拖动或按方向键转动分子', aria: '{name}：{m} 振动与 CO 伸缩区的红外光谱', ramanMark: '（Raman）', pos: '红外谱带位置：{p} cm⁻¹。',
  },
  en: {
    view: 'View', model: 'Point group and force constants', data: 'Observed data', geo: 'Geometry', cmp: 'Complex', k1: 'Force constant k (N/m)', k1t: 'k₁: CO trans to L (N/m)', k2t: 'k₂: CO trans to CO (N/m)', k1a: 'k₁: axial CO (N/m)', k2a: 'k₂: equatorial CO (N/m)',
    kc: 'Interaction kᵢ (N/m)', kt: 'Trans interaction kₜ (N/m)', ck: 'Use kₜ = 2kᵢ', mode: 'Vibration', anim: 'Play vibration', axis: 'Wavenumber ν̃ / cm⁻¹', trans: 'Transmittance (schematic)', free: 'free CO {nu}',
    legLong: 'C–O longer', legShort: 'C–O shorter', legRaman: 'Purple dashes: Raman active only', pg: 'Point group', gamma: 'CO stretching representation', nIr: 'IR bands', nRa: 'Raman bands', sym: 'Symmetry', calc: 'calculated', obs: 'observed', yes: '✓', no: '—',
    c1: '{name} has point group {pg}. The stretches of its {n} CO ligands split into {g}: {a} IR-active band(s) and {b} Raman-active band(s).', cOn: 'The selected vibration {m} lies at {nu} cm⁻¹: the dipole changes of the CO ligands do not cancel, so it is seen in the IR.', cOff: 'The selected vibration {m} lies at {nu} cm⁻¹: the dipole changes of the CO ligands cancel exactly, so it is not seen in the IR.',
    deg: 'It is {d}-fold degenerate and counts as one band.', c2: 'Observed bands of {name}: {o} cm⁻¹.', cFit: 'They give the force constants {k} and kᵢ = {i} N/m{t}.', cFit2: 'k = {a} N/m', cFit3: 'k₁ = {a}, k₂ = {b} N/m', cT: ', kₜ = {t} N/m', cOne: 'One band only gives the difference k − kₜ = {k} N/m, not k and kₜ separately.',
    low: 'On average {d} cm⁻¹ below free CO: metal d electrons are donated back into the π* orbitals of CO and weaken the C–O bond.', high: 'On average {d} cm⁻¹ above free CO: back donation is weak and the positive charge reduces the polarization of the C–O bond.', hint: 'Drag or use the arrow keys to turn the molecule', aria: '{name}: vibration {m} and the IR spectrum of the CO stretching region', ramanMark: ' (Raman)', pos: 'IR bands at {p} cm⁻¹.',
  },
  ja: {
    view: '表示', model: '点群と力の定数', data: '実測データ', geo: '構造', cmp: '錯体', k1: '力の定数 k（N/m）', k1t: 'k₁：L のトランス位の CO（N/m）', k2t: 'k₂：互いにトランスの CO（N/m）', k1a: 'k₁：アキシアル CO（N/m）', k2a: 'k₂：エクアトリアル CO（N/m）',
    kc: '相互作用 kᵢ（N/m）', kt: 'トランス相互作用 kₜ（N/m）', ck: 'kₜ = 2kᵢ とする', mode: '振動', anim: '振動を再生', axis: '波数 ν̃ / cm⁻¹', trans: '透過率（模式的）', free: '遊離 CO {nu}',
    legLong: 'C–O が伸びる', legShort: 'C–O が縮む', legRaman: '紫の破線：ラマン活性のみ', pg: '点群', gamma: 'CO 伸縮の表現', nIr: '赤外バンド数', nRa: 'ラマンバンド数', sym: '対称種', calc: '計算', obs: '実測', yes: '✓', no: '—',
    c1: '{name} の点群は {pg}。{n} 個の CO の伸縮は {g} に分かれ、赤外活性のバンドは {a} 本、ラマン活性のバンドは {b} 本。', cOn: '選んだ振動 {m} は {nu} cm⁻¹：各 CO の双極子変化が打ち消し合わないので、赤外で見える。', cOff: '選んだ振動 {m} は {nu} cm⁻¹：各 CO の双極子変化がちょうど打ち消し合うので、赤外では見えない。',
    deg: '{d} 重に縮退しているが、バンドは 1 本と数える。', c2: '{name} の実測バンド：{o} cm⁻¹。', cFit: 'ここから力の定数 {k}、kᵢ = {i} N/m{t} が求まる。', cFit2: 'k = {a} N/m', cFit3: 'k₁ = {a}、k₂ = {b} N/m', cT: '、kₜ = {t} N/m', cOne: 'バンドが 1 本だけなので、差 k − kₜ = {k} N/m しか決まらない。',
    low: '平均で遊離 CO より {d} cm⁻¹ 低い：金属の d 電子が CO の π* 軌道へ逆供与され、C–O 結合が弱まる。', high: '平均で遊離 CO より {d} cm⁻¹ 高い：逆供与が弱く、正電荷が C–O 結合の分極を小さくする。', hint: 'ドラッグまたは矢印キーで分子を回転', aria: '{name}：{m} 振動と CO 伸縮領域の赤外スペクトル', ramanMark: '（ラマン）', pos: '赤外バンドの位置：{p} cm⁻¹。',
  },
  fi: {
    view: 'Näkymä', model: 'Pisteryhmä ja voimavakiot', data: 'Mitatut arvot', geo: 'Rakenne', cmp: 'Kompleksi', k1: 'Voimavakio k (N/m)', k1t: 'k₁: L:n trans-asemassa oleva CO (N/m)', k2t: 'k₂: toistensa trans-asemissa olevat CO:t (N/m)', k1a: 'k₁: aksiaalinen CO (N/m)', k2a: 'k₂: ekvatoriaalinen CO (N/m)',
    kc: 'Vuorovaikutus kᵢ (N/m)', kt: 'Trans-vuorovaikutus kₜ (N/m)', ck: 'Käytä kₜ = 2kᵢ', mode: 'Värähtely', anim: 'Toista värähtely', axis: 'Aaltoluku ν̃ / cm⁻¹', trans: 'Läpäisy (kaavamainen)', free: 'vapaa CO {nu}',
    legLong: 'C–O pitenee', legShort: 'C–O lyhenee', legRaman: 'Violetti katkoviiva: vain Raman-aktiivinen', pg: 'Pisteryhmä', gamma: 'CO-venytysten esitys', nIr: 'IR-vöitä', nRa: 'Raman-vöitä', sym: 'Symmetria', calc: 'laskettu', obs: 'mitattu', yes: '✓', no: '—',
    c1: 'Yhdisteen {name} pisteryhmä on {pg}. Sen {n} CO-ligandin venytykset jakautuvat: {g}. IR-aktiivisia vöitä on {a} ja Raman-aktiivisia {b}.', cOn: 'Valittu värähtely {m} on kohdassa {nu} cm⁻¹: CO-ligandien dipolimuutokset eivät kumoudu, joten se näkyy IR-spektrissä.', cOff: 'Valittu värähtely {m} on kohdassa {nu} cm⁻¹: CO-ligandien dipolimuutokset kumoutuvat täysin, joten se ei näy IR-spektrissä.',
    deg: 'Se on {d}-kertaisesti degeneroitunut ja lasketaan yhdeksi vyöksi.', c2: 'Yhdisteen {name} mitatut vyöt: {o} cm⁻¹.', cFit: 'Niistä saadaan voimavakiot {k} ja kᵢ = {i} N/m{t}.', cFit2: 'k = {a} N/m', cFit3: 'k₁ = {a}, k₂ = {b} N/m', cT: ', kₜ = {t} N/m', cOne: 'Yhdestä vyöstä saadaan vain erotus k − kₜ = {k} N/m, ei k:ta ja kₜ:tä erikseen.',
    low: 'Keskimäärin {d} cm⁻¹ vapaan CO:n alapuolella: metallin d-elektronit luovuttavat takaisin CO:n π*-orbitaaleille ja heikentävät C–O-sidosta.', high: 'Keskimäärin {d} cm⁻¹ vapaan CO:n yläpuolella: takaisinluovutus on heikkoa ja positiivinen varaus pienentää C–O-sidoksen polarisaatiota.', hint: 'Käännä molekyyliä vetämällä tai nuolinäppäimillä', aria: '{name}: värähtely {m} ja CO-venytysalueen IR-spektri', ramanMark: ' (Raman)', pos: 'IR-vyöt: {p} cm⁻¹.',
  },
});

const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const groupMark = (n: string) => n.replace(/^(.)(.*)$/, '$1_{$2}');
/** half width of the drawn bands (cm⁻¹, illustrative) */
const HW = 6;

export function mountCarbonyl(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as CarbonylData;
  if (!isCarbonyl(data) || !data.geometries.length || !data.compounds.length) throw new Error('ir-spectrum: carbonyl data');
  const { cv, ctx, begin } = plotCanvas(host);
  cv.style.touchAction = 'pan-y';
  cv.className = 'lowleg';
  const geos = data.geometries.map((g) => geometry(g.id)!);
  const isTrans = (g: (typeof geos)[number]) => g.co.some((a) => g.co.some((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < -0.99));

  /** everything the picture needs for a set of values */
  const state = (p: ParamValues) => {
    const view = p.view === 'data' ? 'data' : 'model';
    const cmp = data.compounds.find((c) => c.id === p.cmp) ?? data.compounds[0];
    const g = view === 'data' ? geometry(cmp.geometry)! : (geos.find((x) => x.id === p.geo) ?? geos[0]);
    const kc = Math.round(clamp(p.kc, 0, 50, 28));
    const ck = p.ck !== false;
    const k1 = Math.round(clamp(p.k1, 1400, 1900, 1640));
    const f: ForceField = { k1, k2: g.kinds === 'one' ? k1 : Math.round(clamp(p.k2, 1400, 1900, 1640)), kc, kt: ck ? 2 * kc : Math.round(clamp(p.kt, 0, 100, 2 * kc)) };
    const ls = view === 'data' ? compoundLevels(cmp) : levels(g, f);
    const sel = ls.find((l) => l.id === p.mode) ?? ls.find((l) => l.irrep.ir) ?? ls[0];
    return { view, cmp, g, f, ck, ls, sel, anim: p.anim === undefined ? !reduceMotion() : p.anim === true };
  };
  let v = state(item.defaults ?? {});
  const constrain = (p: ParamValues): ParamValues => {
    const s = state(p);
    const geo = geos.find((x) => x.id === p.geo) ?? geos[0];
    return { view: s.view, geo: geo.id, cmp: s.cmp.id, k1: s.f.k1, k2: Math.round(clamp(p.k2, 1400, 1900, 1640)), kc: s.f.kc, ck: s.ck, kt: s.f.kt, mode: s.sel.id, anim: s.anim };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const s = state(p);
    const out: ParamSpec[] = [{ id: 'view', label: T('view'), type: 'select', options: [{ value: 'model', label: T('model') }, { value: 'data', label: T('data') }] }];
    if (s.view === 'data') out.push({ id: 'cmp', label: T('cmp'), type: 'select', options: data.compounds.map((c) => ({ value: c.id, label: c.name })) });
    else {
      out.push({ id: 'geo', label: T('geo'), type: 'select', options: geos.map((g) => ({ value: g.id, label: `${g.name}（${plain(groupMark(symmetryOf(g).pg.name))}）` })) });
      const k: Partial<ParamSpec> = { type: 'int', min: 1400, max: 1900, step: 1 };
      out.push({ id: 'k1', label: T(s.g.kinds === 'one' ? 'k1' : s.g.kinds === 'trans' ? 'k1t' : 'k1a'), ...k } as ParamSpec);
      if (s.g.kinds !== 'one') out.push({ id: 'k2', label: T(s.g.kinds === 'trans' ? 'k2t' : 'k2a'), ...k } as ParamSpec);
      out.push({ id: 'kc', label: T('kc'), type: 'int', min: 0, max: 50, step: 1 });
      if (isTrans(s.g)) {
        out.push({ id: 'ck', label: T('ck'), type: 'toggle' });
        if (!s.ck) out.push({ id: 'kt', label: T('kt'), type: 'int', min: 0, max: 100, step: 1 });
      }
    }
    out.push({ id: 'mode', label: T('mode'), type: 'select', options: s.ls.map((l) => ({ value: l.id, label: `${plain(markup(l.irrep.label))} · ${l.nu.toFixed(0)} cm⁻¹${l.irrep.ir ? '' : T('ramanMark')}` })) }, { id: 'anim', label: T('anim'), type: 'toggle' });
    return out;
  };

  /* ---------- drawing ---------- */
  let [yaw, pitch] = [-0.62, 0.36];
  let phase = 1;
  const dip = (l: Level) => l.vecs[0];
  const molecule = (x0: number, y0: number, w: number, h: number) => {
    const { g, sel } = v;
    const n = g.co.length;
    const amp = dip(sel).map((c) => (c / Math.max(...dip(sel).map(Math.abs))) * 0.3 * phase);
    const S = Math.min(w, h - 20) / 7.8;
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    // x to the right, z upwards; depth towards the viewer
    const proj = (x: number, y: number, z: number): [number, number, number] => {
      const [a, b] = [x * cy - y * sy, x * sy + y * cy];
      return [x0 + w / 2 + a * S, y0 + 20 + (h - 20) / 2 - (z * cp + b * sp) * S, -(b * cp) + z * sp];
    };
    const at = atomsOf(g).map((a, i) => {
      // reduced motion of the two atoms: the centre of mass of each CO stays in place
      const c = i >= 1 && i <= n ? i - 1 : i > n && i <= 2 * n ? i - 1 - n : -1;
      const d = c < 0 ? 0 : i <= n ? -amp[c] * (16 / 28) : amp[c] * (12 / 28);
      const u = c < 0 ? [0, 0, 0] : g.co[c];
      return { el: a.el, p: proj(a.x + u[0] * d, a.y + u[1] * d, a.z + u[2] * d), c };
    });
    const things: { z: number; f: () => void }[] = [];
    const R = (el: string) => (el === 'M' ? 0.42 : el === 'L' ? 0.36 : 0.31);
    const line = (p: number[], q: number[], width: number, color: string) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
    for (let i = 1; i < at.length; i++) {
      const isO = i > n && i <= 2 * n;
      const from = isO ? at[i - n] : at[0];
      const q = isO ? amp[i - 1 - n] : 0;
      // the stick runs between the surfaces of the two balls
      const d = from.p.map((x, j) => at[i].p[j] - x);
      const len = Math.hypot(d[0] / S, d[1] / S, d[2]);
      const [a, b] = [(0.95 * R(from.el)) / len, 1 - (0.95 * R(at[i].el)) / len];
      const [p, e] = [a, b].map((t) => from.p.map((x, j) => x + d[j] * t));
      things.push({ z: (p[2] + e[2]) / 2, f: () => line(p, e, isO ? 0.2 * S : 0.13 * S, isO && Math.abs(q) > 0.01 ? (q > 0 ? LONGER : RED) : '#9aa4ae') });
    }
    for (const a of at)
      things.push({ z: a.p[2], f: () => {
        const r = R(a.el) * S;
        ctx.fillStyle = CPK[a.el];
        ctx.beginPath(); ctx.arc(a.p[0], a.p[1], r, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
        richFill(ctx, a.el, a.p[0], a.p[1], Math.max(10, Math.round(r * 1.05)), { align: 'center', bold: true, color: '#fff' });
      } });
    things.sort((a, b) => a.z - b.z).forEach((t) => t.f());
    // displacement arrows of the oxygen atoms (full amplitude, independent of the phase)
    dip(sel).forEach((c, i) => {
      const q = c / Math.max(...dip(sel).map(Math.abs));
      if (Math.abs(q) < 0.02) return;
      const u = g.co[i];
      const r0 = 3.55;
      const [a, b] = q > 0 ? [r0, r0 + 0.7 * q] : [r0 - 0.7 * q, r0];
      const [p, e] = [proj(u[0] * a, u[1] * a, u[2] * a), proj(u[0] * b, u[1] * b, u[2] * b)];
      if (Math.hypot(e[0] - p[0], e[1] - p[1]) < 5) return;
      line(p, e, 2, q > 0 ? LONGER : RED);
      const an = Math.atan2(e[1] - p[1], e[0] - p[0]);
      line(e, [e[0] - 7 * Math.cos(an - 0.5), e[1] - 7 * Math.sin(an - 0.5)], 2, q > 0 ? LONGER : RED);
      line(e, [e[0] - 7 * Math.cos(an + 0.5), e[1] - 7 * Math.sin(an + 0.5)], 2, q > 0 ? LONGER : RED);
    });
    const name = `${v.view === 'data' ? v.cmp.name : g.name}　${groupMark(symmetryOf(g).pg.name)}`;
    richFill(ctx, name, x0 + w / 2, y0 + 8, 14, { align: 'center', bold: true, color: INK });
  };

  /** one downward spectrum between y0 (100 %) and y1 */
  const trace = (ls: Level[], X: (nu: number) => number, lo: number, hi: number, y0: number, y1: number, color: string, width: number) => {
    const top = Math.max(...ls.map((l) => l.I), 1e-9);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let nu = hi, first = true; nu >= lo; nu -= 1, first = false) {
      const a = ls.reduce((s, l) => s + (l.I / top) * (HW * HW) / ((nu - l.nu) ** 2 + HW * HW), 0);
      const y = y0 + (y1 - y0) * (1 - Math.exp(-2.4 * a));
      if (first) ctx.moveTo(X(nu), y); else ctx.lineTo(X(nu), y);
    }
    ctx.stroke();
  };
  const spectrum = (x0: number, y0: number, x1: number, y1: number) => {
    const isData = v.view === 'data';
    const [lo, hi] = isData ? [1700, 2250] : [1750, 2350];
    const X = (nu: number) => x0 + ((hi - nu) / (hi - lo)) * (x1 - x0);
    ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const step = x1 - x0 < 330 ? 200 : 100;
    for (let nu = Math.ceil(lo / step) * step; nu <= hi; nu += step) {
      ctx.beginPath(); ctx.moveTo(X(nu), y1); ctx.lineTo(X(nu), y1 + 5); ctx.stroke();
      richFill(ctx, String(nu), X(nu), y1 + 15, 11, { align: 'center', color: MUTED });
    }
    richFill(ctx, T('axis'), (x0 + x1) / 2, y1 + 33, 12, { align: 'center', color: MUTED });
    ctx.save(); ctx.translate(x0 - 13, (y0 + y1) / 2); ctx.rotate(-Math.PI / 2);
    richFill(ctx, T('trans'), 0, 0, 11, { align: 'center', color: MUTED }); ctx.restore();
    const dash = (nu: number, a: number, b: number, color: string, w = 1.4) => { ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X(nu), a); ctx.lineTo(X(nu), b); ctx.stroke(); ctx.restore(); };
    dash(data.free.nu, y0, y1, MUTED, 1);
    richFill(ctx, T('free', { nu: data.free.nu }), X(data.free.nu), y0 - 9, 11, { align: 'center', color: MUTED });
    /** labels in rows above the baseline, a new row when the texts would touch */
    const labels = (ls: Level[], y: number, dy: number) => {
      const ends: number[] = [];
      for (const l of ls) {
        const s = `${markup(l.irrep.label)} ${l.nu.toFixed(0)}`;
        const w = richWidth(ctx, s, 11, l === v.sel);
        const cx = Math.min(x1 - w / 2 - 3, Math.max(x0 + w / 2 + 3, X(l.nu)));
        let r = ends.findIndex((e) => cx - w / 2 > e + 6);
        if (r < 0) r = ends.length;
        ends[r] = cx + w / 2;
        richFill(ctx, s, cx, y + r * dy, 11, { align: 'center', bold: l === v.sel, color: l === v.sel ? RED : l.irrep.ir ? INK : RAMAN, halo: true });
      }
    };
    if (!isData) {
      const [t, b] = [y0 + 64, y1 - 14];
      for (const l of v.ls) if (!l.irrep.ir) dash(l.nu, t, b, RAMAN);
      ctx.save(); ctx.fillStyle = 'rgba(176,53,42,0.10)'; ctx.fillRect(X(v.sel.nu) - 7, t - 6, 14, b - t + 12); ctx.restore();
      trace(v.ls, X, lo, hi, t, b, ACCENT, 2);
      labels(v.ls, y0 + 14, 15);
      return;
    }
    const rows = data.compounds.filter((c) => c.series === v.cmp.series);
    const H = (y1 - y0) / rows.length;
    rows.forEach((c, i) => {
      const cur = c === v.cmp;
      const y = y0 + i * H;
      if (cur) { ctx.fillStyle = 'rgba(21,94,122,0.07)'; ctx.fillRect(x0 + 1, y + 1, x1 - x0 - 2, H - 2); }
      const ls = cur ? v.ls : compoundLevels(c);
      const obs = ls.filter((l) => c.obs.some((o) => o.irrep === l.irrep.label && Math.abs(o.nu - l.nu) < 0.1));
      const low = H < 60;
      const [t, b] = [low ? y + 17 : y + Math.min(H * 0.45, 46), y + H - (low ? 4 : 7)];
      for (const l of obs) if (!l.irrep.ir) dash(l.nu, t, b, RAMAN);
      trace(ls, X, lo, hi, t, b, cur ? ACCENT : MUTED, cur ? 2 : 1.3);
      richFill(ctx, c.name, x0 + 6, y + (low ? 8 : 13), low ? 10 : 12, { bold: cur, color: cur ? ACCENT : INK, halo: true });
      // low rows (narrow screens) have no room for labels: the values are in the table
      if (!low) labels(obs, y + (H < 90 && obs.length < 3 ? 28 : 30), 14);
    });
  };
  const draw = () => {
    const { W, H, narrow } = begin();
    ctx.textBaseline = 'middle';
    if (narrow) {
      const split = v.view === 'data' ? 214 : 90 + (H - 90) * 0.4;
      molecule(6, 84, W - 12, split - 84);
      spectrum(30, split + 26, W - 14, H - 108);
    } else {
      molecule(6, 74, W * 0.44 - 6, H - 114);
      spectrum(W * 0.44 + 28, 128, W - 24, H - 62);
      richFill(ctx, T('hint'), W * 0.22, H - 22, 11, { align: 'center', color: MUTED });
    }
  };

  /* ---------- motion and turning ---------- */
  let raf = 0;
  const loop = (t: number) => {
    phase = Math.cos((t / 1000) * 2 * Math.PI * 0.6);
    draw();
    raf = requestAnimationFrame(loop);
  };
  const motion = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (v.anim) raf = requestAnimationFrame(loop);
    else { phase = 1; draw(); }
  };
  const turn = (dx: number, dy: number) => {
    yaw += dx;
    pitch = Math.min(1.5, Math.max(-1.5, pitch + dy));
    if (!v.anim) draw();
  };
  let drag: [number, number] | null = null;
  const down = (e: PointerEvent) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (!drag) return; turn((e.clientX - drag[0]) * 0.01, (e.clientY - drag[1]) * 0.01); drag = [e.clientX, e.clientY]; };
  const up = () => { drag = null; };
  const key = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] } as Record<string, number[]>)[e.key];
    if (d) { e.preventDefault(); turn(d[0], d[1]); }
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', key);
  const ro = new ResizeObserver(() => { if (!v.anim) draw(); });
  ro.observe(host);

  const sideHtml = () => {
    const s = symmetryOf(v.g);
    const h = (x: string) => html(x, esc);
    const isData = v.view === 'data';
    const f = isData ? fit(v.cmp) : v.f;
    const rows = v.ls.map((l) => {
      const o = isData ? v.cmp.obs.find((x) => x.irrep === l.irrep.label && Math.abs(x.nu - l.nu) < 0.1) : undefined;
      return `<tr${l === v.sel ? ' class="cur"' : ''}><td>${h(markup(l.irrep.label))}${l.irrep.deg > 1 ? ` ×${l.irrep.deg}` : ''}</td><td>${l.nu.toFixed(0)}</td>${isData ? `<td>${o ? o.nu : '—'}</td>` : ''}<td>${T(l.irrep.ir ? 'yes' : 'no')}</td><td>${T(l.irrep.raman ? 'yes' : 'no')}</td></tr>`;
    }).join('');
    side.innerHTML = `<table class="ktab"><tbody><tr><th>${esc(T('pg'))}</th><td>${h(groupMark(s.pg.name))}</td></tr><tr><th>${esc(T('gamma'))}</th><td>${h(gammaText(s))}</td></tr><tr><th>${esc(T('nIr'))}</th><td>${irBands(s)}</td></tr><tr><th>${esc(T('nRa'))}</th><td>${ramanBands(s)}</td></tr></tbody></table>
<table class="ktab"><thead><tr><th>${esc(T('sym'))}</th><th>${esc(T('calc'))} / cm⁻¹</th>${isData ? `<th>${esc(T('obs'))}</th>` : ''}<th>IR</th><th>Raman</th></tr></thead><tbody>${rows}</tbody></table>${f ? `<p class="kfig">${esc(kText(f))}, kᵢ = ${f.kc.toFixed(1)} N/m${isTrans(v.g) ? esc(T('cT', { t: f.kt.toFixed(1) })) : ''}</p>` : ''}${isData ? `<p class="kfig">${esc(v.cmp.source)}</p>` : ''}`;
  };
  const kText = (f: ForceField) => (v.g.kinds === 'one' ? T('cFit2', { a: f.k1.toFixed(0) }) : T('cFit3', { a: f.k1.toFixed(0), b: f.k2.toFixed(0) }));

  return {
    params, constrain,
    set: async (p: ParamValues) => {
      v = state(p);
      motion();
      sideHtml();
      cv.setAttribute('aria-label', T('aria', { name: v.view === 'data' ? v.cmp.name : v.g.name, m: plain(markup(v.sel.irrep.label)) }));
    },
    conclusion: () => {
      const m = { m: plain(markup(v.sel.irrep.label)), nu: v.sel.nu.toFixed(0) };
      const s = symmetryOf(v.g);
      const mode = [T(v.sel.irrep.ir ? 'cOn' : 'cOff', m), v.sel.irrep.deg > 1 ? T('deg', { d: v.sel.irrep.deg }) : ''];
      if (v.view === 'model') return [T('c1', { name: v.g.name, pg: plain(groupMark(s.pg.name)), n: v.g.co.length, g: plain(gammaText(s)), a: irBands(s), b: ramanBands(s) }), T('pos', { p: v.ls.filter((l) => l.irrep.ir).map((l) => l.nu.toFixed(0)).join(', ') }), ...mode].filter(Boolean).join(' ');
      const f = fit(v.cmp);
      const mean = v.ls.reduce((t, l) => t + l.nu * l.irrep.deg, 0) / v.ls.reduce((t, l) => t + l.irrep.deg, 0);
      const d = data.free.nu - mean;
      return [
        T('c2', { name: v.cmp.name, o: v.cmp.obs.map((o) => `${o.nu} (${plain(markup(o.irrep))}${o.raman ? ', Raman' : ''})`).join(', ') }),
        f ? T('cFit', { k: kText(f), i: f.kc.toFixed(1), t: isTrans(v.g) ? T('cT', { t: f.kt.toFixed(1) }) : '' }) : T('cOne', { k: v.sel.k.toFixed(0) }),
        T(d > 0 ? 'low' : 'high', { d: Math.abs(d).toFixed(0) }),
        data.series.find((x) => x.id === v.cmp.series)!.note,
        ...mode,
      ].filter(Boolean).join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${LONGER}"></span>${esc(T('legLong'))}　<span class="sw" style="background:${RED}"></span>${esc(T('legShort'))}</div><div>${esc(T('legRaman'))}</div>`,
    canvas: () => cv,
    debug: () => ({ view: v.view, geo: v.g.id, group: symmetryOf(v.g).pg.name, ir: irBands(symmetryOf(v.g)), raman: ramanBands(symmetryOf(v.g)), mode: v.sel.id, nu: v.sel.nu, active: v.sel.irrep.ir, nus: v.ls.map((l) => l.nu), anim: v.anim }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
