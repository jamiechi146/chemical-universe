// Mode "radial-compare" of the visualization type "atomic-orbital" (2D canvas): radial distributions r²R² of several
// orbitals over the density of the inner shells, the probability inside a chosen radius and the attraction gained by
// penetration. All curves are computed in src/knowledge/radial-compare.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { ELEMENTS } from '../../data/tables/elements/elements.generated.ts';
import { RSETS, compute, inside, type Model, type Radial } from '../radial-compare.ts';
import { bottomMargin, ticks, titleBottom } from '../property.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    set: '比较的轨道', Z: '原子序数 Z', model: '有效核电荷', same: '全部取同一个值（只比形状）', own: '各自的 Slater 值', r0: '竖线半径 r₀（以内层半径计）', zoom: '横轴范围', core: '显示内层电子',
    coreLeg: '灰色：内层电子的径向分布（平均到每个电子）', lineLeg: '竖线：r₀；左侧为“靠近核”的部分', aria: '{l} 的径向分布函数，{e}',
    head: '{e}（Z = {Z}），内层有 {n} 个电子，其中 90% 在 {rc} a₀ 以内。', in: 'r₀ = {r0} a₀ 以内的概率：{l}。', first: '在这个半径内 {a} 的概率最大。',
    gain: '因钻穿而多得到的吸引能（一级近似，示意）：{l}。{a} 最稳定。', max: '最可几半径：{l}。',
    buried: '{a} 的最可几半径在内层半径以内：它在空间上属于原子内部，很少参与成键。真实的 4f 轨道比这里画的更伸展，所以它对外层电子的屏蔽并不完全。', outer: '{a} 的最可几半径在内层半径以外。',
    orb: '轨道', zs: 'Z*', mean: '⟨r⟩ / a₀', p: 'r₀ 内 / %', g: '吸引能 / eV', limit: '类氢函数加 Slater 有效核电荷；不含交换作用，也不是自洽计算。', sep: '、', r: 'r / a₀',
  },
  en: {
    set: 'Orbitals compared', Z: 'Atomic number Z', model: 'Effective nuclear charge', same: 'the same for all (shapes only)', own: 'Slater value of each', r0: 'Line at r₀ (in core radii)', zoom: 'Range of the axis', core: 'Show the inner electrons',
    coreLeg: 'grey: radial distribution of the inner electrons (per electron)', lineLeg: 'line: r₀; to its left is the part near the nucleus', aria: 'Radial distribution functions of {l}, {e}',
    head: '{e} (Z = {Z}) has {n} inner electrons, 90% of them within {rc} a₀.', in: 'Probability inside r₀ = {r0} a₀: {l}.', first: '{a} is the most probable one inside this radius.',
    gain: 'Extra attraction gained by penetration (first order, schematic): {l}. {a} is stabilized most.', max: 'Most probable radii: {l}.',
    buried: 'The most probable radius of {a} lies inside the core: it belongs to the interior of the atom and hardly takes part in bonding. A real 4f orbital extends further out than drawn here, so it does not screen the outer electrons completely.', outer: 'The most probable radius of {a} lies outside the core.',
    orb: 'Orbital', zs: 'Z*', mean: '⟨r⟩ / a₀', p: 'inside r₀ / %', g: 'attraction / eV', limit: 'Hydrogen-like functions with Slater charges; no exchange, not self-consistent.', sep: ', ', r: 'r / a₀',
  },
  ja: {
    set: '比較する軌道', Z: '原子番号 Z', model: '有効核電荷', same: 'すべて同じ値（形だけを比較）', own: 'それぞれの Slater 値', r0: '縦線の半径 r₀（内殻半径を単位）', zoom: '横軸の範囲', core: '内殻電子を表示',
    coreLeg: '灰色：内殻電子の動径分布（電子 1 個あたり）', lineLeg: '縦線：r₀。左側が核に近い部分', aria: '{l} の動径分布関数、{e}',
    head: '{e}（Z = {Z}）の内殻電子は {n} 個で、その 90% が {rc} a₀ 以内にあります。', in: 'r₀ = {r0} a₀ 以内の確率：{l}。', first: 'この半径の内側では {a} の確率が最大です。',
    gain: '貫入によって増える引力エネルギー（一次近似、模式的）：{l}。{a} が最も安定です。', max: '最大確率半径：{l}。',
    buried: '{a} の最大確率半径は内殻半径の内側にあります。原子の内部に属し、結合にはほとんど関与しません。実際の 4f 軌道はここに描いたものより広がっているため、外側の電子を完全には遮蔽しません。', outer: '{a} の最大確率半径は内殻半径の外側にあります。',
    orb: '軌道', zs: 'Z*', mean: '⟨r⟩ / a₀', p: 'r₀ 以内 / %', g: '引力 / eV', limit: '水素類似関数と Slater の有効核電荷。交換相互作用を含まず、自己無撞着計算でもありません。', sep: '、', r: 'r / a₀',
  },
  fi: {
    set: 'Vertailtavat orbitaalit', Z: 'Järjestysluku Z', model: 'Efektiivinen ydinvaraus', same: 'sama kaikille (vain muodot)', own: 'kunkin Slaterin arvo', r0: 'Viiva kohdassa r₀ (sisäkuoren säteinä)', zoom: 'Akselin alue', core: 'Näytä sisäelektronit',
    coreLeg: 'harmaa: sisäelektronien radiaalijakauma (elektronia kohti)', lineLeg: 'viiva: r₀; sen vasemmalla puolella on ytimen lähialue', aria: 'Radiaalijakaumat: {l}, {e}',
    head: '{e} (Z = {Z}): {n} sisäelektronia, joista 90 % on säteen {rc} a₀ sisällä.', in: 'Todennäköisyys säteen r₀ = {r0} a₀ sisällä: {l}.', first: 'Tämän säteen sisällä todennäköisin on {a}.',
    gain: 'Tunkeutumisen tuoma lisävetovoima (ensimmäinen kertaluku, kaavamainen): {l}. Eniten vakautuu {a}.', max: 'Todennäköisimmät säteet: {l}.',
    buried: 'Orbitaalin {a} todennäköisin säde on sisäkuoren sisällä: se kuuluu atomin sisäosaan eikä juuri osallistu sidoksiin. Todellinen 4f-orbitaali ulottuu kauemmas kuin tässä, joten se ei varjosta ulkoelektroneja täysin.', outer: 'Orbitaalin {a} todennäköisin säde on sisäkuoren ulkopuolella.',
    orb: 'Orbitaali', zs: 'Z*', mean: '⟨r⟩ / a₀', p: 'säteen r₀ sisällä / %', g: 'vetovoima / eV', limit: 'Vedynkaltaiset funktiot ja Slaterin varaukset; ei vaihtovuorovaikutusta, ei itseytyvä lasku.', sep: ', ', r: 'r / a₀',
  },
});

const INK = '#17202a';
const MUTED = '#5a6673';
const RED = '#c8372d';
/** s, p, d, f */
const COL = ['#155e7a', '#8a5200', '#6a3fa0', '#2c6e3f'];
const DASH = [[], [7, 3], [2, 3], [9, 3, 2, 3]];
const FONT = '"Segoe UI", system-ui, sans-serif';
const HARTREE_EV = 27.211386;
const pct = (x: number) => (x >= 0.995 ? '100' : x < 5e-5 ? '<0.01' : (100 * x).toFixed(x < 0.0995 ? 2 : 1));

export function mountRadial(host: HTMLElement, side: HTMLElement): VizInstance {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { set: 'n3', Z: 11, model: 'same' as Model, r0: 0.25, zoom: 1, core: true };
  let x: Radial | null = null;
  const setOf = (id: unknown) => RSETS.find((s) => s.id === id) ?? RSETS[1];
  const names = (id: string) => setOf(id).orbs.map(([n, l]) => `${n}${'spdf'[l]}`).join(' / ');
  const real = (a: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, typeof a === 'number' && Number.isFinite(a) ? a : d));
  const constrain = (p: ParamValues): ParamValues => {
    const s = setOf(p.set);
    return { set: s.id, Z: Math.round(real(p.Z, s.Z[0], s.Z[0], s.Z[1])), model: p.model === 'own' ? 'own' : 'same', r0: real(p.r0, 0.25, 0.1, 1.5), zoom: real(p.zoom, 1, 0.1, 1), core: p.core !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const s = setOf(p.set);
    return [
      { id: 'set', label: T('set'), type: 'select', options: RSETS.map((q) => ({ value: q.id, label: names(q.id) })) },
      { id: 'Z', label: T('Z'), type: 'int', min: s.Z[0], max: s.Z[1], step: 1 },
      { id: 'model', label: T('model'), type: 'select', options: [{ value: 'same', label: T('same') }, { value: 'own', label: T('own') }] },
      { id: 'r0', label: T('r0'), type: 'range', min: 0.1, max: 1.5, step: 0.05 },
      { id: 'zoom', label: T('zoom'), type: 'range', min: 0.1, max: 1, step: 0.05 },
      { id: 'core', label: T('core'), type: 'toggle' },
    ];
  };
  const draw = () => {
    if (!x) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(280, host.clientWidth || 640);
    const H = Math.max(280, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const narrow = W <= 640;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    const x0 = narrow ? 46 : 68;
    const x1 = W - (narrow ? 12 : 28);
    const ly = Math.max(narrow ? 66 : 86, titleBottom(host) + 14);
    const y0 = ly + 26;
    const y1 = H - bottomMargin(host, H, 62);
    const rMax = x.rEnd * v.zoom;
    const X = (r: number) => x0 + (r / rMax) * (x1 - x0);
    const shown = x.r.map((_, i) => i).filter((i) => x!.r[i] <= rMax * 1.02);
    const top = Math.max(...x.curves.map((c) => Math.max(...shown.map((i) => c.P[i])))) * 1.12;
    const Y = (p: number) => y1 - (p / top) * (y1 - y0);
    ctx.font = `12px ${FONT}`;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0 - 6, x1 - x0, y1 - y0 + 7); ctx.clip();
    if (v.core) {
      ctx.fillStyle = '#d5dbe1';
      ctx.beginPath(); ctx.moveTo(X(0), y1);
      for (const i of shown) ctx.lineTo(X(x.r[i]), Math.max(y0 - 20, Y(x.core[i] / x.nCore)));
      ctx.lineTo(X(x.r[shown.at(-1)!]), y1); ctx.closePath(); ctx.fill();
    }
    for (const c of x.curves) {
      ctx.strokeStyle = COL[c.l];
      ctx.lineWidth = 2.2;
      ctx.setLineDash(DASH[c.l]);
      ctx.beginPath();
      shown.forEach((i, j) => (j ? ctx.lineTo(X(x!.r[i]), Y(c.P[i])) : ctx.moveTo(X(x!.r[i]), Y(c.P[i]))));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    ctx.strokeStyle = '#9aa5b1';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    // r0
    const xr = X(v.r0 * x.rc);
    if (xr <= x1) {
      ctx.strokeStyle = RED;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(xr, y0 - 4); ctx.lineTo(xr, y1); ctx.stroke();
      ctx.fillStyle = RED;
      ctx.textAlign = 'left';
      ctx.fillText('r₀', xr + 4, y0 + 2);
    }
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    const xt = ticks(0, rMax, Math.max(3, Math.round((x1 - x0) / 80)));
    const d = Math.max(0, -Math.floor(Math.log10(xt[1] || 1) + 1e-9));
    for (const t of xt) ctx.fillText(t.toFixed(d), X(t), y1 + 14);
    ctx.fillText(T('r'), (x0 + x1) / 2, y1 + 34);
    ctx.textAlign = 'right';
    const yt = ticks(0, top, 5);
    const yd = Math.max(0, -Math.floor(Math.log10(yt[1] || 1) + 1e-9));
    for (const t of yt) ctx.fillText(t.toFixed(yd), x0 - 6, Y(t));
    ctx.save();
    ctx.translate(narrow ? 9 : 18, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('r²R² / a₀⁻¹', 0, 0);
    ctx.restore();
    // key to the curves
    let lx = x0;
    ctx.textAlign = 'left';
    ctx.font = `600 13px ${FONT}`;
    for (const c of x.curves) {
      ctx.strokeStyle = COL[c.l];
      ctx.lineWidth = 2.4;
      ctx.setLineDash(DASH[c.l]);
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 30, ly); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK;
      ctx.fillText(c.label, lx + 36, ly);
      lx += 72;
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);
  const r0 = () => v.r0 * x!.rc;
  const best = (f: (c: Radial['curves'][number]) => number) => [...x!.curves].sort((a, b) => f(b) - f(a))[0].label;

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    x = compute(v.set, v.Z, v.model);
    draw();
    cv.setAttribute('aria-label', T('aria', { l: names(v.set), e: ELEMENTS[v.Z - 1].sym }));
    const same = v.model === 'same';
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('orb'))}</th><th>${T('zs')}</th><th>${T('mean')}</th><th>${esc(T('p'))}</th>${same ? `<th>${esc(T('g'))}</th>` : ''}</tr></thead><tbody>${x.curves
      .map((c) => `<tr><td>${c.label}</td><td>${c.Zs.toFixed(2)}</td><td>${c.mean.toFixed(2)}</td><td>${esc(pct(inside(x!, c, r0())))}</td>${same ? `<td>${Math.abs(c.gain * HARTREE_EV).toFixed(2)}</td>` : ''}</tr>`)
      .join('')}</tbody></table><p class="kfig">${esc(T('limit'))}</p>`;
  };
  const conclusion = () => {
    if (!x) return '';
    const list = (f: (c: Radial['curves'][number]) => string) => x!.curves.map((c) => `${c.label} ${f(c)}`).join(T('sep'));
    const parts = [
      T('head', { e: ELEMENTS[v.Z - 1].sym, Z: v.Z, n: x.nCore, rc: x.rc.toFixed(2) }),
      T('in', { r0: r0().toFixed(2), l: list((c) => pct(inside(x!, c, r0())) + '%') }) + ' ' + T('first', { a: best((c) => inside(x!, c, r0())) }),
    ];
    if (v.model === 'same') parts.push(T('gain', { l: list((c) => Math.abs(c.gain * HARTREE_EV).toFixed(2) + ' eV'), a: best((c) => c.gain) }));
    else {
      parts.push(T('max', { l: list((c) => c.rMax.toFixed(2) + ' a₀') }));
      const f = x.curves.find((c) => c.l === 3);
      if (v.set === 'f' && f) parts.push(T(f.rMax < x.rc ? 'buried' : 'outer', { a: f.label }));
    }
    return parts.join(' ');
  };
  return {
    params, constrain, set, conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:#b8c1ca"></span>${esc(T('coreLeg'))}</div><div><span class="sw" style="background:${RED}"></span>${esc(T('lineLeg'))}</div>`,
    canvas: () => cv,
    debug: () => ({
      set: v.set, Z: v.Z, model: v.model, rc: x?.rc ?? 0, r0: x ? r0() : 0,
      inside: x ? Object.fromEntries(x.curves.map((c) => [c.label, inside(x!, c, r0())])) : {},
      gain: x ? Object.fromEntries(x.curves.map((c) => [c.label, c.gain * HARTREE_EV])) : {},
      zs: x ? Object.fromEntries(x.curves.map((c) => [c.label, c.Zs])) : {},
    }),
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
