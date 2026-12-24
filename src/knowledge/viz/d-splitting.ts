// Visualization type "d-splitting": d levels of a complex in eight ideal geometries.
//   Left (or top on a narrow stage): the five levels with their electrons, energies computed from the angular overlap
//   model (src/knowledge/dsplit.ts, shared with the reaction pages). Right: the chosen d orbital (computed isosurface)
//   between the ligands; every ligand carries its σ or π donor function, its size proportional to the angular overlap
//   factor F, with the phase that overlaps in phase with the d orbital.
//   Side panel: energies for both choices of the zero, all geometries at a glance, energy of the spin states against Δ,
//   or the contribution of every ligand, depending on the item.
import * as THREE from 'three';
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { D_NAMES, RANGE, checkSplitData, factors, fillD, groups, levels, lfse, ligandGain, ligandsOf, lowSpin, mean, spinStates, traceOf, type Control, type DName, type Filling, type Geometry, type Ligand, type SpinChoice, type SplitData, type Zero } from '../dsplit.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { Stage, V } from './ball-stick.ts';
import { computeOrbital, type OrbitalRequest, type OrbitalResult } from './orbital-mesh.ts';
import OrbitalWorker from './orbital.worker.ts?worker&inline';

const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#b0352a';
const PHASE_A = 0x2f6fde;
const PHASE_B = 0xe0812a;
const FONT = '"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const M_OF: Record<DName, number> = { 'z²': 0, 'x²−y²': 2, xz: 1, yz: -1, xy: -2 };
const BOND = 3;
const CONTROLS: Control[] = ['set', 'geo', 'orb', 'lob', 'D', 'es', 'ep', 'q', 'n', 'spin', 'P', 'zero'];

const T = dict({
  zh: {
    set: '实例', custom: '自定', geo: '几何构型', orb: '显示的 d 轨道', lob: '配体轨道', lobS: 'σ 给体轨道', lobP: 'π 轨道', D: 'Δₒ（10³ cm⁻¹）', es: 'e_σ（10³ cm⁻¹）', ep: 'e_π（10³ cm⁻¹）', q: '轴向键长 / 赤道键长', n: 'd 电子数', spin: '自旋态', auto: '能量最低', high: '高自旋', low: '低自旋', mid: '中间自旋', P: '成对能 P（10³ cm⁻¹）', zero: '能量零点', zIon: '自由离子（角重叠模型）', zMean: '五个 d 轨道的平均（晶体场）',
    octahedral: '八面体', elongated: '拉长八面体', 'square-planar': '平面四方形', 'square-pyramidal': '四方锥', 'trigonal-bipyramidal': '三角双锥', tetrahedral: '四面体', 'trigonal-planar': '平面三角形', linear: '直线形',
    axis: 'E / 10³ cm⁻¹', free: '自由离子 d', freeBelow: '自由离子（更低，数值不给出）', avg: '平均能级', sphere: '平均能级（球形场）',
    legLine: '中心：d 轨道；配体：同相的给体轨道，越大重叠越强',
    tOrb: '轨道', tMean: '相对平均', tIon: '相对自由离子', tEl: '电子', tCoef: '用 e_σ、e_π 表示', tLig: '配体', tDir: '方向', tSum: '合计', tS: 'σ 系数 F_σ²', tP: 'π 系数 F_π²',
    sumMean: '五个能级之和：相对平均为 0；相对自由离子为 Σ(e_σ + 2e_π) = {t}。能级之间的差在两种零点下完全相同。',
    overview: '同一 Δₒ 下，八种几何只算 σ 作用的能级（零点：自由离子）', now: '当前',
    spinPlot: '各自旋态相对高自旋的能量（d{n}，{g}）', spinX: 'Δ / 10³ cm⁻¹', spinNone: 'd{n} 在{g}场中，改变 Δ 不会改变自旋态。', unp: '{u} 个未成对',
    cOct: '八面体：e_g（z²、x²−y²）比 t₂g（xz、yz、xy）高 Δₒ = 3e_σ − 4e_π = {d}。', cOctMean: '八面体：以平均能级为零点，e_g 升高 0.6Δₒ = {a}，t₂g 降低 0.4Δₒ = {b}，Δₒ = {d}。', cTet: '四面体：t₂（xy、xz、yz）比 e（z²、x²−y²）高 Δₜ = {d}，正好是同样 e_σ、e_π 下 Δₒ 的 4/9。', cOther: '{g}：能级从低到高为 {o}。', cEl: '轴向键拉长到 {q} 倍：z²、xz、yz 下降，x²−y² 与 xy 不变，简并解除。{o}。',
    cInv: 'e_π 太大，Δₒ 变成负值：t₂g 反而高于 e_g。真实配体的 e_π 明显小于 e_σ，不会这样。',
    sep: '，', cEl0: 'd⁰：没有 d 电子，配体场不带来稳定化。', cFill: 'd{n}{s}：{u} 个未成对电子，{p} 对。配体场稳定化能 = {l}{r}（以平均能级为零点，不含成对能）。', cDelta: '（{x} Δ）',
    cLow: '成对能 P = {P}：这个填法比另一种最稳定的自旋态（{u} 个未成对）低 {e}。', cHigh: '注意：按 P = {P}，{u} 个未成对的填法更稳定，低 {e}。', cSame: 'P = {P} 时，这种电子数与能级只有一种合理的自旋态。',
    cOrbD: 'd({o})：σ 系数合计 {a}，所以 E = {E}（零点：自由离子）。', cSq: '注意：这里只算 d 轨道。真实分子中金属 s 轨道混入，使 z² 更低，z² 与 x²−y² 的间隔比图中大，更有利于低自旋。', cOrbS: 'd({o})：σ 系数合计 {a}，π 系数合计 {b}，所以 E = {E}（零点：自由离子）。', cBal: '配体电子对共降低 {g}，d 电子共升高 {o}，净 {net}。',
    exOk: '实测 {u} 个未成对电子，与模型一致。', exNo: '实测 {u} 个未成对电子，与模型不符。',
    aria: '{g} 配合物的 d 轨道能级图：{o}；d{n}，{u} 个未成对电子', aria3: '{g} 配合物中的 d({o}) 轨道与配体的给体轨道，可旋转',
  },
  en: {
    set: 'Example', custom: 'custom', geo: 'Geometry', orb: 'd orbital shown', lob: 'Ligand orbitals', lobS: 'σ donor orbitals', lobP: 'π orbitals', D: 'Δₒ (10³ cm⁻¹)', es: 'e_σ (10³ cm⁻¹)', ep: 'e_π (10³ cm⁻¹)', q: 'axial / equatorial bond length', n: 'd electrons', spin: 'Spin state', auto: 'lowest energy', high: 'high spin', low: 'low spin', mid: 'intermediate spin', P: 'Pairing energy P (10³ cm⁻¹)', zero: 'Energy zero', zIon: 'free ion (angular overlap)', zMean: 'average of the five d orbitals (crystal field)',
    octahedral: 'octahedron', elongated: 'elongated octahedron', 'square-planar': 'square planar', 'square-pyramidal': 'square pyramid', 'trigonal-bipyramidal': 'trigonal bipyramid', tetrahedral: 'tetrahedron', 'trigonal-planar': 'trigonal planar', linear: 'linear',
    axis: 'E / 10³ cm⁻¹', free: 'free-ion d', freeBelow: 'free ion (lower, no value given)', avg: 'average level', sphere: 'average level (spherical field)',
    legLine: 'Centre: d orbital; ligands: donor orbitals in phase, size = overlap',
    tOrb: 'Orbital', tMean: 'from average', tIon: 'from free ion', tEl: 'Electrons', tCoef: 'in e_σ and e_π', tLig: 'Ligand', tDir: 'Direction', tSum: 'Sum', tS: 'σ factor F_σ²', tP: 'π factor F_π²',
    sumMean: 'Sum of the five levels: 0 from the average; Σ(e_σ + 2e_π) = {t} from the free ion. Differences between levels are the same for both zeros.',
    overview: 'Levels of the eight geometries for the same Δₒ, σ interactions only (zero: free ion)', now: 'current',
    spinPlot: 'Energy of the spin states relative to high spin (d{n}, {g})', spinX: 'Δ / 10³ cm⁻¹', spinNone: 'd{n} in this field ({g}): changing Δ does not change the spin state.', unp: '{u} unpaired',
    cOct: 'Octahedron: e_g (z², x²−y²) lies Δₒ = 3e_σ − 4e_π = {d} above t₂g (xz, yz, xy).', cOctMean: 'Octahedron: measured from the average level, e_g goes up by 0.6Δₒ = {a} and t₂g goes down by 0.4Δₒ = {b}; Δₒ = {d}.', cTet: 'Tetrahedron: t₂ (xy, xz, yz) lies Δₜ = {d} above e (z², x²−y²), exactly 4/9 of Δₒ for the same e_σ and e_π.', cOther: '{g}: levels from low to high: {o}.', cEl: 'Axial bonds stretched to {q} times: z², xz and yz go down, x²−y² and xy stay, the degeneracy is lifted. {o}.',
    cInv: 'e_π is too large: Δₒ is negative and t₂g lies above e_g. For real ligands e_π is clearly smaller than e_σ, so this does not occur.',
    sep: ', ', cEl0: 'd⁰: no d electrons, no ligand field stabilization.', cFill: 'd{n}{s}: {u} unpaired electrons, {p} pairs. Ligand field stabilization energy = {l}{r} (from the average level, pairing energy not included).', cDelta: ' ({x} Δ)',
    cLow: 'With pairing energy P = {P} this filling lies {e} below the next best spin state ({u} unpaired).', cHigh: 'Note: with P = {P} the filling with {u} unpaired electrons is more stable, by {e}.', cSame: 'With P = {P} there is only one reasonable spin state for this electron count.',
    cOrbD: 'd({o}): σ factors add up to {a}, so E = {E} (zero: free ion).', cSq: 'Note: only d orbitals are included here. In real molecules the metal s orbital mixes in and lowers z², so the gap between z² and x²−y² is larger than shown, which favours low spin.', cOrbS: 'd({o}): σ factors add up to {a}, π factors to {b}, so E = {E} (zero: free ion).', cBal: 'The ligand pairs go down by {g} in total, the d electrons go up by {o}; net {net}.',
    exOk: 'Measured: {u} unpaired electrons, in agreement with the model.', exNo: 'Measured: {u} unpaired electrons, in disagreement with the model.',
    aria: 'd level diagram of a complex, {g}: {o}; d{n}, {u} unpaired electrons', aria3: 'd({o}) orbital and ligand donor orbitals, {g}; can be rotated',
  },
  ja: {
    set: '実例', custom: '任意', geo: '配位構造', orb: '表示する d 軌道', lob: '配位子の軌道', lobS: 'σ 供与軌道', lobP: 'π 軌道', D: 'Δₒ（10³ cm⁻¹）', es: 'e_σ（10³ cm⁻¹）', ep: 'e_π（10³ cm⁻¹）', q: '軸方向 / 面内の結合長', n: 'd 電子数', spin: 'スピン状態', auto: '最低エネルギー', high: '高スピン', low: '低スピン', mid: '中間スピン', P: '電子対形成エネルギー P（10³ cm⁻¹）', zero: 'エネルギーの基準', zIon: '自由イオン（角重なりモデル）', zMean: '五つの d 軌道の平均（結晶場）',
    octahedral: '八面体', elongated: '伸長八面体', 'square-planar': '平面四角形', 'square-pyramidal': '四角錐', 'trigonal-bipyramidal': '三方両錐', tetrahedral: '四面体', 'trigonal-planar': '平面三角形', linear: '直線形',
    axis: 'E / 10³ cm⁻¹', free: '自由イオン d', freeBelow: '自由イオン（より低い、数値なし）', avg: '平均準位', sphere: '平均準位（球対称場）',
    legLine: '中心：d 軌道、配位子：同位相の供与軌道（大きさ = 重なり）',
    tOrb: '軌道', tMean: '平均から', tIon: '自由イオンから', tEl: '電子', tCoef: 'e_σ・e_π による表示', tLig: '配位子', tDir: '方向', tSum: '合計', tS: 'σ 係数 F_σ²', tP: 'π 係数 F_π²',
    sumMean: '五つの準位の和：平均を基準にすると 0、自由イオンを基準にすると Σ(e_σ + 2e_π) = {t}。準位の差はどちらの基準でも同じ。',
    overview: '同じ Δₒ での八つの構造の準位、σ 相互作用のみ（基準：自由イオン）', now: '現在',
    spinPlot: '高スピンを基準とした各スピン状態のエネルギー（d{n}、{g}）', spinX: 'Δ / 10³ cm⁻¹', spinNone: 'd{n}（{g}）：Δ を変えてもスピン状態は変わらない。', unp: '不対電子 {u}',
    cOct: '八面体：e_g（z²、x²−y²）は t₂g（xz、yz、xy）より Δₒ = 3e_σ − 4e_π = {d} 高い。', cOctMean: '八面体：平均準位を基準に e_g は 0.6Δₒ = {a} 上がり、t₂g は 0.4Δₒ = {b} 下がる。Δₒ = {d}。', cTet: '四面体：t₂（xy、xz、yz）は e（z²、x²−y²）より Δₜ = {d} 高く、同じ e_σ・e_π での Δₒ のちょうど 4/9。', cOther: '{g}：準位は低い順に {o}。', cEl: '軸方向の結合を {q} 倍に伸ばす：z²、xz、yz が下がり、x²−y² と xy は変わらず、縮重が解ける。{o}。',
    cInv: 'e_π が大きすぎて Δₒ が負になり、t₂g が e_g より高い。実際の配位子では e_π は e_σ よりかなり小さく、こうはならない。',
    sep: '、', cEl0: 'd⁰：d 電子がなく、配位子場による安定化はない。', cFill: 'd{n}{s}：不対電子 {u} 個、電子対 {p} 組。配位子場安定化エネルギー = {l}{r}（平均準位が基準、対形成エネルギーを含まない）。', cDelta: '（{x} Δ）',
    cLow: 'P = {P} のとき、この配置は次に安定なスピン状態（不対電子 {u}）より {e} 低い。', cHigh: '注意：P = {P} では不対電子 {u} 個の配置の方が {e} 安定。', cSame: 'P = {P} のとき、この電子数で妥当なスピン状態は一つだけ。',
    cOrbD: 'd({o})：σ 係数の合計 {a}、したがって E = {E}（基準：自由イオン）。', cSq: '注意：ここでは d 軌道だけを考えている。実際の分子では金属の s 軌道が混ざって z² が下がり、z² と x²−y² の差は図より大きく、低スピンに有利になる。', cOrbS: 'd({o})：σ 係数の合計 {a}、π 係数の合計 {b}、したがって E = {E}（基準：自由イオン）。', cBal: '配位子の電子対は合計 {g} 下がり、d 電子は合計 {o} 上がる。差し引き {net}。',
    exOk: '実測の不対電子は {u} 個で、モデルと一致。', exNo: '実測の不対電子は {u} 個で、モデルと一致しない。',
    aria: '{g}錯体の d 準位図：{o}。d{n}、不対電子 {u} 個', aria3: '{g}錯体の d({o}) 軌道と配位子の供与軌道、回転可能',
  },
  fi: {
    set: 'Esimerkki', custom: 'oma', geo: 'Geometria', orb: 'Näytettävä d-orbitaali', lob: 'Ligandien orbitaalit', lobS: 'σ-luovuttajaorbitaalit', lobP: 'π-orbitaalit', D: 'Δₒ (10³ cm⁻¹)', es: 'e_σ (10³ cm⁻¹)', ep: 'e_π (10³ cm⁻¹)', q: 'aksiaalinen / ekvatoriaalinen sidospituus', n: 'd-elektronit', spin: 'Spintila', auto: 'alin energia', high: 'korkeaspin', low: 'matalaspin', mid: 'välispin', P: 'Pariutumisenergia P (10³ cm⁻¹)', zero: 'Energian nollataso', zIon: 'vapaa ioni (kulmapeittomalli)', zMean: 'viiden d-orbitaalin keskiarvo (kidekenttä)',
    octahedral: 'oktaedri', elongated: 'venytetty oktaedri', 'square-planar': 'tasoneliö', 'square-pyramidal': 'neliöpyramidi', 'trigonal-bipyramidal': 'trigonaalinen bipyramidi', tetrahedral: 'tetraedri', 'trigonal-planar': 'tasokolmio', linear: 'lineaarinen',
    axis: 'E / 10³ cm⁻¹', free: 'vapaan ionin d', freeBelow: 'vapaa ioni (alempana, ei arvoa)', avg: 'keskitaso', sphere: 'keskitaso (pallokenttä)',
    legLine: 'Keskellä d-orbitaali; ligandeilla luovuttajaorbitaalit, koko = peitto',
    tOrb: 'Orbitaali', tMean: 'keskiarvosta', tIon: 'vapaasta ionista', tEl: 'Elektronit', tCoef: 'e_σ:n ja e_π:n avulla', tLig: 'Ligandi', tDir: 'Suunta', tSum: 'Summa', tS: 'σ-kerroin F_σ²', tP: 'π-kerroin F_π²',
    sumMean: 'Viiden tason summa: keskiarvosta mitattuna 0, vapaasta ionista mitattuna Σ(e_σ + 2e_π) = {t}. Tasojen erotukset ovat samat molemmilla nollatasoilla.',
    overview: 'Kahdeksan geometrian tasot samalla Δₒ:lla, vain σ-vuorovaikutukset (nollataso: vapaa ioni)', now: 'nykyinen',
    spinPlot: 'Spintilojen energia korkeaspintilaan nähden (d{n}, {g})', spinX: 'Δ / 10³ cm⁻¹', spinNone: 'd{n} ({g}): Δ:n muuttaminen ei muuta spintilaa.', unp: '{u} paritonta',
    cOct: 'Oktaedri: e_g (z², x²−y²) on Δₒ = 3e_σ − 4e_π = {d} ylempänä kuin t₂g (xz, yz, xy).', cOctMean: 'Oktaedri: keskitasosta mitattuna e_g nousee 0,6Δₒ = {a} ja t₂g laskee 0,4Δₒ = {b}; Δₒ = {d}.', cTet: 'Tetraedri: t₂ (xy, xz, yz) on Δₜ = {d} ylempänä kuin e (z², x²−y²), tasan 4/9 Δₒ:sta samoilla e_σ:n ja e_π:n arvoilla.', cOther: '{g}: tasot alhaalta ylös: {o}.', cEl: 'Aksiaaliset sidokset {q}-kertaiset: z², xz ja yz laskevat, x²−y² ja xy pysyvät, degeneraatio purkautuu. {o}.',
    cInv: 'e_π on liian suuri: Δₒ on negatiivinen ja t₂g on e_g:n yläpuolella. Todellisilla ligandeilla e_π on selvästi pienempi kuin e_σ, joten näin ei käy.',
    sep: ', ', cEl0: 'd⁰: ei d-elektroneja, ei ligandikentän stabilointia.', cFill: 'd{n}{s}: {u} paritonta elektronia, {p} paria. Ligandikentän stabilointienergia = {l}{r} (keskitasosta, ilman pariutumisenergiaa).', cDelta: ' ({x} Δ)',
    cLow: 'Kun P = {P}, tämä täyttö on {e} alempana kuin seuraavaksi paras spintila ({u} paritonta).', cHigh: 'Huomaa: kun P = {P}, täyttö jossa on {u} paritonta elektronia on {e} vakaampi.', cSame: 'Kun P = {P}, tällä elektronimäärällä on vain yksi järkevä spintila.',
    cOrbD: 'd({o}): σ-kertoimien summa {a}, joten E = {E} (nollataso: vapaa ioni).', cSq: 'Huomaa: mukana ovat vain d-orbitaalit. Todellisissa molekyyleissä metallin s-orbitaali sekoittuu ja laskee z²:n energiaa, joten z²:n ja x²−y²:n väli on kuvassa näkyvää suurempi, mikä suosii matalaspintilaa.', cOrbS: 'd({o}): σ-kertoimien summa {a}, π-kertoimien summa {b}, joten E = {E} (nollataso: vapaa ioni).', cBal: 'Ligandien elektroniparit laskevat yhteensä {g}, d-elektronit nousevat yhteensä {o}; netto {net}.',
    exOk: 'Mitattu: {u} paritonta elektronia, yhtäpitävä mallin kanssa.', exNo: 'Mitattu: {u} paritonta elektronia, ristiriidassa mallin kanssa.',
    aria: 'Kompleksin d-tasokaavio, {g}: {o}; d{n}, {u} paritonta elektronia', aria3: 'd({o})-orbitaali ja ligandien luovuttajaorbitaalit, {g}; voi kiertää',
  },
});

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const zeroish = (x: number) => (Math.abs(x) < 5e-3 ? 0 : x);
/** the small shift makes equal levels round alike in spite of floating-point noise */
const f1 = (x: number) => zeroish(x + Math.sign(x) * 1e-9).toFixed(1).replace('-', '−');
const sg = (x: number) => (Math.abs(x) < 0.05 ? '0' : (x > 0 ? '+' : '') + f1(x));
/** up to two decimals */
const f2 = (x: number) => String(Math.round(zeroish(x) * 100 + Math.sign(x) * 1e-7) / 100).replace('-', '−');
/** angular factors are simple fractions (4/3, 11/4, 9/16 …); anything else as a decimal number */
const f3 = (x: number) => {
  for (const d of [1, 3, 4, 8, 9, 16]) if (Math.abs(x * d - Math.round(x * d)) < 1e-6) return d === 1 ? String(Math.round(x)) : `${Math.round(x * d)}/${d}`;
  return String(Math.round(x * 1000) / 1000);
};
const sup = (n: number) => [...String(n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');

interface State {
  set: string;
  geo: Geometry;
  orb: DName;
  lob: 'sigma' | 'pi';
  D: number;
  es: number;
  ep: number;
  q: number;
  n: number;
  spin: SpinChoice;
  P: number;
  zero: Zero;
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as SplitData;
  const problems = checkSplitData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const has = (c: Control) => data.controls.includes(c);
  const base = item.defaults ?? {};

  /* ---------- layout ---------- */
  const left = document.createElement('div');
  const right = document.createElement('div');
  for (const d of [left, right]) {
    d.className = 'lowleg';
    d.style.cssText = 'position:absolute;overflow:hidden';
  }
  host.append(left, right);
  const cv = document.createElement('canvas');
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'pointer';
  left.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let stage: Stage;
  try {
    stage = new Stage(right);
  } catch (e) {
    left.remove();
    right.remove();
    throw e;
  }
  /* ---------- orbital meshes ---------- */
  let worker: Worker | null = null;
  try {
    worker = new OrbitalWorker();
  } catch {
    worker = null;
  }
  const pending = new Map<number, (r: OrbitalResult) => void>();
  if (worker) worker.onmessage = (e: MessageEvent<OrbitalResult>) => pending.get(e.data.id)?.(e.data);
  let reqId = 0;
  const compute = (n: number, l: number, m: number): Promise<OrbitalResult> => {
    const req: OrbitalRequest = { id: ++reqId, n, l, m, Z: 1, isoFrac: 0.28, res: 56 };
    return new Promise((resolve) => {
      if (!worker) return resolve(computeOrbital({ ...req, res: 36 }));
      pending.set(req.id, (r) => {
        pending.delete(req.id);
        resolve(r);
      });
      worker.postMessage(req);
    });
  };
  type Pair = { plus: THREE.BufferGeometry; minus: THREE.BufferGeometry };
  const geos = new Map<string, Promise<Pair>>();
  /** surface scaled so that its farthest point lies at distance 1 */
  const surface = (key: string, n: number, l: number, m: number) => {
    let p = geos.get(key);
    if (!p) {
      p = compute(n, l, m).then((r) => {
        let max = 0;
        for (const s of [r.plus, r.minus]) for (let i = 0; i < s.positions.length; i += 3) max = Math.max(max, Math.hypot(s.positions[i], s.positions[i + 1], s.positions[i + 2]));
        const mk = (s: OrbitalResult['plus']) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(s.positions.map((x) => x / max), 3));
          g.setAttribute('normal', new THREE.BufferAttribute(s.normals, 3));
          return g;
        };
        return { plus: mk(r.plus), minus: mk(r.minus) };
      });
      geos.set(key, p);
    }
    return p;
  };

  /* ---------- state ---------- */
  let v: State = { set: '', geo: data.geometries[0], orb: 'z²', lob: 'sigma', D: 20, es: 20 / 3, ep: 0, q: 1.2, n: 6, spin: 'auto', P: 18, zero: 'ion' };
  let L: Ligand[] = [];
  let E: number[] = [0, 0, 0, 0, 0];
  let fill: Filling = fillD(E, 0, 1, 'auto');
  let version = 0;
  let dead = false;

  const presetOf = (id: unknown) => data.presets?.find((s) => s.id === id);
  const constrain = (p: ParamValues): ParamValues => {
    const val = (k: 'D' | 'es' | 'ep' | 'q' | 'P', d: number) => Math.min(RANGE[k][1], Math.max(RANGE[k][0], num(p[k] ?? base[k], d)));
    const pick = <X extends string>(k: string, all: readonly X[], d: X): X => (all.includes(p[k] as X) ? (p[k] as X) : all.includes(base[k] as X) ? (base[k] as X) : d);
    const s: State = {
      set: 'custom',
      geo: pick('geo', data.geometries, data.geometries[0]),
      orb: pick('orb', D_NAMES, 'z²'),
      lob: pick('lob', ['sigma', 'pi'] as const, 'sigma'),
      D: val('D', 20), es: val('es', 20 / 3), ep: val('ep', 0), q: val('q', 1.2), P: val('P', 18),
      n: Math.min(10, Math.max(0, Math.round(num(p.n ?? base.n, 6)))),
      spin: pick('spin', ['auto', 'high', 'low'] as const, 'auto'),
      zero: pick('zero', ['ion', 'mean'] as const, 'ion'),
    };
    const pre = presetOf(p.set);
    if (pre) {
      const want = { D: pre.D, es: pre.es, ep: pre.es === undefined ? undefined : pre.ep ?? 0, P: pre.P, n: pre.n } as const;
      const keys = (Object.keys(want) as (keyof typeof want)[]).filter((k) => want[k] !== undefined);
      // a newly chosen example sets its values; moving one of its sliders afterwards makes it "custom"
      if (p.set !== v.set || keys.every((k) => Math.abs(s[k] - want[k]!) < 1e-6)) {
        for (const k of keys) s[k] = want[k]!;
        s.set = pre.id;
      }
    }
    if (has('D')) {
      s.es = s.D / 3;
      s.ep = 0;
    } else s.D = 3 * s.es - 4 * s.ep;
    return { ...s };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as unknown as State;
    const range = (id: 'D' | 'es' | 'ep' | 'q' | 'P'): ParamSpec => ({ id, label: T(id), type: 'range', min: RANGE[id][0], max: RANGE[id][1], step: RANGE[id][2] });
    const all: Record<Control, () => ParamSpec> = {
      set: () => ({ id: 'set', label: T('set'), type: 'select', options: [{ value: 'custom', label: T('custom') }, ...(data.presets ?? []).map((s) => ({ value: s.id, label: s.label }))] }),
      geo: () => ({ id: 'geo', label: T('geo'), type: 'select', options: data.geometries.map((g) => ({ value: g, label: T(g) })) }),
      orb: () => ({ id: 'orb', label: T('orb'), type: 'select', options: D_NAMES.map((o) => ({ value: o, label: `d(${o})` })) }),
      lob: () => ({ id: 'lob', label: T('lob'), type: 'select', options: [{ value: 'sigma', label: T('lobS') }, { value: 'pi', label: T('lobP') }] }),
      D: () => range('D'), es: () => range('es'), ep: () => range('ep'), P: () => range('P'),
      q: () => range('q'),
      n: () => ({ id: 'n', label: T('n'), type: 'int', min: 0, max: 10, step: 1 }),
      spin: () => ({ id: 'spin', label: T('spin'), type: 'select', options: (['auto', 'high', 'low'] as const).map((s) => ({ value: s, label: T(s) })) }),
      zero: () => ({ id: 'zero', label: T('zero'), type: 'select', options: [{ value: 'mean', label: T('zMean') }, { value: 'ion', label: T('zIon') }] }),
    };
    return CONTROLS.filter((k) => has(k) && (k !== 'q' || c.geo === 'elongated')).map((k) => all[k]());
  };

  /* ---------- level diagram ---------- */
  const shift = () => (v.zero === 'mean' ? mean(E) : 0);
  /** slots of the five orbitals on screen, for picking */
  let slots: { o: DName; x: number; y: number }[] = [];
  let slotW = 50;
  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(240, left.clientWidth);
    const H = Math.max(180, left.clientHeight);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    const e = E.map((x) => x - shift());
    const freeBelow = data.side === 'zero' && v.zero === 'mean';
    const snap = (x: number) => Math.ceil(x / 10 - 1e-9) * 10;
    const hi = Math.max(5, snap(Math.max(0, ...e) + 1));
    const lo = Math.min(0, -snap(-Math.min(0, ...e) + (Math.min(...e) < -0.05 ? 1 : 0)));
    const title = host.parentElement?.querySelector<HTMLElement>('#ovTitle');
    const top = Math.min(H * 0.4, (title ? title.offsetTop + title.offsetHeight : 40) + 34);
    const bottom = H - (freeBelow ? 78 : 44);
    const Yp = (x: number) => top + ((hi - x) / (hi - lo)) * (bottom - top);
    const x0 = 46;
    const x1 = W - 46;
    // axis
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, top - 8);
    ctx.lineTo(x0, bottom);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = `11.5px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(T('axis'), 8, top - 20);
    ctx.textAlign = 'right';
    const step = hi - lo > 45 ? 20 : hi - lo > 15 ? 10 : 5;
    for (let x = Math.ceil(lo / step) * step; x <= hi + 1e-6; x += step) {
      ctx.fillText(f1(x).replace(/\.0$/, ''), x0 - 7, Yp(x));
      ctx.beginPath();
      ctx.moveTo(x0 - 4, Yp(x));
      ctx.lineTo(x0, Yp(x));
      ctx.stroke();
    }
    // reference lines: energy zero, and the average level when it is not the zero
    const ref = (x: number, text: string) => {
      ctx.strokeStyle = '#8d97a2';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x0, Yp(x));
      ctx.lineTo(x1, Yp(x));
      ctx.stroke();
      ctx.setLineDash([]);
      return () => {
        // drawn last, on a plate, on whichever side of the line has no level close to it
        ctx.font = `11px ${FONT}`;
        const w = ctx.measureText(text).width;
        // first free place: above or below the line, from left to right; none free = the axis label and the table must do
        const hit = (a: number, y: number) => slots.some((s) => s.x - half - 4 < a + w + 3 && s.x + half + 4 > a - 3 && s.y - 25 < y && s.y + 41 > y);
        const spots = [x0 + 7, ...slots.map((s) => s.x - half), x1 - w - 4].filter((a) => a + w < W - 4).flatMap((a) => [[a, Yp(x) - 9], [a, Yp(x) + 9]]);
        const at = spots.find(([a, y]) => !hit(a, y));
        if (!at) return;
        ctx.fillStyle = 'rgba(247,249,251,.86)';
        ctx.fillRect(at[0] - 3, at[1] - 7, w + 6, 14);
        ctx.fillStyle = MUTED;
        ctx.textAlign = 'left';
        ctx.fillText(text, at[0], at[1]);
      };
    };
    slotW = (x1 - x0 - 8) / 5;
    const half = Math.min(24, slotW * 0.42);
    slots = D_NAMES.map((o, i) => ({ o, x: x0 + 8 + slotW * (i + 0.5), y: Yp(e[i]) }));
    const refs = v.zero === 'mean' ? [ref(0, T(data.side === 'zero' ? 'sphere' : 'avg'))] : [ref(0, T('free')), ...(Math.abs(mean(E)) > (hi - lo) * 0.04 ? [ref(mean(E), T('avg'))] : [])];
    if (freeBelow) {
      const y = H - 38;
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x0 + 10 + i * 13, y);
        ctx.lineTo(x0 + 20 + i * 13, y);
        ctx.stroke();
      }
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(T('freeBelow'), x0 + 82, y);
    }
    // levels with electrons
    slots.forEach((s, i) => {
      const on = s.o === v.orb;
      if (on) {
        ctx.fillStyle = '#e0ecf1';
        ctx.fillRect(s.x - half - 3, s.y - 18, 2 * half + 6, 55);
      }
      ctx.strokeStyle = on ? ACCENT : INK;
      ctx.lineWidth = on ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x - half, s.y);
      ctx.lineTo(s.x + half, s.y);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = on ? ACCENT : INK;
      ctx.font = `600 12.5px ${FONT}`;
      ctx.fillText(s.o, s.x, s.y + 15);
      ctx.fillStyle = MUTED;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(sg(e[i]), s.x, s.y + 29);
      const arrow = (x: number, up: boolean) => {
        const [a, b] = up ? [s.y + 7, s.y - 15] : [s.y - 15, s.y + 7];
        const d = up ? 4.5 : -4.5;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(x, a - (up ? 4 : 0));
        ctx.lineTo(x, b - (up ? 0 : 4));
        const tip = up ? b : b - 4;
        ctx.moveTo(x - 3.2, tip + d);
        ctx.lineTo(x, tip);
        ctx.lineTo(x + 3.2, tip + d);
        ctx.stroke();
      };
      const o = fill.occ[i];
      if (o === 1) arrow(s.x, true);
      if (o === 2) {
        arrow(s.x - 5, true);
        arrow(s.x + 5, false);
      }
    });
    for (const r of refs) r();
    // Δ for the two cubic geometries
    if (v.geo === 'octahedral' || v.geo === 'tetrahedral') {
      const [a, b] = [Yp(e[0]), Yp(e[2])];
      if (Math.abs(a - b) > 14) {
        const x = x1 + 12;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x - 5, a);
        ctx.lineTo(x + 5, a);
        ctx.moveTo(x, a);
        ctx.lineTo(x, b);
        ctx.moveTo(x - 5, b);
        ctx.lineTo(x + 5, b);
        ctx.stroke();
        ctx.fillStyle = RED;
        ctx.textAlign = 'left';
        ctx.font = `600 12.5px ${FONT}`;
        ctx.fillText(v.geo === 'octahedral' ? 'Δₒ' : 'Δₜ', x + 6, (a + b) / 2);
      }
    }
  };
  const layout = () => {
    const W = host.clientWidth || 640;
    const H = host.clientHeight || 480;
    const wide = W >= 600;
    const a = wide ? Math.round(W * 0.54) : W;
    const b = wide ? H : Math.round(H * 0.54);
    // on a narrow stage the legend lies at the lower edge: the 3D view ends above it
    const lg = host.parentElement?.querySelector<HTMLElement>('#ovLegend');
    const end = !wide && lg && lg.offsetTop > b + 80 ? lg.offsetTop : H;
    Object.assign(left.style, { left: '0', top: '0', width: `${a}px`, height: `${b}px` });
    Object.assign(right.style, wide ? { left: `${a}px`, top: '0', width: `${W - a}px`, height: `${H}px` } : { left: '0', top: `${b}px`, width: `${W}px`, height: `${end - b}px` });
    draw();
  };
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();
  // a level chosen in the picture goes through the page's own control, so both stay in step
  const pick = (ev: MouseEvent) => {
    const r = cv.getBoundingClientRect();
    const [x, y] = [ev.clientX - r.left, ev.clientY - r.top];
    const s = slots.find((q) => Math.abs(q.x - x) < slotW / 2 && y > q.y - 20 && y < q.y + 34);
    const sel = document.querySelector<HTMLSelectElement>('.kparams [data-p="orb"]');
    if (!s || !sel) return;
    sel.value = s.o;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  cv.addEventListener('click', pick);

  /* ---------- 3D ---------- */
  const scene = async (my: number) => {
    const [d, p] = await Promise.all([surface(v.orb, 3, 2, M_OF[v.orb]), surface('p', 2, 1, 0)]);
    if (my !== version || dead) return;
    stage.clear();
    const far = Math.max(...L.map((l) => l.r)) * BOND;
    const matA = stage.material(PHASE_A, 0.82);
    const matB = stage.material(PHASE_B, 0.82);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, k: number, at: THREE.Vector3, dir?: THREE.Vector3) => {
      const o = new THREE.Mesh(g, m);
      o.scale.setScalar(k);
      o.position.copy(at);
      if (dir) o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      o.renderOrder = 2;
      stage.world.add(o);
    };
    const O = new THREE.Vector3();
    add(d.plus, matA, 1.9, O);
    add(d.minus, matB, 1.9, O);
    stage.ball([0, 0, 0], 0.2, 0x6b7785);
    L.forEach((l, i) => {
      const at = V(l.dir).multiplyScalar(l.r * BOND);
      const f = factors(l.dir, v.orb);
      stage.stick([0, 0, 0], [at.x, at.y, at.z], 0.035, 0x9aa4ae);
      stage.ball([at.x, at.y, at.z], 0.17, 0x3d6b4f);
      // donor function in phase with the d orbital: σ lobe towards the metal has the sign of F_σ; π function along F_π
      const w = v.lob === 'sigma' ? V(l.dir).multiplyScalar(-f.sigma) : V(f.pi);
      const size = w.length();
      if (size > 0.02) {
        w.multiplyScalar(1 / size);
        add(p.plus, matA, 1.05 * size, at, w);
        add(p.minus, matB, 1.05 * size, at, w);
      }
      if (data.side === 'ligands') {
        const q = V(l.dir).multiplyScalar(l.r * BOND + 0.55);
        const off = v.lob === 'pi' ? 0.05 : 0.75;
        stage.label(String(i + 1), [q.x + off * 0.3, q.y + off * 0.3, q.z + (Math.abs(l.dir[2]) > 0.9 ? 0.3 * Math.sign(l.dir[2]) * off : off * 0.45)], { size: 0.42 });
      }
    });
    if (v.geo === 'tetrahedral') {
      const h = BOND / Math.sqrt(3);
      const s = [h, -h];
      for (const a of s) for (const b of s) {
        stage.stick([a, b, h], [a, b, -h], 0.012, 0xa9b3bd);
        stage.stick([a, h, b], [a, -h, b], 0.012, 0xa9b3bd);
        stage.stick([h, a, b], [-h, a, b], 0.012, 0xa9b3bd);
      }
    }
    const ax = (far > BOND ? BOND : far) + 1.4;
    for (const [t, q] of [['x', [ax, 0, 0]], ['y', [0, ax, 0]], ['z', [0, 0, far + 1.4]]] as const) {
      const u = V([...q]).normalize();
      stage.stick([0, 0, 0], [u.x * (V([...q]).length() - 0.3), u.y * (V([...q]).length() - 0.3), u.z * (V([...q]).length() - 0.3)], 0.012, 0x8d97a2);
      stage.label(t, [...q], { size: 0.44, color: MUTED, background: false });
    }
    stage.view(far + 1.3, [0.5, 0.42, 1]);
    stage.cv.setAttribute('aria-label', T('aria3', { g: T(v.geo), o: v.orb }));
    stage.invalidate();
  };

  /* ---------- side panel ---------- */
  const order = () => groups(E).map((g) => g.map((i) => D_NAMES[i]).join(' = ')).join(' < ');
  const coef = (i: number) => {
    const [a, b] = L.reduce((q, l) => { const f = factors(l.dir, D_NAMES[i]); const k = v.es ? l.s / v.es : l.p && v.ep ? l.p / v.ep : 1; return [q[0] + k * f.sigma ** 2, q[1] + k * f.pi2]; }, [0, 0]);
    return { a, b };
  };
  const coefText = (i: number) => {
    const { a, b } = coef(i);
    return [a > 1e-6 ? `${f3(a)} e_σ`.replace(/^1 /, '') : '', b > 1e-6 && !has('D') ? `${f3(b)} e_π`.replace(/^1 /, '') : ''].filter(Boolean).join(' + ') || '0';
  };
  const overview = () => {
    const W = 340;
    const H = 170;
    const list = data.geometries;
    const w = (W - 26) / list.length;
    const all = list.map((g) => levels(ligandsOf(g, v.D / 3, 0, v.q)));
    const y = (x: number) => 12 + (1 - x / v.D) * (H - 60);
    const cols = all.map((q, k) => {
      const x = 24 + w * k;
      const cur = list[k] === v.geo;
      const lines = groups(q).map((g) => g.map((_, j) => { const s = (w - 6) / 3; const a = x + 3 + s * (j + (3 - g.length) / 2); return `<line x1="${a.toFixed(1)}" x2="${(a + s - 2).toFixed(1)}" y1="${y(q[g[0]]).toFixed(1)}" y2="${y(q[g[0]]).toFixed(1)}" stroke="${cur ? ACCENT : INK}" stroke-width="2"/>`; }).join('')).join('');
      return `${cur ? `<rect x="${x}" y="4" width="${w}" height="${H - 8}" fill="#e0ecf1" rx="4"/>` : ''}${lines}<text x="${x + w / 2}" y="${H - 28}" text-anchor="middle" class="kn-ax"${cur ? ' font-weight="700"' : ''}>${k + 1}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H - 20}" role="img" aria-label="${esc(T('overview'))}" style="cursor:default"><text x="0" y="${y(v.D) + 3}" class="kn-ax">Δₒ</text><text x="8" y="${y(0) + 3}" class="kn-ax">0</text>${cols.join('')}</svg><p class="kfig">${esc(T('overview'))}：${list.map((g, i) => `${i + 1} ${esc(T(g))}`).join('　')}</p>`;
  };
  const spinPlot = () => {
    const g = T(v.geo);
    const f0 = v.geo === 'tetrahedral' ? 4 / 9 : 1;
    const states = spinStates(levels(ligandsOf(v.geo, 1, 0)), v.n, v.P);
    const D0 = RANGE.D[1];
    const curves = states.slice(1).map((s) => {
      const at = (D: number) => { const q = spinStates(levels(ligandsOf(v.geo, D / 3, 0)), v.n, v.P); return q.find((z) => z.unpaired === s.unpaired)!.total - q[0].total; };
      return { u: s.unpaired, a: at(0), b: at(D0) };
    }).filter((c) => c.b < c.a - 1e-6);
    if (!curves.length) return `<p class="kfig">${esc(T('spinNone', { n: sup(v.n), g }))}</p>`;
    const W = 340;
    const H = 210;
    const hi = Math.max(...curves.map((c) => c.a)) * 1.1;
    const lo = Math.min(-4, ...curves.map((c) => c.b)) * 1.05;
    const X = (D: number) => 40 + (D / D0) * (W - 100);
    const Yq = (e: number) => 14 + ((hi - e) / (hi - lo)) * (H - 46);
    const lowU = lowSpin(levels(ligandsOf(v.geo, 1, 0)), v.n, v.P).unpaired;
    const lab = [{ u: states[0].unpaired, y: Yq(0) }, ...curves.map((c) => ({ u: c.u, y: Yq(c.b) }))].sort((p, q) => p.y - q.y);
    lab.forEach((l, i) => { if (i && l.y < lab[i - 1].y + 12) l.y = lab[i - 1].y + 12; });
    const st = (u: number) => (u === fill.unpaired ? `stroke="${RED}" stroke-width="2.4"` : `stroke="${ACCENT}" stroke-width="1.6"${u !== lowU && u !== states[0].unpaired ? ' stroke-dasharray="4 3"' : ''}`);
    return `<p class="kfig">${esc(T('spinPlot', { n: sup(v.n), g }))}</p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('spinPlot', { n: sup(v.n), g }))}" style="cursor:default">
      <line x1="40" x2="40" y1="10" y2="${H - 32}" class="ax"/><line x1="40" x2="${W - 60}" y1="${H - 32}" y2="${H - 32}" class="ax"/>
      ${[0, 10, 20, 30, 40].map((d) => `<text x="${X(d)}" y="${H - 19}" text-anchor="middle" class="kn-ax">${f1(d * f0).replace(/\.0$/, '')}</text>`).join('')}
      ${[...new Set([Math.round(hi / 20) * 10, 0, Math.round(lo / 20) * 10])].map((e) => `<text x="35" y="${Yq(e) + 3}" text-anchor="end" class="kn-ax">${f1(e).replace(/\.0$/, '')}</text>`).join('')}
      <text x="${(40 + W - 60) / 2}" y="${H - 5}" text-anchor="middle" class="kn-ax">${esc(T('spinX'))}</text>
      <line x1="${X(0)}" x2="${X(D0)}" y1="${Yq(0)}" y2="${Yq(0)}" ${st(states[0].unpaired)}/>
      ${curves.map((c) => `<line x1="${X(0)}" y1="${Yq(c.a)}" x2="${X(D0)}" y2="${Yq(c.b)}" ${st(c.u)}/>`).join('')}
      <line x1="${X(v.D)}" x2="${X(v.D)}" y1="12" y2="${H - 32}" class="guide"/>
      ${lab.map((l) => `<text x="${W - 56}" y="${l.y + 3}" class="kn-ax">${esc(T('unp', { u: l.u }))}</text>`).join('')}
    </svg>`;
  };
  const sideHtml = () => {
    const m = mean(E);
    const row = (o: DName, cells: string[], cur = o === v.orb) => `<tr${cur ? ' class="cur"' : ''}><td>${o}</td>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
    const head = (h: string[]) => `<table class="ktab"><thead><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>`;
    const total = `<p class="kfig">${esc(T('sumMean', { t: f1(traceOf(L)) }))}</p>`;
    if (data.side === 'zero') side.innerHTML = `${head([T('tOrb'), T('tMean'), T('tIon'), T('tEl')])}${D_NAMES.map((o, i) => row(o, [sg(E[i] - m), sg(E[i]), String(fill.occ[i])])).join('')}</tbody></table>${total}`;
    else if (data.side === 'geometry') side.innerHTML = `${head([T('tOrb'), T('tCoef'), T('tIon'), T('tEl')])}${D_NAMES.map((o, i) => row(o, [coefText(i), sg(E[i]), String(fill.occ[i])])).join('')}</tbody></table>${overview()}`;
    else if (data.side === 'spin') side.innerHTML = spinPlot();
    else {
      const dirText = (d: readonly number[]) => `(${d.map((x) => f1(x).replace(/\.0$/, '')).join(', ')})`;
      const { a, b } = coef(D_NAMES.indexOf(v.orb));
      side.innerHTML = `<p class="kfig">d(${v.orb})</p>${head([T('tLig'), T('tDir'), T('tS'), T('tP')])}${L.map((l, i) => { const f = factors(l.dir, v.orb); return `<tr><td>${i + 1}</td><td>${dirText(l.dir)}</td><td>${f3(f.sigma ** 2)}</td><td>${f3(f.pi2)}</td></tr>`; }).join('')}<tr class="cur"><td>${esc(T('tSum'))}</td><td></td><td>${f3(a)}</td><td>${f3(b)}</td></tr></tbody></table>${head([T('tOrb'), T('tCoef'), T('tIon'), T('tEl')])}${D_NAMES.map((o, i) => row(o, [coefText(i), sg(E[i]), String(fill.occ[i])])).join('')}</tbody></table>`;
    }
  };

  /* ---------- page interface ---------- */
  const set = async (p: ParamValues) => {
    v = constrain(p) as unknown as State;
    const my = ++version;
    L = ligandsOf(v.geo, v.es, v.ep, v.q);
    E = levels(L);
    fill = fillD(E, v.n, v.P, v.spin);
    layout();
    sideHtml();
    cv.setAttribute('aria-label', T('aria', { g: T(v.geo), o: order(), n: sup(v.n), u: fill.unpaired }));
    await scene(my);
  };
  const spinName = (f: Filling) => {
    const all = spinStates(E, v.n, v.P);
    const low = lowSpin(E, v.n, v.P).unpaired;
    if (all[0].unpaired === low) return '';
    return T(f.unpaired === all[0].unpaired ? 'high' : f.unpaired <= low ? 'low' : 'mid');
  };
  const conclusion = () => {
    const out: string[] = [];
    const D = E[0] - E[2];
    if (v.geo === 'octahedral') out.push(D < -0.005 ? T('cInv') : v.zero === 'mean' ? T('cOctMean', { d: f2(D), a: f2(0.6 * D), b: f2(0.4 * D) }) : T('cOct', { d: f2(D) }));
    else if (v.geo === 'tetrahedral') out.push(T('cTet', { d: f2(-D) }));
    else if (v.geo === 'elongated') out.push(T('cEl', { q: v.q.toFixed(2), o: order() }));
    else out.push(T('cOther', { g: T(v.geo), o: order() }));
    if (data.side === 'ligands' || data.side === 'geometry') {
      const i = D_NAMES.indexOf(v.orb);
      const { a, b } = coef(i);
      out.push(T(has('D') ? 'cOrbD' : 'cOrbS', { o: v.orb, a: f3(a), b: f3(b), E: sg(E[i]) }));
    }
    if (!v.n) out.push(T('cEl0'));
    else {
      const l = lfse(E, fill);
      const cubic = v.geo === 'octahedral' || v.geo === 'tetrahedral';
      const name = spinName(fill);
      out.push(T('cFill', { n: sup(v.n), s: name ? T('sep') + name : '', u: fill.unpaired, p: fill.pairs, l: sg(l), r: cubic && Math.abs(D) > 0.05 ? T('cDelta', { x: sg(l / Math.abs(D)) }) : '' }));
      if (has('P') || has('spin')) {
        const rest = spinStates(E, v.n, v.P).filter((s) => s.unpaired !== fill.unpaired).sort((a, b) => a.total - b.total)[0];
        const P = f2(v.P);
        if (rest && rest.total < fill.total - 0.005) out.push(T('cHigh', { P, u: rest.unpaired, e: f1(fill.total - rest.total) }));
        else if (rest && name) out.push(T('cLow', { P, u: rest.unpaired, e: f1(rest.total - fill.total) }));
        else out.push(T('cSame', { P }));
      }
      if (data.side === 'ligands') out.push(T('cBal', { g: f1(-ligandGain(L)), o: sg(fill.orbital), net: sg(fill.orbital + ligandGain(L)) }));
    }
    if (v.geo === 'square-planar') out.push(T('cSq'));
    const pre = presetOf(v.set);
    if (pre?.unpaired !== undefined && v.geo === 'octahedral') out.push(T(pre.unpaired === fill.unpaired ? 'exOk' : 'exNo', { u: pre.unpaired }));
    if (pre?.note) out.push(pre.note);
    return out.join(' ');
  };
  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div>${esc(T('legLine'))}</div>`,
    canvas: () => {
      // both pictures side by side (or one above the other), as on the screen
      stage.render();
      const k = cv.width / Math.max(1, left.clientWidth);
      const c = document.createElement('canvas');
      c.width = Math.round((host.clientWidth || 640) * k);
      c.height = Math.round((host.clientHeight || 480) * k);
      const g = c.getContext('2d')!;
      g.fillStyle = '#f7f9fb';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(cv, 0, 0);
      g.drawImage(stage.cv, right.offsetLeft * k, right.offsetTop * k, right.clientWidth * k, right.clientHeight * k);
      return c;
    },
    debug: () => ({ ...v, levels: Object.fromEntries(D_NAMES.map((o, i) => [o, E[i] - shift()])), electrons: fill.occ.reduce((a, b) => a + b, 0), unpaired: fill.unpaired, pairs: fill.pairs, lfse: lfse(E, fill), delta: Math.abs(E[0] - E[2]), meshes: stage.world.children.length }),
    destroy() {
      dead = true;
      ro.disconnect();
      cv.removeEventListener('click', pick);
      worker?.terminate();
      worker = null;
      pending.clear();
      stage.destroy();
      for (const p of geos.values()) void p.then((g) => (g.plus.dispose(), g.minus.dispose()));
      geos.clear();
      left.remove();
      right.remove();
      side.innerHTML = '';
    },
  };
}
