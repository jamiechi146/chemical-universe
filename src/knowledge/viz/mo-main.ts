// "main-group" mode of mo-diagram: molecular orbitals of small main-group molecules (maingroup.ts, extended Hückel).
// Centre: isosurface of the chosen orbital; side panel: fragment orbitals left and right, molecular orbitals in
// the middle with electrons, correlation lines weighted by contribution. Clicking a level selects it.
import { checkMainGroup, dqRange, mainGroup, type FragOrb, type LevelSpec, type MainGroupData, type MgLevel, type MgMolecule, type MgResult } from '../maingroup.ts';
import { GROUPS } from '../symmetry-mo.ts';
import { VALENCE_E } from '../eht-params.ts';
import { BOHR, type V3 } from '../eht.ts';
import { elementColor, orbitalScene } from './orbital-scene.ts';
import { PARTS, SUB, pretty } from '../orbital-names.ts';
import { dict } from '../../i18n/local.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    mol: '分子', orb: '分子轨道', partner: '简并轨道中的第几个', dq: '增减电子数', scale: '键长（平衡值的倍数）', mix: 's–p 混合程度', d3: '加入中心原子的 3d', Hd: '3d 能级（eV，示意）',
    b1: '成键', b0: '非键', 'b-1': '反键',
    diagram: '{m} 的分子轨道能级图：左右两边是两部分各自的轨道，中间是分子轨道', aria: '{m} 的 {o} 轨道（{b}）的三维等值面',
    line: '{o}：{l} 占 {x}%，{r} 占 {y}%。', axis: '点能级可以查看对应的轨道。纵向只表示高低次序：大的间隔已压缩，靠得很近的能级略微拉开。虚线越清楚，贡献越大。',
    is: '{o} 是{b}轨道，装有 {n} 个电子。', opPlus: '两部分之间的重叠布居为正（{p}），电子聚在两部分之间。', opMinus: '两部分之间的重叠布居为负（{p}），两部分之间多出节面。', opZero: '两部分之间的重叠布居几乎为零，电子留在原来的部分上。',
    clash: '教材按来源把它叫作{b}轨道，但算出的重叠布居是 {p}：s–p 混合削弱了这种性质，它更接近非键。',
    order: '键级 {o}，未成对电子 {u} 个。', orderEach: '净成键电子对平均到 {k} 根键上，每根的键级是 {o}；未成对电子 {u} 个。', unpaired: '未成对电子 {u} 个。',
    front: 'HOMO 是 {h}，LUMO 是 {l}。',
    above: '此时 {s} 高于 {p}，', below: '此时 {s} 低于 {p}，', agree: '与{w}一致。', differ: '与{w}相反：{w}中 {x}。', wExp: '教材', xAbove: '{s} 较高', xBelow: '{s} 较低',
    moved: '注意：{w}图中按教材的次序对调了能级，轨道形状仍是计算结果。', dpop: '加入 3d 后，3d 上共有 {n} 个电子。这个数依赖示意参数；键级仍按不含 3d 的归类计数。',
    ion: '当前共有 {n} 个价电子；改变电子数时没有重新计算能级和几何构型。', zUp: 'z 轴朝上', group: '点群 {g}。', weak: '它通常近似看作非键；算出的重叠布居是 {p}，说明仍有少量作用。',
  },
  en: {
    mol: 'Molecule', orb: 'Molecular orbital', partner: 'Member of the degenerate set', dq: 'Electrons added or removed', scale: 'Bond length (multiple of equilibrium)', mix: 'Extent of s–p mixing', d3: 'Include 3d on the central atom', Hd: '3d level (eV, illustrative)',
    b1: 'bonding', b0: 'non-bonding', 'b-1': 'antibonding',
    diagram: 'Molecular orbital diagram of {m}: orbitals of the two parts at the sides, molecular orbitals in the middle', aria: '3D isosurface of the {o} orbital ({b}) of {m}',
    line: '{o}: {x}% on {l}, {y}% on {r}.', axis: 'Click a level to see its orbital. The vertical direction shows the order only: large gaps are compressed and very close levels are spread a little. The clearer a dashed line, the larger the contribution.',
    is: '{o} is {b} and holds {n} electrons.', opPlus: 'The overlap population between the two parts is positive ({p}): electrons gather between them.', opMinus: 'The overlap population between the two parts is negative ({p}): there is an extra node between them.', opZero: 'The overlap population between the two parts is almost zero: the electrons stay where they came from.',
    clash: 'Textbooks call it {b} after its origin, but the computed overlap population is {p}: s–p mixing weakens this character and brings it close to non-bonding.',
    order: 'Bond order {o}, {u} unpaired electrons.', orderEach: 'The net bonding pairs are shared by {k} bonds, so each has bond order {o}; {u} unpaired electrons.', unpaired: '{u} unpaired electrons.',
    front: 'HOMO: {h}; LUMO: {l}.',
    above: '{s} now lies above {p}, ', below: '{s} now lies below {p}, ', agree: 'in agreement with {w}.', differ: 'opposite to {w}, where {x}.', wExp: 'the textbook order', xAbove: '{s} is higher', xBelow: '{s} is lower',
    moved: 'Note: {w}The diagram exchanges the levels to follow the textbook order; the orbital shapes are still the computed ones.', dpop: 'With 3d included, the 3d shell holds {n} electrons in total. This number depends on the illustrative parameters; the bond order is still counted without 3d.',
    ion: '{n} valence electrons at present; levels and geometry are not recalculated when the number of electrons changes.', zUp: 'z axis up', group: 'Point group {g}. ', weak: 'It is usually treated as non-bonding; the computed overlap population of {p} shows that a little interaction remains.',
  },
  ja: {
    mol: '分子', orb: '分子軌道', partner: '縮退軌道の何番目か', dq: '電子の増減', scale: '結合長（平衡値に対する倍率）', mix: 's–p 混合の程度', d3: '中心原子の 3d を含める', Hd: '3d 準位（eV、模式的）',
    b1: '結合性', b0: '非結合性', 'b-1': '反結合性',
    diagram: '{m} の分子軌道エネルギー図：両側は二つの部分の軌道、中央は分子軌道', aria: '{m} の {o} 軌道（{b}）の三次元等値面',
    line: '{o}：{l} が {x}%、{r} が {y}%。', axis: '準位をクリックすると軌道が表示される。縦方向は高低の順序だけを示す。大きな間隔は圧縮し、ごく近い準位は少し離してある。破線が濃いほど寄与が大きい。',
    is: '{o} は{b}軌道で、電子 {n} 個が入っている。', opPlus: '二つの部分の間の重なり密度は正（{p}）で、電子は両者の間に集まる。', opMinus: '二つの部分の間の重なり密度は負（{p}）で、間に節面が増える。', opZero: '二つの部分の間の重なり密度はほぼゼロで、電子は元の部分に残る。',
    clash: '教科書は由来から{b}軌道と呼ぶが、計算した重なり密度は {p} で、s–p 混合がこの性質を弱め、非結合性に近い。',
    order: '結合次数 {o}、不対電子 {u} 個。', orderEach: '正味の結合電子対を {k} 本の結合で分け合うので、1 本の結合次数は {o}。不対電子 {u} 個。', unpaired: '不対電子 {u} 個。',
    front: 'HOMO は {h}、LUMO は {l}。',
    above: 'ここでは {s} が {p} より高く、', below: 'ここでは {s} が {p} より低く、', agree: '{w}と一致する。', differ: '{w}とは逆で、そこでは{x}。', wExp: '教科書', xAbove: '{s} の方が高い', xBelow: '{s} の方が低い',
    moved: '注意：{w}図では教科書の順序に合わせて準位を入れ替えた。軌道の形は計算結果のままである。', dpop: '3d を含めると、3d には合計 {n} 個の電子が入る。この値は模式的なパラメーターに依存する。結合次数は 3d を含めない分類で数えている。',
    ion: '現在の価電子は {n} 個。電子数を変えても準位と構造は計算し直していない。', zUp: 'z 軸は上向き', group: '点群 {g}。', weak: '通常は近似的に非結合性とみなす。計算した重なり密度は {p} で、わずかな相互作用が残っている。',
  },
  fi: {
    mol: 'Molekyyli', orb: 'Molekyyliorbitaali', partner: 'Degeneroituneen joukon jäsen', dq: 'Lisätyt tai poistetut elektronit', scale: 'Sidospituus (kertaa tasapainoarvo)', mix: 's–p-sekoittumisen määrä', d3: 'Ota mukaan keskusatomin 3d', Hd: '3d-taso (eV, havainnollistava)',
    b1: 'sitova', b0: 'sitomaton', 'b-1': 'hajottava',
    diagram: '{m}: molekyyliorbitaalikaavio, reunoilla kahden osan orbitaalit ja keskellä molekyyliorbitaalit', aria: '{m}: orbitaalin {o} ({b}) kolmiulotteinen tasa-arvopinta',
    line: '{o}: {l} {x} %, {r} {y} %.', axis: 'Napsauta tasoa nähdäksesi sen orbitaalin. Pystysuunta kertoo vain järjestyksen: suuret välit on puristettu ja hyvin lähekkäiset tasot hieman erotettu. Mitä selvempi katkoviiva, sitä suurempi osuus.',
    is: '{o} on {b} orbitaali, jolla on {n} elektronia.', opPlus: 'Osien välinen peittopopulaatio on positiivinen ({p}): elektronit kertyvät osien väliin.', opMinus: 'Osien välinen peittopopulaatio on negatiivinen ({p}): osien välissä on ylimääräinen solmupinta.', opZero: 'Osien välinen peittopopulaatio on lähes nolla: elektronit pysyvät alkuperäisessä osassa.',
    clash: 'Oppikirjat kutsuvat sitä alkuperän mukaan nimellä {b}, mutta laskettu peittopopulaatio on {p}: s–p-sekoittuminen heikentää tätä luonnetta ja vie sen lähelle sitomatonta.',
    order: 'Kertaluku {o}, parittomia elektroneja {u}.', orderEach: 'Sitovat nettoparit jakautuvat {k} sidokselle, joten kunkin kertaluku on {o}; parittomia elektroneja {u}.', unpaired: 'Parittomia elektroneja {u}.',
    front: 'HOMO: {h}; LUMO: {l}.',
    above: '{s} on nyt ylempänä kuin {p}, ', below: '{s} on nyt alempana kuin {p}, ', agree: 'mikä vastaa lähteitä: {w}.', differ: 'toisin kuin lähteissä ({w}), joissa {x}.', wExp: 'oppikirjat', xAbove: '{s} on ylempänä', xBelow: '{s} on alempana',
    moved: 'Huomaa: {w}Kaaviossa tasot on vaihdettu oppikirjan järjestykseen; orbitaalien muodot ovat laskennasta.', dpop: 'Kun 3d on mukana, sillä on yhteensä {n} elektronia. Luku riippuu havainnollistavista parametreista; kertaluku lasketaan yhä ilman 3d:tä.',
    ion: 'Valenssielektroneja on nyt {n}; tasoja ja geometriaa ei lasketa uudelleen, kun elektronien määrä muuttuu.', zUp: 'z-akseli ylös', group: 'Pisteryhmä {g}. ', weak: 'Sitä pidetään yleensä likimain sitomattomana; laskettu peittopopulaatio {p} osoittaa, että pieni vuorovaikutus jää jäljelle.',
  },
});

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (lo: number, hi: number, x: number) => Math.min(hi, Math.max(lo, x));
/** the same as SVG text with real subscripts */
const svg = (id: string) => { const m = id.match(PARTS); return m ? `${m[1]}${m[2]}${m[3] || m[4] ? `<tspan dy="2.5" font-size="7.5">${m[3]}${m[4]}</tspan>` : ''}${m[5] ? `<tspan${m[3] || m[4] ? ' dy="-2.5"' : ''}>${['', '′', '″'][m[5].length]}</tspan>` : ''}` : esc(id); };
const cls = (s: LevelSpec) => T(`b${s.b}` as 'b1');
const signed = (x: number) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2);

/** positions (increasing) at least `gap` apart, as close as possible to y (pooled adjacent violators) */
function spread(y: number[], gap: number): number[] {
  const blocks: { s: number; n: number }[] = [];
  y.forEach((v, i) => {
    blocks.push({ s: v - i * gap, n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2].s / blocks[blocks.length - 2].n > blocks[blocks.length - 1].s / blocks[blocks.length - 1].n) { const b = blocks.pop()!; const a = blocks[blocks.length - 1]; a.s += b.s; a.n += b.n; }
  });
  return blocks.flatMap((b) => Array.from({ length: b.n }, () => b.s / b.n)).map((v, i) => v + i * gap);
}

export function mainGroupView(host: HTMLElement, side: HTMLElement, D: MainGroupData): VizInstance {
  const problems = checkMainGroup(D);
  if (problems.length) throw new Error(problems.join('; '));
  const stage = orbitalScene(host, { dist: 9 });
  const { cv } = stage;
  const byId = (id: unknown): MgMolecule => D.molecules.find((m) => m.id === id) ?? D.molecules[0];
  const anyD = D.molecules.some((m) => m.d);
  let v = { mol: '', mo: '', k: 1, dq: 0, s: 1, mix: 1, d3: false, Hd: -3, iso: 0.12 };
  let M = D.molecules[0];
  let R: MgResult = mainGroup(M, { s: 1, mix: M.mix ?? 1, dq: 0, d3: false, Hd: -3 });
  let version = 0;
  let tris = 0;
  let shownMol = '';
  let fitted = 0;
  const cur = (): MgLevel => R.levels.find((l) => l.id === v.mo) ?? R.levels[0];
  const degOf = (irrep: string) => (/^\d*[πδe]/.test(irrep) ? 2 : /^\d*t/.test(irrep) ? 3 : 1);

  const constrain = (p: ParamValues): ParamValues => {
    const m = byId(p.mol);
    // another molecule: start again from its own orbital, electron count and mixing
    const fresh = v.mol !== '' && m.id !== v.mol;
    const d3 = !!m.d && p.d3 === true && !fresh;
    const mo = !fresh && (m.levels.some((l) => l.id === p.mo) || (d3 && R.levels.some((l) => l.id === p.mo))) ? String(p.mo) : m.first;
    const [q0, q1] = dqRange(D, m);
    return {
      mol: m.id,
      mo,
      k: fresh ? 1 : clamp(1, degOf(mo), Math.round(num(p.k, 1))),
      ...(D.dq ? { dq: fresh ? 0 : clamp(q0, q1, Math.round(num(p.dq, 0))) } : {}),
      s: fresh ? 1 : clamp(D.scale[0], D.scale[1], num(p.s, 1)),
      ...(D.mixing ? { mix: fresh ? (m.mix ?? 1) : clamp(0, 1, num(p.mix, m.mix ?? 1)) } : {}),
      ...(anyD ? { d3, Hd: m.d ? clamp(m.d.H[0], m.d.H[1], num(p.Hd, m.d.H[2])) : num(p.Hd, -3) } : {}),
      iso: clamp(0.04, 0.6, num(p.iso, 0.12)),
    };
  };
  const optionLabel = (s: LevelSpec) => `${pretty(s.id)}${s.alias ? `（${s.alias}）` : ''} · ${cls(s)}`;
  const params = (p: ParamValues): ParamSpec[] => {
    const m = byId(p.mol);
    const [q0, q1] = dqRange(D, m);
    // with the d shell there are more orbitals than the list of the molecule holds
    const extra = p.d3 === true && m.d ? mainGroup(m, { s: num(p.s, 1), mix: 1, dq: 0, d3: true, Hd: num(p.Hd, -3) }).levels.filter((l) => !m.levels.some((x) => x.id === l.id)).map((l) => l.spec) : [];
    return [
      ...(D.molecules.length > 1 ? [{ id: 'mol', label: T('mol'), type: 'select' as const, options: D.molecules.map((x) => ({ value: x.id, label: x.name })) }] : []),
      { id: 'mo', label: T('orb'), type: 'select', options: [...m.levels, ...extra].map((s) => ({ value: s.id, label: optionLabel(s) })) },
      { id: 'k', label: T('partner'), type: 'int', min: 1, max: degOf(String(p.mo)), step: 1 },
      ...(D.mixing ? [{ id: 'mix', label: T('mix'), type: 'range' as const, min: 0, max: 1, step: 0.05 }] : []),
      ...(D.dq ? [{ id: 'dq', label: T('dq'), type: 'int' as const, min: q0, max: q1, step: 1 }] : []),
      ...(m.d ? [{ id: 'd3', label: T('d3'), type: 'toggle' as const }] : []),
      ...(m.d && p.d3 === true ? [{ id: 'Hd', label: T('Hd'), type: 'range' as const, min: m.d.H[0], max: m.d.H[1], step: 0.5 }] : []),
      { id: 's', label: T('scale'), type: 'range', min: D.scale[0], max: D.scale[1], step: 0.05 },
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.04, max: 0.6, step: 0.01 },
    ];
  };

  /** half edge of the sampled cube (bohr) and size of the molecule (Å) */
  const size = () => {
    const at = Math.max(...R.atoms.map((a) => Math.hypot(...a.at)));
    const tail = Math.max(...R.bas.filter((_, i) => R.levels.some((l) => l.id === v.mo && Math.abs(l.mos[0][i]) > 0.05)).map((a) => Math.max(3.4, (2.1 * (a.n + 1)) / a.z[0][0])), 3.4);
    return { at, half: at / BOHR + Math.min(10, tail) };
  };

  const draw = async (p: ParamValues) => {
    v = { ...v, ...(constrain(p) as typeof v) };
    const my = ++version;
    M = byId(v.mol);
    R = mainGroup(M, { s: v.s, mix: D.mixing ? v.mix : 1, dq: v.dq, d3: v.d3, Hd: v.Hd });
    if (!R.levels.some((l) => l.id === v.mo)) v.mo = M.first;
    sideHtml();
    const L = cur();
    const { half } = size();
    const n = await stage.orbital(R.bas, R.atoms, L.mos[Math.min(v.k, L.deg) - 1], v.iso, half);
    if (n === null || my !== version) return;
    tris = n;
    stage.frame(R.atoms.map((a) => ({ ...a, r: a.el === 'H' ? 0.15 : 0.22 })), M.sticks);
    // refit for another molecule, or when a larger orbital would leave the picture (unless the user has turned it)
    const need = Math.max(stage.radius(), ...R.atoms.map((a) => Math.hypot(...a.at) + 0.3));
    if (shownMol !== M.id || (stage.atHome() && need > fitted)) {
      shownMol = M.id;
      fitted = need;
      const flat: V3 | undefined = M.group === 'D3h' ? [0.3, 0.9, 1] : undefined;
      stage.fit(need, flat);
    }
    cv.setAttribute('aria-label', T('aria', { m: M.name, o: pretty(L.id), b: cls(L.spec) }));
  };

  // a call that was overtaken by a newer one ends with it, so that text and picture always belong together
  let latest: Promise<void> = Promise.resolve();
  const set = async (p: ParamValues) => {
    latest = draw(p);
    for (let q = latest; ; q = latest) {
      await q;
      if (q === latest) return;
    }
  };

  /* ---------- level diagram ---------- */
  const sideHtml = () => {
    const W = 360;
    const lv = [...R.levels].sort((a, b) => b.shown - a.shown);
    const H = Math.max(300, 90 + lv.length * 21);
    // order-preserving scale: gaps above 3 eV grow only logarithmically
    const all = [...new Set([...lv.map((l) => l.shown), ...R.frags.map((f) => f.E)].map((e) => Math.round(e * 1e4) / 1e4))].sort((a, b) => a - b);
    const pos = new Map<number, number>();
    let acc = 0;
    all.forEach((e, i) => { if (i) { const g = e - all[i - 1]; acc += g < 3 ? g : 3 + 1.5 * Math.log1p((g - 3) / 1.5); } pos.set(e, acc); });
    const top = 26;
    const bot = H - 34;
    const Y0 = (e: number) => bot - (pos.get(Math.round(e * 1e4) / 1e4)! / (acc || 1)) * (bot - top);
    const fit = (y: number[], gap: number) => { const s = spread(y, gap); const lo = Math.max(0, top - (s[0] ?? top)); const hi = Math.max(0, (s[s.length - 1] ?? bot) - bot); return s.map((q) => q + lo - hi); };
    const X = { m: [52, 308], c: 180 };
    const ym = fit(lv.map((l) => Y0(l.shown)), 14);
    const y = new Map(lv.map((l, i) => [l.id, ym[i]]));
    const yf = new Map<FragOrb, number>();
    for (const sd of [0, 1]) { const f = R.frags.filter((q) => q.side === sd).sort((a, b) => b.E - a.E); fit(f.map((q) => Y0(q.E)), 13).forEach((q, i) => yf.set(f[i], q)); }
    const seg = (x: number, yy: number, n: number, w: number) => Array.from({ length: n }, (_, i) => { const x0 = x + (i - (n - 1) / 2) * (w + 4) - w / 2; return `<line class="lv" x1="${x0}" x2="${x0 + w}" y1="${yy}" y2="${yy}"/>`; }).join('');
    const el = (x: number, yy: number, up: boolean) => `<path class="el" d="M${x} ${yy + (up ? 5 : -5)}v${up ? -9 : 9}m-2 ${up ? 3 : -3}l2 ${up ? -3 : 3}l2 ${up ? 3 : -3}"/>`;
    const fillSet = (x: number, yy: number, deg: number, w: number, n: number) => Array.from({ length: deg }, (_, i) => { const xx = x + (i - (deg - 1) / 2) * (w + 4); const up = i < n; const dn = i < n - deg; return (up ? el(xx - (dn ? 2.6 : 0), yy, true) : '') + (dn ? el(xx + 2.6, yy, false) : ''); }).join('');
    const halfW = (deg: number, w: number) => (deg * (w + 4) - 4) / 2;
    const lines = lv.map((l) => R.frags.map((f, i) => {
      const s = l.from[i];
      if (s < 0.05) return '';
      const [x1, x2] = f.side ? [X.c + 53, X.m[1] - halfW(f.deg, 11) - 2] : [X.c - halfW(l.deg, 14) - 2, X.m[0] + halfW(f.deg, 11) + 2];
      return `<line class="cor${l.id === v.mo ? ' on' : ''}" style="opacity:${clamp(0.25, 1, 0.2 + 1.3 * s).toFixed(2)}" x1="${x1}" y1="${y.get(l.id)}" x2="${x2}" y2="${yf.get(f)}"/>`;
    }).join('')).join('');
    const atoms = [M.left, M.right].map((q) => (q.length === 1 ? VALENCE_E[M.atoms[q[0]].el] : 0));
    const frag = R.frags.map((f) => {
      const x = X.m[f.side];
      const yy = yf.get(f)!;
      const n = atoms[f.side] ? (f.label.endsWith('s') ? Math.min(2, atoms[f.side]) : f.label.endsWith('p') ? Math.max(0, atoms[f.side] - 2) : 0) : 0;
      const tx = f.side ? x + halfW(f.deg, 11) + 4 : x - halfW(f.deg, 11) - 4;
      return `${seg(x, yy, f.deg, 11)}${fillSet(x, yy, f.deg, 11, n)}<text x="${tx}" y="${yy + 3.5}"${f.side ? '' : ' text-anchor="end"'} class="kn-ax">${svg(f.label)}</text>`;
    }).join('');
    const mos = lv.map((l) => {
      const yy = y.get(l.id)!;
      return `<g class="ml${l.id === v.mo ? ' on' : ''}" data-mo="${esc(l.id)}" role="button" tabindex="0" aria-label="${esc(`${pretty(l.id)} · ${cls(l.spec)}`)}"><rect class="hit" x="${X.c - 32}" y="${yy - 7}" width="88" height="14"/>${seg(X.c, yy, l.deg, 14)}${fillSet(X.c, yy, l.deg, 14, l.occ)}<text x="${X.c + 29}" y="${yy + 3.5}" class="kn-ax">${svg(l.id)}</text></g>`;
    }).join('');
    const L = cur();
    const x = Math.round(L.left * 100);
    side.innerHTML = `<svg class="mmsvg mgsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(T('diagram', { m: M.name }))}">
      <text x="6" y="12" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>${lines}${frag}${mos}
      ${[X.m[0], X.c, X.m[1]].map((q, i) => `<text x="${q}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc([M.cols[0], M.name, M.cols[1]][i])}</text>`).join('')}
    </svg><p class="kfig">${esc(T('group', { g: GROUPS[M.group].label.replace(/\d/, (d) => SUB[Number(d)]) }) + T('line', { o: pretty(L.id), l: M.cols[0], x, r: M.cols[1], y: 100 - x }))}</p><p class="note">${esc(T('axis'))}</p>`;
  };
  // a level chosen in the diagram goes through the page's own control, so both stay in step
  const pick = (e: Event) => {
    const g = (e.target as Element).closest<SVGGElement>('[data-mo]');
    if (!g || (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ')) return;
    if (e instanceof KeyboardEvent) e.preventDefault();
    const sel = document.querySelector<HTMLSelectElement>('.kparams [data-p="mo"]');
    if (!sel) return;
    sel.value = g.dataset.mo!;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  side.addEventListener('click', pick);
  side.addEventListener('keydown', pick);

  const conclusion = () => {
    const L = cur();
    const o = pretty(L.id);
    const out = [T('is', { o, b: cls(L.spec), n: L.occ })];
    const p = signed(L.op);
    if (L.spec.b * L.op < 0 || (L.spec.b !== 0 && D.mixing && Math.abs(L.op) < 0.06 && v.s < 1.3 && Math.abs(L.op) > 0.005)) out.push(T('clash', { b: cls(L.spec), p }));
    else if (Math.abs(L.op) < 0.005) { if (L.spec.b === 0) out.push(T('opZero')); }
    else if (L.spec.b === 0 && Math.abs(L.op) > 0.05) out.push(T('weak', { p }));
    else out.push(T(L.op > 0 ? 'opPlus' : 'opMinus', { p }));
    if (D.mixing) {
      const at = (id: string) => R.levels.findIndex((l) => l.id === id);
      const w = { s: pretty('2σg'), p: pretty('1πu') };
      const up = at('2σg') > at('1πu');
      const ref = M.levels.findIndex((l) => l.id === '2σg') > M.levels.findIndex((l) => l.id === '1πu');
      out.push(T(up ? 'above' : 'below', w) + (up === ref ? T('agree', { w: T('wExp') }) : T('differ', { w: T('wExp'), x: T(ref ? 'xAbove' : 'xBelow', w) })));
    }
    const num2 = Number.isInteger(R.order) ? String(R.order) : R.order.toFixed(2).replace(/0$/, '');
    out.push(M.bonds === 0 ? T('unpaired', { u: R.unpaired }) : M.bonds === 1 ? T('order', { o: num2, u: R.unpaired }) : T('orderEach', { k: M.bonds, o: num2, u: R.unpaired }));
    const h = [...R.levels].reverse().find((l) => l.occ > 0);
    const l = R.levels.find((q) => q.occ === 0);
    if (h && l) out.push(T('front', { h: pretty(h.id), l: pretty(l.id) }));
    if (v.d3) out.push(T('dpop', { n: R.dPop.toFixed(2) }));
    if (v.dq) out.push(T('ion', { n: R.electrons }));
    if (R.moved) out.push(T('moved', { w: M.reorder!.why }));
    out.push(M.note);
    return out.join(' ');
  };

  const els = [...new Set(D.molecules.flatMap((m) => m.atoms.map((a) => a.el)))];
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
      const L = cur();
      return { ...v, tris, E: L.E, op: L.op, left: L.left, occ: L.occ, order: R.order, unpaired: R.unpaired, electrons: R.electrons, moved: R.moved, dPop: R.dPop, levels: R.levels.map((l) => l.id).join(',') };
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
