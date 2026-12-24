// Visualization type "uv-vis-spectrum" (2D canvas): absorption bands drawn as Gaussians, the visible range as a colour
// strip, and the colour of the solution computed from the spectrum (../uvvis.ts). Modes: colour, rules, ct.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { absorbed, checkUvVisData, colourOf, epsAt, hueName, nmOf, ruleEps, scaled, transmitted, type Band, type Hue, type Species, type UvVisData } from '../uvvis.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { lanthanideView } from './uv-lanthanide.ts';
import type { LanthanideData } from '../lanthanide.ts';
import { ACCENT, FONT, GRID, INK, LINE, MUTED, num, plotCanvas, RED, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    sys: '配合物', delta: 'Δo / cm⁻¹', A: '可见区最大吸光度', w: '谱带半高宽 / cm⁻¹', unit: '横坐标', nm: '波长', cm: '波数', log: '纵坐标取对数', dd: '画出一条典型的 d–d 谱带作对比',
    centre: '有对称中心（八面体）', vibronic: '振动耦合', spin: '自旋多重度不变', soc: '自旋轨道耦合', ref: '对比的实例',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axA: '吸光度 A', axNm: '波长 λ / nm', axCm: '波数 / cm⁻¹', seen: '透过的光', taken: '被吸收的光', vis: '可见区',
    legSum: '总吸收', legBand: '单个谱带', legDd: '典型 d–d 谱带（示意）', legModel: '按选律估计的谱带', legRef: '实例',
    colBand: '归属', colPos: '位置', colEps: 'ε_max', assumed: '示意', read: '读图值', tbd: '待核实', src: '来源：',
    none: '近于无色', pink: '粉红', red: '红', orange: '橙', yellow: '黄', yellowGreen: '黄绿', green: '绿', cyan: '蓝绿', blue: '蓝', violet: '蓝紫', purple: '紫红', dark: '近于黑',
    cModel: 'd¹ 模型，Δo = {d} cm⁻¹：吸收带在 {l} nm。', cReal: '{c}：{k} 条谱带，位于 {l} nm。', colour: '算出的颜色：被吸收的部分是{a}光，透过的光呈{t}色。', noColour: '可见光几乎没有被吸收，溶液近于无色。', really: '实际颜色：{s}。',
    rL: '有对称中心，但不对称的振动会暂时破坏它：Laporte 禁阻被部分解除。',
    rLf: '有对称中心，又没有振动耦合：g → g 跃迁严格禁阻。', rLm: '没有对称中心：d 与 p 轨道可以混合，Laporte 规则不再严格成立。',
    rSa: '自旋多重度不变，自旋允许。', rSs: '自旋多重度改变，只能借自旋轨道耦合得到很小的强度。', rSf: '自旋多重度改变，又没有自旋轨道耦合：严格禁阻。', rE: '估计的数量级：ε ≈ {e} L mol⁻¹ cm⁻¹（示意）。', rZero: '结果 ε = 0，没有谱带。', rRef: '对比：{c}，ε = {e}，是估计值的 {r} 倍。', rRef0: '对比：{c}，ε = {e}。',
    ctMax: '最强的谱带 ε = {e} L mol⁻¹ cm⁻¹，约为典型 d–d 谱带（ε = {d}）的 {r} 倍。', ctAssumed: '这里的 ε 是示意值，只有位置有出处。', aria: '{c} 的吸收光谱', sep: '、', model: '按选律估计',
    scheme: '电子转移方向示意图', lig: '配体满轨道', met: '金属 d', lst: '配体 π*',
  },
  en: {
    sys: 'Complex', delta: 'Δo / cm⁻¹', A: 'Largest visible absorbance', w: 'Band width (FWHM) / cm⁻¹', unit: 'Horizontal axis', nm: 'wavelength', cm: 'wavenumber', log: 'Logarithmic vertical axis', dd: 'Show a typical d–d band for comparison',
    centre: 'Centre of symmetry (octahedral)', vibronic: 'Vibronic coupling', spin: 'Spin multiplicity unchanged', soc: 'Spin–orbit coupling', ref: 'Example for comparison',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axA: 'Absorbance A', axNm: 'Wavelength λ / nm', axCm: 'Wavenumber / cm⁻¹', seen: 'transmitted light', taken: 'absorbed light', vis: 'visible',
    legSum: 'total absorption', legBand: 'single band', legDd: 'typical d–d band (illustrative)', legModel: 'band estimated from the rules', legRef: 'example',
    colBand: 'Assignment', colPos: 'Position', colEps: 'ε_max', assumed: 'illustrative', read: 'read from a figure', tbd: 'to be verified', src: 'Source: ',
    none: 'almost colourless', pink: 'pink', red: 'red', orange: 'orange', yellow: 'yellow', yellowGreen: 'yellow-green', green: 'green', cyan: 'blue-green', blue: 'blue', violet: 'violet', purple: 'purple', dark: 'almost black',
    cModel: 'd¹ model, Δo = {d} cm⁻¹: the band lies at {l} nm.', cReal: '{c}: {k} band(s) at {l} nm.', colour: 'Computed colour: the absorbed part is {a}, the transmitted light looks {t}.', noColour: 'Almost no visible light is absorbed; the solution is nearly colourless.', really: 'Real colour: {s}.',
    rL: 'There is a centre of symmetry, but unsymmetrical vibrations remove it for a moment: the Laporte rule is partly relaxed.',
    rLf: 'Centre of symmetry and no vibronic coupling: the g → g transition is strictly forbidden.', rLm: 'No centre of symmetry: d and p orbitals can mix and the Laporte rule no longer holds strictly.',
    rSa: 'The spin multiplicity is unchanged: spin-allowed.', rSs: 'The spin multiplicity changes: only spin–orbit coupling gives a little intensity.', rSf: 'The spin multiplicity changes and there is no spin–orbit coupling: strictly forbidden.', rE: 'Estimated order of magnitude: ε ≈ {e} L mol⁻¹ cm⁻¹ (illustrative).', rZero: 'Result: ε = 0, no band.', rRef: 'For comparison: {c}, ε = {e}, {r} times the estimate.', rRef0: 'For comparison: {c}, ε = {e}.',
    ctMax: 'The strongest band has ε = {e} L mol⁻¹ cm⁻¹, about {r} times a typical d–d band (ε = {d}).', ctAssumed: 'The ε values here are illustrative; only the positions are sourced.', aria: 'Absorption spectrum of {c}', sep: ', ', model: 'estimate from the rules',
    scheme: 'Direction of electron transfer', lig: 'filled ligand orbitals', met: 'metal d', lst: 'ligand π*',
  },
  ja: {
    sys: '錯体', delta: 'Δo / cm⁻¹', A: '可視域の最大吸光度', w: '吸収帯の半値幅 / cm⁻¹', unit: '横軸', nm: '波長', cm: '波数', log: '縦軸を対数にする', dd: '典型的な d–d 吸収帯を比較のため表示',
    centre: '対称中心あり（八面体）', vibronic: '振電相互作用', spin: 'スピン多重度が不変', soc: 'スピン軌道相互作用', ref: '比較する実例',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axA: '吸光度 A', axNm: '波長 λ / nm', axCm: '波数 / cm⁻¹', seen: '透過光', taken: '吸収された光', vis: '可視域',
    legSum: '全吸収', legBand: '個々の吸収帯', legDd: '典型的な d–d 吸収帯（例示）', legModel: '選択則からの見積もり', legRef: '実例',
    colBand: '帰属', colPos: '位置', colEps: 'ε_max', assumed: '例示', read: '図から読み取り', tbd: '要確認', src: '出典：',
    none: 'ほぼ無色', pink: 'ピンク', red: '赤', orange: '橙', yellow: '黄', yellowGreen: '黄緑', green: '緑', cyan: '青緑', blue: '青', violet: '青紫', purple: '赤紫', dark: 'ほぼ黒',
    cModel: 'd¹ モデル、Δo = {d} cm⁻¹：吸収帯は {l} nm。', cReal: '{c}：吸収帯 {k} 本、{l} nm。', colour: '計算した色：吸収されるのは{a}の光、透過光は{t}に見えます。', noColour: '可視光はほとんど吸収されず、溶液はほぼ無色です。', really: '実際の色：{s}。',
    rL: '対称中心がありますが、非対称な振動が一時的にそれを壊すため、Laporte 禁制が一部緩みます。',
    rLf: '対称中心があり振電相互作用がない：g → g 遷移は厳密に禁制です。', rLm: '対称中心がない：d と p が混ざり、Laporte 則は厳密には成り立ちません。',
    rSa: 'スピン多重度は不変で、スピン許容です。', rSs: 'スピン多重度が変わるので、スピン軌道相互作用によるわずかな強度だけです。', rSf: 'スピン多重度が変わり、スピン軌道相互作用もない：厳密に禁制です。', rE: '見積もった桁：ε ≈ {e} L mol⁻¹ cm⁻¹（例示）。', rZero: '結果は ε = 0、吸収帯はありません。', rRef: '比較：{c}、ε = {e}、見積もりの {r} 倍。', rRef0: '比較：{c}、ε = {e}。',
    ctMax: '最も強い吸収帯は ε = {e} L mol⁻¹ cm⁻¹ で、典型的な d–d 吸収帯（ε = {d}）の約 {r} 倍です。', ctAssumed: 'ここの ε は例示の値で、出典があるのは位置だけです。', aria: '{c} の吸収スペクトル', sep: '、', model: '選択則からの見積もり',
    scheme: '電子移動の向き', lig: '配位子の被占軌道', met: '金属 d', lst: '配位子 π*',
  },
  fi: {
    sys: 'Kompleksi', delta: 'Δo / cm⁻¹', A: 'Suurin absorbanssi näkyvällä alueella', w: 'Vyön puoliarvoleveys / cm⁻¹', unit: 'Vaaka-akseli', nm: 'aallonpituus', cm: 'aaltoluku', log: 'Logaritminen pystyakseli', dd: 'Näytä vertailuksi tyypillinen d–d-vyö',
    centre: 'Symmetriakeskus (oktaedri)', vibronic: 'Vibroninen kytkentä', spin: 'Spinmultiplisiteetti ei muutu', soc: 'Spin-ratakytkentä', ref: 'Vertailuesimerkki',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axA: 'Absorbanssi A', axNm: 'Aallonpituus λ / nm', axCm: 'Aaltoluku / cm⁻¹', seen: 'läpäissyt valo', taken: 'absorboitunut valo', vis: 'näkyvä alue',
    legSum: 'kokonaisabsorptio', legBand: 'yksittäinen vyö', legDd: 'tyypillinen d–d-vyö (havainnollistus)', legModel: 'sääntöjen mukaan arvioitu vyö', legRef: 'esimerkki',
    colBand: 'Tulkinta', colPos: 'Paikka', colEps: 'ε_max', assumed: 'havainnollistus', read: 'luettu kuvasta', tbd: 'tarkistettava', src: 'Lähde: ',
    none: 'lähes väritön', pink: 'vaaleanpunainen', red: 'punainen', orange: 'oranssi', yellow: 'keltainen', yellowGreen: 'kellanvihreä', green: 'vihreä', cyan: 'sinivihreä', blue: 'sininen', violet: 'sinivioletti', purple: 'purppura', dark: 'lähes musta',
    cModel: 'd¹-malli, Δo = {d} cm⁻¹: vyö on kohdassa {l} nm.', cReal: '{c}: {k} vyötä, {l} nm.', colour: 'Laskettu väri: absorboitunut osa on {a}, läpäissyt valo näyttää väriltä {t}.', noColour: 'Näkyvää valoa ei juuri absorboidu; liuos on lähes väritön.', really: 'Todellinen väri: {s}.',
    rL: 'Symmetriakeskus on, mutta epäsymmetriset värähtelyt poistavat sen hetkeksi: Laporten sääntö lievenee osittain.',
    rLf: 'Symmetriakeskus ilman vibronista kytkentää: g → g -siirtymä on täysin kielletty.', rLm: 'Ei symmetriakeskusta: d- ja p-orbitaalit voivat sekoittua, eikä Laporten sääntö päde tarkasti.',
    rSa: 'Spinmultiplisiteetti ei muutu: spinsallittu.', rSs: 'Spinmultiplisiteetti muuttuu: vain spin-ratakytkentä antaa hieman intensiteettiä.', rSf: 'Spinmultiplisiteetti muuttuu ilman spin-ratakytkentää: täysin kielletty.', rE: 'Arvioitu suuruusluokka: ε ≈ {e} L mol⁻¹ cm⁻¹ (havainnollistus).', rZero: 'Tulos: ε = 0, ei vyötä.', rRef: 'Vertailu: {c}, ε = {e}, {r} kertaa arvio.', rRef0: 'Vertailu: {c}, ε = {e}.',
    ctMax: 'Voimakkaimman vyön ε = {e} L mol⁻¹ cm⁻¹, noin {r} kertaa tyypillinen d–d-vyö (ε = {d}).', ctAssumed: 'Tässä ε-arvot ovat havainnollistavia; vain paikoilla on lähde.', aria: 'Absorptiospektri: {c}', sep: ', ', model: 'arvio säännöistä',
    scheme: 'Elektroninsiirron suunta', lig: 'ligandin täydet orbitaalit', met: 'metallin d', lst: 'ligandin π*',
  },
});

const DD = '#8a5200';
const nice = (x: number) => (x === 0 ? '0' : x < 1 ? num(x, x < 0.1 ? 3 : 2) : x < 100 ? num(x, x < 10 && x % 1 ? 1 : 0) : num(Number(x.toPrecision(3))));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const raw = item.data as UvVisData | LanthanideData;
  if (raw.mode === 'lanthanide') return lanthanideView(host, side, raw);
  const data = raw;
  const bad = checkUvVisData(data);
  if (bad.length) throw new Error(bad.join('; '));
  const pc = plotCanvas(host);
  const mode = data.mode;
  const MODEL = 'model';
  let v = {
    sys: mode === 'colour' ? MODEL : data.species[0].id, delta: mode === 'colour' ? data.model.start : 0, A: 1, w: 4000, unit: 'nm', log: mode !== 'colour', dd: true,
    centre: true, vibronic: true, spin: true, soc: true,
  };
  const spec = (): Species | undefined => data.species.find((s) => s.id === v.sys);
  const rule = () => ruleEps(v);
  /** the bands of the present state (rules: the estimated band first, then the example) */
  const bands = (): Band[] => {
    if (mode === 'colour' && v.sys === MODEL) return [{ nu: v.delta, eps: data.model.eps, kind: 'd-d', label: '²T₂g → ²E_g', epsNote: 'assumed' }];
    return spec()!.bands;
  };
  const name = () => spec()?.label ?? (mode === 'colour' ? data.model.label : '');
  const domain = (): [number, number] => {
    const l = [...bands().map((b) => nmOf(b.nu)), ...(mode === 'rules' ? [nmOf(data.nu)] : []), ...(mode === 'ct' && v.dd ? [nmOf(data.dd.nu)] : [])];
    return [Math.max(200, Math.min(340, Math.min(...l) - 40)), Math.min(1400, Math.max(780, Math.max(...l) + 160))];
  };

  const constrain = (p: ParamValues): ParamValues => {
    const num1 = (x: unknown, d: number, a: number, b: number) => clamp(typeof x === 'number' && Number.isFinite(x) ? x : d, a, b);
    const sys = data.species.some((s) => s.id === p.sys) || (mode === 'colour' && p.sys === MODEL) ? p.sys : mode === 'colour' ? MODEL : data.species[0].id;
    const unit = p.unit === 'cm' ? 'cm' : 'nm';
    if (mode === 'rules') return { centre: p.centre !== false, vibronic: p.vibronic !== false, spin: p.spin !== false, soc: p.soc !== false, sys, unit };
    const w = num1(p.w, 4000, 1500, 6000);
    if (mode === 'ct') return { sys, A: num1(p.A, 1, 0.1, 3), w, log: p.log !== false, dd: p.dd !== false, unit };
    return { sys, delta: num1(p.delta, data.model.start, data.model.min, data.model.max), A: num1(p.A, 1, 0.1, 3), w, unit };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const unit: ParamSpec = { id: 'unit', label: T('unit'), type: 'select', options: [{ value: 'nm', label: T('nm') }, { value: 'cm', label: T('cm') }] };
    const sys: ParamSpec = { id: 'sys', label: T(mode === 'rules' ? 'ref' : 'sys'), type: 'select', options: [...(mode === 'colour' ? [{ value: MODEL, label: data.model.label }] : []), ...data.species.map((s) => ({ value: s.id, label: s.label }))] };
    const A: ParamSpec = { id: 'A', label: T('A'), type: 'range', min: 0.1, max: 3, step: 0.1 };
    const w: ParamSpec = { id: 'w', label: T('w'), type: 'int', min: 1500, max: 6000, step: 100 };
    if (mode === 'rules') return [...(['centre', 'vibronic', 'spin', 'soc'] as const).map((id): ParamSpec => ({ id, label: T(id), type: 'toggle' })), sys, unit];
    if (mode === 'ct') return [sys, A, w, { id: 'log', label: T('log'), type: 'toggle' }, { id: 'dd', label: T('dd'), type: 'toggle' }, unit];
    // Δ can only be changed in the model; a real complex has its measured bands
    return [sys, ...(p.sys === MODEL ? [{ id: 'delta', label: T('delta'), type: 'int', min: data.model.min, max: data.model.max, step: 100 } satisfies ParamSpec] : []), A, w, unit];
  };

  const draw = () => {
    const { W, H, narrow } = pc.begin();
    const { ctx } = pc;
    const nmAxis = v.unit === 'nm';
    const [l0, l1] = domain();
    const [n0, n1] = [1e7 / l1, 1e7 / l0];
    const x0 = narrow ? 54 : 78, x1 = W - (narrow ? 12 : 40), y0 = 126;
    const swatch = mode !== 'rules';
    const y1 = H - (narrow ? (mode === 'ct' ? 228 : swatch ? 204 : 150) : swatch ? 156 : 92);
    // always long wavelength on the right for λ, high energy on the right for wavenumbers
    const X = (nm: number) => (nmAxis ? x0 + ((nm - l0) / (l1 - l0)) * (x1 - x0) : x0 + ((1e7 / nm - n0) / (n1 - n0)) * (x1 - x0));
    const nmAt = (px: number) => { const f = (px - x0) / (x1 - x0); return nmAxis ? l0 + f * (l1 - l0) : 1e7 / (n0 + f * (n1 - n0)); };
    const bs = bands();
    const s = scaled(bs, v.w, v.A);
    const log = mode === 'rules' || (mode === 'ct' && v.log);
    const absorb = mode === 'colour';
    const ddB = mode === 'ct' && v.dd ? data.dd : null;
    const est = mode === 'rules' ? rule().eps : 0;
    const total = (nm: number) => (absorb ? s.A(nm) : epsAt(bs, nmOf(nm), v.w));
    let yr: [number, number];
    if (log) yr = mode === 'rules' ? [-3, 5] : [-1, 5];
    else { let m = 0; for (let px = x0; px <= x1; px += 2) m = Math.max(m, total(nmAt(px))); yr = [0, Math.max(m, 1e-3) * 1.12]; }
    const Y = (e: number) => { const q = log ? Math.log10(Math.max(e, 1e-12)) : e; return y1 - (clamp((q - yr[0]) / (yr[1] - yr[0]), -0.02, 1.02)) * (y1 - y0); };
    // visible range
    const [va, vb] = [X(380), X(740)].sort((a, b) => a - b);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.max(va, x0), y0, Math.min(vb, x1) - Math.max(va, x0), y1 - y0);
    ctx.font = `12px ${FONT}`;
    ctx.lineWidth = 1;
    const ys = log ? Array.from({ length: yr[1] - yr[0] + 1 }, (_, i) => yr[0] + i) : tickValues(yr[0], yr[1], 5);
    for (const t of ys) {
      const y = Y(log ? 10 ** t : t);
      ctx.strokeStyle = GRID;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.textAlign = 'right';
      if (log) { ctx.fillText('10', x0 - 15, y); ctx.font = `9px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(num(t), x0 - 14, y - 5); ctx.font = `12px ${FONT}`; }
      else ctx.fillText(absorb || yr[1] < 5 ? num(t, yr[1] < 0.5 ? 2 : 1) : num(t), x0 - 7, y);
    }
    // strip with the spectral colours
    const strip = y1 + 2;
    for (let px = Math.max(va, x0); px < Math.min(vb, x1); px += 1) {
      const l = nmAt(px);
      const hue = clamp(l, 415, 690); // the fitted colour functions are not reliable in their tails
      const c = colourOf((q) => Math.exp(-(((q - hue) / 7) ** 2)), true, true).rgb;
      const f = clamp(Math.min((l - 370) / 50, (760 - l) / 90), 0.15, 1);
      ctx.fillStyle = `rgb(${c.map((q) => Math.round(q * f)).join(',')})`;
      ctx.fillRect(px, strip, 1.5, 8);
    }
    ctx.textAlign = 'center';
    for (const t of nmAxis ? tickValues(l0, l1, narrow ? 4 : 9) : tickValues(n0, n1, narrow ? 4 : 9)) {
      const px = X(nmAxis ? t : 1e7 / t);
      ctx.strokeStyle = LINE;
      ctx.beginPath(); ctx.moveTo(px, y1 + 10); ctx.lineTo(px, y1 + 15); ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.fillText(num(t), clamp(px, x0 + 8, x1 - 14), y1 + 24);
    }
    ctx.strokeStyle = MUTED;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(T(nmAxis ? 'axNm' : 'axCm'), (x0 + x1) / 2, y1 + 42);
    ctx.textAlign = 'left';
    ctx.fillText(T(absorb ? 'axA' : 'axEps'), Math.max(8, x0 - 44), y0 - 14);
    // curves
    const plot = (g: (nm: number) => number, color: string, lw: number, dash: number[] = []) => {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0 - 4, x1 - x0, y1 - y0 + 4); ctx.clip();
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
      ctx.beginPath();
      for (let px = x0; px <= x1; px += 1) { const y = Y(g(nmAt(px))); px === x0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y); }
      ctx.stroke();
      ctx.restore();
    };
    const mark = (b: Band, top: number, color: string, text: string, dy = 0) => {
      const px = X(nmOf(b.nu));
      if (px < x0 || px > x1) return;
      ctx.font = `12px ${FONT}`;
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = color; ctx.textAlign = 'left';
      ctx.strokeStyle = '#f7f9fb'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      const tx = clamp(px - tw / 2, x0 + 3, x1 - tw), ty = Math.max(y0 + 8, top - 11 - dy);
      ctx.strokeText(text, tx, ty); ctx.fillText(text, tx, ty);
    };
    if (ddB) { plot((nm) => epsAt([ddB], nmOf(nm), v.w), DD, 1.8, [6, 4]); if (log) mark(ddB, Y(ddB.eps), DD, `d–d  ε = ${nice(ddB.eps)}`); }
    if (bs.length > 1) for (const b of bs) plot((nm) => (absorb ? s.k : 1) * epsAt([b], nmOf(nm), v.w), '#7f9fad', 1.2, [4, 3]);
    plot(total, ACCENT, 2.6);
    const guess: Band = { nu: mode === 'rules' ? data.nu : 1e4, eps: est, kind: 'd-d', label: '' };
    if (est > 0) plot((nm) => epsAt([guess], nmOf(nm), v.w), RED, 3);
    let last = { x: -1e9, dy: 0 };
    for (const b of [...bs].sort((p, q) => nmOf(p.nu) * (nmAxis ? 1 : -1) - nmOf(q.nu) * (nmAxis ? 1 : -1))) {
      const px = X(nmOf(b.nu));
      const dy = px - last.x < 88 && last.dy === 0 ? 16 : 0;
      mark(b, Y(total(nmOf(b.nu))), ACCENT, `${nmAxis ? `${num(nmOf(b.nu))} nm` : num(b.nu)}${mode === 'rules' ? `  ε = ${nice(b.eps)}` : ''}`, dy);
      last = { x: px, dy };
    }
    // Miessler 11.3.1: 5 … 50 for octahedral spin-allowed d–d transitions, below 1 for spin-forbidden ones
    if (est > 0) mark(guess, Y(est), RED, `${T('model')}  ε ≈ ${nice(est)}`, 18);
    if (swatch) {
      const t = transmitted(s.A), a = absorbed(s.A);
      const sw = Math.min(150, (x1 - x0) / 2 - 12), sy = narrow ? y1 + 54 : y1 + 60, sh = 26;
      const none = t.C < 6 && t.L > 90;
      [[t.css, T('seen')], [none ? '#ffffff' : a.css, T('taken')]].forEach(([c, text], i) => {
        const sx = x0 + i * (sw + (narrow ? 14 : 130));
        ctx.fillStyle = c; ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
        ctx.fillStyle = INK; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left';
        if (narrow) ctx.fillText(text, sx, sy + sh + 11); else ctx.fillText(text, sx + sw + 8, sy + sh / 2);
      });
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /** small level scheme: from where to where the electron goes */
  const scheme = () => {
    const k = bands()[0].kind;
    if (mode !== 'ct') return '';
    const lv = (y: number, t: string, on: boolean) => `<line x1="24" x2="104" y1="${y}" y2="${y}" stroke="${on ? ACCENT : '#8d97a2'}" stroke-width="2.4"/><text x="112" y="${y + 4}" font-size="12" fill="${on ? INK : MUTED}">${esc(t)}</text>`;
    const ar = (a: number, b: number) => `<line x1="64" x2="64" y1="${a}" y2="${b + 8}" stroke="${RED}" stroke-width="2"/><path d="M64 ${b + 1} l-4.5 9 h9 z" fill="${RED}"/>`;
    const l = k === 'LMCT' || k === 'CT', m = k === 'MLCT';
    return `<svg viewBox="0 0 240 134" role="img" aria-label="${esc(T('scheme'))}">${lv(20, T('lst'), m)}${lv(66, T('met'), l || m)}${lv(116, T('lig'), l)}${k === 'LMCT' ? ar(116, 66) : m ? ar(66, 20) : ''}<text x="30" y="${m ? 47 : 96}" font-size="12" font-weight="600" fill="${RED}" text-anchor="middle">${k === 'CT' ? '' : k}</text></svg><p class="kfig">${esc(T('scheme'))}</p>`;
  };
  const set = async (p: ParamValues) => {
    v = { ...v, ...(p as Partial<typeof v>) };
    draw();
    const flag = (b: Band) => (b.epsNote ? ` <span class="tbd">${esc(T(b.epsNote))}</span>` : '');
    side.innerHTML = `${scheme()}<table class="ktab"><thead><tr><th>${esc(T('colBand'))}</th><th>${esc(T('colPos'))}</th><th>${esc(T('colEps'))}</th></tr></thead><tbody>${bands().map((b) => `<tr><td>${esc(b.label)}</td><td>${num(b.nu)} cm⁻¹<br>${num(nmOf(b.nu))} nm</td><td>${nice(b.eps)}${flag(b)}</td></tr>`).join('')}</tbody></table>${spec() ? `<p class="kfig">${esc(T('src') + spec()!.src)}</p>` : ''}`;
    pc.cv.setAttribute('aria-label', T('aria', { c: name() }));
  };
  const hue = (h: Hue) => T(h);
  const conclusion = () => {
    const out: string[] = [];
    const s = spec();
    if (mode === 'rules') {
      const r = rule();
      out.push(T(r.laporte === 'mixed' ? 'rLm' : r.laporte === 'vibronic' ? 'rL' : 'rLf'), T(r.spin === 'allowed' ? 'rSa' : r.spin === 'soc' ? 'rSs' : 'rSf'));
      const e = Math.max(...s!.bands.map((b) => b.eps));
      if (r.eps > 0) out.push(T('rE', { e: nice(r.eps) }), T('rRef', { c: s!.label, e: nice(e), r: nice(Number((e / r.eps).toPrecision(2))) }));
      else out.push(T('rZero'), T('rRef0', { c: s!.label, e: nice(e) }));
      out.push(s!.note);
      return out.join(' ');
    }
    const bs = bands();
    if (!s) out.push(T('cModel', { d: num(v.delta), l: num(nmOf(v.delta)) }));
    else out.push(T('cReal', { c: s.label, k: bs.length, l: bs.map((b) => num(nmOf(b.nu))).join(T('sep')) }));
    if (mode === 'ct') {
      const e = Math.max(...bs.map((b) => b.eps));
      out.push(bs.some((b) => b.epsNote === 'assumed') ? T('ctAssumed') : T('ctMax', { e: nice(e), d: nice(data.dd.eps), r: nice(Number((e / data.dd.eps).toPrecision(2))) }));
    }
    const { A } = scaled(bs, v.w, v.A);
    const t = transmitted(A), a = absorbed(A);
    out.push(hueName(t) === 'none' ? T('noColour') : T('colour', { a: hue(hueName(a)), t: hue(hueName(t)) }));
    if (s?.seen) out.push(T('really', { s: s.seen }));
    out.push(s ? s.note : mode === 'colour' ? data.model.note : '');
    return out.filter(Boolean).join(' ');
  };
  return {
    params, constrain, set, conclusion,
    canvas: () => pc.cv,
    hint: () => '',
    legend: () => mode === 'rules'
      ? `<div><span class="sw" style="background:${RED}"></span>${esc(T('legModel'))}</div><div><span class="sw" style="background:${ACCENT}"></span>${esc(T('legRef'))}</div>`
      : `<div><span class="sw" style="background:${ACCENT}"></span>${esc(T('legSum'))}</div><div><span class="sw" style="background:#7f9fad"></span>${esc(T('legBand'))}</div>${mode === 'ct' ? `<div><span class="sw" style="background:${DD}"></span>${esc(T('legDd'))}</div>` : ''}`,
    debug: () => {
      const s = scaled(bands(), v.w, v.A);
      const t = transmitted(s.A);
      return { mode, sys: v.sys, bands: bands().map((b) => +nmOf(b.nu).toFixed(1)), rgb: t.rgb, hue: hueName(t), absorbed: hueName(absorbed(s.A)), estimate: mode === 'rules' ? rule().eps : 0 };
    },
    destroy() {
      ro.disconnect();
      pc.cv.remove();
      side.innerHTML = '';
    },
  };
}
