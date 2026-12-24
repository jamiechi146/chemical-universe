// "isolobal" mode of mo-diagram: an organic and an organometallic fragment side by side (isolobal.ts, extended
// Hückel). Centre: the corresponding frontier orbital of both fragments at the same isovalue; side panel: the levels of
// both fragments with electrons, corresponding frontier orbitals joined, and a comparison table. Clicking a level selects it.
import { checkIsolobal, irrepOf, isoSide, member, together, type IsoLevel, type IsolobalData, type IsoPair, type IsoSide } from '../isolobal.ts';
import { BOHR } from '../eht.ts';
import { elementColor, orbitalScene } from './orbital-scene.ts';
import { PARTS, pretty } from '../orbital-names.ts';
import { dict } from '../../i18n/local.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    pair: '一对片段', orb: '比较的前线轨道', dq: '两边同时增减的电子数',
    diagram: '{a} 与 {b} 的能级对照：前线轨道用虚线相连', aria: '{a}（左）与 {b}（右）的前线轨道 {o}，三维等值面',
    axis: '点前线轨道可以查看形状。纵向只表示高低次序，虚线连接互相对应的轨道。两边的等值面取同一个 |ψ| 值。',
    head: '比较', number: '前线轨道数', sym: '对称性', el: '其中的电子', lack: '离满壳层还差', energy: '能量（eV，定性）', share: '中心原子的份额',
    front: '前线轨道', filled: '已填满',
    same: '{a} 和 {b} 各有 {n} 个前线轨道，对称性都是 {s}，都装有 {e} 个电子，所以是等瓣的。',
    this: '现在显示 {o}：在 {a} 中能量是 {x} eV，中心原子占 {p}%；在 {b} 中是 {y} eV，占 {q}%。',
    flip: '两边前线轨道的高低次序相反：{a} 是 {x}，{b} 是 {y}。组成分子后，电子会重新分配，所以这不影响等瓣关系。',
    fewer: '两边各去掉 1 个电子：{a}⁺ 与 {b}⁺ 等瓣，中性的例子是 {c}。', more: '两边各加上 1 个电子：{a}⁻ 与 {b}⁻ 等瓣，中性的例子是 {c}。', zUp: '缺少配体的一侧朝上',
  },
  en: {
    pair: 'Pair of fragments', orb: 'Frontier orbital compared', dq: 'Electrons added or removed on both sides',
    diagram: 'Levels of {a} and {b}: corresponding frontier orbitals are joined by dashed lines', aria: 'Frontier orbital {o} of {a} (left) and {b} (right), 3D isosurface',
    axis: 'Click a frontier orbital to see its shape. The vertical direction shows the order only; dashed lines join corresponding orbitals. Both surfaces are drawn at the same value of |ψ|.',
    head: 'Comparison', number: 'Frontier orbitals', sym: 'Symmetry', el: 'Electrons in them', lack: 'Short of a filled shell by', energy: 'Energy (eV, qualitative)', share: 'Share on the central atom',
    front: 'frontier', filled: 'filled',
    same: '{a} and {b} each have {n} frontier orbitals of symmetry {s} with {e} electrons: they are isolobal.',
    this: 'Shown: {o}. In {a} it lies at {x} eV with {p}% on the central atom; in {b} at {y} eV with {q}%.',
    flip: 'The order of the frontier orbitals is opposite: {a} {x}, {b} {y}. In a molecule the electrons are distributed anew, so the relationship is not affected.',
    fewer: 'One electron removed on both sides: {a}⁺ and {b}⁺ are isolobal; a neutral example is {c}.', more: 'One electron added on both sides: {a}⁻ and {b}⁻ are isolobal; a neutral example is {c}.', zUp: 'the side without ligands points up',
  },
  ja: {
    pair: 'フラグメントの組', orb: '比べるフロンティア軌道', dq: '両側で同時に増減する電子数',
    diagram: '{a} と {b} の準位の対照：対応するフロンティア軌道を破線で結ぶ', aria: '{a}（左）と {b}（右）のフロンティア軌道 {o} の三次元等値面',
    axis: 'フロンティア軌道をクリックすると形が表示される。縦方向は高低の順序だけを示し、破線は対応する軌道を結ぶ。両側の等値面は同じ |ψ| の値で描いている。',
    head: '比較', number: 'フロンティア軌道の数', sym: '対称性', el: '入っている電子', lack: '閉殻までに足りない電子', energy: 'エネルギー（eV、定性的）', share: '中心原子の割合',
    front: 'フロンティア軌道', filled: '充填済み',
    same: '{a} と {b} はどちらも対称性 {s} のフロンティア軌道を {n} 個もち、電子は {e} 個なので、アイソローバルである。',
    this: '表示中の {o}：{a} では {x} eV で中心原子が {p}%、{b} では {y} eV で {q}%。',
    flip: 'フロンティア軌道の順序は逆である：{a} は {x}、{b} は {y}。分子をつくると電子は配り直されるので、アイソローバルの関係には影響しない。',
    fewer: '両側から電子を 1 個ずつ除く：{a}⁺ と {b}⁺ はアイソローバルで、中性の例は {c}。', more: '両側に電子を 1 個ずつ加える：{a}⁻ と {b}⁻ はアイソローバルで、中性の例は {c}。', zUp: '配位子のない側が上',
  },
  fi: {
    pair: 'Fragmenttipari', orb: 'Verrattava rajaorbitaali', dq: 'Molemmilla puolilla lisätyt tai poistetut elektronit',
    diagram: '{a} ja {b}: tasojen vertailu, vastaavat rajaorbitaalit on yhdistetty katkoviivoin', aria: 'Rajaorbitaali {o}: {a} (vasen) ja {b} (oikea), kolmiulotteinen tasa-arvopinta',
    axis: 'Napsauta rajaorbitaalia nähdäksesi sen muodon. Pystysuunta kertoo vain järjestyksen; katkoviivat yhdistävät toisiaan vastaavat orbitaalit. Molemmat pinnat on piirretty samalla |ψ|:n arvolla.',
    head: 'Vertailu', number: 'Rajaorbitaaleja', sym: 'Symmetria', el: 'Elektroneja niissä', lack: 'Täydestä kuoresta puuttuu', energy: 'Energia (eV, laadullinen)', share: 'Keskusatomin osuus',
    front: 'rajaorbitaali', filled: 'täynnä',
    same: 'Fragmenteilla {a} ja {b} on kummallakin {n} rajaorbitaalia, symmetria {s}, ja niillä {e} elektronia: ne ovat isolobaalisia.',
    this: 'Näkyvissä {o}: fragmentissa {a} energia on {x} eV ja keskusatomin osuus {p} %, fragmentissa {b} {y} eV ja {q} %.',
    flip: 'Rajaorbitaalien järjestys on päinvastainen: {a} {x}, {b} {y}. Molekyylissä elektronit jakautuvat uudelleen, joten isolobaalisuus säilyy.',
    fewer: 'Yksi elektroni poistettu molemmilta puolilta: {a}⁺ ja {b}⁺ ovat isolobaalisia; neutraali esimerkki on {c}.', more: 'Yksi elektroni lisätty molemmille puolille: {a}⁻ ja {b}⁻ ovat isolobaalisia; neutraali esimerkki on {c}.', zUp: 'ligandeja vailla oleva puoli ylöspäin',
  },
});

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (lo: number, hi: number, x: number) => Math.min(hi, Math.max(lo, x));
const eV = (x: number) => x.toFixed(1).replace('-', '−');
const svgMo = (id: string) => { const m = id.match(PARTS); return m ? `${m[1]}${m[2]}<tspan dy="2.5" font-size="7.5">${m[3]}${m[4]}</tspan>` : esc(id); };

export function isolobalView(host: HTMLElement, side: HTMLElement, D: IsolobalData): VizInstance {
  const problems = checkIsolobal(D);
  if (problems.length) throw new Error(problems.join('; '));
  const stage = orbitalScene(host, { dist: 16 });
  const { cv } = stage;
  const byId = (id: unknown): IsoPair => D.pairs.find((p) => p.id === id) ?? D.pairs[0];
  let v = { pair: '', orb: '', dq: 0, iso: 0.12 };
  let P = D.pairs[0];
  let A: IsoSide = isoSide(D, P.left, 0);
  let B: IsoSide = isoSide(D, P.right, 0);
  let version = 0;
  let tris = 0;
  let shown = '';

  const constrain = (p: ParamValues): ParamValues => {
    const q = byId(p.pair);
    return { pair: q.id, orb: q.orbitals.some((o) => o.id === p.orb) ? String(p.orb) : q.orbitals[0].id, dq: clamp(-1, 1, Math.round(num(p.dq, 0))), iso: clamp(0.04, 0.4, num(p.iso, 0.12)) };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const q = byId(p.pair);
    return [
      { id: 'pair', label: T('pair'), type: 'select', options: D.pairs.map((x) => ({ value: x.id, label: `${x.left.name} / ${x.right.name}` })) },
      { id: 'orb', label: T('orb'), type: 'select', options: q.orbitals.map((o) => ({ value: o.id, label: o.label })) },
      { id: 'dq', label: T('dq'), type: 'int', min: -1, max: 1, step: 1 },
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.04, max: 0.4, step: 0.01 },
    ];
  };
  const current = () => P.orbitals.find((o) => o.id === v.orb)!;

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const my = ++version;
    P = byId(v.pair);
    A = isoSide(D, P.left, v.dq);
    B = isoSide(D, P.right, v.dq);
    sideHtml();
    const o = current();
    // several orbitals of the pair may belong to one e set: the first of them is member 1, the second member 2
    const k = 1 + P.orbitals.filter((x) => x.l === o.l).indexOf(o);
    const g = together(A, B, member(A, o.l, k), member(B, o.r, k), -3.5, 1.9);
    const half = Math.max(...g.bas.map((a, i) => (Math.abs(g.c[i]) > 0.06 ? Math.max(...g.atoms[a.atom].at.map(Math.abs)) / BOHR + 4 : 0)));
    const n = await stage.orbital(g.bas, g.atoms, g.c, v.iso, half);
    if (n === null || my !== version) return;
    tris = n;
    const na = A.r.atoms.length;
    stage.frame(g.atoms.map((a, i) => ({ ...a, r: a.el === 'H' ? 0.15 : i === 0 ? 0.21 : i === na ? 0.28 : 0.19 })), g.sticks);
    if (!shown) { shown = P.id; stage.fit(4.7, [0.12, 0.3, 1]); }
    cv.setAttribute('aria-label', T('aria', { a: P.left.name, b: P.right.name, o: o.label }));
  };

  /* ---------- levels and table ---------- */
  const sideHtml = () => {
    const W = 360;
    const H = 230;
    const X = [92, 262];
    const top = 26;
    const bot = H - 32;
    const E = [A, B].flatMap((s) => s.levels.map((l) => l.mo.E));
    const lo = Math.min(...E);
    const hi = Math.max(...E);
    // linear scale, so that "similar energy" can be seen; deep levels are not listed in the data
    const y0 = (e: number) => bot - ((e - lo) / (hi - lo || 1)) * (bot - top);
    const place = (s: IsoSide) => {
      const l = [...s.levels].sort((a, b) => b.mo.E - a.mo.E);
      const y: number[] = [];
      l.forEach((q, i) => y.push(Math.max(y0(q.mo.E), i ? y[i - 1] + 15 : top)));
      const over = Math.max(0, y[y.length - 1] - bot);
      if (over) for (let i = y.length - 1, lim = bot; i >= 0 && y[i] > lim; i--, lim = y[i + 1] - 15) y[i] = lim;
      return new Map(l.map((q, i) => [q, y[i]]));
    };
    const ys = [place(A), place(B)];
    const seg = (x: number, yy: number, n: number) => Array.from({ length: n }, (_, i) => { const x0 = x + (i - (n - 1) / 2) * 20 - 8; return `<line class="lv" x1="${x0}" x2="${x0 + 16}" y1="${yy}" y2="${yy}"/>`; }).join('');
    const el = (x: number, yy: number, up: boolean) => `<path class="el" d="M${x} ${yy + (up ? 5 : -5)}v${up ? -9 : 9}m-2 ${up ? 3 : -3}l2 ${up ? -3 : 3}l2 ${up ? 3 : -3}"/>`;
    const fillSet = (x: number, yy: number, deg: number, n: number) => Array.from({ length: deg }, (_, i) => { const xx = x + (i - (deg - 1) / 2) * 20; const up = i < n; const dn = i < n - deg; return (up ? el(xx - (dn ? 2.6 : 0), yy, true) : '') + (dn ? el(xx + 2.6, yy, false) : ''); }).join('');
    const o = current();
    const links = [...new Map(P.orbitals.map((q) => [`${q.l}|${q.r}`, q])).values()].map((q) => {
      const y1 = [...ys[0]].find(([l]) => l.mo.id === q.l)!;
      const y2 = [...ys[1]].find(([l]) => l.mo.id === q.r)!;
      return `<line class="cor${q.l === o.l ? ' on' : ''}" x1="${X[0] + 8 + (y1[0].mo.deg - 1) * 10 + 3}" y1="${y1[1]}" x2="${X[1] - 8 - (y2[0].mo.deg - 1) * 10 - 3}" y2="${y2[1]}"/>`;
    }).join('');
    const draw = (s: IsoSide, q: number) => [...ys[q]].map(([l, yy]: [IsoLevel, number]) => {
      const on = l.frontier && l.mo.id === (q ? o.r : o.l);
      const edge = X[q] + (q ? 1 : -1) * (12 + (l.mo.deg - 1) * 10);
      const text = `<text x="${edge}" y="${yy + 3.5}"${q ? '' : ' text-anchor="end"'} class="kn-ax">${l.frontier ? svgMo(l.mo.id) : esc(l.label)}</text>`;
      const body = `${seg(X[q], yy, l.mo.deg)}${fillSet(X[q], yy, l.mo.deg, l.occ)}${text}`;
      if (!l.frontier) return `<g>${body}</g>`;
      const id = P.orbitals.find((x) => (q ? x.r : x.l) === l.mo.id)!.id;
      return `<g class="ml${on ? ' on' : ''}" data-orb="${esc(id)}" role="button" tabindex="0" aria-label="${esc(`${s.f.name} ${pretty(l.mo.id)}`)}"><rect class="hit" x="${q ? X[1] - 22 : X[0] - 62}" y="${yy - 7}" width="84" height="14"/>${body}</g>`;
    }).join('');
    const row = (k: string, a: string, b: string) => `<tr><th scope="row">${esc(k)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`;
    const f = (s: IsoSide) => s.levels.filter((l) => l.frontier);
    const names = (s: IsoSide) => f(s).map((l) => pretty(irrepOf(l.mo.id))).sort().join(' + ');
    side.innerHTML = `<svg class="mmsvg misvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(T('diagram', { a: P.left.name, b: P.right.name }))}">
      <text x="6" y="12" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>${links}${draw(A, 0)}${draw(B, 1)}
      <text x="${X[0]}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc(P.left.name)}</text><text x="${X[1]}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc(P.right.name)}</text>
    </svg><table class="ktab"><thead><tr><th scope="col">${esc(T('head'))}</th><th scope="col">${esc(P.left.name)}</th><th scope="col">${esc(P.right.name)}</th></tr></thead><tbody>
      ${row(T('number'), ...([A, B].map((s) => String(f(s).reduce((q, l) => q + l.mo.deg, 0))) as [string, string]))}
      ${row(T('sym'), names(A), names(B))}
      ${row(T('el'), String(A.n), String(B.n))}
      ${row(T('energy'), ...([A, B].map((s) => f(s).map((l) => `${pretty(irrepOf(l.mo.id))} ${eV(l.mo.E)}`).join('；')) as [string, string]))}
      ${row(T('share'), ...([A, B].map((s) => f(s).map((l) => `${pretty(irrepOf(l.mo.id))} ${Math.round(100 * l.mo.left)}%`).join('；')) as [string, string]))}
      ${row(T('lack'), ...([A, B].map((s) => String(s.holes)) as [string, string]))}
    </tbody></table><p class="note">${esc(T('axis'))}</p>`;
  };
  // a level chosen in the diagram goes through the page's own control, so both stay in step
  const pick = (e: Event) => {
    const g = (e.target as Element).closest<SVGGElement>('[data-orb]');
    if (!g || (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ')) return;
    if (e instanceof KeyboardEvent) e.preventDefault();
    const sel = document.querySelector<HTMLSelectElement>('.kparams [data-p="orb"]');
    if (!sel) return;
    sel.value = g.dataset.orb!;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  side.addEventListener('click', pick);
  side.addEventListener('keydown', pick);

  const conclusion = () => {
    const o = current();
    const [a, b] = [P.left.name, P.right.name];
    const [x, y] = [A.r.mos.find((m) => m.id === o.l)!, B.r.mos.find((m) => m.id === o.r)!];
    const f = (s: IsoSide) => s.levels.filter((l) => l.frontier).sort((p, q) => p.mo.E - q.mo.E).map((l) => pretty(irrepOf(l.mo.id)));
    const out = [
      T('same', { a, b, n: P.orbitals.length, s: [...f(A)].sort().join(' + '), e: A.n }),
      T('this', { o: o.label, a, b, x: eV(x.E), y: eV(y.E), p: Math.round(100 * x.left), q: Math.round(100 * y.left) }),
    ];
    if (f(A).join() !== f(B).join()) out.push(T('flip', { a, b, x: f(A).join(' < '), y: f(B).join(' < ') }));
    if (v.dq) out.push(T(v.dq < 0 ? 'fewer' : 'more', { a, b, c: P.charged[String(v.dq) as '1' | '-1'] }));
    out.push(P.note);
    return out.join(' ');
  };

  const els = [...new Set(D.pairs.flatMap((p) => [p.left, p.right]).flatMap((f) => f.system.geo({} as never).atoms.map((a) => a.el)))];
  return {
    params,
    constrain,
    set,
    conclusion,
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${els.map((e) => `<span class="sw" style="background:#${elementColor(e).toString(16).padStart(6, '0')};border:1px solid var(--muted)"></span>${e}`).join('　')}</div><div>${esc(T('zUp'))}</div>`,
    canvas: () => {
      stage.render();
      return cv;
    },
    debug: () => {
      const o = current();
      return { ...v, tris, n: A.n, nRight: B.n, EL: A.r.mos.find((m) => m.id === o.l)!.E, ER: B.r.mos.find((m) => m.id === o.r)!.E, homoL: A.r.homo.id, homoR: B.r.homo.id };
    },
    destroy() {
      version++;
      stage.destroy();
      side.removeEventListener('click', pick);
      side.removeEventListener('keydown', pick);
      side.innerHTML = '';
    },
  };
}
