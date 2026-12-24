// Visualization type "redox-diagram" (2D canvas), four diagram kinds: Latimer strip above a Frost diagram (mode
// "frost"), Pourbaix predominance diagram (mode "pourbaix") and Ellingham diagram (mode "ellingham"). All lines are
// computed in src/knowledge/redox.ts from the sourced values in the item file.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import {
  R, T_MAX, T_MIN, above, boil, boundary, checkRedoxData, couple, crossings, frost, lineG, oxideG, oxideLine, planeG, planes, pourbaix, stable, unstable, waterE,
  type FrostPoint, type PbDiagram, type Pt, type RedoxData,
} from '../redox.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, FONT, GRID, INK, LINE, MUTED, RED, num, plotCanvas, richFill, spread, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    set: '元素与介质', a: '氧化型（第几个）', b: '还原型（第几个）', pH: 'pH', ox: '氧化数', ne: 'nE°（V）', lat: 'Latimer 图（箭头上是还原电势，V）', frAria: 'Latimer 图与 Frost 图，元素：{s}',
    frLegend: '红线：选中的两个物种，斜率 = 电势', frAbove: '空心点：在某两个物种连线的上方，能歧化', colSp: '物种', colNe: 'nE° / V', colDis: '歧化推动力 / V',
    frPair: '{a} 还原为 {b} 的电势是 {E} V（pH {pH}），等于两点连线的斜率。', frUp: '{x} 在这条连线上方 {h} V，歧化为 {a} 和 {b} 是自发的。', frDown: '{x} 在这条连线下方 {h} V，{a} 和 {b} 归中生成它是自发的。',
    frStab: '图中最低的是 {x}，在这个 pH 下热力学上最稳定。', frNote: '只说明热力学，不说明快慢。',
    sys: '体系', lgC: '溶解物种的 lg 浓度', T: '温度（°C）', E: '电势 E（V）', pbAria: '{s} 的电势–pH 图，探针处稳定的是 {x}', pbLegend: '虚线 a、b：水的稳定区边界', pbProbe: '红点：探针', pbTriple: '小圆点：三种物种共存',
    pbHere: 'pH {pH}、E = {E} V 处，热力学上稳定的是 {x}。', imm: '金属处在免蚀区，不会被腐蚀。', cor: '金属会溶解成离子，处在腐蚀区。', pas: '金属表面生成固体，可能被保护（钝化），但图上看不出膜是否致密。',
    wOx: '这一点在 b 线以上，水会被氧化放出 O₂。', wRed: '这一点在 a 线以下，水会被还原放出 H₂。', wOk: '这一点在 a、b 两线之间，水是稳定的。', colB: '边界', colEq: 'E（V）或 pH', solid: '固体', aq: '溶液',
    ox2: '氧化物', red: '还原剂', vap: '计入金属汽化', TC: '温度（°C）', dG: 'ΔG°（kJ / mol O₂）', elAria: 'Ellingham 图：{m} 与 {r}', elLegend: '实线：金属生成氧化物；虚线：还原剂', elBoil: '叉号：按表中数据算出的沸点',
    elRow1: '生成氧化物 ΔG°', elRow2: '还原剂氧化 ΔG°', elRow3: '还原反应 ΔG°', elP: '平衡 O₂ 分压', elX: '交点温度', elNone: '图示范围内没有交点', bar: 'bar',
    elYes: '{t} °C 时，还原剂的线在 {m} 的线下方，还原的 ΔG° = {g} kJ/mol O₂，可以自发进行。', elNo: '{t} °C 时，还原剂的线在 {m} 的线上方，还原的 ΔG° = {g} kJ/mol O₂，不能自发进行。', elSame: '还原剂和要还原的金属相同，没有净反应。',
    elAbove: '高于约 {t} °C 才能还原。', elBelow: '低于约 {t} °C 才能还原。', elNever: '在 {a}–{b} °C 内没有交点。', elStd: '这里各气体都取 1 bar。',
  },
  en: {
    set: 'Element and medium', a: 'Oxidized species (no.)', b: 'Reduced species (no.)', pH: 'pH', ox: 'Oxidation number', ne: 'nE° (V)', lat: 'Latimer diagram (reduction potentials above the arrows, V)', frAria: 'Latimer and Frost diagrams for {s}',
    frLegend: 'Red line: the two chosen species, slope = potential', frAbove: 'Open points: above the line of two others, can disproportionate', colSp: 'Species', colNe: 'nE° / V', colDis: 'Disproportionation / V',
    frPair: 'The potential for {a} to {b} is {E} V (pH {pH}), the slope of the line between the two points.', frUp: '{x} lies {h} V above this line: disproportionation into {a} and {b} is spontaneous.', frDown: '{x} lies {h} V below this line: {a} and {b} comproportionate to it.',
    frStab: 'The lowest point is {x}: thermodynamically the most stable species at this pH.', frNote: 'This is thermodynamics only and says nothing about rates.',
    sys: 'System', lgC: 'lg concentration of dissolved species', T: 'Temperature (°C)', E: 'Potential E (V)', pbAria: 'Potential–pH diagram of {s}; stable at the probe: {x}', pbLegend: 'Dashed lines a, b: stability limits of water', pbProbe: 'Red point: probe', pbTriple: 'Small dots: three species coexist',
    pbHere: 'At pH {pH} and E = {E} V the stable species is {x}.', imm: 'The metal is immune and does not corrode.', cor: 'The metal dissolves as ions: corrosion region.', pas: 'A solid forms on the metal and may protect it (passivation); the diagram does not show whether the film is dense.',
    wOx: 'The point lies above line b: water is oxidized to O₂.', wRed: 'The point lies below line a: water is reduced to H₂.', wOk: 'The point lies between lines a and b: water is stable.', colB: 'Boundary', colEq: 'E (V) or pH', solid: 'solid', aq: 'solution',
    ox2: 'Oxide', red: 'Reducing agent', vap: 'Include boiling of the metal', TC: 'Temperature (°C)', dG: 'ΔG° (kJ / mol O₂)', elAria: 'Ellingham diagram: {m} and {r}', elLegend: 'Solid: metal to oxide; dashed: reducing agent', elBoil: 'Cross: boiling point from the tabulated data',
    elRow1: 'Oxide formation ΔG°', elRow2: 'Oxidation of the reductant ΔG°', elRow3: 'Reduction ΔG°', elP: 'Equilibrium O₂ pressure', elX: 'Crossing temperature', elNone: 'no crossing in this range', bar: 'bar',
    elYes: 'At {t} °C the line of the reducing agent lies below that of {m}: ΔG° of reduction = {g} kJ/mol O₂, spontaneous.', elNo: 'At {t} °C the line of the reducing agent lies above that of {m}: ΔG° of reduction = {g} kJ/mol O₂, not spontaneous.', elSame: 'The reducing agent is the metal itself: no net reaction.',
    elAbove: 'Reduction works above about {t} °C.', elBelow: 'Reduction works below about {t} °C.', elNever: 'There is no crossing between {a} and {b} °C.', elStd: 'All gases are at 1 bar here.',
  },
  ja: {
    set: '元素と液性', a: '酸化体（番号）', b: '還元体（番号）', pH: 'pH', ox: '酸化数', ne: 'nE°（V）', lat: 'Latimer 図（矢印の上は還元電位、V）', frAria: 'Latimer 図と Frost 図：{s}',
    frLegend: '赤線：選んだ 2 種、傾き = 電位', frAbove: '白丸：他の 2 種を結ぶ線より上、不均化できる', colSp: '化学種', colNe: 'nE° / V', colDis: '不均化の駆動力 / V',
    frPair: '{a} から {b} への還元電位は {E} V（pH {pH}）で、2 点を結ぶ線の傾きに等しい。', frUp: '{x} はこの線より {h} V 上にあり、{a} と {b} への不均化が自発的に進む。', frDown: '{x} はこの線より {h} V 下にあり、{a} と {b} の均化で自発的に生じる。',
    frStab: '最も低いのは {x} で、この pH で熱力学的に最も安定である。', frNote: '熱力学だけの話で、速さは分からない。',
    sys: '系', lgC: '溶存種の lg 濃度', T: '温度（°C）', E: '電位 E（V）', pbAria: '{s} の電位–pH 図、探針の位置で安定な種は {x}', pbLegend: '破線 a、b：水の安定領域の境界', pbProbe: '赤点：探針', pbTriple: '小さい点：3 種が共存',
    pbHere: 'pH {pH}、E = {E} V で熱力学的に安定なのは {x}。', imm: '金属は不感域にあり、腐食しない。', cor: '金属はイオンとして溶ける（腐食域）。', pas: '金属表面に固体が生じ、保護される可能性がある（不動態化）。膜が緻密かどうかはこの図では分からない。',
    wOx: 'この点は b 線より上で、水は酸化されて O₂ を出す。', wRed: 'この点は a 線より下で、水は還元されて H₂ を出す。', wOk: 'この点は a 線と b 線の間で、水は安定である。', colB: '境界', colEq: 'E（V）または pH', solid: '固体', aq: '溶液',
    ox2: '酸化物', red: '還元剤', vap: '金属の沸騰を考慮', TC: '温度（°C）', dG: 'ΔG°（kJ / mol O₂）', elAria: 'Ellingham 図：{m} と {r}', elLegend: '実線：金属から酸化物；破線：還元剤', elBoil: '×：表の値から求めた沸点',
    elRow1: '酸化物生成 ΔG°', elRow2: '還元剤の酸化 ΔG°', elRow3: '還元反応 ΔG°', elP: '平衡 O₂ 分圧', elX: '交点の温度', elNone: 'この範囲に交点なし', bar: 'bar',
    elYes: '{t} °C では還元剤の線が {m} の線より下にあり、還元の ΔG° = {g} kJ/mol O₂ で自発的に進む。', elNo: '{t} °C では還元剤の線が {m} の線より上にあり、還元の ΔG° = {g} kJ/mol O₂ で自発的には進まない。', elSame: '還元剤と金属が同じなので、正味の反応はない。',
    elAbove: '約 {t} °C より上で還元できる。', elBelow: '約 {t} °C より下で還元できる。', elNever: '{a}–{b} °C に交点はない。', elStd: '気体はすべて 1 bar とする。',
  },
  fi: {
    set: 'Alkuaine ja liuos', a: 'Hapettunut muoto (nro)', b: 'Pelkistynyt muoto (nro)', pH: 'pH', ox: 'Hapetusluku', ne: 'nE° (V)', lat: 'Latimerin kaavio (pelkistyspotentiaalit nuolten päällä, V)', frAria: 'Latimerin ja Frostin kaaviot: {s}',
    frLegend: 'Punainen viiva: valitut kaksi muotoa, kulmakerroin = potentiaali', frAbove: 'Avoimet pisteet: kahden muun viivan yläpuolella, voivat disproportionoitua', colSp: 'Muoto', colNe: 'nE° / V', colDis: 'Disproportionaatio / V',
    frPair: 'Potentiaali {a} → {b} on {E} V (pH {pH}) eli pisteiden välisen viivan kulmakerroin.', frUp: '{x} on {h} V viivan yläpuolella: disproportionaatio muodoiksi {a} ja {b} on spontaani.', frDown: '{x} on {h} V viivan alapuolella: {a} ja {b} synproportionoituvat siksi.',
    frStab: 'Alimpana on {x}, joka on tässä pH:ssa termodynaamisesti pysyvin.', frNote: 'Kaavio kertoo vain termodynamiikasta, ei nopeudesta.',
    sys: 'Systeemi', lgC: 'Liuenneiden lajien lg-pitoisuus', T: 'Lämpötila (°C)', E: 'Potentiaali E (V)', pbAria: 'Potentiaali–pH-kaavio: {s}; pysyvä laji mittapisteessä: {x}', pbLegend: 'Katkoviivat a, b: veden pysyvyysrajat', pbProbe: 'Punainen piste: mittapiste', pbTriple: 'Pienet pisteet: kolme lajia yhtä aikaa',
    pbHere: 'Kohdassa pH {pH}, E = {E} V pysyvä laji on {x}.', imm: 'Metalli on immuunialueella eikä syövy.', cor: 'Metalli liukenee ioneiksi: korroosioalue.', pas: 'Metallin pinnalle syntyy kiinteä aine, joka voi suojata sitä (passivoituminen); kaavio ei kerro, onko kalvo tiivis.',
    wOx: 'Piste on viivan b yläpuolella: vesi hapettuu O₂:ksi.', wRed: 'Piste on viivan a alapuolella: vesi pelkistyy H₂:ksi.', wOk: 'Piste on viivojen a ja b välissä: vesi on pysyvää.', colB: 'Raja', colEq: 'E (V) tai pH', solid: 'kiinteä', aq: 'liuos',
    ox2: 'Oksidi', red: 'Pelkistin', vap: 'Ota metallin kiehuminen mukaan', TC: 'Lämpötila (°C)', dG: 'ΔG° (kJ / mol O₂)', elAria: 'Ellinghamin kaavio: {m} ja {r}', elLegend: 'Yhtenäinen: metalli oksidiksi; katkoviiva: pelkistin', elBoil: 'Risti: taulukkoarvoista laskettu kiehumispiste',
    elRow1: 'Oksidin muodostus ΔG°', elRow2: 'Pelkistimen hapetus ΔG°', elRow3: 'Pelkistys ΔG°', elP: 'O₂:n tasapainopaine', elX: 'Leikkauslämpötila', elNone: 'ei leikkausta tällä alueella', bar: 'bar',
    elYes: '{t} °C:ssa pelkistimen viiva on metallin {m} viivan alapuolella: pelkistyksen ΔG° = {g} kJ/mol O₂, spontaani.', elNo: '{t} °C:ssa pelkistimen viiva on metallin {m} viivan yläpuolella: pelkistyksen ΔG° = {g} kJ/mol O₂, ei spontaani.', elSame: 'Pelkistin on sama metalli: ei nettoreaktiota.',
    elAbove: 'Pelkistys onnistuu noin {t} °C:n yläpuolella.', elBelow: 'Pelkistys onnistuu noin {t} °C:n alapuolella.', elNever: 'Välillä {a}–{b} °C ei ole leikkausta.', elStd: 'Kaikki kaasut ovat 1 barin paineessa.',
  },
});

const val = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const K0 = 273.15;

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as RedoxData;
  const problems = checkRedoxData(data);
  if (problems.length) throw new Error(problems.join('; '));
  return data.mode === 'frost' ? frostView(host, side, data) : data.mode === 'pourbaix' ? pourbaixView(host, side, data) : ellinghamView(host, side, data);
}

/** parts that are the same in all views */
function shell(host: HTMLElement, side: HTMLElement, draw: (p: ReturnType<typeof plotCanvas>) => void) {
  const p = plotCanvas(host);
  const redraw = () => draw(p);
  const ro = new ResizeObserver(redraw);
  ro.observe(host);
  return { cv: p.cv, redraw, destroy() { ro.disconnect(); p.cv.remove(); side.innerHTML = ''; } };
}
type Ctx = CanvasRenderingContext2D;
function axes(ctx: Ctx, b: { x0: number; x1: number; y0: number; y1: number }, X: (v: number) => number, Y: (v: number) => number, xs: number[], ys: number[], xl: string, yl: string, dx = 0, dy = 0) {
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const v of xs) { ctx.moveTo(X(v), b.y0); ctx.lineTo(X(v), b.y1); }
  for (const v of ys) { ctx.moveTo(b.x0, Y(v)); ctx.lineTo(b.x1, Y(v)); }
  ctx.stroke();
  ctx.strokeStyle = MUTED;
  ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  for (const v of xs) richFill(ctx, num(v, dx), X(v), b.y1 + 13, 12, { align: 'center', color: MUTED });
  for (const v of ys) richFill(ctx, num(v, dy), b.x0 - 7, Y(v), 12, { align: 'right', color: MUTED });
  richFill(ctx, xl, (b.x0 + b.x1) / 2, b.y1 + 31, 12, { align: 'center', color: INK });
  ctx.save();
  ctx.translate(b.x0 - 44, (b.y0 + b.y1) / 2);
  ctx.rotate(-Math.PI / 2);
  richFill(ctx, yl, 0, 0, 12, { align: 'center', color: INK });
  ctx.restore();
}
const poly = (ctx: Ctx, pts: Pt[]) => pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));

/* ================================= Latimer + Frost ================================= */

function frostView(host: HTMLElement, side: HTMLElement, data: Extract<RedoxData, { mode: 'frost' }>): VizInstance {
  let v = { set: data.sets[0].id, a: 1, b: 2, pH: 0 };
  const S = (id: unknown) => data.sets.find((s) => s.id === id) ?? data.sets[0];
  const constrain = (p: ParamValues): ParamValues => {
    const s = S(p.set);
    const n = s.species.length;
    const a = clamp(Math.round(val(p.a, 1)), 1, n - 1);
    return { set: s.id, a, b: clamp(Math.round(val(p.b, n)), a + 1, n), pH: clamp(val(p.pH, s.pH0), ...s.pH) };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const s = S(c.set);
    const n = s.species.length;
    return [
      { id: 'set', label: T('set'), type: 'select', options: data.sets.map((x) => ({ value: x.id, label: x.label })) },
      { id: 'a', label: T('a'), type: 'int', min: 1, max: n - 1, step: 1 },
      { id: 'b', label: T('b'), type: 'int', min: (c.a as number) + 1, max: n, step: 1 },
      { id: 'pH', label: T('pH'), type: 'range', min: s.pH[0], max: s.pH[1], step: 0.1 },
    ];
  };
  const now = () => { const ps = frost(S(v.set), v.pH); return { ps, a: ps[v.a - 1], b: ps[v.b - 1], dis: unstable(ps) }; };

  const sh = shell(host, side, ({ ctx, begin }) => {
    const { W, H, narrow } = begin();
    const { ps, a, b, dis } = now();
    // Latimer strip, wrapped into rows
    const size = narrow ? 11.5 : 13;
    const cols = Math.max(3, Math.min(ps.length, Math.floor((W - 24) / (narrow ? 72 : 92))));
    const rows = Math.ceil((ps.length - 1) / (cols - 1));
    let y = narrow ? 76 : 100;
    richFill(ctx, T('lat'), 16, y, 12, { color: MUTED });
    y += 26;
    const cw = (W - 32) / cols;
    for (let r = 0; r < rows; r++) {
      const part = ps.slice(r * (cols - 1), r * (cols - 1) + cols);
      part.forEach((p, i) => {
        const x = 16 + cw * (i + 0.5);
        const on = p === a || p === b;
        const w = richFill(ctx, p.label, x, y, size, { align: 'center', bold: on, color: on ? RED : INK });
        const q = part[i + 1];
        if (!q) return;
        ctx.font = `${size}px ${FONT}`;
        const x0 = x + w / 2 + 4, x1 = x + cw - ctx.measureText(q.label).width / 2 - 6;
        ctx.strokeStyle = MUTED;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x0, y); ctx.lineTo(x1, y);
        ctx.moveTo(x1 - 5, y - 3.5); ctx.lineTo(x1, y); ctx.lineTo(x1 - 5, y + 3.5);
        ctx.stroke();
        richFill(ctx, num(couple(p, q), 2), (x0 + x1) / 2, y - 11, 11, { align: 'center', color: ACCENT, halo: true });
      });
      y += 34;
    }
    // Frost diagram, oxidized species on the left like the Latimer strip
    const box = { x0: 62, x1: W - 24, y0: y + 2, y1: H - (narrow ? 130 : 56) };
    const nMax = ps[0].N, nMin = ps[ps.length - 1].N;
    const ys = ps.map((p) => p.y);
    let lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
    const pad = Math.max(0.4, (hi - lo) * 0.13);
    lo -= pad; hi += pad;
    const X = (n: number) => box.x0 + ((nMax + 0.5 - n) / (nMax - nMin + 1)) * (box.x1 - box.x0);
    const Y = (e: number) => box.y1 - ((e - lo) / (hi - lo)) * (box.y1 - box.y0);
    axes(ctx, box, X, Y, Array.from({ length: nMax - nMin + 1 }, (_, i) => nMax - i), tickValues(lo, hi, 5), T('ox'), T('ne'), 0, hi - lo < 3 ? 1 : 0);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    poly(ctx, ps.map((p): Pt => [X(p.N), Y(p.y)]));
    ctx.stroke();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    poly(ctx, [[X(a.N), Y(a.y)], [X(b.N), Y(b.y)]]);
    ctx.stroke();
    ctx.setLineDash([]);
    ps.forEach((p, i) => {
      const on = p === a || p === b;
      const open = dis.some((d) => d.p === p);
      ctx.beginPath();
      ctx.arc(X(p.N), Y(p.y), on ? 6 : 5, 0, 2 * Math.PI);
      ctx.fillStyle = open ? '#ffffff' : on ? RED : ACCENT;
      ctx.fill();
      ctx.strokeStyle = on ? RED : ACCENT;
      ctx.lineWidth = 2;
      ctx.stroke();
      // label on the convex side of the curve
      const near = [ps[i - 1], ps[i + 1]].filter(Boolean) as FrostPoint[];
      const up = p.y >= near.reduce((s, q) => s + q.y, 0) / near.length;
      richFill(ctx, p.label, X(p.N), Y(p.y) + (up ? -16 : 17), size, { align: 'center', bold: on, color: on ? RED : INK, halo: true });
    });
    // the potential below the line, where neither points nor labels of the curve lie
    const dir = Y(b.y) >= Y(a.y) ? -1 : 1;
    const f = dir < 0 ? 0.36 : 0.64;
    richFill(ctx, `E = ${num(couple(a, b), 2)} V`, clamp(X(a.N) + (X(b.N) - X(a.N)) * f + dir * 46, box.x0 + 48, box.x1 - 48), clamp(Y(a.y) + (Y(b.y) - Y(a.y)) * f + (box.x1 - box.x0 < 340 ? 46 : 24), box.y0 + 12, box.y1 - 12), 13.5, { align: 'center', bold: true, color: RED, halo: true });
  });

  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      sh.redraw();
      const s = S(v.set);
      const { ps, a, b, dis } = now();
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colSp'))}</th><th>${esc(T('ox'))}</th><th>${esc(T('colNe'))}</th><th>${esc(T('colDis'))}</th></tr></thead><tbody>${ps
        .map((q) => { const d = dis.find((x) => x.p === q); return `<tr${q === a || q === b ? ' class="cur"' : ''}><td>${esc(q.label)}</td><td>${num(q.N)}</td><td>${num(q.y, 2)}</td><td>${d ? `${num(d.h, 2)} → ${esc(d.a.label)} + ${esc(d.b.label)}` : '—'}</td></tr>`; })
        .join('')}</tbody></table>${s.note ? `<p class="kfig">${esc(s.note)}</p>` : ''}<p class="kfig">${esc(s.source)}</p>`;
      sh.cv.setAttribute('aria-label', T('frAria', { s: s.label }) + ' ' + ps.map((q) => `${q.label}: ${num(q.y, 2)} V`).join(', '));
    },
    conclusion: () => {
      const { ps, a, b } = now();
      const out = [T('frPair', { a: a.label, b: b.label, E: num(couple(a, b), 2), pH: v.pH.toFixed(1) })];
      for (const p of ps.slice(v.a, v.b - 1)) { const h = above(p, a, b); out.push(T(h > 0 ? 'frUp' : 'frDown', { x: p.label, a: a.label, b: b.label, h: num(Math.abs(h), 2) })); }
      out.push(T('frStab', { x: ps.reduce((p, q) => (q.y < p.y ? q : p)).label }), T('frNote'));
      return out.join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${T('frLegend')}</div><div>${T('frAbove')}</div>`,
    canvas: () => sh.cv,
    debug: () => { const { ps, a, b, dis } = now(); return { set: v.set, a: a.id, b: b.id, E: couple(a, b), y: ps.map((p) => p.y), unstable: dis.map((d) => d.p.id) }; },
    destroy: sh.destroy,
  };
}

/* ================================= Pourbaix ================================= */

const PB_WIN: { pH: Pt; E: Pt } = { pH: [0, 14], E: [-1.4, 1.8] };
const FILL_S = ['#dbe6ee', '#ead9cf', '#d9e6d8', '#e4dcec'];

function pourbaixView(host: HTMLElement, side: HTMLElement, data: Extract<RedoxData, { mode: 'pourbaix' }>): VizInstance {
  let v = { sys: data.systems[0].id, lgC: -6, T: 25, pH: 7, E: 0 };
  let dia: PbDiagram | null = null;
  const S = (id: unknown = v.sys) => data.systems.find((s) => s.id === id) ?? data.systems[0];
  const constrain = (p: ParamValues): ParamValues => {
    const s = S(p.sys);
    return { sys: s.id, lgC: clamp(Math.round(val(p.lgC, -6)), -8, 0), T: clamp(val(p.T, 25), ...s.T), pH: clamp(val(p.pH, 7), 0, 14), E: clamp(val(p.E, 0), ...PB_WIN.E) };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const s = S(p.sys);
    return [
      { id: 'sys', label: T('sys'), type: 'select', options: data.systems.map((x) => ({ value: x.id, label: x.label })) },
      { id: 'lgC', label: T('lgC'), type: 'int', min: -8, max: 0, step: 1 },
      { id: 'T', label: T('T'), type: 'int', min: s.T[0], max: s.T[1], step: 1 },
      { id: 'pH', label: T('pH'), type: 'range', min: 0, max: 14, step: 0.1 },
      { id: 'E', label: T('E'), type: 'range', min: PB_WIN.E[0], max: PB_WIN.E[1], step: 0.02 },
    ];
  };
  const TK = () => v.T + K0;
  const here = () => { const s = S(); return s.species.find((x) => x.id === stable(s, v.pH, v.E, v.lgC, TK()))!; };

  const sh = shell(host, side, ({ ctx, begin }) => {
    const { W, H, narrow } = begin();
    if (!dia) return;
    const s = S();
    const box = { x0: 62, x1: W - 28, y0: narrow ? 76 : 104, y1: H - (narrow ? 140 : 56) };
    const X = (p: number) => box.x0 + (p / 14) * (box.x1 - box.x0);
    const Y = (e: number) => box.y1 - ((e - PB_WIN.E[0]) / (PB_WIN.E[1] - PB_WIN.E[0])) * (box.y1 - box.y0);
    const on = here().id;
    let ks = 0;
    for (const p of dia.polys) {
      const sp = s.species.find((x) => x.id === p.id)!;
      ctx.fillStyle = sp.phase === 'aq' ? '#ffffff' : sp.b === 0 ? '#cfd6dd' : FILL_S[ks++ % FILL_S.length];
      ctx.beginPath();
      poly(ctx, p.pts.map((q): Pt => [X(q[0]), Y(q[1])]));
      ctx.closePath();
      ctx.fill();
    }
    axes(ctx, box, X, Y, narrow ? [0, 2, 4, 6, 8, 10, 12, 14] : Array.from({ length: 15 }, (_, i) => i), tickValues(...PB_WIN.E, 8), T('pH'), T('E'), 0, 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const e of dia.edges) poly(ctx, [[X(e.p[0]), Y(e.p[1])], [X(e.q[0]), Y(e.q[1])]]);
    ctx.stroke();
    // stability limits of water
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#2f6fde';
    ctx.lineWidth = 1.6;
    for (const i of [0, 1] as const) {
      ctx.beginPath();
      poly(ctx, [[X(0), Y(waterE(0, TK())[i])], [X(14), Y(waterE(14, TK())[i])]]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const i of [0, 1] as const) richFill(ctx, i ? 'b' : 'a', X(13.6), Y(waterE(13.6, TK())[i]) - 11, 14, { align: 'center', bold: true, color: '#1f55b5', halo: true });
    ctx.fillStyle = INK;
    for (const t of dia.triple) { ctx.beginPath(); ctx.arc(X(t[0]), Y(t[1]), 3.2, 0, 2 * Math.PI); ctx.fill(); }
    for (const p of dia.polys) {
      // label at the centroid of the area
      let A = 0, cx = 0, cy = 0;
      p.pts.forEach((u, i) => { const w = p.pts[(i + 1) % p.pts.length]; const k = u[0] * w[1] - w[0] * u[1]; A += k / 2; cx += (u[0] + w[0]) * k; cy += (u[1] + w[1]) * k; });
      cx /= 6 * A; cy /= 6 * A;
      const sp = s.species.find((x) => x.id === p.id)!;
      richFill(ctx, sp.label, X(cx), Y(cy), narrow ? 12.5 : 14, { align: 'center', bold: true, color: p.id === on ? RED : INK, halo: true });
    }
    ctx.fillStyle = RED;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(v.pH), Y(v.E), 6.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  });

  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      const s = S();
      dia = pourbaix(s, v.lgC, TK(), PB_WIN);
      sh.redraw();
      const L = (id: string) => s.species.find((x) => x.id === id)!.label;
      const rows = dia.edges.map((e) => {
        const b = boundary(s, e.a, e.b, v.lgC, TK());
        return `<tr><td>${esc(L(e.a))} / ${esc(L(e.b))}</td><td>${'pH' in b ? `pH = ${b.pH.toFixed(2)}` : `${num(b.E0, 3)}${Math.abs(b.k) < 1e-9 ? '' : ` ${b.k > 0 ? '−' : '+'} ${Math.abs(b.k).toFixed(4)} pH`}`}</td></tr>`;
      });
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colB'))}</th><th>${esc(T('colEq'))}</th></tr></thead><tbody>${rows.join('')}</tbody></table>${s.note ? `<p class="kfig">${esc(s.note)}</p>` : ''}<p class="kfig">${[...new Set(s.species.map((x) => x.source))].map(esc).join('；')}</p>`;
      sh.cv.setAttribute('aria-label', T('pbAria', { s: s.label, x: here().label }));
    },
    conclusion: () => {
      const h = here();
      const [a, b] = waterE(v.pH, TK());
      const metal = h.b === 0 && h.z === 0;
      return [T('pbHere', { pH: v.pH.toFixed(1), E: num(v.E, 2), x: `${h.label}（${T(h.phase === 's' ? 'solid' : 'aq')}）` }), T(metal ? 'imm' : h.phase === 'aq' ? 'cor' : 'pas'), T(v.E > b ? 'wOx' : v.E < a ? 'wRed' : 'wOk')].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${T('pbLegend')}</div><div><span class="sw" style="background:${RED}"></span>${T('pbProbe')}</div><div>${T('pbTriple')}</div>`,
    canvas: () => sh.cv,
    debug: () => ({ ...v, stable: here().id, areas: dia?.polys.map((p) => p.id) ?? [], triple: dia?.triple ?? [], water: waterE(v.pH, TK()), G: planes(S(), v.lgC, TK()).map((q) => planeG(q, v.pH, v.E, TK())) }),
    destroy: sh.destroy,
  };
}

/* ================================= Ellingham ================================= */

function ellinghamView(host: HTMLElement, side: HTMLElement, data: Extract<RedoxData, { mode: 'ellingham' }>): VizInstance {
  let v = { ox: data.oxides[0].id, red: data.reductants[0].id, T: 1000, vap: true };
  const O = (id: unknown = v.ox) => data.oxides.find((o) => o.id === id) ?? data.oxides[0];
  // a metal can also be the reducing agent: "ox:<id>"
  const metals = data.oxides.filter((o) => ['al', 'mg'].includes(o.id));
  const reds = [...data.reductants.map((r) => ({ id: r.id, label: r.label })), ...metals.map((o) => ({ id: 'ox:' + o.id, label: `${o.metal} → ${o.label}` }))];
  const redG = (id: string, t: number) => (id.startsWith('ox:') ? oxideG(O(id.slice(3)), t, v.vap) : lineG(data.reductants.find((r) => r.id === id)!, t));
  const constrain = (p: ParamValues): ParamValues => ({ ox: O(p.ox).id, red: reds.some((r) => r.id === p.red) ? p.red : reds[0].id, T: clamp(val(p.T, 1000), 25, 2200), vap: p.vap !== false });
  const params = (): ParamSpec[] => [
    { id: 'ox', label: T('ox2'), type: 'select', options: data.oxides.map((o) => ({ value: o.id, label: `${o.metal} → ${o.label}` })) },
    { id: 'red', label: T('red'), type: 'select', options: reds.map((r) => ({ value: r.id, label: r.label })) },
    { id: 'T', label: T('TC'), type: 'int', min: 25, max: 2200, step: 25 },
    { id: 'vap', label: T('vap'), type: 'toggle' },
  ];
  const same = () => v.red === 'ox:' + v.ox;
  const cross = () => {
    if (same()) return [];
    if (!v.red.startsWith('ox:')) return crossings(O(), data.reductants.find((r) => r.id === v.red)!, v.vap);
    const f = (t: number) => redG(v.red, t) - oxideG(O(), t, v.vap);
    const out: { T: number; above: boolean }[] = [];
    for (let t = T_MIN; t < T_MAX; t += 1) if (f(t) * f(t + 1) < 0) out.push({ T: t + 0.5, above: f(t + 1) < f(t) });
    return out;
  };

  const sh = shell(host, side, ({ ctx, begin }) => {
    const { W, H, narrow } = begin();
    const box = { x0: 68, x1: W - (narrow ? 62 : 84), y0: narrow ? 92 : 104, y1: H - (narrow ? 140 : 56) };
    const [t0, t1] = [T_MIN, T_MAX];
    const X = (t: number) => box.x0 + ((t - t0) / (t1 - t0)) * (box.x1 - box.x0);
    const Y = (g: number) => box.y0 + ((60 - g) / 1330) * (box.y1 - box.y0);
    axes(ctx, box, (c) => X(c + K0), Y, tickValues(100, 2200, narrow ? 4 : 8), tickValues(-1270, 60, 8), T('TC'), T('dG'));
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    ctx.clip();
    const curve = (f: (t: number) => number, color: string, w: number, dash: number[] = []) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const t = t0 + ((t1 - t0) * i) / 200; if (i) ctx.lineTo(X(t), Y(f(t))); else ctx.moveTo(X(t), Y(f(t))); }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    for (const o of data.oxides) if (o.id !== v.ox) curve((t) => oxideG(o, t, v.vap), '#aeb9c4', 1.3);
    for (const r of data.reductants) if (r.id !== v.red) curve((t) => lineG(r, t), '#c3b5a2', 1.3, [5, 4]);
    curve((t) => oxideG(O(), t, v.vap), ACCENT, 3);
    curve((t) => redG(v.red, t), '#9a5b00', 3, [8, 5]);
    const tk = v.T + K0;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X(tk), box.y0);
    ctx.lineTo(X(tk), box.y1);
    ctx.stroke();
    // ΔG of the reduction as the distance between the two lines
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(X(tk), Y(oxideG(O(), tk, v.vap)));
    ctx.lineTo(X(tk), Y(redG(v.red, tk)));
    ctx.stroke();
    if (v.vap) for (const o of data.oxides) if (o.gas && boil(o) < t1) {
      const [x, y] = [X(boil(o)), Y(oxideG(o, boil(o), true))];
      ctx.strokeStyle = o.id === v.ox ? ACCENT : MUTED;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x + 4, y - 4);
      ctx.stroke();
    }
    for (const c of cross()) {
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(X(c.T), Y(oxideG(O(), c.T, v.vap)), 5.5, 0, 2 * Math.PI);
      ctx.fill();
      richFill(ctx, `${Math.round((c.T - K0) / 10) * 10} °C`, X(c.T), Y(oxideG(O(), c.T, v.vap)) + (Y(oxideG(O(), c.T, v.vap)) > box.y1 - 34 ? -18 : 18), 12.5, { align: 'center', bold: true, color: RED, halo: true });
    }
    ctx.restore();
    // labels at the right end
    const lab = [
      ...data.oxides.map((o) => ({ s: o.label, y: Y(oxideG(o, t1, v.vap)), c: o.id === v.ox ? ACCENT : MUTED, on: o.id === v.ox })),
      ...data.reductants.map((r) => ({ s: r.id === 'c-co' ? 'C→CO' : r.id === 'c-co2' ? 'C→CO₂' : r.id === 'co' ? 'CO→CO₂' : 'H₂→H₂O', y: Y(lineG(r, t1)), c: r.id === v.red ? '#9a5b00' : '#7a6a55', on: r.id === v.red })),
    ].map((l) => ({ ...l, t: l.y }));
    for (const l of spread(lab, narrow ? 12 : 14, box.y0 + 4, box.y1 - 4)) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x1 + 1, clamp(l.t, box.y0, box.y1));
      ctx.lineTo(box.x1 + 9, l.y);
      ctx.stroke();
      richFill(ctx, l.s, box.x1 + 11, l.y, narrow ? 10.5 : 12, { bold: l.on, color: l.c });
    }
  });

  const ex = (x: number) => { const e = Math.floor(x); return `${(10 ** (x - e)).toFixed(1)}×10<sup>${num(e)}</sup>`; };
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      sh.redraw();
      const tk = v.T + K0;
      const [g1, g2] = [oxideG(O(), tk, v.vap), redG(v.red, tk)];
      const l = oxideLine(O());
      const c = cross();
      side.innerHTML = `<table class="ktab"><tbody>
        <tr><td>ΔH° / ΔS°（${esc(O().label)}）</td><td>${num(l.dH, 1)} kJ / ${num(l.dS, 1)} J·K⁻¹</td></tr>
        <tr><td>${esc(T('elRow1'))}</td><td>${num(g1, 0)}</td></tr><tr><td>${esc(T('elRow2'))}</td><td>${num(g2, 0)}</td></tr>
        <tr class="cur"><td>${esc(T('elRow3'))}</td><td>${num(g2 - g1, 0)}</td></tr>
        <tr><td>${esc(T('elP'))}</td><td>${ex(g1 / (R * tk * Math.LN10))} ${T('bar')}</td></tr>
        <tr><td>${esc(T('elX'))}</td><td>${c.length ? c.map((x) => `${Math.round((x.T - K0) / 10) * 10} °C`).join('、') : esc(T('elNone'))}</td></tr>
      </tbody></table>${O().tbd ? `<p class="kfig">${esc(O().tbd!)}</p>` : ''}<p class="kfig">${esc(data.source)}</p>`;
      sh.cv.setAttribute('aria-label', T('elAria', { m: O().label, r: reds.find((r) => r.id === v.red)!.label }));
    },
    conclusion: () => {
      if (same()) return T('elSame');
      const tk = v.T + K0;
      const g = redG(v.red, tk) - oxideG(O(), tk, v.vap);
      const c = cross();
      return [
        T(g < 0 ? 'elYes' : 'elNo', { t: v.T, m: O().metal, g: num(g, 0) }),
        ...(c.length ? c.map((x) => T(x.above ? 'elAbove' : 'elBelow', { t: Math.round((x.T - K0) / 10) * 10 })) : [T('elNever', { a: 25, b: 2200 })]),
        T('elStd'),
      ].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${T('elLegend')}</div><div>${T('elBoil')}</div>`,
    canvas: () => sh.cv,
    debug: () => { const tk = v.T + K0; return { ...v, dGox: oxideG(O(), tk, v.vap), dGred: redG(v.red, tk), cross: cross().map((c) => c.T - K0) }; },
    destroy: sh.destroy,
  };
}
