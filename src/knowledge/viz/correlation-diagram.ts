// Visualization type "correlation-diagram" (2D canvas): levels against one parameter. Data model and the general
// "levels" mode: ../correlation.ts; Orgel and Tanabe–Sugano diagrams: states of dⁿ from ../dn.ts, computed once per
// configuration in a Web Worker and cached. Drag on the picture (or use the slider) to move the parameter.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { checkCorrelationData, checkCurves, fitOf, loadCurves, occupation, totals, valueAt, type CorrelationData, type CurveSet } from '../correlation.ts';
import { dnCurves, dnStates, groundState, maxSpin, seedModel, spinCrossover, stateLabel, sup, type DnCurves, type State } from '../dn.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { BOHR } from '../eht.ts';
import { orbitalScene, type OrbitalScene } from './orbital-scene.ts';
import { t } from '../../i18n/index.ts';
import DnWorker from './dn.worker.ts?worker&inline';
import { ACCENT, FONT, GRID, html, INK, LINE, MUTED, num, plain, plotCanvas, RED, richFill, richWidth, setControl, spread, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    config: 'd 电子数', x: '场强 Δ/B', ratio: '电子排斥之比 C/B', B: 'B / cm⁻¹', state: '高亮的态', other: '显示其他自旋多重度的态', complex: '配合物', free: '自由调节', case: '体系', electrons: '电子数', level: '高亮的能级', sum: '显示占据能级之和',
    td: '四面体场 Δt', oh: '八面体场 Δo', ion: '自由离子', axE: 'E / B（以自由离子基态谱项为零）', axT: 'E / B（以基态为零）', axX: 'Δ / B',
    hint: '在图上左右拖动，改变横坐标', hsls: '自旋态改变', hs: '高自旋', ls: '低自旋',
    legSpin: '与基态自旋相同（自旋允许）', legOther: '自旋不同（自旋禁阻）', legSel: '高亮的态', legArrow: '自旋允许的 d–d 跃迁', legLevel: '能级', legOcc: '占据', legSum: '占据能级之和', legSelL: '高亮的能级',
    colState: '态', colCfg: '平均 e 轨道电子数', colE: 'E / B', colBand: '谱带', colLevel: '能级', colElectrons: '电子', colObs: '实测', two: '双电子激发，弱',
    noBand: '没有自旋允许的 d–d 跃迁。', aria: '{n} 的能级图，横坐标 Δ/B = {x}，基态 {g}', ariaL: '{c}：{q} = {x}',
    gsO: 'd{e}，八面体场，Δo/B = {x}：基态 {g}。', gsT: 'd{e}，四面体场，Δt/B = {x}：基态 {g}。', gs0: 'd{e}，没有外场：基态是自由离子谱项 {g}。',
    bandsO: '自旋允许的跃迁有 {k} 个：{l}。', bent: '同为 {s} 的两个态互相排斥，曲线弯曲。', mirror: 'd{e} 在八面体场中的次序与 d{m} 在四面体场中的相同。', limit: '这个 d 电子数在 Δo/B ≈ {c} 处转为低自旋，Orgel 图只画高自旋的态，右侧超过这一点就不能用。',
    cfg: '基态中 e_g 轨道平均有 {a} 个电子。', cross: '自旋态改变处 Δo/B = {c}（C/B = {r}）；现在在{s}一侧。', noCross: '这个 d 电子数的基态自旋不随 Δ 改变。', sel: '{s} 来自自由离子谱项 {p}，比基态高 {e} B，即 {w} cm⁻¹（{l} nm）。', selF: '从基态到它自旋禁阻。', selA: '从基态到它自旋允许。',
    fit: '{c}：由实测谱带拟合得 Δo = {d} cm⁻¹，B = {b} cm⁻¹，Δo/B = {x}。', fitOff: '{c}：拟合值是 Δo/B = {x}、B = {b} cm⁻¹，现在的位置偏离了它。',
    at: '{q} = {x}：', homo: '{n} 个电子，最高占据能级是 {h}', gap: '，与最低空能级 {l} 相差 {g}', name: '（{n}）', best: '占据能级之和在 {q} = {x} 处最低。', lvl: '高亮的 {l}：{v}。', dot: '。', sep: '；', none: '无',
  },
  en: {
    config: 'Number of d electrons', x: 'Field strength Δ/B', ratio: 'Repulsion ratio C/B', B: 'B / cm⁻¹', state: 'Highlighted state', other: 'Show states of other spin multiplicity', complex: 'Complex', free: 'free choice', case: 'System', electrons: 'Electrons', level: 'Highlighted level', sum: 'Show sum of occupied levels',
    td: 'tetrahedral field Δt', oh: 'octahedral field Δo', ion: 'free ion', axE: 'E / B (zero: ground term of the free ion)', axT: 'E / B (zero: ground state)', axX: 'Δ / B',
    hint: 'Drag left or right on the plot to move the parameter', hsls: 'spin state changes', hs: 'high spin', ls: 'low spin',
    legSpin: 'same spin as the ground state (spin-allowed)', legOther: 'different spin (spin-forbidden)', legSel: 'highlighted state', legArrow: 'spin-allowed d–d transition', legLevel: 'level', legOcc: 'occupied', legSum: 'sum of occupied levels', legSelL: 'highlighted level',
    colState: 'State', colCfg: 'mean number of e electrons', colE: 'E / B', colBand: 'Band', colLevel: 'Level', colElectrons: 'Electrons', colObs: 'observed', two: 'two-electron excitation, weak',
    noBand: 'There is no spin-allowed d–d transition.', aria: 'Level diagram of {n}, Δ/B = {x}, ground state {g}', ariaL: '{c}: {q} = {x}',
    gsO: 'd{e}, octahedral field, Δo/B = {x}: ground state {g}.', gsT: 'd{e}, tetrahedral field, Δt/B = {x}: ground state {g}.', gs0: 'd{e} without a field: the ground state is the free-ion term {g}.',
    bandsO: 'Spin-allowed transitions: {k}: {l}.', bent: 'The two {s} states repel each other, so their curves bend.', mirror: 'The order for d{e} in an octahedral field is that of d{m} in a tetrahedral field.', limit: 'This configuration becomes low-spin at Δo/B ≈ {c}. An Orgel diagram shows high-spin states only and cannot be used beyond that point.',
    cfg: 'The ground state has {a} electrons in e_g on average.', cross: 'The spin state changes at Δo/B = {c} (C/B = {r}); this point is on the {s} side.', noCross: 'The spin of the ground state does not depend on Δ for this configuration.', sel: '{s} comes from the free-ion term {p} and lies {e} B above the ground state, {w} cm⁻¹ ({l} nm).', selF: 'The transition to it is spin-forbidden.', selA: 'The transition to it is spin-allowed.',
    fit: '{c}: the observed bands give Δo = {d} cm⁻¹, B = {b} cm⁻¹, Δo/B = {x}.', fitOff: '{c}: the fit gives Δo/B = {x}, B = {b} cm⁻¹; the present point is different.',
    at: '{q} = {x}: ', homo: '{n} electrons, highest occupied level {h}', gap: ', {g} below the lowest empty level {l}', name: ' ({n})', best: 'The sum of the occupied levels is lowest at {q} = {x}.', lvl: 'Highlighted {l}: {v}.', dot: '. ', sep: '; ', none: 'none',
  },
  ja: {
    config: 'd 電子数', x: '場の強さ Δ/B', ratio: '電子反発の比 C/B', B: 'B / cm⁻¹', state: '強調する状態', other: 'スピン多重度の異なる状態も表示', complex: '錯体', free: '自由に調整', case: '系', electrons: '電子数', level: '強調する準位', sum: '占有準位の和を表示',
    td: '四面体場 Δt', oh: '八面体場 Δo', ion: '自由イオン', axE: 'E / B（自由イオンの基底項を 0 とする）', axT: 'E / B（基底状態を 0 とする）', axX: 'Δ / B',
    hint: '図の上で左右にドラッグすると横軸の値が変わります', hsls: 'スピン状態の変化', hs: '高スピン', ls: '低スピン',
    legSpin: '基底状態と同じスピン（スピン許容）', legOther: '異なるスピン（スピン禁制）', legSel: '強調した状態', legArrow: 'スピン許容の d–d 遷移', legLevel: '準位', legOcc: '占有', legSum: '占有準位の和', legSelL: '強調した準位',
    colState: '状態', colCfg: 'e 軌道の平均電子数', colE: 'E / B', colBand: '吸収帯', colLevel: '準位', colElectrons: '電子', colObs: '実測', two: '二電子励起、弱い',
    noBand: 'スピン許容の d–d 遷移はありません。', aria: '{n} の準位図、Δ/B = {x}、基底状態 {g}', ariaL: '{c}：{q} = {x}',
    gsO: 'd{e}、八面体場、Δo/B = {x}：基底状態は {g}。', gsT: 'd{e}、四面体場、Δt/B = {x}：基底状態は {g}。', gs0: 'd{e}、場なし：基底状態は自由イオンの項 {g}。',
    bandsO: 'スピン許容遷移は {k} 個：{l}。', bent: '同じ {s} の二つの状態は反発し、曲線が曲がります。', mirror: '八面体場での d{e} の順序は、四面体場での d{m} と同じです。', limit: 'この電子数は Δo/B ≈ {c} で低スピンになります。Orgel 図は高スピンの状態だけを示すので、それより右では使えません。',
    cfg: '基底状態の e_g 軌道の平均電子数は {a}。', cross: 'スピン状態が変わるのは Δo/B = {c}（C/B = {r}）。今は{s}側です。', noCross: 'この電子数では基底状態のスピンは Δ によりません。', sel: '{s} は自由イオンの項 {p} に由来し、基底状態より {e} B、すなわち {w} cm⁻¹（{l} nm）高い状態です。', selF: '基底状態からの遷移はスピン禁制です。', selA: '基底状態からの遷移はスピン許容です。',
    fit: '{c}：実測の吸収帯から Δo = {d} cm⁻¹、B = {b} cm⁻¹、Δo/B = {x}。', fitOff: '{c}：当てはめの値は Δo/B = {x}、B = {b} cm⁻¹ で、今の位置とは異なります。',
    at: '{q} = {x}：', homo: '電子 {n} 個、最高被占準位は {h}', gap: '、最低空準位 {l} との差は {g}', name: '（{n}）', best: '占有準位の和は {q} = {x} で最小です。', lvl: '強調した {l}：{v}。', dot: '。', sep: '；', none: 'なし',
  },
  fi: {
    config: 'd-elektronien määrä', x: 'Kentän voimakkuus Δ/B', ratio: 'Repulsioiden suhde C/B', B: 'B / cm⁻¹', state: 'Korostettu tila', other: 'Näytä muun spinmultiplisiteetin tilat', complex: 'Kompleksi', free: 'vapaa valinta', case: 'Systeemi', electrons: 'Elektroneja', level: 'Korostettu taso', sum: 'Näytä miehitettyjen tasojen summa',
    td: 'tetraedrikenttä Δt', oh: 'oktaedrikenttä Δo', ion: 'vapaa ioni', axE: 'E / B (nolla: vapaan ionin perustermi)', axT: 'E / B (nolla: perustila)', axX: 'Δ / B',
    hint: 'Siirrä parametria vetämällä kuvaa sivusuunnassa', hsls: 'spintila vaihtuu', hs: 'korkeaspininen', ls: 'matalaspininen',
    legSpin: 'sama spin kuin perustilalla (spinsallittu)', legOther: 'eri spin (spinkielletty)', legSel: 'korostettu tila', legArrow: 'spinsallittu d–d-siirtymä', legLevel: 'taso', legOcc: 'miehitetty', legSum: 'miehitettyjen tasojen summa', legSelL: 'korostettu taso',
    colState: 'Tila', colCfg: 'e-elektronien keskimäärä', colE: 'E / B', colBand: 'Vyö', colLevel: 'Taso', colElectrons: 'Elektronit', colObs: 'mitattu', two: 'kahden elektronin viritys, heikko',
    noBand: 'Spinsallittuja d–d-siirtymiä ei ole.', aria: 'Tasokaavio: {n}, Δ/B = {x}, perustila {g}', ariaL: '{c}: {q} = {x}',
    gsO: 'd{e}, oktaedrikenttä, Δo/B = {x}: perustila {g}.', gsT: 'd{e}, tetraedrikenttä, Δt/B = {x}: perustila {g}.', gs0: 'd{e} ilman kenttää: perustila on vapaan ionin termi {g}.',
    bandsO: 'Spinsallittuja siirtymiä on {k}: {l}.', bent: 'Kaksi {s}-tilaa hylkivät toisiaan, joten käyrät taipuvat.', mirror: 'Järjestys d{e}:lle oktaedrikentässä on sama kuin d{m}:lle tetraedrikentässä.', limit: 'Tämä konfiguraatio muuttuu matalaspiniseksi, kun Δo/B ≈ {c}. Orgelin kaavio näyttää vain korkeaspiniset tilat, eikä sitä voi käyttää tämän kohdan jälkeen.',
    cfg: 'Perustilassa e_g-orbitaaleilla on keskimäärin {a} elektronia.', cross: 'Spintila vaihtuu, kun Δo/B = {c} (C/B = {r}); nyt ollaan puolella: {s}.', noCross: 'Perustilan spin ei tässä konfiguraatiossa riipu Δ:sta.', sel: '{s} on peräisin vapaan ionin termistä {p} ja on {e} B perustilan yläpuolella, {w} cm⁻¹ ({l} nm).', selF: 'Siirtymä siihen on spinkielletty.', selA: 'Siirtymä siihen on spinsallittu.',
    fit: '{c}: mitatuista vöistä saadaan Δo = {d} cm⁻¹, B = {b} cm⁻¹, Δo/B = {x}.', fitOff: '{c}: sovitus antaa Δo/B = {x}, B = {b} cm⁻¹; nykyinen kohta poikkeaa siitä.',
    at: '{q} = {x}: ', homo: '{n} elektronia, ylin miehitetty taso {h}', gap: ', ero alimpaan tyhjään tasoon {l} on {g}', name: ' ({n})', best: 'Miehitettyjen tasojen summa on pienin, kun {q} = {x}.', lvl: 'Korostettu {l}: {v}.', dot: '. ', sep: '; ', none: 'ei ole',
  },
});

// strings of the "levels" cases with spin states, measured geometries and the 3D picture beside the diagram
const U = dict({
  zh: { spin: '高自旋', exp: '参考值', best: '{s}的最低点：{q} = {x}。', sum: '占据能级之和', obs: '{n} 的参考值：{x}。', near: '两者相近。', far: '两者不符：这条曲线只是单电子能级之和，在这里不能预测准确的构型。', src: '参考值出处：', mult: '{m}，最高占据能级是 {h}', pair: '简并的两个轨道只画出一个。', shape: '高亮轨道的形状和此时的几何构型', unp: '未成对电子 {u} 个。', in: '在参考范围内。' },
  en: { spin: 'High spin', exp: 'reference', best: 'Lowest point of the {s}: {q} = {x}.', sum: 'sum of the occupied levels', obs: 'Reference value for {n}: {x}.', near: 'The two are close.', far: 'The two disagree: the curve is only a sum of one-electron energies and cannot predict the exact shape here.', src: 'Source of the reference value: ', mult: '{m}, highest occupied level {h}', pair: 'Only one orbital of the degenerate pair is drawn.', shape: 'Shape of the highlighted orbital and present geometry', unp: '{u} unpaired electrons.', in: 'This lies in the reference range.' },
  ja: { spin: '高スピン', exp: '参照値', best: '{s}は {q} = {x} で最小です。', sum: '占有準位の和', obs: '{n} の参照値：{x}。', near: '両者は近い値です。', far: '両者は一致しません。この曲線は一電子準位の和にすぎず、ここでは正確な構造を予測できません。', src: '参照値の出典：', mult: '{m}、最高被占準位は {h}', pair: '縮退した二つの軌道のうち一つだけを描いています。', shape: '強調した軌道の形と現在の構造', unp: '不対電子は {u} 個。', in: '参照範囲内です。' },
  fi: { spin: 'Korkeaspininen', exp: 'viitearvo', best: '{s}: pienin, kun {q} = {x}.', sum: 'Miehitettyjen tasojen summa', obs: 'Viitearvo, {n}: {x}.', near: 'Arvot ovat lähellä toisiaan.', far: 'Arvot eivät täsmää: käyrä on vain yksielektronienergioiden summa eikä ennusta tässä tarkkaa muotoa.', src: 'Viitearvon lähde: ', mult: '{m}, ylin miehitetty taso {h}', pair: 'Degeneroituneesta parista on piirretty vain toinen orbitaali.', shape: 'Korostetun orbitaalin muoto ja nykyinen geometria', unp: 'Parittomia elektroneja {u}.', in: 'Arvo on viitealueella.' },
});

const GREY = '#8d97a2';
const PALE = '#b4bec8';
const nOf = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && x !== '' && Number.isFinite(+x) ? +x : d);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as CorrelationData;
  const bad = checkCorrelationData(data);
  if (bad.length) throw new Error(bad.join('; '));
  // cases with a geometry: diagram and 3D picture side by side (on top of each other on a narrow stage)
  const split = data.mode === 'levels' && data.cases.some((c) => c.shape);
  if (split) host.innerHTML = '<div class="cdsplit"><div></div><div></div></div>';
  const [plotBox, shapeBox] = split ? ([...host.firstElementChild!.children] as HTMLElement[]) : [host, host];
  const pc = plotCanvas(plotBox);
  const scene = split ? orbitalScene(shapeBox, { dist: 7 }) : null;
  const inner = data.mode === 'levels' ? levels(data, pc, side, scene, host) : dn(data, pc, side);
  const ro = new ResizeObserver(() => inner.draw());
  ro.observe(host);
  // drag on the picture = move the slider "x"
  let down = false;
  const move = (e: PointerEvent) => {
    const x = inner.xAt(e.clientX - pc.cv.getBoundingClientRect().left);
    if (x !== null) setControl('x', x);
  };
  const onDown = (e: PointerEvent) => { down = true; pc.cv.setPointerCapture(e.pointerId); move(e); };
  const onMove = (e: PointerEvent) => { if (down) move(e); };
  const onUp = () => { down = false; };
  pc.cv.style.touchAction = 'pan-y';
  pc.cv.style.cursor = 'ew-resize';
  pc.cv.addEventListener('pointerdown', onDown);
  pc.cv.addEventListener('pointermove', onMove);
  pc.cv.addEventListener('pointerup', onUp);
  pc.cv.addEventListener('pointercancel', onUp);
  return {
    params: inner.params, constrain: inner.constrain, set: inner.set, conclusion: inner.conclusion, legend: inner.legend, debug: inner.debug,
    hint: () => T('hint'),
    canvas() {
      if (!scene) return pc.cv;
      scene.render(); // both pictures on one canvas for the PNG
      const a = pc.cv, b = scene.cv, row = plotBox.offsetTop === shapeBox.offsetTop;
      const out = document.createElement('canvas');
      out.width = row ? a.width + b.width : Math.max(a.width, b.width);
      out.height = row ? Math.max(a.height, b.height) : a.height + b.height;
      const g = out.getContext('2d')!;
      g.fillStyle = '#f7f9fb';
      g.fillRect(0, 0, out.width, out.height);
      g.drawImage(a, 0, 0);
      g.drawImage(b, row ? a.width : 0, row ? 0 : a.height);
      return out;
    },
    destroy() {
      ro.disconnect();
      inner.stop();
      scene?.destroy();
      if (split) host.innerHTML = '';
      pc.cv.remove();
      side.innerHTML = '';
    },
  };
}

interface Inner extends Pick<VizInstance, 'params' | 'constrain' | 'set' | 'conclusion' | 'debug'> {
  legend(): string; draw(): void; stop(): void;
  /** parameter value under a horizontal position (canvas px), rounded to the slider step */
  xAt(px: number): number | null;
}
type Pc = ReturnType<typeof plotCanvas>;
interface Frame { x0: number; x1: number; y0: number; y1: number; X(v: number): number; Y(v: number): number; back(px: number): number }

/** axes with ticks; returns the coordinate functions */
function frame(pc: Pc, box: { x0: number; x1: number; y0: number; y1: number }, xr: [number, number], yr: [number, number], opt: { xl: string; yl: string; xt?: number; yt?: number; absX?: boolean; xd?: number; yd?: number }): Frame {
  const { ctx } = pc;
  const { x0, x1, y0, y1 } = box;
  const X = (v: number) => x0 + ((v - xr[0]) / (xr[1] - xr[0])) * (x1 - x0);
  const Y = (v: number) => y1 - ((v - yr[0]) / (yr[1] - yr[0])) * (y1 - y0);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 1;
  for (const t of tickValues(yr[0], yr[1], opt.yt ?? 6)) {
    ctx.strokeStyle = GRID;
    ctx.beginPath(); ctx.moveTo(x0, Y(t)); ctx.lineTo(x1, Y(t)); ctx.stroke();
    ctx.fillStyle = MUTED; ctx.textAlign = 'right';
    ctx.fillText(num(t, opt.yd ?? 0), x0 - 7, Y(t));
  }
  ctx.textAlign = 'center';
  for (const t of tickValues(xr[0], xr[1], opt.xt ?? 6)) {
    ctx.strokeStyle = LINE;
    ctx.beginPath(); ctx.moveTo(X(t), y1); ctx.lineTo(X(t), y1 + 4); ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.fillText(num(opt.absX ? Math.abs(t) : t, opt.xd ?? 0), X(t), y1 + 14);
  }
  ctx.strokeStyle = MUTED;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(opt.xl, (x0 + x1) / 2, y1 + 32);
  ctx.textAlign = 'left';
  ctx.fillText(opt.yl, Math.max(8, x0 - 40), y0 - 14);
  return { ...box, X, Y, back: (px) => xr[0] + ((px - x0) / (x1 - x0)) * (xr[1] - xr[0]) };
}
/** a curve clipped to the frame */
function curve(ctx: CanvasRenderingContext2D, f: Frame, x: number[], y: number[], from = 0, to = x.length - 1) {
  ctx.save();
  ctx.beginPath(); ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0 + 1); ctx.clip();
  ctx.beginPath();
  for (let i = from; i <= to; i++) i === from ? ctx.moveTo(f.X(x[i]), f.Y(y[i])) : ctx.lineTo(f.X(x[i]), f.Y(y[i]));
  ctx.stroke();
  ctx.restore();
}
function arrow(ctx: CanvasRenderingContext2D, x: number, ya: number, yb: number, color: string) {
  const s = Math.sign(yb - ya) || -1;
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, yb - s * 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x - 4, yb - s * 8); ctx.lineTo(x + 4, yb - s * 8); ctx.closePath(); ctx.fill();
}
const guide = (ctx: CanvasRenderingContext2D, f: Frame, x: number) => { ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(f.X(x), f.y0); ctx.lineTo(f.X(x), f.y1); ctx.stroke(); };

/* ---------- Orgel and Tanabe–Sugano diagrams ---------- */
function dn(data: Extract<CorrelationData, { mode: 'orgel' | 'tanabe' }>, pc: Pc, side: HTMLElement): Inner {
  const tan = data.mode === 'tanabe';
  const R = data.range;
  let v = { cx: 'free', n: data.configs[0], x: 10, ratio: data.ratio, B: 800, sel: '', other: true };
  let cur: DnCurves | null = null;
  let f: Frame | null = null;
  const cache = new Map<string, DnCurves>();
  let worker: Worker | null = null;
  let seq = 0;
  const waiting = new Map<number, (c: DnCurves | null) => void>();
  try {
    worker = new DnWorker();
    worker.onmessage = (ev) => { seedModel(ev.data.model); waiting.get(ev.data.id)?.(ev.data.curves); waiting.delete(ev.data.id); };
    worker.onerror = () => { worker = null; waiting.forEach((ok) => ok(null)); waiting.clear(); }; // compute here instead
  } catch { worker = null; }
  const curves = async (n: number, ratio: number): Promise<DnCurves> => {
    const key = `${n}|${ratio.toFixed(2)}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const q = { n, ratio, lo: tan ? 0 : -R, hi: R, steps: 80, only: tan ? undefined : maxSpin(n) };
    const sent = worker ? await new Promise<DnCurves | null>((ok) => { const id = ++seq; waiting.set(id, ok); worker!.postMessage({ id, ...q }); }) : null;
    const c = sent ?? dnCurves(q.n, q.ratio, q.lo, q.hi, q.steps, q.only);
    cache.set(key, c);
    return c;
  };
  const complexes = tan ? data.complexes : [];
  const label = (s: { S: number; sym: State['sym']; key: string }, x = v.x) => {
    const base = stateLabel(s.S, s.sym, x >= 0);
    // two states with the same label: add the free-ion term, as in ³T1g(F) and ³T1g(P)
    const twins = cur!.states.filter((o) => o.S === s.S && o.sym === s.sym);
    const me = cur!.states.find((o) => o.key === s.key)!;
    return twins.length > 1 ? `${base}(${me.parent.replace(/^\D/, '')}${twins.filter((o) => o.parent === me.parent).length > 1 ? `, ${me.index}` : ''})` : base;
  };
  const now = () => { const st = dnStates(v.n, v.x, v.ratio, tan ? undefined : maxSpin(v.n)); return { st, g: groundState(st) }; };
  /** states reached by spin-allowed transitions, from below */
  const allowed = (p: ReturnType<typeof now>) => p.st.filter((s) => s.S === p.g.S && s.key !== p.g.key && s.E - p.g.E > 1e-6).sort((a, b) => a.E - b.E);
  const YMAX = 72;

  const constrain = (p: ParamValues): ParamValues => {
    let n = clamp(Math.round(nOf(p.n, v.n)), Math.min(...data.configs), Math.max(...data.configs));
    if (!data.configs.includes(n)) n = data.configs[0];
    let x = clamp(nOf(p.x, v.x), tan ? 0 : -R, R);
    let B = clamp(nOf(p.B, v.B), 300, 1200);
    let cx = String(p.cx ?? 'free');
    const c = complexes.find((q) => q.id === cx);
    if (!c) cx = 'free';
    else if (cx !== v.cx) { const q = fitOf(c); n = c.n; x = Math.round(q.delta * 10) / 10; B = Math.round(q.B); } // jump to the fitted point
    else if (n !== c.n) cx = 'free';
    const out: ParamValues = { n, x, ratio: clamp(nOf(p.ratio, v.ratio), 3.5, 5.5), sel: String(p.sel ?? '') };
    if (tan) Object.assign(out, { cx, B, other: p.other !== false });
    return out;
  };
  const params = (): ParamSpec[] => {
    const out: ParamSpec[] = [];
    if (complexes.length) out.push({ id: 'cx', label: T('complex'), type: 'select', options: [{ value: 'free', label: T('free') }, ...complexes.map((c) => ({ value: c.id, label: `${c.label} d${sup(c.n)}` }))] });
    out.push({ id: 'n', label: T('config'), type: 'select', options: data.configs.map((n) => ({ value: String(n), label: `d${sup(n)}` })) });
    out.push({ id: 'x', label: T('x'), type: 'range', min: tan ? 0 : -R, max: R, step: tan ? 0.1 : 0.5 });
    if (tan) {
      out.push({ id: 'ratio', label: T('ratio'), type: 'range', min: 3.5, max: 5.5, step: 0.1 }, { id: 'B', label: T('B'), type: 'int', min: 300, max: 1200, step: 1 });
    }
    const opts = cur ? [...cur.states].filter((s) => !tan || Math.min(...s.E.map((e, i) => e - Math.min(...cur!.states.map((q) => q.E[i])))) < YMAX).sort((a, b) => b.S - a.S || a.E[0] - b.E[0]) : [];
    out.push({ id: 'sel', label: T('state'), type: 'select', options: [{ value: '', label: '—' }, ...opts.map((s) => ({ value: s.key, label: plain(label(s, tan ? 1 : v.x)) }))] });
    if (tan) out.push({ id: 'other', label: T('other'), type: 'toggle' });
    return out;
  };

  const draw = () => {
    if (!cur) return;
    const { W, H, narrow } = pc.begin();
    const { ctx } = pc;
    const c = cur;
    const base = c.x.map((_, i) => Math.min(...c.states.map((s) => s.E[i])));
    const zero = c.states.map((s) => valueAt(c.x, s.E, 0)).reduce((a, b) => Math.min(a, b));
    const Y = c.states.map((s) => s.E.map((e, i) => e - (tan ? base[i] : zero)));
    const flat = Y.flat();
    const yr: [number, number] = tan ? [0, YMAX] : [Math.min(...flat) * 1.06 - 1, Math.max(...flat) * 1.06 + 1];
    const size = narrow ? 11 : 13;
    const box = { x0: narrow ? (tan ? 58 : 74) : 104, x1: W - (narrow ? 62 : 118), y0: narrow ? 122 : 136, y1: H - (narrow ? (tan ? 176 : 190) : 84) };
    f = frame(pc, box, tan ? [0, R] : [-R, R], yr, { xl: tan ? T('axX').replace('Δ', 'Δo') : T('axX'), yl: T(tan ? 'axT' : 'axE'), absX: true, xt: narrow ? 4 : 8 });
    const p = now();
    const S0 = p.g.S;
    // spin of the ground state in each part of the range
    const gsSpin = (i: number) => { let k = 0; c.states.forEach((s, j) => { if (s.E[i] < c.states[k].E[i] - 1e-7) k = j; }); return c.states[k].S; };
    const icross = c.cross === null ? -1 : c.x.indexOf(c.cross);
    const segs: [number, number][] = icross > 0 ? [[0, icross], [icross, c.x.length - 1]] : [[0, c.x.length - 1]];
    const S = Math.max(...c.states.map((s) => s.S));
    // states of other spin first, then the spin-allowed ones, the highlighted one last
    for (const pass of [0, 1, 2]) for (const [a, b] of segs) {
      const Sg = tan ? gsSpin(Math.floor((a + b) / 2)) : S;
      c.states.forEach((s, j) => {
        const on = s.key === v.sel, same = s.S === Sg;
        if ((on ? 2 : same ? 1 : 0) !== pass || (!same && !on && !v.other)) return;
        ctx.strokeStyle = on ? RED : same ? ACCENT : PALE;
        ctx.lineWidth = on ? 3 : same ? 2.2 : 1.1;
        ctx.setLineDash(same ? [] : [5, 3]);
        curve(ctx, f!, c.x, Y[j], a, b);
        ctx.setLineDash([]);
      });
    }
    ctx.strokeStyle = GREY;
    ctx.lineWidth = 1;
    if (icross > 0) { // vertical line where the spin of the ground state changes
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(f.X(c.cross!), f.y0); ctx.lineTo(f.X(c.cross!), f.y1); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `${size - 1}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = MUTED;
      const ty = f.y0 - (narrow ? 30 : 14); // above the frame, clear of the curves
      ctx.textAlign = 'right'; ctx.fillText(T('hs'), f.X(c.cross!) - 6, ty);
      ctx.textAlign = 'left'; ctx.fillText(T('ls'), f.X(c.cross!) + 6, ty);
    }
    if (!tan) {
      ctx.beginPath(); ctx.moveTo(f.X(0), f.y0); ctx.lineTo(f.X(0), f.y1); ctx.stroke();
      ctx.font = `${size}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = MUTED; ctx.textAlign = 'center';
      ctx.fillText(narrow ? 'Δt' : `← ${T('td')}`, (f.x0 + f.X(0)) / 2, f.y1 + 48);
      ctx.fillText(narrow ? 'Δo' : `${T('oh')} →`, (f.x1 + f.X(0)) / 2, f.y1 + 48);
    }
    // labels: right end, left end
    type Lab = { y: number; at: number; text: string; bold: boolean; color: string };
    const endLabels = (i: number, oct: boolean, px: number, align: 'left' | 'right') => {
      const Sg = tan ? gsSpin(i) : S;
      const main: Lab[] = [], rest: Lab[] = [];
      c.states.forEach((s, j) => {
        const y = Y[j][i];
        if (y > yr[1] || y < yr[0]) return;
        const on = s.key === v.sel, same = s.S === Sg;
        if (!same && !on && !v.other) return;
        (same || on ? main : rest).push({ y: f!.Y(y), at: f!.Y(y), text: label(s, oct ? 1 : -1), bold: on, color: on ? RED : same ? ACCENT : MUTED });
      });
      const gap = size + 3;
      // labels of other states only where there is room
      for (const r of rest.sort((a, b) => b.y - a.y)) if (main.every((m) => Math.abs(m.at - r.y) >= gap)) main.push(r);
      for (const l of spread(main, gap, f!.y0, f!.y1)) {
        ctx.strokeStyle = PALE; ctx.lineWidth = 1;
        const s = align === 'left' ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(px + s * 2, l.at); ctx.lineTo(px + s * 9, l.y); ctx.stroke();
        richFill(ctx, l.text, px + s * 11, l.y, size, { align, bold: l.bold, color: l.color });
      }
    };
    endLabels(c.x.length - 1, true, f.x1, 'left');
    if (tan) { // free-ion terms on the left
      const terms = new Map<string, number>();
      c.states.forEach((s, j) => { if (Y[j][0] <= yr[1] && (v.other || s.S === S)) terms.set(`${s.parent}|${Y[j][0].toFixed(3)}`, Y[j][0]); });
      const ls = [...terms].map(([k, y]) => ({ y: f!.Y(y), at: f!.Y(y), text: k.split('|')[0] })).sort((a, b) => b.at - a.at);
      const kept: typeof ls = [];
      for (const l of ls) { const near = kept.find((q) => Math.abs(q.at - l.at) < size + 1); if (near) near.text += ` ${l.text}`; else kept.push(l); }
      for (const l of kept) {
        while (richWidth(ctx, l.text, size - 1) > (narrow ? 26 : 62) && l.text.includes(' ')) l.text = l.text.slice(0, l.text.lastIndexOf(' ')).replace(/…$/, '') + '…';
        richFill(ctx, l.text, f.x0 - (narrow ? 26 : 32), l.at, size - 1, { align: 'right', color: ACCENT });
      }
    } else endLabels(0, false, f.x0 - (narrow ? 22 : 28), 'right');
    // spin-allowed states that leave the frame at the top are named there (only while they are few)
    const last = c.x.length - 1;
    const leaving = tan ? c.states.map((s, j) => ({ s, j })).filter(({ s, j }) => s.S === gsSpin(last) && Y[j][last] > yr[1] && Y[j][0] <= yr[1]) : [];
    if (leaving.length <= 2) for (const { s, j } of leaving) {
      const i = Y[j].findIndex((y) => y > yr[1]);
      const px = f.X(c.x[i - 1] + ((yr[1] - Y[j][i - 1]) / (Y[j][i] - Y[j][i - 1])) * (c.x[i] - c.x[i - 1]));
      richFill(ctx, label(s, 1), px, f.y0 - 12, size, { align: 'center', bold: s.key === v.sel, color: s.key === v.sel ? RED : ACCENT });
    }
    // current position: guide, states, spin-allowed transitions (the lowest three and the highlighted one)
    guide(ctx, f, v.x);
    const off = tan ? p.g.E : zero;
    const ups = allowed(p).filter((s) => s.E - off <= yr[1]).filter((s, i) => i < 3 || s.key === v.sel);
    const gx = f.X(v.x), flip = gx > (f.x0 + f.x1) / 2 ? -1 : 1;
    ups.forEach((s, i) => arrow(ctx, gx + flip * (9 + i * 11), f!.Y(p.g.E - off), f!.Y(s.E - off), s.key === v.sel ? RED : INK));
    for (const s of p.st) {
      if (s.E - off > yr[1] || (s.S !== S0 && s.key !== v.sel)) continue;
      ctx.fillStyle = s.key === v.sel ? RED : ACCENT;
      ctx.beginPath(); ctx.arc(gx, f.Y(s.E - off), s.key === p.g.key ? 5.5 : 4, 0, 2 * Math.PI); ctx.fill();
    }
  };

  const nm = (nu: number) => num(1e7 / nu, 0);
  const set = async (p: ParamValues) => {
    v = { ...v, ...(p as Partial<typeof v>) };
    const { n, ratio } = v;
    const c = await curves(n, ratio);
    if (n !== v.n || ratio !== v.ratio) return; // a newer request is on its way
    const fresh = cur !== c;
    cur = c;
    if (v.sel && !c.states.some((s) => s.key === v.sel)) v.sel = '';
    if (fresh) refreshSelect();
    draw();
    const q = now();
    const up = allowed(q).filter((s) => !tan || s.E - q.g.E < 2 * YMAX);
    const cx = complexes.find((k) => k.id === v.cx);
    const row = (s: State, g: boolean) => {
      const e = s.E - q.g.E;
      const obs = cx?.bands.find((b) => b.key === s.key);
      return `<tr${s.key === v.sel ? ' class="cur"' : ''}><td>${html(label(s), esc)}${!g && Math.abs(s.eg - q.g.eg) > 1.5 ? ` <small>${esc(T('two'))}</small>` : ''}</td><td>${num(e, 1)}</td><td>${num(s.eg, 2)}</td>${tan ? `<td>${g ? '—' : `${num(e * v.B, 0)} cm⁻¹<br>${nm(e * v.B)} nm`}</td>` : ''}${cx ? `<td>${obs ? num(obs.nu) : '—'}</td>` : ''}</tr>`;
    };
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colState'))}</th><th>${esc(T('colE'))}</th><th>${esc(T('colCfg'))}</th>${tan ? `<th>${esc(T('colBand'))}</th>` : ''}${cx ? `<th>${esc(T('colObs'))}</th>` : ''}</tr></thead><tbody>${[row(q.g, true), ...up.slice(0, 8).map((s) => row(s, false))].join('')}</tbody></table>${cx ? `<p class="kfig">${esc(cx.src)}</p>` : ''}`;
    pc.cv.setAttribute('aria-label', T('aria', { n: `d${sup(v.n)}`, x: num(Math.abs(v.x), 1), g: plain(label(q.g)) }));
  };
  /** the option list depends on the computed states, which arrive after the controls were drawn */
  const refreshSelect = () => {
    const el = document.querySelector<HTMLSelectElement>('.kparams select[data-p="sel"]');
    const spec = params().find((q) => q.id === 'sel');
    if (!el || !spec) return;
    el.innerHTML = spec.options!.map((o) => `<option value="${esc(o.value)}"${o.value === v.sel ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  };
  const conclusion = () => {
    if (!cur) return '';
    const q = now();
    const up = allowed(q);
    const out: string[] = [];
    const name = (s: State) => plain(label(s));
    const free = Math.abs(v.x) < 1e-9;
    out.push(free ? T('gs0', { e: sup(v.n), g: cur.states.find((s) => s.key === q.g.key)!.parent }) : T(v.x > 0 ? 'gsO' : 'gsT', { e: sup(v.n), x: num(Math.abs(v.x), 1), g: name(q.g) }));
    if (!up.length) out.push(T('noBand'));
    else if (!tan && !free) out.push(T('bandsO', { k: up.length, l: up.map((s) => `${name(s)} ${num(s.E - q.g.E, 1)} B`).join(T('sep')) }));
    if (!tan) {
      const twin = cur.states.find((s) => cur!.states.some((o) => o.key !== s.key && o.sym === s.sym));
      if (twin && !free) out.push(T('bent', { s: plain(stateLabel(twin.S, twin.sym, v.x >= 0)) }));
      if (v.n !== 5) out.push(T('mirror', { e: sup(v.n), m: sup(10 - v.n) }));
      const lim = limitOf(v.n);
      if (lim !== null) out.push(T('limit', { c: num(lim, 0) }));
      const sel = cur.states.find((s) => s.key === v.sel);
      if (sel) out.push(T('lvl', { l: plain(label(sel)), v: `${num(q.st.find((s) => s.key === sel.key)!.E - q.g.E, 1)} B` }));
      return out.join(' ');
    }
    const cx = complexes.find((k) => k.id === v.cx);
    if (cx) {
      const fit = fitOf(cx);
      const near = Math.abs(fit.delta - v.x) < 0.51 && Math.abs(fit.B - v.B) < 11;
      out.push(T(near ? 'fit' : 'fitOff', { c: cx.label, d: num(Math.round(fit.Delta / 10) * 10), b: num(fit.B), x: num(fit.delta, 1) }));
      if (cx.note) out.push(cx.note);
    }
    out.push(T('cfg', { a: num(q.g.eg, 2) }));
    if (v.n >= 4 && v.n <= 7 && cur.cross !== null) out.push(T('cross', { c: num(cur.cross, 1), r: num(v.ratio, 1), s: T(v.x < cur.cross ? 'hs' : 'ls') }));
    else out.push(T('noCross'));
    const sel = q.st.find((s) => s.key === v.sel);
    if (sel && sel.key !== q.g.key) {
      const e = sel.E - q.g.E;
      if (e > 1e-6) out.push(T('sel', { s: name(sel), p: cur.states.find((s) => s.key === sel.key)!.parent, e: num(e, 1), w: num(Math.round((e * v.B) / 10) * 10), l: nm(e * v.B) }), T(sel.S === q.g.S ? 'selA' : 'selF'));
    }
    return out.join(' ');
  };
  const limits = new Map<number, number | null>();
  /** where the spin changes for the Orgel configurations d⁴ … d⁷ (known from the full calculation, C/B as given) */
  const limitOf = (n: number) => {
    if (n < 4 || n > 7) return null;
    if (!limits.has(n)) limits.set(n, spinCrossover(n, data.ratio));
    return limits.get(n)!;
  };
  return {
    params, constrain, set, conclusion, draw,
    legend: () => `<div><span class="sw" style="background:${ACCENT}"></span>${esc(T('legSpin'))}</div>${tan ? `<div><span class="sw" style="background:${PALE}"></span>${esc(T('legOther'))}</div>` : ''}<div><span class="sw" style="background:${RED}"></span>${esc(T('legSel'))}</div><div>↑ ${esc(T('legArrow'))}</div>`,
    xAt: (px) => (f ? clamp(Math.round(f.back(px) * 2) / 2, tan ? 0 : -R, R) : null),
    debug: () => {
      if (!cur) return { ready: false };
      const q = now();
      return { n: v.n, x: v.x, ratio: v.ratio, ground: q.g.key, cross: cur.cross ?? 0, states: cur.states.length, allowed: allowed(q).map((s) => ({ key: s.key, E: +(s.E - q.g.E).toFixed(3) })), sel: v.sel };
    },
    stop() { worker?.terminate(); waiting.clear(); },
  };
}

/* ---------- general levels ---------- */
function levels(data: Extract<CorrelationData, { mode: 'levels' }>, pc: Pc, side: HTMLElement, scene: OrbitalScene | null, host: HTMLElement): Inner {
  const sets = new Map<string, CurveSet>();
  type Case = (typeof data.cases)[number];
  let ex: Record<string, number> = {}; // further sliders of the case
  let high = false;
  let shown = '', viewed = '', busy = 0;
  const keyOf = (id: string, e: Record<string, number>) => `${id}|${Object.values(e).join()}`;
  const exOf = (k: Case, p: ParamValues, fresh: boolean): Record<string, number> => Object.fromEntries((k.extra ?? []).map((q) => [q.id, fresh ? q.start : clamp(nOf(p[q.id], q.start), q.min, q.max)]));
  const isHigh = (k: Case, p: ParamValues, fresh: boolean) => !!k.spins && (fresh || p.high === undefined ? k.spins.start === 'high' : p.high === true);
  /** measured geometry for the present electron number and spin state */
  const example = () => c().examples?.find((q) => q.e === v.e && (q.high === undefined || q.high === high));
  const caseOf = (id: unknown) => data.cases.find((c) => c.id === id) ?? data.cases[0];
  let v = { case: data.cases[0].id, x: NaN, e: -1, sel: '', sum: true };
  let cur: CurveSet | null = null;
  let f: Frame | null = null;
  const c = () => caseOf(v.case);
  const xd = () => c().x.digits ?? 0;
  const step = () => c().x.step ?? 10 ** -xd();
  const range = (id: string): [number, number] | null => { const s = sets.get([...sets.keys()].find((q) => q.startsWith(`${id}|`)) ?? ''); return s ? [s.x[0], s.x[s.x.length - 1]] : null; };

  const constrain = (p: ParamValues): ParamValues => {
    const k = caseOf(p.case);
    const changed = k.id !== v.case;
    const r = range(k.id);
    const start = k.x.start ?? r?.[0] ?? 0;
    let x = changed ? start : nOf(p.x, Number.isFinite(v.x) ? v.x : start);
    if (r) x = clamp(x, r[0], r[1]);
    const out: ParamValues = { case: k.id, x, sel: changed ? (k.sel ?? '') : String(p.sel ?? k.sel ?? ''), ...exOf(k, p, changed) };
    if (k.spins) out.high = isHigh(k, p, changed);
    if (k.electrons) out.e = clamp(Math.round(changed ? k.electrons.start : nOf(p.e, k.electrons.start)), k.electrons.min, k.electrons.max);
    if (k.sum) out.sum = p.sum !== false;
    return out;
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const k = caseOf(p.case);
    const s = sets.get(keyOf(k.id, exOf(k, p, false)));
    const r = range(k.id) ?? [Number(p.x), Number(p.x)];
    const out: ParamSpec[] = [];
    if (data.cases.length > 1) out.push({ id: 'case', label: T('case'), type: 'select', options: data.cases.map((q) => ({ value: q.id, label: q.label })) });
    out.push({ id: 'x', label: k.x.label + (k.x.unit ? ` / ${k.x.unit}` : ''), type: (k.x.digits ?? 0) === 0 && Number.isInteger(r[0]) ? 'int' : 'range', min: r[0], max: r[1], step: k.x.step ?? 10 ** -(k.x.digits ?? 0) });
    if (k.electrons) out.push({ id: 'e', label: k.electrons.label ?? T('electrons'), type: 'int', min: k.electrons.min, max: k.electrons.max, step: k.electrons.step ?? 1 });
    if (k.spins) out.push({ id: 'high', label: U('spin'), type: 'toggle' });
    for (const q of k.extra ?? []) out.push({ id: q.id, label: q.label, type: 'range', min: q.min, max: q.max, step: q.step });
    out.push({ id: 'sel', label: T('level'), type: 'select', options: [{ value: '', label: '—' }, ...(s?.curves ?? []).map((q) => ({ value: q.id, label: plain(q.label) + (q.alias ? ` · ${q.alias}` : '') }))] });
    if (k.sum) out.push({ id: 'sum', label: T('sum'), type: 'toggle' });
    return out;
  };
  const point = () => {
    const E = cur!.curves.map((q) => valueAt(cur!.x, q.y, v.x));
    const occ = c().electrons ? occupation(c(), cur!, E, v.e, high) : E.map(() => 0);
    return { E, occ };
  };
  const draw = () => {
    if (!cur) return;
    const { W, H, narrow: small } = pc.begin();
    const narrow = scene ? host.clientWidth <= 640 : small;
    const { ctx } = pc;
    const s = cur, k = c();
    const size = narrow ? 11 : 13;
    const all = s.curves.flatMap((q) => q.y);
    const pad = (Math.max(...all) - Math.min(...all)) * 0.07 || 1;
    const bottom = H - (scene ? (narrow ? 44 : 60) : narrow ? 140 : 84);
    const withSum = !!k.sum && v.sum && !!k.electrons && !(scene && narrow);
    const split = withSum ? bottom - (narrow ? 86 : 120) : bottom;
    const endOf = (q: CurveSet['curves'][number], i: number) => q.ends?.[i ? 1 : 0] ?? q.label;
    const lw = Math.max(...s.curves.flatMap((q) => [richWidth(ctx, endOf(q, 0), size), richWidth(ctx, endOf(q, 1), size)]));
    ctx.font = `12px ${FONT}`;
    const tw = Math.max(...tickValues(Math.min(...all), Math.max(...all), 6).map((q) => ctx.measureText(num(q, k.y.digits ?? 0)).width)) + 12; // room for the numbers of the axis
    const x0 = lw + tw + 18, x1 = W - lw - 26, y0 = scene && narrow ? 100 : 122;
    const xr: [number, number] = [s.x[0], s.x[s.x.length - 1]];
    const xl = withSum ? '' : k.x.label + (k.x.unit ? ` / ${k.x.unit}` : '');
    f = frame(pc, { x0, x1, y0, y1: split - (withSum ? 40 : 0) }, xr, [Math.min(...all) - pad, Math.max(...all) + pad], { xl, yl: k.y.label + (k.y.unit ? ` / ${k.y.unit}` : ''), xt: narrow ? 4 : 7, xd: k.x.digits, yd: k.y.digits });
    ctx.font = `${size}px "Segoe UI", system-ui, sans-serif`;
    if (k.ends) { ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.fillText(k.ends[0], x0 + 4, y0 + 6); ctx.textAlign = 'right'; ctx.fillText(k.ends[1], x1 - 4, y0 + 6); }
    for (const m of k.x.marks ?? []) {
      ctx.strokeStyle = GREY; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(f.X(m.x), y0 + 14); ctx.lineTo(f.X(m.x), f.y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = MUTED; ctx.textAlign = 'center'; ctx.fillText(m.label, f.X(m.x), y0 + 6);
    }
    const obs = example();
    if (obs?.x) { // measured value or range
      const [a, z] = obs.x.map((q) => f!.X(q));
      ctx.fillStyle = 'rgba(192, 122, 0, 0.18)'; ctx.fillRect(a - 1.5, y0 + 14, Math.max(3, z - a), f.y1 - y0 - 14);
      ctx.fillStyle = '#8a5800'; ctx.textAlign = 'center'; ctx.fillText(U('exp'), clamp((a + z) / 2, x0 + 14, x1 - 14), f.y1 - 8);
    }
    const p = point();
    const col = (i: number) => (s.curves[i].id === v.sel ? RED : !k.electrons || p.occ[i] ? ACCENT : GREY);
    s.curves.forEach((q, i) => { ctx.strokeStyle = col(i); ctx.lineWidth = q.id === v.sel ? 3 : 2.1; curve(ctx, f!, s.x, q.y); });
    for (const [i, px, align] of [[0, x0 - tw, 'right'], [s.x.length - 1, x1, 'left']] as const)
      // levels that meet at this end under one name get one label
      for (const l of spread(s.curves.map((q, j) => ({ y: f!.Y(q.y[i]), at: f!.Y(q.y[i]), q, j })).filter((l, _, all) => !all.some((o) => (o.q.id === v.sel || (o.j < l.j && l.q.id !== v.sel)) && o.j !== l.j && endOf(o.q, i) === endOf(l.q, i) && Math.abs(o.at - l.at) < 5)), size + 3, y0, f.y1)) {
        if (align === 'left') { ctx.strokeStyle = PALE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + 2, l.at); ctx.lineTo(px + 9, l.y); ctx.stroke(); }
        richFill(ctx, endOf(l.q, i), px + (align === 'left' ? 11 : -4), l.y, size, { align, bold: l.q.id === v.sel, color: col(l.j) === GREY ? MUTED : col(l.j) });
      }
    guide(ctx, f, v.x);
    const gx = f.X(v.x);
    s.curves.forEach((_, i) => { // level at the current value, with its electrons
      const y = f!.Y(p.E[i]);
      ctx.fillStyle = col(i);
      ctx.beginPath(); ctx.arc(gx, y, 4, 0, 2 * Math.PI); ctx.fill();
    });
    // electrons beside the levels, moved apart where levels are close, on the left near the right end
    const left = gx > x1 - 60;
    ctx.font = `bold ${size - 1}px ${FONT}`;
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillStyle = INK;
    for (const l of spread(s.curves.map((q, i) => ({ y: f!.Y(p.E[i]) - 8, n: p.occ[i], half: (q.cap ?? 2) / 2 })).filter((q) => q.n), size - 1, y0, f.y1)) {
      const up = Math.min(l.half, l.n), dn = l.n - up;
      ctx.fillText('↑↓'.repeat(dn) + '↑'.repeat(up - dn), gx + (left ? -7 : 7), l.y);
    }
    (k.transitions ?? []).forEach((t, i) => {
      const a = s.curves.findIndex((q) => q.id === t.from), b = s.curves.findIndex((q) => q.id === t.to);
      ctx.setLineDash(t.kind === 'allowed' ? [] : [3, 3]);
      arrow(ctx, gx - 10 - i * 11, f!.Y(p.E[a]), f!.Y(p.E[b]), t.kind === 'forbidden' ? GREY : INK);
      ctx.setLineDash([]);
    });
    if (withSum) {
      const y = totals(k, s, v.e, high);
      const lo = Math.min(...y), hi = Math.max(...y), q = (hi - lo) * 0.12 || 1;
      const g = frame(pc, { x0, x1, y0: split + 6, y1: bottom }, xr, [lo - q, hi + q], { xl: k.x.label + (k.x.unit ? ` / ${k.x.unit}` : ''), yl: (k.sumLabel ?? T('legSum')) + (k.y.unit ? ` / ${k.y.unit}` : ''), xt: narrow ? 4 : 7, yt: 2, xd: k.x.digits, yd: k.y.digits ?? 1 });
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      curve(ctx, g, s.x, y);
      guide(ctx, g, v.x);
    }
  };
  const val = (e: number) => `${num(e, c().y.digits ?? 1)}${c().y.unit ? ' ' + c().y.unit : ''}`;
  const set = async (p: ParamValues) => {
    const k = caseOf(p.case);
    ex = exOf(k, p, false);
    high = isHigh(k, p, false);
    const key = keyOf(k.id, ex);
    if (!sets.has(key)) {
      const s = await loadCurves(k, ex);
      const bad = checkCurves(k, s);
      if (bad.length) throw new Error(bad.join('; '));
      if (sets.size > 60) sets.clear();
      sets.set(key, s);
      // the slider was drawn before the range was known
      const el = document.querySelector<HTMLInputElement>('.kparams [data-p="x"]');
      if (el) { el.min = String(s.x[0]); el.max = String(s.x[s.x.length - 1]); el.disabled = false; el.value = String(p.x); }
      const sel = document.querySelector<HTMLSelectElement>('.kparams select[data-p="sel"]');
      if (sel) sel.innerHTML = params(p).find((q) => q.id === 'sel')!.options!.map((o) => `<option value="${esc(o.value)}"${o.value === p.sel ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
    }
    if (keyOf(k.id, ex) !== key) return; // a newer request is on its way
    v = { ...v, ...(constrain({ ...p }) as Partial<typeof v>), case: k.id };
    if (Number.isFinite(Number(p.x))) v.x = clamp(Number(p.x), ...range(k.id)!);
    cur = sets.get(key)!;
    if (!cur.curves.some((q) => q.id === v.sel)) v.sel = '';
    draw();
    const q = point();
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colLevel'))}</th><th>${esc(k.y.label)}</th>${k.electrons ? `<th>${esc(T('colElectrons'))}</th>` : ''}</tr></thead><tbody>${cur.curves
      .map((l, i) => ({ l, i })).sort((a, b) => q.E[b.i] - q.E[a.i])
      .map(({ l, i }) => `<tr${l.id === v.sel ? ' class="cur"' : ''}><td>${html(l.label, esc)}${l.alias ? ` <small>${esc(l.alias)}</small>` : ''}</td><td>${val(q.E[i])}</td>${k.electrons ? `<td>${q.occ[i]}</td>` : ''}</tr>`).join('')}</tbody></table>${extraTable()}${example()?.x ? `<p class="kfig">${esc(U('src') + example()!.src)}</p>` : ''}`;
    pc.cv.setAttribute('aria-label', T('ariaL', { c: k.label, q: k.x.label, x: num(v.x, xd()) }));
    void show3d(); // the picture may follow the text
  };
  /** lowest point of the sum and its depth below the right end of the range */
  const lowest = () => { const y = totals(c(), cur!, v.e, high), i = y.indexOf(Math.min(...y)); return { x: cur!.x[i], gain: y[y.length - 1] - y[i] }; };
  const extraTable = () => (c().table && cur ? `<table class="ktab"><tbody>${c().table!({ x: v.x, best: lowest(), n: v.e, high, extra: ex }).map(([a, z]) => `<tr><td>${esc(a)}</td><td>${esc(z)}</td></tr>`).join('')}</tbody></table>` : '');
  const show3d = async () => {
    const S = c().shape;
    if (!scene || !S || !cur) return;
    const my = ++busy;
    const id = v.sel || cur.curves[0].id;
    const key = `${v.case}|${id}|${v.x}`;
    if (key === shown) return;
    const at = S.atoms(v.x);
    const far = Math.max(...at.map((a) => Math.hypot(...a.at)));
    scene.frame(at.map((a) => ({ ...a, r: a.el === 'H' ? 0.17 : 0.24 })), S.sticks);
    if (viewed !== v.case) { viewed = v.case; const w = scene.cv.clientWidth / Math.max(1, scene.cv.clientHeight); scene.view((4.5 + 2.2 * far) / clamp(w * 1.15, 0.45, 1)); }
    const o = S.orbital(id, v.x);
    if ((await scene.orbital(o.bas, o.atoms, o.c, 0.2, far / BOHR + 5)) !== null && my === busy) shown = key;
    scene.cv.setAttribute('aria-label', `${U('shape')}：${plain(cur.curves.find((q) => q.id === id)!.label)}`);
  };
  const conclusion = () => {
    if (!cur) return '';
    const k = c(), q = point(), out: string[] = [];
    let first = T('at', { q: k.x.label, x: num(v.x, xd()) + (k.x.unit ? (k.x.unit === '°' ? '' : ' ') + k.x.unit : '') });
    if (k.electrons) {
      const ord = q.E.map((_, i) => i).sort((a, b) => q.E[a] - q.E[b]);
      const h = [...ord].reverse().find((i) => q.occ[i]), l = ord.find((i) => !q.occ[i]);
      const top = h === undefined ? T('none') : plain(cur.curves[h].label);
      first += k.electrons.label ? U('mult', { m: `${k.electrons.label} ${v.e}`, h: top }) : T('homo', { n: `${v.e}${k.names?.[v.e] ? T('name', { n: k.names[v.e] }) : ''}`, h: top });
      if (h !== undefined && l !== undefined) first += T('gap', { l: plain(cur.curves[l].label), g: val(q.E[l] - q.E[h]) });
      out.push(first + T('dot'));
      if (k.spins) out.push(U('unp', { u: q.occ.reduce((a, o, i) => { const d = (cur!.curves[i].cap ?? 0) / 2; return a + (o <= d ? o : 2 * d - o); }, 0) }));
      const at = (x: number) => num(x, xd()) + (k.x.unit === '°' ? '°' : '');
      const o = example();
      if (k.sum) {
        const m = lowest().x, span = cur.x[cur.x.length - 1] - cur.x[0];
        out.push(U('best', { s: k.sumLabel ?? U('sum'), q: k.x.label, x: at(m) }));
        if (o?.x) { const same = k.compare !== false; const d = Math.max(0, o.x[0] - m, m - o.x[1]); out.push(U('obs', { n: o.name, x: o.x[0] === o.x[1] ? at(o.x[0]) : `${at(o.x[0])}–${at(o.x[1])}` }), !same ? '' : d === 0 && o.x[0] !== o.x[1] ? U('in') : U(d <= 0.17 * span ? 'near' : 'far')); }
      }
      if (o?.note) out.push(o.note);
    } else out.push(first + cur.curves.map((l, i) => `${plain(l.label)} ${val(q.E[i])}`).join(T('sep')) + T('dot'));
    const s = cur.curves.find((l) => l.id === v.sel);
    if (s) out.push(T('lvl', { l: plain(s.label), v: val(valueAt(cur.x, s.y, v.x)) }) + (s.note ?? '') + (scene && s.cap === 4 ? U('pair') : ''));
    out.push(k.note);
    return out.filter(Boolean).join(' ');
  };
  return {
    params, constrain, set, conclusion, draw,
    legend: () => `<div><span class="sw" style="background:${ACCENT}"></span>${esc(T(data.cases.some((k) => k.electrons) ? 'legOcc' : 'legLevel'))}</div><div><span class="sw" style="background:${RED}"></span>${esc(T('legSelL'))}</div>${scene ? `<div><span class="sw" style="background:var(--ph-a)"></span>${esc(t('knPhasePlus'))}　<span class="sw" style="background:var(--ph-b)"></span>${esc(t('knPhaseMinus'))}</div>` : ''}`,
    xAt: (px) => (f && cur ? clamp(Math.round(f.back(px) / step()) * step(), cur.x[0], cur.x[cur.x.length - 1]) : null),
    debug: () => (cur ? { case: v.case, x: v.x, e: v.e, E: point().E, occ: point().occ, sel: v.sel, high, best: c().electrons ? lowest().x : 0 } : { ready: false }),
    stop() { busy++; },
  };
}
