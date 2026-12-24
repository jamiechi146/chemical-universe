// Visualization type "lattice-sum" (2D canvas): a Madelung sum built up step by step.
//   sum     left the piece of crystal summed so far (front octant cut away, reference cation at the corner of the
//           notch), right the running sum against the Ewald value
//   energy  Born–Landé curve U(r) with the sum of the chosen step, compared with the thermochemical energy
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { ELEMENTS } from '../../engine/viewer3d.ts';
import { block, born, checkLatticeData, D0, ewald, exponentFor, half, N_MAX, series, shells, site, type LatticeData, type Method, type Structure } from '../lattice.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, LINE, MUTED, num, plotCanvas, RED, richFill, STAGE, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    salt: '晶体', view: '画面', vSum: '逐层求和', vE: '能量曲线', method: '求和方式', blocks: '中性方块（Evjen）', spheres: '球形（不收敛）', N: '步数', n: 'Born 指数 n',
    step: '步数 N', sum: '部分和', ref: 'Ewald 值 {m}', cat: '以阳离子为参考', an: '以阴离子为参考', est: '两列的平均', estC: '相邻两步的平均', refIon: '参考离子',
    dist: '最近离子间距 r / pm', U: '能量 / kJ·mol⁻¹', att: '静电吸引', rep: '排斥', tot: '总能量', exp: '实验 {e}', r0: 'r₀ = {r} pm',
    cS: '{salt}：第 {N} 步的方块含 {i} 个离子，净电荷为 0，部分和是 {v}。', cSp: '{salt}：半径 {r} r₀ 的球内有 {i} 个离子，净电荷是 {q}，部分和是 {v}。球不是中性的，部分和随半径剧烈摆动，不收敛。',
    cEst: '取平均消去表面项，得到 {v}；', cRef: 'Madelung 常数的准确值是 {m}，相差 {d}。', cRaw: '单独一列会收敛到错误的值，差 ±{s}，这是方块表面留下的常数。',
    cE: '用 M = {m}、n = {n} 计算：静电能 {c}，排斥能 +{p}，晶格能 U = {u} kJ·mol⁻¹。', cX: '实验值 {e}，相差 {d}%。', cN: '要正好得到实验值，n 需取 {n}。', cNo: '静电能本身已经不够，任何 n 都得不到实验值，说明成键不只是离子间的静电作用。', cBad: '这一步的部分和还没有意义，能量曲线改用准确值 M = {m}。',
    thN: 'N', thR: '部分和', thA: '阴离子参考', thE: '平均', thSh: '离子层', thD: '距离 / r₀', tail: '其后各步', legF: '面、棱、角上的离子只算 ½、¼、⅛，画得较淡', legCut: '切去朝前的八分之一，露出中心的参考离子', legP: '已加入的步 / 其后的步',
    aSum: '{salt} 的 Madelung 级数，第 {N} 步，部分和 {v}，准确值 {m}', aE: '{salt} 的 Born–Landé 能量曲线，最低点在 {r} pm，{u} kJ/mol',
  },
  en: {
    salt: 'Crystal', view: 'Picture', vSum: 'Step-by-step sum', vE: 'Energy curve', method: 'Order of summation', blocks: 'Neutral blocks (Evjen)', spheres: 'Spheres (diverges)', N: 'Step', n: 'Born exponent n',
    step: 'Step N', sum: 'Partial sum', ref: 'Ewald value {m}', cat: 'seen from the cation', an: 'seen from the anion', est: 'mean of the two', estC: 'mean of two steps', refIon: 'reference ion',
    dist: 'Nearest-neighbour distance r / pm', U: 'Energy / kJ mol⁻¹', att: 'attraction', rep: 'repulsion', tot: 'total', exp: 'experiment {e}', r0: 'r₀ = {r} pm',
    cS: '{salt}: the block of step {N} holds {i} ions, has no net charge and gives a partial sum of {v}.', cSp: '{salt}: the sphere of radius {r} r₀ holds {i} ions, has a net charge of {q} and gives {v}. Spheres are not neutral; the sum swings widely and does not converge.',
    cEst: 'Averaging removes the surface term and gives {v};', cRef: 'the exact Madelung constant is {m}, a difference of {d}.', cRaw: 'One sequence alone converges to a wrong value, off by ±{s}, a constant left by the surface of the block.',
    cE: 'With M = {m} and n = {n}: electrostatic {c}, repulsion +{p}, lattice energy U = {u} kJ mol⁻¹.', cX: 'Experiment gives {e}, {d}% away.', cN: 'To match experiment, n would have to be {n}.', cNo: 'The electrostatic part alone is too small, so no n reaches experiment: the bonding is not purely ionic.', cBad: 'The partial sum of this step has no meaning yet; the curve uses the exact M = {m}.',
    thN: 'N', thR: 'Partial sum', thA: 'From anion', thE: 'Mean', thSh: 'Shell', thD: 'Distance / r₀', tail: 'later steps', legF: 'Ions on faces, edges and corners count ½, ¼, ⅛ and are drawn paler', legCut: 'The front octant is cut away to show the reference ion', legP: 'steps included / later steps',
    aSum: 'Madelung series of {salt}, step {N}, partial sum {v}, exact value {m}', aE: 'Born–Landé energy curve of {salt}, minimum at {r} pm, {u} kJ/mol',
  },
  ja: {
    salt: '結晶', view: '図', vSum: '段階的な和', vE: 'エネルギー曲線', method: '足し方', blocks: '中性ブロック（Evjen）', spheres: '球（収束しない）', N: '段階', n: 'Born 指数 n',
    step: '段階 N', sum: '部分和', ref: 'Ewald の値 {m}', cat: '陽イオンを基準', an: '陰イオンを基準', est: '二つの平均', estC: '隣り合う段階の平均', refIon: '基準イオン',
    dist: '最近接イオン間距離 r / pm', U: 'エネルギー / kJ·mol⁻¹', att: '静電引力', rep: '反発', tot: '全体', exp: '実験値 {e}', r0: 'r₀ = {r} pm',
    cS: '{salt}：第 {N} 段階のブロックにはイオンが {i} 個あり、正味の電荷は 0、部分和は {v} です。', cSp: '{salt}：半径 {r} r₀ の球にはイオンが {i} 個あり、正味の電荷は {q}、部分和は {v} です。球は中性でないため、和は大きく振動して収束しません。',
    cEst: '平均をとると表面の項が消え、{v} になります。', cRef: 'Madelung 定数の正確な値は {m} で、差は {d} です。', cRaw: '一方の列だけでは ±{s} ずれた値に収束します。これはブロックの表面が残す定数です。',
    cE: 'M = {m}、n = {n} のとき、静電 {c}、反発 +{p}、格子エネルギー U = {u} kJ·mol⁻¹ です。', cX: '実験値は {e} で、差は {d}% です。', cN: '実験値に合わせるには n = {n} が必要です。', cNo: '静電項だけでは足りず、どの n でも実験値に届きません。結合は純粋なイオン結合ではありません。', cBad: 'この段階の部分和にはまだ意味がないため、曲線には正確な値 M = {m} を使います。',
    thN: 'N', thR: '部分和', thA: '陰イオン基準', thE: '平均', thSh: '殻', thD: '距離 / r₀', tail: '以後の段階', legF: '面・稜・頂点のイオンは ½、¼、⅛ と数え、薄く描く', legCut: '手前の八分の一を切り取り、基準イオンを見せている', legP: '加えた段階 / 以後の段階',
    aSum: '{salt} の Madelung 級数、第 {N} 段階、部分和 {v}、正確な値 {m}', aE: '{salt} の Born–Landé エネルギー曲線、最小は {r} pm、{u} kJ/mol',
  },
  fi: {
    salt: 'Kide', view: 'Kuva', vSum: 'Summa vaiheittain', vE: 'Energiakäyrä', method: 'Summausjärjestys', blocks: 'Neutraalit kuutiot (Evjen)', spheres: 'Pallot (ei suppene)', N: 'Vaihe', n: 'Bornin eksponentti n',
    step: 'Vaihe N', sum: 'Osasumma', ref: 'Ewaldin arvo {m}', cat: 'kationista katsottuna', an: 'anionista katsottuna', est: 'näiden keskiarvo', estC: 'kahden vaiheen keskiarvo', refIon: 'vertailuioni',
    dist: 'Lähimpien ionien etäisyys r / pm', U: 'Energia / kJ mol⁻¹', att: 'vetovoima', rep: 'hylkiminen', tot: 'yhteensä', exp: 'koe {e}', r0: 'r₀ = {r} pm',
    cS: '{salt}: vaiheen {N} kuutiossa on {i} ionia, nettovaraus on 0 ja osasumma {v}.', cSp: '{salt}: pallossa, jonka säde on {r} r₀, on {i} ionia, nettovaraus on {q} ja osasumma {v}. Pallot eivät ole neutraaleja; summa heilahtelee eikä suppene.',
    cEst: 'Keskiarvo poistaa pintatermin ja antaa arvon {v};', cRef: 'Madelungin vakion tarkka arvo on {m}, ero {d}.', cRaw: 'Yksi jono suppenee väärään arvoon, jonka virhe ±{s} on kuution pinnan jättämä vakio.',
    cE: 'Kun M = {m} ja n = {n}: sähköstaattinen osa {c}, hylkiminen +{p}, hilaenergia U = {u} kJ mol⁻¹.', cX: 'Kokeellinen arvo on {e}, ero {d} %.', cN: 'Kokeellisen arvon saamiseksi n:n pitäisi olla {n}.', cNo: 'Sähköstaattinen osa on yksinään liian pieni, joten mikään n ei riitä: sidos ei ole puhtaasti ioninen.', cBad: 'Tämän vaiheen osasummalla ei ole vielä merkitystä; käyrä käyttää tarkkaa arvoa M = {m}.',
    thN: 'N', thR: 'Osasumma', thA: 'Anionista', thE: 'Keskiarvo', thSh: 'Kuori', thD: 'Etäisyys / r₀', tail: 'myöhemmät vaiheet', legF: 'Tahkojen, särmien ja kärkien ionit lasketaan ½, ¼, ⅛ ja piirretään vaaleampina', legCut: 'Etummainen kahdeksasosa on leikattu pois, jotta vertailuioni näkyy', legP: 'mukana olevat / myöhemmät vaiheet',
    aSum: '{salt}, Madelungin sarja, vaihe {N}, osasumma {v}, tarkka arvo {m}', aE: '{salt}, Born–Landén energiakäyrä, minimi {r} pm, {u} kJ/mol',
  },
});
const GREEN = '#1d7a3e';
/** view direction (towards the viewer) and the screen axes of the orthographic drawing */
const VIEW = (() => {
  const l = Math.hypot(1, 0.62, 0.55), n = [1 / l, 0.62 / l, 0.55 / l];
  const h = Math.hypot(n[0], n[1]);
  return { n, u: [-n[1] / h, n[0] / h, 0], v: [(-n[2] * n[0]) / h, (-n[2] * n[1]) / h, h] };
})();
const mix = (c: number, f: number) => {
  const g = [0xf7, 0xf9, 0xfb];
  return `rgb(${[16, 8, 0].map((s, i) => Math.round(((c >> s) & 255) * f + g[i] * (1 - f))).join(',')})`;
};

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as LatticeData;
  const problems = checkLatticeData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const { cv, ctx, begin } = plotCanvas(host);
  let v = { salt: data.salts[0].id, view: 'sum' as 'sum' | 'energy', method: 'blocks' as Method, N: 2, n: 8.4 };
  const refs = new Map<Structure, number>();
  const ref = (s: Structure) => { if (!refs.has(s)) refs.set(s, ewald(s)); return refs.get(s)!; };
  const salt = () => data.salts.find((s) => s.id === v.salt) ?? data.salts[0];

  const clamp = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);
  const constrain = (p: ParamValues): ParamValues => {
    const method: Method = p.method === 'spheres' ? 'spheres' : 'blocks';
    return { salt: data.salts.some((s) => s.id === p.salt) ? p.salt : data.salts[0].id, view: p.view === 'energy' ? 'energy' : 'sum', method, N: Math.round(clamp(p.N, 1, N_MAX[method], 2)), n: Math.round(clamp(p.n, 5, 12, 8.4) * 5) / 5 };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    return [
      { id: 'salt', label: T('salt'), type: 'select', options: data.salts.map((s) => ({ value: s.id, label: s.label })) },
      { id: 'view', label: T('view'), type: 'select', options: [{ value: 'sum', label: T('vSum') }, { value: 'energy', label: T('vE') }] },
      { id: 'method', label: T('method'), type: 'select', options: [{ value: 'blocks', label: T('blocks') }, { value: 'spheres', label: T('spheres') }] },
      { id: 'N', label: T('N'), type: 'int', min: 1, max: N_MAX[c.method], step: 1 },
      { id: 'n', label: T('n'), type: 'range', min: 5, max: 12, step: 0.2 },
    ];
  };
  /** M used for the energy: estimate of this step, or the exact value when the step gives nothing usable */
  const used = () => {
    const s = salt().structure, e = v.method === 'blocks' ? series(s, 'blocks').est[v.N - 1] : NaN;
    return Number.isFinite(e) ? { M: e, own: true } : { M: ref(s), own: false };
  };
  const energy = () => { const s = salt(), m = used(); return { ...m, b: born(m.M, s.z, s.r0, v.n) }; };

  /* ---------- drawing ---------- */
  const drawBlock = (x0: number, y0: number, x1: number, y1: number) => {
    const s = salt(), st = s.structure, sphere = v.method === 'spheres';
    const R = sphere ? shells(st, N_MAX.spheres)[v.N - 1].r * D0[st] : half(st, v.N);
    const m = Math.floor(R + 1e-9), deep = st === 'nacl' ? 1.5 : st === 'cscl' ? 2 : 4;
    const list: { sx: number; sy: number; d: number; q: number; w: number; ref: boolean }[] = [];
    for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) for (let z = -m; z <= m; z++) {
      if (x > 0 && y > 0 && z > 0) continue;
      const q = site(st, x, y, z), r = Math.hypot(x, y, z);
      if (!q || (sphere && r > R + 1e-6)) continue;
      // ions buried in the block cannot be seen
      const top = sphere ? R - r < deep : Math.max(x, y, z) > m - deep, notch = x > -deep && y > -deep && z > -deep;
      if (!top && !notch) continue;
      const w = sphere ? 1 : [x, y, z].reduce((p, c) => p * (Math.abs(c) === m ? 0.5 : 1), 1);
      list.push({ sx: x * VIEW.u[0] + y * VIEW.u[1], sy: x * VIEW.v[0] + y * VIEW.v[1] + z * VIEW.v[2], d: x * VIEW.n[0] + y * VIEW.n[1] + z * VIEW.n[2], q, w, ref: r === 0 });
    }
    list.sort((a, b) => a.d - b.d);
    const ext = Math.max(1.2, ...list.map((p) => Math.max(Math.abs(p.sx), Math.abs(p.sy)))) + 0.55 * D0[st];
    const k = Math.min(x1 - x0, y1 - y0) / 2 / ext, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (const p of list) {
      const el = s.ions[p.q > 0 ? 0 : 1], col = ELEMENTS[el]?.c ?? 0x9aa4ae;
      const rad = k * D0[st] * (p.q > 0 ? 0.32 : 0.44), X = cx + p.sx * k, Y = cy - p.sy * k;
      ctx.beginPath();
      ctx.arc(X, Y, rad, 0, 2 * Math.PI);
      ctx.fillStyle = mix(col, p.w === 1 ? 1 : p.w === 0.5 ? 0.62 : p.w === 0.25 ? 0.42 : 0.28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(23,32,42,0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      if (rad > 9) richFill(ctx, p.q > 0 ? '+' : '−', X, Y, Math.min(20, rad * 1.1), { align: 'center', bold: true, color: INK });
      if (p.ref) {
        ctx.beginPath();
        ctx.arc(X, Y, rad + 2.5, 0, 2 * Math.PI);
        ctx.strokeStyle = RED;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  };
  const drawSeries = (x0: number, y0: number, x1: number, y1: number, small: boolean) => {
    const s = salt().structure, sphere = v.method === 'spheres', S = series(s, v.method), M = ref(s), n = N_MAX[v.method];
    const all = [...S.raw, ...(S.anion ?? []), ...S.est.filter(Number.isFinite), M];
    const lo = sphere ? Math.min(...all) - 1 : Math.floor(Math.min(...all) * 5) / 5 - 0.1, hi = sphere ? Math.max(...all) + 1 : Math.max(...all) + 0.15;
    const X = (i: number) => x0 + ((i - 0.4) / (n + 0.2)) * (x1 - x0), Y = (y: number) => y1 - ((y - lo) / (hi - lo)) * (y1 - y0);
    ctx.lineWidth = 1;
    for (const t of tickValues(lo, hi, 5)) {
      ctx.strokeStyle = GRID;
      ctx.beginPath();
      ctx.moveTo(x0, Y(t));
      ctx.lineTo(x1, Y(t));
      ctx.stroke();
      richFill(ctx, num(t, sphere ? 0 : 1), x0 - 6, Y(t), 12, { align: 'right', color: MUTED });
    }
    for (const t of sphere ? [1, 10, 20, 30, 40] : small ? [1, 4, 7, 10] : S.raw.map((_, i) => i + 1)) richFill(ctx, String(t), X(t), y1 + 13, 12, { align: 'center', color: MUTED });
    ctx.strokeStyle = LINE;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    richFill(ctx, T('step'), (x0 + x1) / 2, y1 + 31, 12.5, { align: 'center', color: MUTED });
    richFill(ctx, T('sum'), x0, y0 - 12, 12.5, { color: MUTED });
    // position of the current step
    ctx.strokeStyle = '#b9c4cf';
    ctx.beginPath();
    ctx.moveTo(X(v.N), y0);
    ctx.lineTo(X(v.N), y1);
    ctx.stroke();
    // exact value
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, Y(M));
    ctx.lineTo(x1, Y(M));
    ctx.stroke();
    ctx.setLineDash([]);
    const curve = (ys: number[], color: string, bold: boolean) => {
      ys.forEach((y, i) => {
        if (i && Number.isFinite(ys[i - 1])) {
          ctx.globalAlpha = i < v.N ? 1 : 0.28;
          ctx.strokeStyle = color;
          ctx.lineWidth = bold ? 2.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(X(i), Y(ys[i - 1]));
          ctx.lineTo(X(i + 1), Y(y));
          ctx.stroke();
        }
      });
      ys.forEach((y, i) => {
        if (!Number.isFinite(y)) return;
        ctx.globalAlpha = i < v.N ? 1 : 0.28;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(X(i + 1), Y(y), i === v.N - 1 ? 5.5 : sphere ? 2.6 : 3.6, 0, 2 * Math.PI);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };
    curve(S.raw, ACCENT, s === 'nacl');
    if (S.anion) curve(S.anion, GREEN, false);
    if (s !== 'nacl' && !sphere) curve(S.est, RED, true);
    // labels inside the frame, next to the end of each curve
    const lab = (t: string, y: number, dy: number, color: string) => richFill(ctx, t, x1 - 8, Y(y) + dy, 12.5, { align: 'right', color, halo: true });
    if (sphere) lab(T('ref', { m: M.toFixed(4) }), hi, 14, INK);
    else {
      lab(T('ref', { m: M.toFixed(4) }), M, s === 'nacl' ? -14 : 14, INK);
      if (s === 'cscl') { lab(T('cat'), Math.max(...S.raw), 16, ACCENT); lab(T('estC'), M, -14, RED); }
      if (s === 'zns') { lab(T('cat'), S.raw[9], 14, ACCENT); lab(T('an'), S.anion![9], -14, GREEN); lab(T('est'), M, -14, RED); }
    }
  };
  const drawEnergy = (x0: number, y0: number, x1: number, y1: number) => {
    const s = salt(), { b } = energy(), E0 = -b.U;
    const r0 = s.r0 * 0.7, r1 = s.r0 * 2.6, lo = Math.min(b.coulomb, -(s.exp ?? 0)) * 1.18, hi = E0 * 0.62;
    const X = (r: number) => x0 + ((r - r0) / (r1 - r0)) * (x1 - x0), Y = (e: number) => y1 - ((e - lo) / (hi - lo)) * (y1 - y0);
    ctx.lineWidth = 1;
    for (const t of tickValues(lo, hi, 6)) {
      ctx.strokeStyle = t === 0 ? '#9aa6b2' : GRID;
      ctx.beginPath();
      ctx.moveTo(x0, Y(t));
      ctx.lineTo(x1, Y(t));
      ctx.stroke();
      richFill(ctx, num(t), x0 - 6, Y(t), 12, { align: 'right', color: MUTED });
    }
    for (const t of tickValues(r0, r1, 5)) richFill(ctx, num(t), X(t), y1 + 13, 12, { align: 'center', color: MUTED });
    ctx.strokeStyle = LINE;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    richFill(ctx, T('dist'), (x0 + x1) / 2, y1 + 31, 12.5, { align: 'center', color: MUTED });
    richFill(ctx, T('U'), x0, y0 - 12, 12.5, { color: MUTED });
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    if (s.exp) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, Y(-s.exp));
      ctx.lineTo(x1, Y(-s.exp));
      ctx.stroke();
    }
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = MUTED;
    ctx.beginPath();
    ctx.moveTo(X(s.r0), y0);
    ctx.lineTo(X(s.r0), y1);
    ctx.stroke();
    ctx.setLineDash([]);
    const line = (f: (r: number) => number, color: string, w: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 240; i++) { const r = r0 + ((r1 - r0) * i) / 240, y = Math.max(-4000, Math.min(4000, Y(f(r)))); if (i) ctx.lineTo(X(r), y); else ctx.moveTo(X(r), y); }
      ctx.stroke();
    };
    line((r) => b.at(r).c, ACCENT, 1.8);
    line((r) => b.at(r).p, GREEN, 1.8);
    line((r) => b.at(r).u, RED, 2.8);
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(X(s.r0), Y(b.U), 5.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    const ra = s.r0 * 1.75;
    richFill(ctx, T('att'), X(ra), Y(b.at(ra).c) + 18, 12.5, { color: ACCENT, halo: true });
    richFill(ctx, T('tot'), X(ra), Y(b.at(ra).u) - 16, 12.5, { color: RED, halo: true, bold: true });
    const rp = s.r0 * 1.12;
    richFill(ctx, T('rep'), X(rp) + 8, Y(b.at(rp).p) - 12, 12.5, { color: GREEN, halo: true });
    richFill(ctx, T('r0', { r: num(s.r0, 1) }), X(s.r0) + 8, y0 + 14, 12.5, { color: MUTED, halo: true });
    if (s.exp) richFill(ctx, T('exp', { e: num(-s.exp) }), x1 - 8, Y(-s.exp) + 14, 12.5, { align: 'right', color: INK, halo: true });
  };
  const draw = () => {
    const { W, H, narrow } = begin();
    if (v.view === 'energy') return drawEnergy(66, 108, W - 26, H - (narrow ? 60 : 70));
    if (narrow) {
      const mid = 92 + (H - 92) * 0.42;
      drawBlock(16, 88, W - 16, mid - 6);
      drawSeries(44, mid + 26, W - 14, H - 46, true);
    } else {
      const cut = W * 0.42;
      drawBlock(14, 96, cut - 10, H - 100);
      drawSeries(cut + 44, 112, W - 26, H - 70, W - cut < 420);
    }
    ctx.fillStyle = STAGE;
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /* ---------- text ---------- */
  const val = (x: number | undefined) => (x === undefined || !Number.isFinite(x) ? '—' : num(x, 4));
  const table = () => {
    const s = salt(), S = series(s.structure, v.method);
    const from = Math.max(0, Math.min(v.N - 4, S.raw.length - 7)), idx = Array.from({ length: Math.min(7, S.raw.length) }, (_, i) => from + i);
    if (v.method === 'spheres') {
      const h = shells(s.structure, N_MAX.spheres);
      return `<table class="ktab"><thead><tr><th>${esc(T('thN'))}</th><th>${esc(T('thD'))}</th><th>${esc(T('thSh'))}</th><th>${esc(T('thR'))}</th></tr></thead><tbody>${idx.map((i) => `<tr${i === v.N - 1 ? ' class="cur"' : ''}><td>${i + 1}</td><td>${num(h[i].r, 3)}</td><td>${h[i].n} ${esc(s.ions[h[i].q > 0 ? 0 : 1])}</td><td>${num(h[i].sum, 3)}</td></tr>`).join('')}</tbody></table>`;
    }
    const est = s.structure !== 'nacl';
    return `<table class="ktab"><thead><tr><th>${esc(T('thN'))}</th><th>${esc(T('thR'))}</th>${S.anion ? `<th>${esc(T('thA'))}</th>` : ''}${est ? `<th>${esc(T('thE'))}</th>` : ''}</tr></thead><tbody>${idx.map((i) => `<tr${i === v.N - 1 ? ' class="cur"' : ''}><td>${i + 1}</td><td>${val(S.raw[i])}</td>${S.anion ? `<td>${val(S.anion[i])}</td>` : ''}${est ? `<td>${val(S.est[i])}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  };
  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    draw();
    const s = salt(), { b } = energy();
    side.innerHTML = `${table()}<p class="kfig">${esc(s.note)}</p>`;
    cv.setAttribute('aria-label', v.view === 'sum' ? T('aSum', { salt: s.id, N: v.N, v: val(series(s.structure, v.method).raw[v.N - 1]), m: ref(s.structure).toFixed(4) }) : T('aE', { salt: s.id, r: num(s.r0, 1), u: num(b.U) }));
  };
  const conclusion = () => {
    const s = salt(), st = s.structure, S = series(st, v.method), i = v.N - 1, M = ref(st), out: string[] = [];
    if (v.method === 'spheres') out.push(T('cSp', { salt: s.id, r: num(shells(st, N_MAX.spheres)[i].r, 2), i: S.ions[i], q: num(S.charge[i]), v: num(S.raw[i], 3) }));
    else {
      out.push(T('cS', { salt: s.id, N: v.N, i: num(S.ions[i]), v: val(S.raw[i]) }));
      if (st !== 'nacl' && Number.isFinite(S.est[i])) out.push(T('cEst', { v: val(S.est[i]) }));
      const best = Number.isFinite(S.est[i]) ? S.est[i] : S.raw[i];
      out.push(T('cRef', { m: M.toFixed(4), d: Math.abs(best - M).toFixed(4) }));
      if (st !== 'nacl') out.push(T('cRaw', { s: Math.abs(S.raw[9] - M).toFixed(2) }));
    }
    const { b, M: m, own } = energy();
    if (!own) out.push(T('cBad', { m: M.toFixed(4) }));
    out.push(T('cE', { m: m.toFixed(4), n: v.n.toFixed(1), c: num(b.coulomb), p: num(b.repulsion), u: num(b.U) }));
    if (s.exp) {
      const x = exponentFor(b.coulomb, s.exp);
      out.push(T('cX', { e: num(-s.exp), d: Math.abs((100 * (-b.U - s.exp)) / s.exp).toFixed(1) }), Number.isFinite(x) ? T('cN', { n: x.toFixed(1) }) : T('cNo'));
    }
    return out.join(' ');
  };
  return {
    params, constrain, set, conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${esc(T('refIon'))}</div><div>${esc(T('legF'))}</div>`,
    canvas: () => cv,
    debug: () => {
      const s = salt(), S = series(s.structure, v.method), { b, M } = energy();
      return { ...v, raw: S.raw[v.N - 1], est: Number.isFinite(S.est[v.N - 1]) ? S.est[v.N - 1] : null, exact: ref(s.structure), charge: S.charge[v.N - 1], M, coulomb: b.coulomb, U: b.U, first: block(s.structure, half(s.structure, 1)).v };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
