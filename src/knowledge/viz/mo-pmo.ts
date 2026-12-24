// "pmo" mode of mo-diagram (../pmo.ts): a molecule from two fragments. Centre: isosurface of the chosen orbital, exact
// or after zeroth / first / second order of perturbation theory. Side panel: interaction diagram, the series of the
// chosen level term by term next to the exact energy; for donor–acceptor adducts the two excitations, the overlap
// against the angle and measured spectra.
import { bondPopulation, checkPmo, directional, pmo, transitions, NEAR, RANGE, type Fo, type PmoData, type PmoLevel, type PmoResult, type PmoSystem } from '../pmo.ts';
import { BOHR } from '../eht.ts';
import { elementColor, orbitalScene } from './orbital-scene.ts';
import { PARTS, pretty } from '../orbital-names.ts';
import { dict } from '../../i18n/local.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, MUTED, num, RED, setControl } from './plot2d.ts';

const T = dict({
  zh: {
    sys: '体系', mo: '分子轨道（由哪个片段轨道而来）', partner: '简并轨道中的第几个', view: '显示的轨道', exact: '精确解', o0: '零级（相近能级已组合）', o1: '加上一级混合', o2: '再加上二级混合',
    lam: '重叠的倍数（1 = 实际值）', dE: '右侧片段能级移动 / eV', near: '相近的能级先单独组合', from: '{a}（来自 {b}）',
    diagram: '{m} 的片段轨道相互作用图', aria: '{m} 的轨道 {o}，{v}', axis: '点中间的能级切换轨道。纵向只表示高低次序，大的间隔已压缩。', red: '红色虚线是微扰级数给出的位置。',
    term: '项', val: '能量 / eV', e0: '零级 e⁰', e1: '一级 e⁽¹⁾', e1n: '两个相近能级的组合', e2: '二级 e⁽²⁾', pt: '级数之和', ex: '精确值', partnerT: '与它作用的轨道', S: 'S̃', W: 'H̃ − eS̃', de: '能级差', tc: '混合系数 t⁽¹⁾', dE2: '对 e⁽²⁾ 的贡献',
    none: '没有对称性相同的对方轨道，所以完全不受影响，是严格的非键轨道。', occ: '{o} 由 {h} 而来，装有 {n} 个电子。', start: '{o} 由两个{p}能级的 {h} 与 {k} 组合而来，装有 {n} 个电子。', eq: '相同', nr: '相近',
    up: '精确计算中它比零级能级高 {x} eV，', dn: '精确计算中它比零级能级低 {x} eV，', flat: '精确计算中它几乎不动，', series: '微扰级数给出 {y} eV，误差 {z} eV。',
    good: '最大的混合系数是 {t}，级数可信。', mid: '最大的混合系数是 {t}，级数只能定性使用。', bad: '最大的混合系数是 {t}，不再远小于 1，级数已经不能用来算能量，但混合的方向（符号）仍有参考价值。', tot: '全部电子的轨道能量之和比两个分开的片段{d} {x} eV。', low: '低', high: '高',
    off: '重叠倍数为 0：两个片段互不影响，每个轨道都留在原来的片段上。',
    local: '可见区跃迁 π*→σ*', ct: '电荷转移跃迁 n→σ*', free: '分开时', now: '当前距离', q: '给体失去的电子', xx: '卤素分子内的重叠布居', dirT: '给体孤对与 σ* 的重叠 |S̃| 随方向的变化。0° 表示给体在卤素键的延长线上，90° 表示从侧面靠近', deg: '夹角 / °',
    meas: '实测：I₂ 在不同溶剂中的吸收位置', vis: '可见区谱带', ctb: '电荷转移谱带', shift: '可见区谱带的蓝移 / cm⁻¹', view2: '两种看法', src: '出处：',
    aq: '{m}：距离 {d} Å 时，给体失去 {q} 个电子，进入 σ* 轨道；卤素分子内的重叠布居从 {a} 变为 {b}，这根键变弱。', abl: 'π*→σ* 的能量增加 {x} eV，对应可见区谱带蓝移。', ano: '两个分子几乎没有重叠，跃迁能量与分开时相同。', arep: '注意：计算的轨道能量之和随靠近而升高 {x} eV，好像没有吸引力。这是方法的缺陷：扩展 Hückel 法不含静电作用和色散作用，不能用来判断加合物是否稳定。',
    zUp: 'z 轴朝上',
  },
  en: {
    sys: 'System', mo: 'Molecular orbital (from which fragment orbital)', partner: 'Member of the degenerate set', view: 'Orbital shown', exact: 'exact', o0: 'zeroth order (close levels combined)', o1: 'with first-order mixing', o2: 'with second-order mixing',
    lam: 'Overlap factor (1 = real value)', dE: 'Shift of the right fragment / eV', near: 'Combine nearly equal levels first', from: '{a} (from {b})',
    diagram: 'Fragment interaction diagram of {m}', aria: 'Orbital {o} of {m}, {v}', axis: 'Click a level in the middle to change the orbital. The vertical axis shows the order only, large gaps are compressed.', red: ' The red dashed line is the position from the perturbation series.',
    term: 'Term', val: 'Energy / eV', e0: 'zeroth e⁰', e1: 'first e⁽¹⁾', e1n: 'pair of nearly equal levels', e2: 'second e⁽²⁾', pt: 'sum of the series', ex: 'exact', partnerT: 'Interacts with', S: 'S̃', W: 'H̃ − eS̃', de: 'gap', tc: 'mixing coefficient t⁽¹⁾', dE2: 'share of e⁽²⁾',
    none: 'The other fragment has no orbital of the same symmetry, so this level does not change: it is strictly non-bonding.', occ: '{o} grows out of {h} and holds {n} electrons.', start: '{o} is a combination of the {p} levels {h} and {k} and holds {n} electrons.', eq: 'equal', nr: 'nearly equal',
    up: 'In the exact calculation it lies {x} eV above its zeroth-order level; ', dn: 'In the exact calculation it lies {x} eV below its zeroth-order level; ', flat: 'In the exact calculation it hardly moves; ', series: 'the series gives {y} eV, an error of {z} eV.',
    good: 'The largest mixing coefficient is {t}: the series can be trusted.', mid: 'The largest mixing coefficient is {t}: the series is only qualitative.', bad: 'The largest mixing coefficient is {t}, no longer small against 1: the series cannot be used for energies, but the direction (sign) of the mixing remains useful.', tot: 'The sum of the orbital energies of all electrons is {x} eV {d} than for the separate fragments.', low: 'lower', high: 'higher',
    off: 'Overlap factor 0: the fragments do not feel each other and every orbital stays on its fragment.',
    local: 'visible transition π*→σ*', ct: 'charge-transfer transition n→σ*', free: 'separate', now: 'this distance', q: 'electrons lost by the donor', xx: 'overlap population inside the halogen', dirT: 'Overlap |S̃| of the donor lone pair with σ* against the direction. 0°: donor on the extension of the halogen bond, 90°: side-on', deg: 'angle / °',
    meas: 'Measured: absorption of I₂ in different solvents', vis: 'visible band', ctb: 'charge-transfer band', shift: 'Blue shift of the visible band / cm⁻¹', view2: 'Two views', src: 'Source: ',
    aq: '{m}: at {d} Å the donor loses {q} electrons to σ*; the overlap population inside the halogen changes from {a} to {b}, so that bond weakens.', abl: 'The energy of π*→σ* rises by {x} eV, which means a blue shift of the visible band.', ano: 'The two molecules hardly overlap; the transition energies are those of the separate molecules.', arep: 'Note: the calculated sum of orbital energies rises by {x} eV on approach, as if there were no attraction. This is a defect of the method: extended Hückel theory contains neither electrostatics nor dispersion and cannot tell whether an adduct is stable.',
    zUp: 'z axis upwards',
  },
  ja: {
    sys: '系', mo: '分子軌道（どのフラグメント軌道から）', partner: '縮退軌道の番号', view: '表示する軌道', exact: '厳密解', o0: '0 次（近い準位は組み合わせ済み）', o1: '一次の混合を加える', o2: '二次の混合も加える',
    lam: '重なりの倍率（1 = 実際の値）', dE: '右のフラグメントの準位の移動 / eV', near: '近い準位を先に組み合わせる', from: '{a}（{b} から）',
    diagram: '{m} のフラグメント軌道相互作用図', aria: '{m} の軌道 {o}、{v}', axis: '中央の準位をクリックすると軌道が変わる。縦は順序だけを示し、大きな間隔は縮めてある。', red: '赤い破線は摂動級数による位置。',
    term: '項', val: 'エネルギー / eV', e0: '0 次 e⁰', e1: '一次 e⁽¹⁾', e1n: '近い二準位の組み合わせ', e2: '二次 e⁽²⁾', pt: '級数の和', ex: '厳密値', partnerT: '相互作用する軌道', S: 'S̃', W: 'H̃ − eS̃', de: '準位差', tc: '混合係数 t⁽¹⁾', dE2: 'e⁽²⁾ への寄与',
    none: '相手に同じ対称性の軌道がないので全く変化しない。厳密な非結合性軌道である。', occ: '{o} は {h} に由来し、電子 {n} 個をもつ。', start: '{o} は{p}準位 {h} と {k} の組み合わせで、電子 {n} 個をもつ。', eq: '等しい', nr: '近い',
    up: '厳密計算では 0 次の準位より {x} eV 高い。', dn: '厳密計算では 0 次の準位より {x} eV 低い。', flat: '厳密計算ではほとんど動かない。', series: '摂動級数は {y} eV、誤差は {z} eV。',
    good: '最大の混合係数は {t} で、級数は信頼できる。', mid: '最大の混合係数は {t} で、級数は定性的にしか使えない。', bad: '最大の混合係数は {t} で、1 より十分小さくない。級数はエネルギーの計算に使えないが、混合の向き（符号）は参考になる。', tot: '全電子の軌道エネルギーの和は、離れたフラグメントより {x} eV {d}。', low: '低い', high: '高い',
    off: '重なりの倍率 0：二つのフラグメントは影響し合わず、各軌道は元のフラグメントに留まる。',
    local: '可視の遷移 π*→σ*', ct: '電荷移動遷移 n→σ*', free: '離れたとき', now: '現在の距離', q: '供与体が失う電子', xx: 'ハロゲン分子内の重なり占有', dirT: '供与体の孤立電子対と σ* の重なり |S̃| の方向依存性。0° は供与体がハロゲン結合の延長線上、90° は横から近づく場合', deg: '角度 / °',
    meas: '実測：いろいろな溶媒中の I₂ の吸収位置', vis: '可視のバンド', ctb: '電荷移動バンド', shift: '可視バンドのブルーシフト / cm⁻¹', view2: '二つの見方', src: '出典：',
    aq: '{m}：距離 {d} Å で供与体は {q} 個の電子を σ* に失う。ハロゲン分子内の重なり占有は {a} から {b} に変わり、この結合は弱くなる。', abl: 'π*→σ* のエネルギーは {x} eV 増え、可視バンドのブルーシフトに対応する。', ano: '二つの分子はほとんど重ならず、遷移エネルギーは離れたときと同じ。', arep: '注意：計算した軌道エネルギーの和は近づくと {x} eV 上がり、引力がないように見える。これは方法の欠陥で、拡張 Hückel 法は静電相互作用も分散力も含まないため、付加物の安定性は判断できない。',
    zUp: 'z 軸が上',
  },
  fi: {
    sys: 'Järjestelmä', mo: 'Molekyyliorbitaali (mistä fragmenttiorbitaalista)', partner: 'Degeneroituneen joukon jäsen', view: 'Näytettävä orbitaali', exact: 'tarkka', o0: 'nollas kertaluku (lähekkäiset tasot yhdistetty)', o1: 'ensimmäisen kertaluvun sekoittuminen', o2: 'myös toisen kertaluvun sekoittuminen',
    lam: 'Peiton kerroin (1 = todellinen arvo)', dE: 'Oikean fragmentin siirto / eV', near: 'Yhdistä ensin lähekkäiset tasot', from: '{a} (lähtötaso {b})',
    diagram: 'Molekyylin {m} fragmenttiorbitaalien vuorovaikutuskaavio', aria: 'Molekyylin {m} orbitaali {o}, {v}', axis: 'Vaihda orbitaalia napsauttamalla keskellä olevaa tasoa. Pystyakseli näyttää vain järjestyksen, suuret välit on tiivistetty.', red: ' Punainen katkoviiva on häiriösarjan antama paikka.',
    term: 'Termi', val: 'Energia / eV', e0: 'nollas e⁰', e1: 'ensimmäinen e⁽¹⁾', e1n: 'lähekkäisten tasojen pari', e2: 'toinen e⁽²⁾', pt: 'sarjan summa', ex: 'tarkka', partnerT: 'Vuorovaikuttaa', S: 'S̃', W: 'H̃ − eS̃', de: 'väli', tc: 'sekoituskerroin t⁽¹⁾', dE2: 'osuus e⁽²⁾:sta',
    none: 'Toisella fragmentilla ei ole saman symmetrian orbitaalia, joten taso ei muutu: se on täysin sitomaton.', occ: '{o} syntyy orbitaalista {h}, ja siinä on {n} elektronia.', start: '{o} on yhdistelmä: {h} ja {k} ({p} tasot); siinä on {n} elektronia.', eq: 'yhtä korkeat', nr: 'lähekkäiset',
    up: 'Tarkassa laskussa se on {x} eV nollannen kertaluvun tason yläpuolella; ', dn: 'Tarkassa laskussa se on {x} eV nollannen kertaluvun tason alapuolella; ', flat: 'Tarkassa laskussa se tuskin liikkuu; ', series: 'sarja antaa {y} eV, virhe {z} eV.',
    good: 'Suurin sekoituskerroin on {t}: sarjaan voi luottaa.', mid: 'Suurin sekoituskerroin on {t}: sarja on vain kvalitatiivinen.', bad: 'Suurin sekoituskerroin on {t}, ei enää pieni ykköseen verrattuna: sarjaa ei voi käyttää energioihin, mutta sekoittumisen suunta (etumerkki) on yhä hyödyllinen.', tot: 'Kaikkien elektronien orbitaalienergioiden summa on {x} eV {d} kuin erillisillä fragmenteilla.', low: 'matalampi', high: 'korkeampi',
    off: 'Peiton kerroin 0: fragmentit eivät vaikuta toisiinsa, ja jokainen orbitaali pysyy omassa fragmentissaan.',
    local: 'näkyvä siirtymä π*→σ*', ct: 'varauksensiirtosiirtymä n→σ*', free: 'erillään', now: 'tällä etäisyydellä', q: 'donorin luovuttamat elektronit', xx: 'peittopopulaatio halogeenissa', dirT: 'Donorin vapaan elektroniparin ja σ*:n peitto |S̃| suunnan funktiona. 0°: donori halogeenisidoksen jatkeella, 90°: sivulta', deg: 'kulma / °',
    meas: 'Mitattu: I₂:n absorptio eri liuottimissa', vis: 'näkyvä vyö', ctb: 'varauksensiirtovyö', shift: 'Näkyvän vyön sinisiirtymä / cm⁻¹', view2: 'Kaksi näkemystä', src: 'Lähde: ',
    aq: '{m}: etäisyydellä {d} Å donori luovuttaa {q} elektronia σ*-orbitaalille; halogeenin sisäinen peittopopulaatio muuttuu {a} → {b}, joten sidos heikkenee.', abl: 'Siirtymän π*→σ* energia kasvaa {x} eV, mikä vastaa näkyvän vyön sinisiirtymää.', ano: 'Molekyylit tuskin peittävät toisiaan; siirtymäenergiat ovat samat kuin erillään.', arep: 'Huomaa: laskettu orbitaalienergioiden summa kasvaa lähestyttäessä {x} eV, ikään kuin vetovoimaa ei olisi. Tämä on menetelmän puute: laajennettu Hückel-menetelmä ei sisällä sähköstatiikkaa eikä dispersiota, joten se ei kerro adduktin pysyvyydestä.',
    zUp: 'z-akseli ylöspäin',
  },
});

const clamp = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x));
const svgMo = (id: string) => { const m = id.match(PARTS); return m ? `${m[1]}${m[2]}<tspan dy="3" font-size="9">${m[3]}${m[4]}${["", "'", '"'][m[5].length]}</tspan>` : esc(id); };
const sgn = (x: number, d = 2) => (x > 0.5 * 10 ** -d ? '+' : '') + num(x, d);
/** positions (increasing) at least `gap` apart, as close as possible to y */
function spread(y: number[], gap: number): number[] {
  const blocks: { s: number; n: number }[] = [];
  y.forEach((v, i) => {
    blocks.push({ s: v - i * gap, n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2].s / blocks[blocks.length - 2].n > blocks[blocks.length - 1].s / blocks[blocks.length - 1].n) { const b = blocks.pop()!; const a = blocks[blocks.length - 1]; a.s += b.s; a.n += b.n; }
  });
  return blocks.flatMap((b) => Array.from({ length: b.n }, () => b.s / b.n)).map((v, i) => v + i * gap);
}

export function pmoView(host: HTMLElement, side: HTMLElement, D: PmoData): VizInstance {
  const bad = checkPmo(D);
  if (bad.length) throw new Error(bad.join('; '));
  const stage = orbitalScene(host, { dist: 9 });
  const { cv } = stage;
  const ad = !!D.adducts;
  const VIEWS = ['exact', 'o0', 'o1', 'o2'] as const;
  let v = { sys: '', mo: '', k: 1, view: 'exact' as (typeof VIEWS)[number], lam: 1, dE: 0, d: 1, near: true, iso: 0.12 };
  const byId = (id: unknown): PmoSystem => D.systems.find((s) => s.id === id) ?? D.systems[0];
  let sys = D.systems[0];
  let R: PmoResult = pmo(sys, { lam: 1, dE: 0, d: sys.d[2] });
  let version = 0;
  let tris = 0;
  let shown = '';
  const cur = (): PmoLevel => R.levels.find((l) => l.home === v.mo) ?? R.levels[0];
  const nameOf = (home: string) => R.fo.find((f) => f.id === home)?.name ?? home;

  const constrain = (p: ParamValues): ParamValues => {
    const s = byId(p.sys);
    const fresh = v.sys !== '' && s.id !== v.sys;
    const n = (x: unknown, d: number, a: number, b: number) => (fresh || typeof x !== 'number' || !Number.isFinite(x) ? d : clamp(a, b, x));
    const mo = !fresh && typeof p.mo === 'string' && s.names[p.mo] ? p.mo : s.first;
    const deg = pmo(s, { lam: 1, dE: 0, d: s.d[2] }).levels.find((l) => l.home === mo)!.deg;
    return {
      sys: s.id, mo, k: Math.round(n(p.k, 1, 1, deg)), view: VIEWS.includes(p.view as never) ? p.view : 'exact',
      lam: n(p.lam, 1, RANGE.lam[0], RANGE.lam[1]), ...(ad ? {} : { dE: n(p.dE, 0, RANGE.dE[0], RANGE.dE[1]), near: p.near !== false }),
      d: n(p.d, s.d[2], s.d[0], s.d[1]), iso: clamp(0.04, 0.6, typeof p.iso === 'number' ? p.iso : 0.12),
    };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const s = byId(p.sys);
    const r = pmo(s, { lam: Number(p.lam), dE: Number(p.dE ?? 0), d: Number(p.d), near: p.near !== false });
    const deg = r.levels.find((l) => l.home === p.mo)?.deg ?? 1;
    return [
      { id: 'sys', label: T('sys'), type: 'select', options: D.systems.map((x) => ({ value: x.id, label: x.name })) },
      { id: 'mo', label: T('mo'), type: 'select', options: r.levels.map((l) => ({ value: l.home, label: T('from', { a: pretty(l.id), b: r.fo.find((f) => f.id === l.home)!.name }) })) },
      { id: 'k', label: T('partner'), type: 'int', min: 1, max: deg, step: 1 },
      { id: 'view', label: T('view'), type: 'select', options: VIEWS.map((x) => ({ value: x, label: T(x) })) },
      { id: 'lam', label: T('lam'), type: 'range', min: RANGE.lam[0], max: RANGE.lam[1], step: RANGE.lam[2] },
      ...(ad ? [] : [{ id: 'dE', label: T('dE'), type: 'range' as const, min: RANGE.dE[0], max: RANGE.dE[1], step: RANGE.dE[2] }]),
      { id: 'd', label: s.dLabel, type: 'range', min: s.d[0], max: s.d[1], step: 0.01 },
      ...(ad ? [] : [{ id: 'near', label: T('near'), type: 'toggle' as const }]),
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.04, max: 0.6, step: 0.01 },
    ];
  };

  const set = async (p: ParamValues) => {
    v = { ...v, ...(constrain(p) as typeof v) };
    const my = ++version;
    sys = byId(v.sys);
    R = pmo(sys, { lam: v.lam, dE: v.dE, d: v.d, near: v.near });
    sideHtml();
    const L = cur();
    // centre of the picture: middle of the molecule
    const z = R.atoms.map((a) => a.at[2]);
    const mid = (Math.min(...z) + Math.max(...z)) / 2;
    const atoms = R.atoms.map((a) => ({ ...a, at: [a.at[0], a.at[1], a.at[2] - mid] as [number, number, number] }));
    const far = Math.max(...atoms.map((a) => Math.hypot(...a.at)));
    const c = L[v.view][Math.min(v.k, L.deg) - 1];
    const tail = Math.max(...R.bas.map((a, i) => (Math.abs(c[i]) > 0.05 ? (2.1 * (a.n + 1)) / a.z[0][0] : 3.4)));
    const n = await stage.orbital(R.bas, atoms, c, v.iso, far / BOHR + Math.min(9, Math.max(3.4, tail)));
    if (n === null || my !== version) return;
    tris = n;
    stage.frame(atoms.map((a) => ({ ...a, r: a.el === 'H' ? 0.15 : 0.22 })), sys.sticks);
    const key = `${sys.id}|${Math.round(far * 2)}`;
    if (shown !== key) { if (shown.split('|')[0] !== sys.id || stage.atHome()) stage.fit(Math.max(stage.radius(), far + 0.4)); shown = key; }
    cv.setAttribute('aria-label', T('aria', { m: sys.name, o: pretty(L.id), v: T(v.view) }));
  };

  /* ---------- side panel ---------- */
  const diagram = (): string => {
    const W = 360;
    const L = cur();
    const lv = [...R.levels].sort((a, b) => b.E - a.E);
    const H = Math.max(280, 80 + lv.length * 20);
    const key = (e: number) => Math.round(e * 1e4) / 1e4;
    // order-preserving scale: gaps above 2.5 eV grow only logarithmically
    const all = [...new Set([...lv.map((l) => l.E), ...R.fo.map((f) => f.e), L.pt].map(key))].sort((a, b) => a - b);
    const at = new Map<number, number>();
    let acc = 0;
    all.forEach((e, i) => { if (i) { const g = e - all[i - 1]; acc += g < 2.5 ? g : 2.5 + 1.5 * Math.log1p((g - 2.5) / 1.5); } at.set(e, acc); });
    const [top, bot] = [26, H - 34];
    const Y0 = (e: number) => bot - (at.get(key(e))! / (acc || 1)) * (bot - top);
    const fit = (y: number[], gap: number) => { const s = spread(y, gap); const lo = Math.max(0, top - (s[0] ?? top)); const hi = Math.max(0, (s[s.length - 1] ?? bot) - bot); return s.map((q) => q + lo - hi); };
    const X = { m: [78, 282], c: 176 };
    const ym = fit(lv.map((l) => Y0(l.E)), 14);
    const y = new Map(lv.map((l, i) => [l.home, ym[i]]));
    const yf = new Map<Fo, number>();
    for (const sd of [0, 1]) { const f = R.fo.filter((q) => q.side === sd).sort((a, b) => b.e - a.e); fit(f.map((q) => Y0(q.e)), 14).forEach((q, i) => yf.set(f[i], q)); }
    const seg = (x: number, yy: number, n: number, w: number) => Array.from({ length: n }, (_, i) => { const x0 = x + (i - (n - 1) / 2) * (w + 4) - w / 2; return `<line class="lv" x1="${x0}" x2="${x0 + w}" y1="${yy}" y2="${yy}"/>`; }).join('');
    const el = (x: number, yy: number, up: boolean) => `<path class="el" d="M${x} ${yy + (up ? 5 : -5)}v${up ? -9 : 9}m-2 ${up ? 3 : -3}l2 ${up ? -3 : 3}l2 ${up ? 3 : -3}"/>`;
    const fillSet = (x: number, yy: number, deg: number, w: number, n: number) => Array.from({ length: deg }, (_, i) => { const xx = x + (i - (deg - 1) / 2) * (w + 4); const up = i < n; const dn = i < n - deg; return (up ? el(xx - (dn ? 2.6 : 0), yy, true) : '') + (dn ? el(xx + 2.6, yy, false) : ''); }).join('');
    const halfW = (deg: number, w: number) => (deg * (w + 4) - 4) / 2;
    const lines = lv.map((l) => R.fo.map((f, i) => (l.from[i] < 0.03 ? '' : `<line class="cor${l.home === v.mo ? ' on' : ''}" style="opacity:${clamp(0.3, 1, 0.2 + 1.3 * l.from[i]).toFixed(2)}" x1="${f.side ? X.c + 50 : X.c - halfW(l.deg, 13) - 2}" y1="${y.get(l.home)}" x2="${f.side ? X.m[1] - halfW(f.deg, 10) - 2 : X.m[0] + halfW(f.deg, 10) + 2}" y2="${yf.get(f)}"/>`)).join('')).join('');
    const frag = R.fo.map((f) => { const x = X.m[f.side]; const yy = yf.get(f)!; const r = f.side === 1; return `${seg(x, yy, f.deg, 10)}${fillSet(x, yy, f.deg, 10, f.occ)}<text x="${r ? x + halfW(f.deg, 10) + 4 : x - halfW(f.deg, 10) - 4}" y="${yy + 3.5}"${r ? '' : ' text-anchor="end"'} class="kn-ax">${esc(f.name)}</text>`; }).join('');
    const mos = lv.map((l) => { const yy = y.get(l.home)!; const on = l.home === v.mo; return `<g class="ml${on ? ' on' : ''}" data-mo="${esc(l.home)}" role="button" tabindex="0" aria-label="${esc(T('from', { a: pretty(l.id), b: nameOf(l.home) }))}"><rect class="hit" x="${X.c - 28}" y="${yy - 7}" width="84" height="14"/>${seg(X.c, yy, l.deg, 13)}${fillSet(X.c, yy, l.deg, 13, l.occ)}<text x="${X.c + 27}" y="${yy + 3.5}" class="kn-ax">${svgMo(l.id)}</text></g>`; }).join('');
    const pt = ad ? '' : `<line x1="${X.c - 34}" x2="${X.c + 22}" y1="${Y0(L.pt)}" y2="${Y0(L.pt)}" stroke="${RED}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    return `<svg class="mmsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(T('diagram', { m: sys.name }))}"><text x="6" y="12" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>${lines}${frag}${mos}${pt}${[X.m[0], X.c, X.m[1]].map((q, i) => `<text x="${q}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc([sys.cols[0], sys.name, sys.cols[1]][i])}</text>`).join('')}</svg>`;
  };
  /** "a + b" (in phase) or "a − b" for a level that was combined first */
  const otherName = (home: string) => { const l = R.levels.find((q) => q.home === home)!; if (!l.pair) return nameOf(home); const [a, b] = home[0] === 'A' ? [home, l.pair] : [l.pair, home]; return `${nameOf(a)} ${l.e1 < 0 ? '+' : '−'} ${nameOf(b)}`; };
  const series = (): string => {
    const L = cur();
    const row = (a: string, b: number, cls = '') => `<tr${cls}><td>${esc(a)}</td><td>${num(b, 2)}</td></tr>`;
    const equal = L.pair && Math.abs(L.e2d) > 1e-12;
    const terms = [...L.terms].sort((a, b) => Math.abs(b.e2) - Math.abs(a.e2)).slice(0, 5);
    return `<table class="ktab"><thead><tr><th>${esc(T('term'))}</th><th>${esc(T('val'))}</th></tr></thead><tbody>${row(T('e0'), L.e0)}${row(L.pair && !equal ? T('e1n') : T('e1'), L.e1)}${row(T('e2'), L.e2d + L.e2)}${row(T('pt'), L.pt, ' class="cur"')}${row(T('ex'), L.E, ' class="cur"')}</tbody></table>
      ${terms.length ? `<table class="ktab"><thead><tr>${(['partnerT', 'S', 'de', 'tc', 'dE2'] as const).map((k) => `<th>${esc(T(k))}</th>`).join('')}</tr></thead><tbody>${terms.map((x) => `<tr><td>${esc(otherName(x.other))}</td><td>${num(x.S, 2)}</td><td>${num(x.dE, 1)}</td><td>${num(x.t, 2)}</td><td>${sgn(x.e2)}</td></tr>`).join('')}</tbody></table>` : ''}`;
  };
  const adduct = (): string => {
    const A = D.adducts!;
    const far = pmo(sys, { lam: 0, dE: 0, d: v.d });
    const [t0, t1] = [transitions(sys, far), transitions(sys, R)];
    const x = R.na;
    const [W, H, a, b, c, d] = [340, 150, 34, 330, 10, 112];
    const val = Array.from({ length: 10 }, (_, i) => Math.abs(v.lam * directional(sys, v.d, i * 10)));
    const top = Math.max(0.02, ...val) * 1.15;
    const X = (q: number) => a + (q / 90) * (b - a);
    const Y = (q: number) => d - (q / top) * (d - c);
    const dir = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('dirT'))}">${[0, top / 2.3, top / 1.15].map((q) => `<line x1="${a}" x2="${b}" y1="${Y(q)}" y2="${Y(q)}" stroke="${GRID}"/><text x="${a - 4}" y="${Y(q) + 4}" font-size="11" text-anchor="end" fill="${MUTED}">${num(q, 2)}</text>`).join('')}<path d="${val.map((q, i) => `${i ? 'L' : 'M'}${X(i * 10)} ${Y(q)}`).join('')}" fill="none" stroke="${ACCENT}" stroke-width="2.2"/>${[0, 30, 60, 90].map((q) => `<text x="${X(q)}" y="${d + 15}" font-size="11" text-anchor="middle" fill="${MUTED}">${q}</text>`).join('')}<text x="${(a + b) / 2}" y="${d + 32}" font-size="11" text-anchor="middle" fill="${INK}">${esc(T('deg'))}</text></svg><p class="kfig">${esc(T('dirT'))}</p>`;
    const Xn = (nm: number) => 92 + ((nm - 200) / 360) * 236;
    const hs = A.spectra.length * 24 + 40;
    const sp = `<svg viewBox="0 0 340 ${hs}" role="img" aria-label="${esc(T('meas'))}">${[200, 300, 400, 500].map((q) => `<line x1="${Xn(q)}" x2="${Xn(q)}" y1="6" y2="${hs - 32}" stroke="${GRID}"/><text x="${Xn(q)}" y="${hs - 20}" font-size="11" text-anchor="middle" fill="${MUTED}">${q}</text>`).join('')}<text x="${Xn(380)}" y="${hs - 5}" font-size="11" text-anchor="middle" fill="${INK}">λ / nm</text>${A.spectra.map((s, i) => { const yy = 18 + i * 24; return `<text x="4" y="${yy + 4}" font-size="11.5" fill="${INK}">${esc(s.base)}</text><rect x="${Xn(s.vis) - 4}" y="${yy - 8}" width="8" height="16" fill="${ACCENT}"/>${s.ct ? `<rect x="${Xn(s.ct) - 3.5}" y="${yy - 7.5}" width="7" height="15" fill="#fff" stroke="${RED}" stroke-width="2"/>` : ''}`; }).join('')}</svg><p class="kfig">${esc(T('meas'))}。<span class="sw" style="background:${ACCENT}"></span>${esc(T('vis'))}　<span class="sw" style="background:#fff;border:2px solid ${RED}"></span>${esc(T('ctb'))}。${esc(T('src') + A.spectraSrc)}</p>`;
    return `<table class="ktab"><thead><tr><th></th><th>${esc(T('free'))}</th><th>${esc(T('now'))}</th></tr></thead><tbody>
      <tr><td>${esc(T('local'))}</td><td>${num(t0.local, 2)} eV</td><td>${num(t1.local, 2)} eV</td></tr><tr><td>${esc(T('ct'))}</td><td>${num(t0.ct, 2)} eV</td><td>${num(t1.ct, 2)} eV</td></tr>
      <tr><td>${esc(T('q'))}</td><td>0</td><td>${num(R.moved, 3)}</td></tr><tr><td>${esc(T('xx'))}</td><td>${num(bondPopulation(far, x, x + 1), 2)}</td><td>${num(bondPopulation(R, x, x + 1), 2)}</td></tr></tbody></table>
      ${dir}${sp}<table class="ktab"><thead><tr><th></th><th>${esc(T('shift'))}</th></tr></thead><tbody>${A.shifts.map((s) => `<tr><td>${esc(s.base)}</td><td>${s.dnu}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(T('src') + A.shiftsSrc)}</p>
      <p class="kfig"><b>${esc(T('view2'))}</b></p>${A.views.map((q) => `<p class="kfig"><b>${esc(q.title)}</b> ${esc(q.text)} ${esc(T('src') + q.src)}</p>`).join('')}`;
  };
  const sideHtml = () => { side.innerHTML = `${diagram()}<p class="note">${esc(T('axis') + (ad ? '' : T('red')))}</p>${ad ? adduct() : series()}`; };
  const pick = (e: Event) => {
    const g = (e.target as Element).closest<SVGGElement>('[data-mo]');
    if (!g || (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ')) return;
    if (e instanceof KeyboardEvent) e.preventDefault();
    setControl('mo', g.dataset.mo!);
  };
  side.addEventListener('click', pick);
  side.addEventListener('keydown', pick);

  const conclusion = () => {
    const L = cur();
    const o = pretty(L.id);
    const equal = L.pair && Math.abs(L.e2d) > 1e-12;
    const out: string[] = [];
    if (ad) {
      const far = pmo(sys, { lam: 0, dE: 0, d: v.d });
      const x = R.na;
      const up = transitions(sys, R).local - transitions(sys, far).local;
      out.push(T('aq', { m: sys.name, d: num(v.d, 2), q: num(R.moved, 2), a: num(bondPopulation(far, x, x + 1), 2), b: num(bondPopulation(R, x, x + 1), 2) }), up > 0.05 ? T('abl', { x: num(up, 2) }) : T('ano'));
      if (R.dEtot > 0.05) out.push(T('arep', { x: num(R.dEtot, 1) }));
      out.push(sys.note);
      return out.join(' ');
    }
    out.push(L.pair ? T('start', { o, p: T(equal ? 'eq' : 'nr'), h: nameOf(L.home), k: nameOf(L.pair), n: L.occ }) : T('occ', { o, h: nameOf(L.home), n: L.occ }));
    if (v.lam === 0) out.push(T('off'));
    else if (!L.pair && !L.terms.length) out.push(T('none'));
    else {
      const x = L.E - L.e0;
      out.push((Math.abs(x) < 0.02 ? T('flat') : T(x > 0 ? 'up' : 'dn', { x: num(Math.abs(x), 2) })) + T('series', { y: num(L.pt, 2), z: sgn(L.pt - L.E) }));
      if (L.terms.length) out.push(T(L.tMax < 0.25 ? 'good' : L.tMax < 0.6 ? 'mid' : 'bad', { t: num(L.tMax, 2) }));
      out.push(T('tot', { d: T(R.dEtot > 0 ? 'high' : 'low'), x: num(Math.abs(R.dEtot), 1) }));
    }
    out.push(sys.note);
    return out.join(' ');
  };
  const els = [...new Set(D.systems.flatMap((s) => { const g = s.geo(s.d[2]); return [...g.a, ...g.b].map((a) => a.el); }))];
  return {
    params, constrain, set, conclusion,
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${els.map((e) => `<span class="sw" style="background:#${elementColor(e).toString(16).padStart(6, '0')};border:1px solid var(--muted)"></span>${e}`).join('　')}</div><div>${esc(T('zUp'))}</div>`,
    canvas: () => { stage.render(); return cv; },
    debug: () => { const L = cur(); return { ...v, tris, id: L.id, E: L.E, pt: L.pt, e1: L.e1, e2: L.e2, tMax: L.tMax, occ: L.occ, moved: R.moved, dEtot: R.dEtot, near: v.near ? NEAR : 0, order: R.levels.map((l) => l.id).join(','), ...(sys.adduct ? transitions(sys, R) : {}) }; },
    destroy() {
      version++;
      stage.destroy();
      side.removeEventListener('click', pick);
      side.removeEventListener('keydown', pick);
      side.innerHTML = '';
    },
  };
}
