// "fragments" mode of mo-diagram: a complex built from a metal fragment and a ligand (fragment-mo.ts, extended
// Hückel). Centre: isosurface of an orbital of the complex or of one fragment; side panel: fragment orbitals left and
// right, orbitals of the complex in the middle with electrons, dashed lines weighted by the computed shares. Clicking
// a level selects it.
import { GEO_IDS, fragments, startGeo, checkFragments, type Fo, type FragMo, type FragResult, type FragSystem, type FragmentData, type Geo, type GeoId, type LinkSpec } from '../fragment-mo.ts';
import { BOHR } from '../eht.ts';
import { elementColor, orbitalScene } from './orbital-scene.ts';
import { PARTS, pretty } from '../orbital-names.ts';
import { dict } from '../../i18n/local.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    sys: '体系', orb: '显示的轨道', partner: '简并轨道中的第几个', off: '相互作用', on: '全部保留', offOne: '关闭{x}',
    sigma: ' σ 给电子', back: '反馈 π', pidon: ' π 给电子', cov: '共价键',
    dn: '增减电子数', acceptor: '配体受体轨道的能级移动（eV）', donor: '配体给体轨道的能级移动（eV）', metal: '金属 d 轨道的能级移动（eV）',
    d: '金属–配体距离（Å）', mm: '金属–金属距离（Å）', rot: '配体绕 z 轴的转角（°）', twist: '两部分之间的扭转角（°）', bend: '弯角（°）', inner: '配体内的键长（Å）', tilt: '倾斜角（°）',
    gC: '配合物', b1: '成键', b0: '非键', 'b-1': '反键',
    diagram: '{m} 的片段轨道相互作用图：左右两边是两个片段的轨道，中间是配合物的分子轨道', aria: '{m}：轨道 {o} 的三维等值面',
    axis: '点能级可以查看对应的轨道，左右两边的片段轨道也可以点。只画出与这些相互作用有关的轨道。纵向只表示高低次序：大的间隔已压缩，靠得很近的能级略微拉开。虚线越清楚，贡献越大。',
    is: '{o} 是{b}轨道，装有 {n} 个电子：{l} 占 {x}%，{r} 占 {y}%，两部分之间的重叠布居是 {p}。', mix: '主要成分：{c}。',
    fo: '{o} 是{s}的片段轨道，单独存在时装有 {n} 个电子，形成配合物后有 {p} 个。',
    mSigma: '{f} 给出 {x} 个电子（σ 给电子）。', mBack: '{f} 得到 {x} 个电子（反馈 π）。', mPidon: '{f} 给出 {x} 个电子（π 给电子）。', mCov: '{f} 上的电子变化是 {x}。',
    isOff: '现在关闭了{x}。', bond: '{b} 的重叠布居是 {p}，单独的片段是 {q}。', gap: '{g} 是 {x} eV（只用于比较大小）。',
    energy: '轨道能量之和比起始构型高 {x} eV。', energyLow: '轨道能量之和比起始构型低 {x} eV。', front: 'HOMO 是 {h}，LUMO 是 {l}。', count: '共 {n} 个价电子，未成对 {u} 个。',
    dev: '与教材的差别：', zUp: 'z 轴朝上', less: '其他',
  },
  en: {
    sys: 'System', orb: 'Orbital shown', partner: 'Member of the degenerate set', off: 'Interactions', on: 'keep all', offOne: 'switch off {x}',
    sigma: 'σ donation', back: 'π back-donation', pidon: 'π donation', cov: 'covalent bond',
    dn: 'Electrons added or removed', acceptor: 'Shift of the ligand acceptor level (eV)', donor: 'Shift of the ligand donor level (eV)', metal: 'Shift of the metal d level (eV)',
    d: 'Metal–ligand distance (Å)', mm: 'Metal–metal distance (Å)', rot: 'Rotation of the ligand about z (°)', twist: 'Torsion between the two halves (°)', bend: 'Bending angle (°)', inner: 'Bond length inside the ligand (Å)', tilt: 'Tilt angle (°)',
    gC: 'complex', b1: 'bonding', b0: 'non-bonding', 'b-1': 'antibonding',
    diagram: 'Fragment orbital diagram of {m}: orbitals of the two fragments at the sides, orbitals of the complex in the middle', aria: '{m}: 3D isosurface of the orbital {o}',
    axis: 'Click a level to see its orbital; the fragment orbitals at the sides can be clicked too. Only orbitals that take part in these interactions are drawn. The vertical direction shows the order only: large gaps are compressed and very close levels are spread a little. The clearer a dashed line, the larger the contribution.',
    is: '{o} is {b} and holds {n} electrons: {x}% on {l}, {y}% on {r}; the overlap population between the two parts is {p}.', mix: 'Main components: {c}.',
    fo: '{o} is a fragment orbital of {s}. It holds {n} electrons in the separate fragment and {p} in the complex.',
    mSigma: '{f} gives away {x} electrons (σ donation).', mBack: '{f} receives {x} electrons (π back-donation).', mPidon: '{f} gives away {x} electrons (π donation).', mCov: 'The electrons on {f} change by {x}.',
    isOff: 'Now switched off: {x}.', bond: 'The overlap population of {b} is {p}; in the separate fragment it is {q}.', gap: '{g} is {x} eV (for comparison only).',
    energy: 'The sum of orbital energies is {x} eV above that of the starting geometry.', energyLow: 'The sum of orbital energies is {x} eV below that of the starting geometry.', front: 'HOMO: {h}; LUMO: {l}.', count: '{n} valence electrons, {u} unpaired.',
    dev: 'Difference from the textbooks: ', zUp: 'z axis up', less: 'others',
  },
  ja: {
    sys: '系', orb: '表示する軌道', partner: '縮退軌道の何番目か', off: '相互作用', on: 'すべて残す', offOne: '{x}を切る',
    sigma: 'σ 供与', back: 'π 逆供与', pidon: 'π 供与', cov: '共有結合',
    dn: '電子の増減', acceptor: '配位子の受容軌道の準位移動（eV）', donor: '配位子の供与軌道の準位移動（eV）', metal: '金属 d 軌道の準位移動（eV）',
    d: '金属–配位子距離（Å）', mm: '金属–金属距離（Å）', rot: '配位子の z 軸まわりの回転角（°）', twist: '二つの部分のねじれ角（°）', bend: '折れ曲がり角（°）', inner: '配位子内の結合長（Å）', tilt: '傾き角（°）',
    gC: '錯体', b1: '結合性', b0: '非結合性', 'b-1': '反結合性',
    diagram: '{m} のフラグメント軌道相互作用図：両側は二つのフラグメントの軌道、中央は錯体の分子軌道', aria: '{m}：軌道 {o} の三次元等値面',
    axis: '準位をクリックすると軌道が表示される。両側のフラグメント軌道も選べる。これらの相互作用に関わる軌道だけを描いている。縦方向は高低の順序だけを示す。大きな間隔は圧縮し、ごく近い準位は少し離してある。破線が濃いほど寄与が大きい。',
    is: '{o} は{b}軌道で、電子 {n} 個が入っている。{l} が {x}%、{r} が {y}%、二つの部分の間の重なり密度は {p}。', mix: '主な成分：{c}。',
    fo: '{o} は{s}のフラグメント軌道。単独では電子 {n} 個、錯体では {p} 個が入っている。',
    mSigma: '{f} は電子 {x} 個を与える（σ 供与）。', mBack: '{f} は電子 {x} 個を受け取る（π 逆供与）。', mPidon: '{f} は電子 {x} 個を与える（π 供与）。', mCov: '{f} の電子の変化は {x}。',
    isOff: '現在切っている相互作用：{x}。', bond: '{b} の重なり密度は {p}、単独のフラグメントでは {q}。', gap: '{g} は {x} eV（大小の比較用）。',
    energy: '軌道エネルギーの和は最初の構造より {x} eV 高い。', energyLow: '軌道エネルギーの和は最初の構造より {x} eV 低い。', front: 'HOMO は {h}、LUMO は {l}。', count: '価電子は {n} 個、不対電子は {u} 個。',
    dev: '教科書との違い：', zUp: 'z 軸は上向き', less: 'その他',
  },
  fi: {
    sys: 'Systeemi', orb: 'Näytettävä orbitaali', partner: 'Degeneroituneen joukon jäsen', off: 'Vuorovaikutukset', on: 'säilytä kaikki', offOne: 'kytke pois: {x}',
    sigma: 'σ-luovutus', back: 'π-takaisinluovutus', pidon: 'π-luovutus', cov: 'kovalenttinen sidos',
    dn: 'Lisätyt tai poistetut elektronit', acceptor: 'Ligandin akseptoritason siirto (eV)', donor: 'Ligandin donoritason siirto (eV)', metal: 'Metallin d-tason siirto (eV)',
    d: 'Metalli–ligandi-etäisyys (Å)', mm: 'Metalli–metalli-etäisyys (Å)', rot: 'Ligandin kierto z-akselin ympäri (°)', twist: 'Puoliskojen välinen kiertymä (°)', bend: 'Taivutuskulma (°)', inner: 'Ligandin sisäinen sidospituus (Å)', tilt: 'Kallistuskulma (°)',
    gC: 'kompleksi', b1: 'sitova', b0: 'sitomaton', 'b-1': 'hajottava',
    diagram: '{m}: fragmenttiorbitaalien kaavio, reunoilla kahden fragmentin orbitaalit ja keskellä kompleksin orbitaalit', aria: '{m}: orbitaalin {o} kolmiulotteinen tasa-arvopinta',
    axis: 'Napsauta tasoa nähdäksesi sen orbitaalin; myös reunojen fragmenttiorbitaaleja voi napsauttaa. Vain näihin vuorovaikutuksiin osallistuvat orbitaalit on piirretty. Pystysuunta kertoo vain järjestyksen: suuret välit on puristettu ja hyvin lähekkäiset tasot hieman erotettu. Mitä selvempi katkoviiva, sitä suurempi osuus.',
    is: '{o} on {b} orbitaali, jolla on {n} elektronia: {l} {x} %, {r} {y} %; osien välinen peittopopulaatio on {p}.', mix: 'Pääosat: {c}.',
    fo: '{o} on fragmentin {s} orbitaali. Erillisessä fragmentissa sillä on {n} elektronia, kompleksissa {p}.',
    mSigma: '{f} luovuttaa {x} elektronia (σ-luovutus).', mBack: '{f} vastaanottaa {x} elektronia (π-takaisinluovutus).', mPidon: '{f} luovuttaa {x} elektronia (π-luovutus).', mCov: 'Orbitaalin {f} elektronimäärä muuttuu {x}.',
    isOff: 'Nyt pois kytketty: {x}.', bond: 'Sidoksen {b} peittopopulaatio on {p}; erillisessä fragmentissa se on {q}.', gap: '{g} on {x} eV (vain vertailuun).',
    energy: 'Orbitaalienergioiden summa on {x} eV korkeampi kuin lähtögeometriassa.', energyLow: 'Orbitaalienergioiden summa on {x} eV matalampi kuin lähtögeometriassa.', front: 'HOMO: {h}; LUMO: {l}.', count: '{n} valenssielektronia, parittomia {u}.',
    dev: 'Ero oppikirjoihin: ', zUp: 'z-akseli ylös', less: 'muut',
  },
});

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (lo: number, hi: number, x: number) => Math.min(hi, Math.max(lo, x));
const signed = (x: number) => (Math.abs(x) < 0.005 ? '0.00' : (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2));
const pos2 = (x: number) => (Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2).replace('-', '−'));
/** name of an orbital of the complex as SVG text with real subscripts */
const svgMo = (id: string) => { const m = id.match(PARTS); return m ? `${m[1]}${m[2]}${m[3] || m[4] ? `<tspan dy="2.5" font-size="7.5">${m[3]}${m[4]}</tspan>` : ''}${m[5] ? `<tspan${m[3] || m[4] ? ' dy="-2.5"' : ''}>${['', '′', '″'][m[5].length]}</tspan>` : ''}` : esc(id); };
/** character of an orbital between the two fragments */
const bondClass = (m: FragMo) => T(`b${m.kind}` as 'b1' | 'b0' | 'b-1');
const capital = (k: string) => (k[0].toUpperCase() + k.slice(1)) as 'Sigma' | 'Back' | 'Pidon' | 'Cov';

/** positions (increasing) at least `gap` apart, as close as possible to y (pooled adjacent violators) */
function spread(y: number[], gap: number): number[] {
  const blocks: { s: number; n: number }[] = [];
  y.forEach((v, i) => {
    blocks.push({ s: v - i * gap, n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2].s / blocks[blocks.length - 2].n > blocks[blocks.length - 1].s / blocks[blocks.length - 1].n) { const b = blocks.pop()!; const a = blocks[blocks.length - 1]; a.s += b.s; a.n += b.n; }
  });
  return blocks.flatMap((b) => Array.from({ length: b.n }, () => b.s / b.n)).map((v, i) => v + i * gap);
}

export function fragmentView(host: HTMLElement, side: HTMLElement, D: FragmentData): VizInstance {
  const problems = checkFragments(D);
  if (problems.length) throw new Error(problems.join('; '));
  const stage = orbitalScene(host, { dist: 11 });
  const { cv } = stage;
  const byId = (id: unknown): FragSystem => D.systems.find((s) => s.id === id) ?? D.systems[0];
  const anyDn = D.systems.some((s) => s.dn);
  let sys = D.systems[0];
  let geo: Geo = startGeo(sys);
  let shift: number[] = [];
  let off = -1;
  let v = { sys: '', mo: '', k: 1, dn: 0, iso: 0.12 };
  let R: FragResult = fragments(D, sys, {});
  let version = 0;
  let tris = 0;
  let shownSys = '';

  /** the selected orbital: of the complex, or of a fragment ("L:id" / "R:id") */
  const foOf = (mo: string, r = R): Fo | undefined => (mo[1] === ':' ? r.fo.find((f) => f.spec.side === (mo[0] === 'L' ? 0 : 1) && f.spec.id === mo.slice(2)) : undefined);
  const moOf = (mo: string, r = R): FragMo | undefined => r.mos.find((m) => m.id === mo);
  const degOf = (s: FragSystem, mo: string): number => { const r = fragments(D, s, {}); return (foOf(mo, r) ?? moOf(mo, r))?.deg ?? 1; };
  const known = (s: FragSystem, mo: unknown): mo is string => typeof mo === 'string' && !!(foOf(mo, fragments(D, s, {})) ?? moOf(mo, fragments(D, s, {})));
  const stateOf = (s: FragSystem, p: ParamValues) => ({
    geo: Object.fromEntries(GEO_IDS.filter((k) => s.controls[k]).map((k) => [k, num(p[k], s.controls[k]![2])])) as Partial<Geo>,
    shift: s.shifts?.map((h) => num(p[`shift_${h.kind}`], h.range[2])) ?? [],
    off: p.off === undefined || p.off === 'none' ? -1 : s.links.findIndex((l) => l.kind === p.off),
    dn: s.dn ? num(p.dn, 0) : 0,
  });

  const constrain = (p: ParamValues): ParamValues => {
    const s = byId(p.sys);
    const fresh = v.sys !== '' && s.id !== v.sys; // another system starts from its own values
    const mo = !fresh && known(s, p.mo) ? p.mo : s.first;
    const out: ParamValues = { sys: s.id, mo, k: fresh ? 1 : clamp(1, degOf(s, mo), Math.round(num(p.k, 1))) };
    for (const k of GEO_IDS) { const r = s.controls[k]; if (r) out[k] = fresh ? r[2] : clamp(r[0], r[1], num(p[k], r[2])); }
    for (const h of s.shifts ?? []) out[`shift_${h.kind}`] = fresh ? h.range[2] : clamp(h.range[0], h.range[1], num(p[`shift_${h.kind}`], h.range[2]));
    out.off = !fresh && s.links.some((l) => l.kind === p.off) ? (p.off as string) : 'none';
    if (anyDn) out.dn = s.dn && !fresh ? clamp(s.dn[0], s.dn[1], Math.round(num(p.dn, 0))) : 0;
    out.iso = clamp(0.04, 0.6, num(p.iso, 0.12));
    return out;
  };
  const linkName = (l: LinkSpec) => T(l.kind).trim();
  const params = (p: ParamValues): ParamSpec[] => {
    const s = byId(p.sys);
    const c = constrain(p);
    const r = fragments(D, s, stateOf(s, c));
    const mark = (m: FragMo) => (m === r.homo ? ' · HOMO' : m === r.lumo ? ' · LUMO' : '');
    const mos = r.mos.filter((m) => m.drawn || m.id === c.mo);
    const range = (id: string, label: string, q: readonly [number, number, number, number]): ParamSpec => ({ id, label, type: 'range', min: q[0], max: q[1], step: q[3] });
    return [
      ...(D.systems.length > 1 ? [{ id: 'sys', label: T('sys'), type: 'select' as const, options: D.systems.map((x) => ({ value: x.id, label: x.name })) }] : []),
      { id: 'mo', label: T('orb'), type: 'select', options: [
        ...mos.map((m) => ({ value: m.id, label: `${pretty(m.id)}（${bondClass(m)}）${mark(m)}` })),
        ...r.fo.map((f) => ({ value: `${'LR'[f.spec.side]}:${f.spec.id}`, label: `${s.cols[f.spec.side]}：${f.spec.id}` })),
      ] },
      { id: 'k', label: T('partner'), type: 'int', min: 1, max: degOf(s, String(c.mo)), step: 1 },
      ...(s.links.length ? [{ id: 'off', label: T('off'), type: 'select' as const, options: [{ value: 'none', label: T('on') }, ...s.links.map((l) => ({ value: l.kind, label: T('offOne', { x: T(l.kind) }) }))] }] : []),
      ...(Object.entries(s.controls) as [GeoId, [number, number, number, number]][]).map(([k, q]) => range(k, T(k === 'd' && s.dimer ? 'mm' : k), q)),
      ...(s.shifts ?? []).map((h) => range(`shift_${h.kind}`, T(h.kind), h.range)),
      ...(s.dn ? [{ id: 'dn', label: T('dn'), type: 'int' as const, min: s.dn[0], max: s.dn[1], step: 1 }] : []),
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.04, max: 0.6, step: 0.01 },
    ];
  };

  const set = async (p: ParamValues) => {
    const c = constrain(p);
    sys = byId(c.sys);
    const st = stateOf(sys, c);
    geo = { ...startGeo(sys), ...st.geo };
    ({ shift, off } = st);
    v = { sys: sys.id, mo: String(c.mo), k: Number(c.k), dn: st.dn, iso: Number(c.iso) };
    const my = ++version;
    R = fragments(D, sys, st);
    sideHtml();
    const f = foOf(v.mo);
    const coef = f ? f.fns[Math.min(v.k, f.deg) - 1] : moOf(v.mo)!.mos[v.k - 1];
    // the cube reaches past every function that matters in this orbital
    const half = Math.max(6, ...R.bas.map((a, i) => (Math.abs(coef[i]) > 0.06 ? Math.hypot(...R.atoms[a.atom].at) / BOHR + Math.min(8, Math.max(3.4, (1.9 * a.n) / Math.min(...a.z.map((q) => q[0])))) : 0)));
    const n = await stage.orbital(R.bas, R.atoms, coef, v.iso, half);
    if (n === null || my !== version) return;
    tris = n;
    stage.frame(R.atoms.map((a, i) => ({ ...a, r: a.el === 'H' ? 0.15 : i === 0 ? 0.28 : 0.21 })), R.sticks);
    if (shownSys !== sys.id) {
      shownSys = sys.id;
      // the angle of view is vertical: a pane narrower than high needs more distance
      const narrow = Math.max(1, (host.clientHeight || 1) / (host.clientWidth || 1));
      stage.view((sys.view?.dist ?? 4.6 + 2.3 * Math.max(...R.atoms.map((a) => Math.hypot(...a.at)))) * narrow, sys.view?.dir);
    }
    cv.setAttribute('aria-label', T('aria', { m: sys.name, o: f ? `${sys.cols[f.spec.side]} ${f.spec.id}` : pretty(v.mo) }));
  };

  /* ---------- interaction diagram ---------- */
  const sideHtml = () => {
    const W = 360;
    const lv = R.mos.filter((m) => m.drawn || m.id === v.mo).sort((a, b) => b.E - a.E);
    const nSide = Math.max(...[0, 1].map((q) => R.fo.filter((f) => f.spec.side === q).length));
    const H = Math.max(290, 80 + Math.max(lv.length, nSide) * 21);
    const key = (e: number) => Math.round(e * 1e4) / 1e4;
    // order-preserving scale: gaps above 2 eV grow only logarithmically
    const all = [...new Set([...lv.map((l) => l.E), ...R.fo.map((f) => f.E)].map(key))].sort((a, b) => a - b);
    const at = new Map<number, number>();
    let acc = 0;
    all.forEach((e, i) => { if (i) { const g = e - all[i - 1]; acc += g < 2 ? g : 2 + Math.log1p(g - 2); } at.set(e, acc); });
    const top = 26;
    const bot = H - 34;
    const Y0 = (e: number) => bot - (at.get(key(e))! / (acc || 1)) * (bot - top);
    const fit = (y: number[], gap: number) => { const s = spread(y, gap); const lo = Math.max(0, top - (s[0] ?? top)); const hi = Math.max(0, (s[s.length - 1] ?? bot) - bot); return s.map((q) => q + lo - hi); };
    const X = { m: [70, 290], c: 176 };
    const ym = fit(lv.map((l) => Y0(l.E)), 14);
    const y = new Map(lv.map((l, i) => [l.id, ym[i]]));
    const yf = new Map<Fo, number>();
    for (const sd of [0, 1]) { const f = R.fo.filter((q) => q.spec.side === sd).sort((a, b) => b.E - a.E); fit(f.map((q) => Y0(q.E)), 14).forEach((q, i) => yf.set(f[i], q)); }
    const seg = (x: number, yy: number, n: number, w: number) => Array.from({ length: n }, (_, i) => { const x0 = x + (i - (n - 1) / 2) * (w + 4) - w / 2; return `<line class="lv" x1="${x0}" x2="${x0 + w}" y1="${yy}" y2="${yy}"/>`; }).join('');
    const el = (x: number, yy: number, up: boolean) => `<path class="el" d="M${x} ${yy + (up ? 5 : -5)}v${up ? -9 : 9}m-2 ${up ? 3 : -3}l2 ${up ? -3 : 3}l2 ${up ? 3 : -3}"/>`;
    const fillSet = (x: number, yy: number, deg: number, w: number, n: number) => Array.from({ length: deg }, (_, i) => { const xx = x + (i - (deg - 1) / 2) * (w + 4); const up = i < n; const dn = i < n - deg; return (up ? el(xx - (dn ? 2.6 : 0), yy, true) : '') + (dn ? el(xx + 2.6, yy, false) : ''); }).join('');
    const halfW = (deg: number, w: number) => (deg * (w + 4) - 4) / 2;
    const chosen = (f: Fo) => v.mo === `${'LR'[f.spec.side]}:${f.spec.id}`;
    const lines = lv.map((l) => R.fo.map((f, i) => {
      const s = l.from[i];
      if (s < 0.04) return '';
      const [x1, x2] = f.spec.side ? [X.c + halfW(l.deg, 13) + 2, X.m[1] - halfW(f.deg, 10) - 2] : [X.c - halfW(l.deg, 13) - 2, X.m[0] + halfW(f.deg, 10) + 2];
      return `<line class="cor${l.id === v.mo || chosen(f) ? ' on' : ''}" style="opacity:${clamp(0.3, 1, 0.2 + 1.3 * s).toFixed(2)}" x1="${x1}" y1="${y.get(l.id)}" x2="${x2}" y2="${yf.get(f)}"/>`;
    }).join('')).join('');
    const level = (id: string, on: boolean, label: string, inner: string, hit: [number, number, number]) => `<g class="ml${on ? ' on' : ''}" data-mo="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}"><rect class="hit" x="${hit[0]}" y="${hit[2] - 7}" width="${hit[1]}" height="14"/>${inner}</g>`;
    const frag = R.fo.map((f) => {
      const x = X.m[f.spec.side];
      const yy = yf.get(f)!;
      const r = f.spec.side === 1;
      const tx = r ? x + halfW(f.deg, 10) + 4 : x - halfW(f.deg, 10) - 4;
      return level(`${'LR'[f.spec.side]}:${f.spec.id}`, chosen(f), `${sys.cols[f.spec.side]} ${f.spec.id}`,
        `${seg(x, yy, f.deg, 10)}${fillSet(x, yy, f.deg, 10, f.occ)}<text x="${tx}" y="${yy + 3.5}"${r ? '' : ' text-anchor="end"'} class="kn-ax">${esc(f.spec.id)}</text>`, r ? [x - 24, W - x + 22, yy] : [2, x + 22, yy]);
    }).join('');
    const mos = lv.map((l) => {
      const yy = y.get(l.id)!;
      return level(l.id, l.id === v.mo, `${pretty(l.id)} · ${bondClass(l)}`, `${seg(X.c, yy, l.deg, 13)}${fillSet(X.c, yy, l.deg, 13, l.occ)}<text x="${X.c + 27}" y="${yy + 3.5}" class="kn-ax">${svgMo(l.id)}</text>`, [X.c - 28, 84, yy]);
    }).join('');
    side.innerHTML = `<svg class="mmsvg mfsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(T('diagram', { m: sys.name }))}">
      <text x="6" y="12" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>${lines}${frag}${mos}
      ${[X.m[0], X.c, X.m[1]].map((q, i) => `<text x="${q}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc([sys.cols[0], T('gC'), sys.cols[1]][i])}</text>`).join('')}
    </svg><p class="note">${esc(T('axis'))}</p>`;
  };
  const orbitalText = (): string => {
    const f = foOf(v.mo);
    if (f) return T('fo', { o: f.spec.id, s: sys.cols[f.spec.side], n: f.occ, p: pos2(f.pop) });
    const m = moOf(v.mo)!;
    const x = clamp(0, 100, Math.round(m.left * 100));
    const parts = m.from.map((s, i) => ({ s, i })).filter((q) => q.s > 0.05).sort((a, b) => b.s - a.s).slice(0, 4).map((q) => `${sys.cols[R.fo[q.i].spec.side]} ${R.fo[q.i].spec.id} ${Math.round(q.s * 100)}%`);
    return T('is', { o: pretty(m.id), b: bondClass(m), n: m.occ, l: sys.cols[0], x, r: sys.cols[1], y: 100 - x, p: signed(m.op) }) + (parts.length ? T('mix', { c: parts.join(' + ') }) : '');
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
    const out = [orbitalText()];
    if (off >= 0) out.push(T('isOff', { x: linkName(sys.links[off]) }));
    sys.links.forEach((l, i) => { if (i !== off) out.push(T(`m${capital(l.kind)}`, { f: `${sys.cols[R.fo.find((f) => f.spec.id === l.fo[0])!.spec.side]} ${l.fo.join('、')}`, x: l.kind === 'cov' ? signed(R.moved[i]) : pos2(R.moved[i]) })); });
    for (const b of R.bonds) out.push(T('bond', { b: b.label, p: pos2(b.now), q: pos2(b.free) }));
    if (sys.gap) out.push(T('gap', { g: sys.gap.label, x: R.gap.toFixed(1) }));
    if (sys.energy && off < 0 && shift.every((x) => !x) && !v.dn) {
      const dE = R.Etot - fragments(D, sys, {}).Etot;
      if (Math.abs(dE) > 0.005) out.push(T(dE > 0 ? 'energy' : 'energyLow', { x: Math.abs(dE).toFixed(2) }));
    }
    out.push(T('count', { n: R.electrons, u: R.unpaired }));
    if (R.lumo) out.push(T('front', { h: pretty(R.homo.id), l: pretty(R.lumo.id) }));
    if (sys.report) out.push(sys.report(R, geo));
    out.push(sys.note);
    if (sys.expect.deviation) out.push(T('dev') + sys.expect.deviation);
    return out.filter(Boolean).join(' ');
  };

  // the page asks for the legend once: elements of all systems
  const elements = [...new Set(D.systems.flatMap((s) => s.geo(startGeo(s)).atoms.map((a) => a.el)))];
  return {
    params,
    constrain,
    set,
    conclusion,
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${elements.map((e) => `<span class="sw" style="background:#${elementColor(e).toString(16).padStart(6, '0')};border:1px solid var(--muted)"></span>${e}`).join('　')}</div><div>${esc(T('zUp'))}</div>`,
    canvas: () => {
      stage.render();
      return cv;
    },
    debug: () => {
      const m = moOf(v.mo);
      return { ...v, ...geo, off, tris, E: m?.E ?? foOf(v.mo)!.E, occ: m?.occ ?? foOf(v.mo)!.occ, op: R.op, left: m?.left ?? null, homo: R.homo.id, lumo: R.lumo?.id ?? '', moved: R.moved.join(','), gap: R.gap, bonds: R.bonds.map((b) => b.now).join(','), electrons: R.electrons, unpaired: R.unpaired, Etot: R.Etot };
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
