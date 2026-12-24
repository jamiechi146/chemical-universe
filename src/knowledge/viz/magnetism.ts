// Visualization type "magnetism" (2D canvas): magnetic susceptibility against temperature.
//   mode "ion":       Curie and Curie–Weiss law, spin-only moment; side: measured and calculated moments of ions
//   mode "crossover": high-spin fraction of a d⁶ spin-crossover compound (Slichter–Drickamer model) with its
//                     hysteresis loop; side: Gibbs energy against the high-spin fraction at the chosen temperature
//   mode "pair":      two exchange-coupled spins 1/2 (Bleaney–Bowers equation), J from its two contributions;
//                     side: singlet and triplet level with their populations, J in the common conventions
// Everything is computed in src/knowledge/magnetism.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { RANGES, bleaneyBowers, checkMagnetismData, chiMaximum, criticalG, curieChiT, curieWeiss, exchangeJ, gibbs, highSpin, hysteresis, muEff, roots, spinOnly, spinOrbit, tHalf, tripletShare, type Crossover, type MagnetismData } from '../magnetism.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#b0352a';
const FAINT = '#8d97a2';
const FONT = '"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif';

const T = dict({
  zh: {
    ion: '离子', custom: '自定', u: '未成对电子数', g: 'g 因子', theta: 'Weiss 温度 θ（K）', T: '温度 T（K）', y: '纵坐标', dH: 'ΔH（kJ mol⁻¹）', dS: 'ΔS（J mol⁻¹ K⁻¹）', G: '协同参数 Γ（kJ mol⁻¹）', dir: '变温方向', heat: '升温', cool: '降温', JF: '铁磁项 J_F（cm⁻¹）', de: '轨道分裂 Δe（eV）', U: '在位排斥 U（eV）',
    chiT: 'χT / cm³ K mol⁻¹', chi: 'χ / 10⁻³ cm³ mol⁻¹', inv: '1/χ / mol cm⁻³', mu: 'μ_eff / μ_B', gamma: '高自旋分数 γ', xT: 'T / K',
    lCurve: '当前参数', lCurie: 'Curie 定律（θ = 0）', lHeat: '升温', lCool: '降温', lUn: '不稳定解', lPair: '一对自旋（当前 J）', lFree: '无耦合（J = 0）', lTrip: '只有三重态（S = 1）', lBand: 'T < |θ|：定律不可靠',
    sIons: '实测磁矩（灰色粗条或圆点）与计算值：蓝线只算自旋，红线再加轨道 √(4S(S+1)+L(L+1))', sGibbs: '{T} K 时的 G(γ)，单位 kJ mol⁻¹；实心点为当前状态', sSing: '单重态 S = 0', sTrip: '三重态 S = 1', sPop: '占 {p}%', sConv: '写法', sJ: '同一能隙下的 J / cm⁻¹',
    cSpin: '{u} 个未成对电子，S = {S}：χT = {c} cm³ K mol⁻¹，μ_eff = {m} μ_B（g = 2 时自旋公式给出 {s} μ_B）。', cCurie: 'θ = 0，χT 不随温度变化，1/χ 是过原点的直线：离子之间没有相互作用。', cNeg: 'θ = {t} K < 0：降温时 χT 下降，离子之间以反铁磁作用为主。', cPos: 'θ = {t} K > 0：降温时 χT 上升，离子之间以铁磁作用为主。', cBad: 'T = {T} K 已不高于 |θ|，Curie–Weiss 定律在这里不能用。',
    oIn: '{i} 实测 {o} μ_B，与自旋公式相符或很接近。', oWide: '{i} 实测 {o} μ_B：下限与自旋公式的 {s} 相符，上限更高，多出的部分来自轨道贡献，随配位环境变化。', oHigh: '{i} 实测 {o} μ_B，高于自旋公式的 {s}：轨道角动量没有被完全淬灭。',
    cHalf: 'T½ = ΔH/ΔS = {t} K：此时高、低自旋各占一半。', cGrad: 'Γ = {G} 小于临界值 2RT½ = {c} kJ mol⁻¹：转变连续，没有回滞。', cLoop: 'Γ = {G} 大于临界值 2RT½ = {c} kJ mol⁻¹：升温到 {a} K 才跳到高自旋，降温到 {b} K 才跳回，回滞宽 {w} K。', cTrap: 'Γ = {G} 大于临界值 2RT½ = {c} kJ mol⁻¹：升温到 {a} K 跳到高自旋；降温时高自旋一直是亚稳态，模型中不再跳回。', cNow: '{T} K（{d}）：高自旋占 {p}%，χT = {x} cm³ K mol⁻¹。', cEnt: '电子自旋简并度只贡献 R ln 5 = 13.4 J mol⁻¹ K⁻¹，占 ΔS 的 {f}%；其余主要来自振动。',
    cJ: 'J = J_F − Δe²/U = {f} − {a} = {J} cm⁻¹。', cAF: 'J < 0，反铁磁：基态是单重态，降温时 χT 趋于 0；χ 在 {t} K 达到最大。', cF: 'J > 0，铁磁：基态是三重态，降温时 χT 升向 S = 1 的值 {x}。', c0: 'J = 0：两个自旋互不影响，χT 恒为 {x}，就是 Curie 定律。', cPop: '{T} K 时三重态占 {p}%，每摩尔二聚体 χT = {x} cm³ K mol⁻¹。', cMaxOut: 'J < 0，反铁磁：基态是单重态，降温时 χT 趋于 0；χ 的最大值在 {t} K，超出了图的范围。',
    aria: '磁性随温度变化的曲线：{y}，{T} K 处的值为 {v}',
  },
  en: {
    ion: 'Ion', custom: 'custom', u: 'Unpaired electrons', g: 'g factor', theta: 'Weiss temperature θ (K)', T: 'Temperature T (K)', y: 'Vertical axis', dH: 'ΔH (kJ mol⁻¹)', dS: 'ΔS (J mol⁻¹ K⁻¹)', G: 'Cooperativity Γ (kJ mol⁻¹)', dir: 'Direction', heat: 'heating', cool: 'cooling', JF: 'Ferromagnetic term J_F (cm⁻¹)', de: 'Orbital splitting Δe (eV)', U: 'On-site repulsion U (eV)',
    chiT: 'χT / cm³ K mol⁻¹', chi: 'χ / 10⁻³ cm³ mol⁻¹', inv: '1/χ / mol cm⁻³', mu: 'μ_eff / μ_B', gamma: 'High-spin fraction γ', xT: 'T / K',
    lCurve: 'current parameters', lCurie: 'Curie law (θ = 0)', lHeat: 'heating', lCool: 'cooling', lUn: 'unstable solution', lPair: 'spin pair (current J)', lFree: 'no coupling (J = 0)', lTrip: 'triplet only (S = 1)', lBand: 'T < |θ|: law not reliable',
    sIons: 'Measured moments (grey bars or dots) and calculated values: blue spin only, red with orbital part √(4S(S+1)+L(L+1))', sGibbs: 'G(γ) at {T} K in kJ mol⁻¹; the filled dot is the current state', sSing: 'singlet S = 0', sTrip: 'triplet S = 1', sPop: '{p}% of pairs', sConv: 'Convention', sJ: 'J for the same gap / cm⁻¹',
    cSpin: '{u} unpaired electrons, S = {S}: χT = {c} cm³ K mol⁻¹, μ_eff = {m} μ_B (the spin-only formula with g = 2 gives {s} μ_B).', cCurie: 'θ = 0: χT does not depend on temperature and 1/χ is a straight line through the origin; the ions do not interact.', cNeg: 'θ = {t} K < 0: χT falls on cooling; antiferromagnetic interactions dominate.', cPos: 'θ = {t} K > 0: χT rises on cooling; ferromagnetic interactions dominate.', cBad: 'T = {T} K is not above |θ|: the Curie–Weiss law cannot be used here.',
    oIn: '{i}: measured {o} μ_B, equal or close to the spin-only value.', oWide: '{i}: measured {o} μ_B; the lower end agrees with the spin-only {s}, the upper end is higher because of an orbital contribution that depends on the surroundings.', oHigh: '{i}: measured {o} μ_B, above the spin-only {s}: the orbital momentum is not fully quenched.',
    cHalf: 'T½ = ΔH/ΔS = {t} K: half high spin, half low spin.', cGrad: 'Γ = {G} is below the critical value 2RT½ = {c} kJ mol⁻¹: continuous transition without hysteresis.', cLoop: 'Γ = {G} is above the critical value 2RT½ = {c} kJ mol⁻¹: jump to high spin at {a} K on heating, back at {b} K on cooling; loop width {w} K.', cTrap: 'Γ = {G} is above the critical value 2RT½ = {c} kJ mol⁻¹: jump to high spin at {a} K on heating; on cooling the high-spin state stays metastable and the model never jumps back.', cNow: '{T} K ({d}): {p}% high spin, χT = {x} cm³ K mol⁻¹.', cEnt: 'The spin degeneracy gives only R ln 5 = 13.4 J mol⁻¹ K⁻¹, {f}% of ΔS; most of the rest is vibrational.',
    cJ: 'J = J_F − Δe²/U = {f} − {a} = {J} cm⁻¹.', cAF: 'J < 0, antiferromagnetic: singlet ground state, χT goes to 0 on cooling; χ is largest at {t} K.', cF: 'J > 0, ferromagnetic: triplet ground state, χT rises on cooling towards the S = 1 value {x}.', c0: 'J = 0: the spins do not affect each other, χT stays at {x}; this is the Curie law.', cPop: 'At {T} K {p}% of the pairs are triplets; χT = {x} cm³ K per mole of dimer.', cMaxOut: 'J < 0, antiferromagnetic: singlet ground state, χT goes to 0 on cooling; the maximum of χ is at {t} K, outside the plot.',
    aria: 'Magnetism against temperature: {y}, value at {T} K: {v}',
  },
  ja: {
    ion: 'イオン', custom: '任意', u: '不対電子数', g: 'g 因子', theta: 'ワイス温度 θ（K）', T: '温度 T（K）', y: '縦軸', dH: 'ΔH（kJ mol⁻¹）', dS: 'ΔS（J mol⁻¹ K⁻¹）', G: '協同性パラメータ Γ（kJ mol⁻¹）', dir: '温度変化の向き', heat: '昇温', cool: '降温', JF: '強磁性項 J_F（cm⁻¹）', de: '軌道分裂 Δe（eV）', U: 'オンサイト反発 U（eV）',
    chiT: 'χT / cm³ K mol⁻¹', chi: 'χ / 10⁻³ cm³ mol⁻¹', inv: '1/χ / mol cm⁻³', mu: 'μ_eff / μ_B', gamma: '高スピン分率 γ', xT: 'T / K',
    lCurve: '現在のパラメータ', lCurie: 'キュリーの法則（θ = 0）', lHeat: '昇温', lCool: '降温', lUn: '不安定解', lPair: 'スピン対（現在の J）', lFree: '相互作用なし（J = 0）', lTrip: '三重項のみ（S = 1）', lBand: 'T < |θ|：法則は信頼できない',
    sIons: '実測磁気モーメント（灰色の太線または点）と計算値：青はスピンのみ、赤は軌道を加えた √(4S(S+1)+L(L+1))', sGibbs: '{T} K での G(γ)（kJ mol⁻¹）。塗りつぶした点が現在の状態', sSing: '一重項 S = 0', sTrip: '三重項 S = 1', sPop: '{p}%', sConv: '表記', sJ: '同じエネルギー差での J / cm⁻¹',
    cSpin: '不対電子 {u} 個、S = {S}：χT = {c} cm³ K mol⁻¹、μ_eff = {m} μ_B（g = 2 のスピンのみの式では {s} μ_B）。', cCurie: 'θ = 0：χT は温度によらず、1/χ は原点を通る直線。イオン間に相互作用はない。', cNeg: 'θ = {t} K < 0：降温で χT が下がり、反強磁性的相互作用が主。', cPos: 'θ = {t} K > 0：降温で χT が上がり、強磁性的相互作用が主。', cBad: 'T = {T} K は |θ| 以下で、キュリー・ワイスの法則は使えない。',
    oIn: '{i}：実測 {o} μ_B、スピンのみの値と等しいか近い。', oWide: '{i}：実測 {o} μ_B。下限はスピンのみの値 {s} と合い、上限はそれより大きい。差は配位環境で変わる軌道の寄与による。', oHigh: '{i}：実測 {o} μ_B はスピンのみの値 {s} より大きい。軌道角運動量が完全には消滅していない。',
    cHalf: 'T½ = ΔH/ΔS = {t} K：高スピンと低スピンが半分ずつ。', cGrad: 'Γ = {G} は臨界値 2RT½ = {c} kJ mol⁻¹ より小さい：連続的な転移で、履歴はない。', cLoop: 'Γ = {G} は臨界値 2RT½ = {c} kJ mol⁻¹ より大きい：昇温では {a} K で高スピンへ、降温では {b} K で戻る。履歴幅 {w} K。', cTrap: 'Γ = {G} は臨界値 2RT½ = {c} kJ mol⁻¹ より大きい：昇温では {a} K で高スピンへ跳ぶ。降温では高スピンが準安定のまま残り、モデルでは戻らない。', cNow: '{T} K（{d}）：高スピン {p}%、χT = {x} cm³ K mol⁻¹。', cEnt: 'スピン縮重度の寄与は R ln 5 = 13.4 J mol⁻¹ K⁻¹ で、ΔS の {f}% にすぎない。残りは主に振動による。',
    cJ: 'J = J_F − Δe²/U = {f} − {a} = {J} cm⁻¹。', cAF: 'J < 0、反強磁性：基底状態は一重項で、降温すると χT は 0 に近づく。χ は {t} K で最大。', cF: 'J > 0、強磁性：基底状態は三重項で、降温すると χT は S = 1 の値 {x} に近づく。', c0: 'J = 0：二つのスピンは独立で、χT は常に {x}。キュリーの法則そのもの。', cPop: '{T} K で三重項は {p}%、二量体 1 mol あたり χT = {x} cm³ K mol⁻¹。', cMaxOut: 'J < 0、反強磁性：基底状態は一重項で、降温すると χT は 0 に近づく。χ の最大は {t} K で、図の範囲外。',
    aria: '磁性の温度依存性：{y}、{T} K での値 {v}',
  },
  fi: {
    ion: 'Ioni', custom: 'oma', u: 'Parittomat elektronit', g: 'g-tekijä', theta: 'Weissin lämpötila θ (K)', T: 'Lämpötila T (K)', y: 'Pystyakseli', dH: 'ΔH (kJ mol⁻¹)', dS: 'ΔS (J mol⁻¹ K⁻¹)', G: 'Kooperatiivisuus Γ (kJ mol⁻¹)', dir: 'Suunta', heat: 'lämmitys', cool: 'jäähdytys', JF: 'Ferromagneettinen termi J_F (cm⁻¹)', de: 'Orbitaalien jakauma Δe (eV)', U: 'Paikallinen hylkiminen U (eV)',
    chiT: 'χT / cm³ K mol⁻¹', chi: 'χ / 10⁻³ cm³ mol⁻¹', inv: '1/χ / mol cm⁻³', mu: 'μ_eff / μ_B', gamma: 'Korkeaspinosuus γ', xT: 'T / K',
    lCurve: 'nykyiset parametrit', lCurie: 'Curien laki (θ = 0)', lHeat: 'lämmitys', lCool: 'jäähdytys', lUn: 'epästabiili ratkaisu', lPair: 'spinpari (nykyinen J)', lFree: 'ei kytkentää (J = 0)', lTrip: 'vain tripletti (S = 1)', lBand: 'T < |θ|: laki ei ole luotettava',
    sIons: 'Mitatut momentit (harmaat palkit tai pisteet) ja lasketut arvot: sininen vain spin, punainen myös rataosuus √(4S(S+1)+L(L+1))', sGibbs: 'G(γ) lämpötilassa {T} K, kJ mol⁻¹; täytetty piste on nykyinen tila', sSing: 'singletti S = 0', sTrip: 'tripletti S = 1', sPop: '{p} % pareista', sConv: 'Merkintätapa', sJ: 'J samalla energiaerolla / cm⁻¹',
    cSpin: '{u} paritonta elektronia, S = {S}: χT = {c} cm³ K mol⁻¹, μ_eff = {m} μ_B (pelkän spinin kaava arvolla g = 2 antaa {s} μ_B).', cCurie: 'θ = 0: χT ei riipu lämpötilasta ja 1/χ on origon kautta kulkeva suora; ionit eivät vuorovaikuta.', cNeg: 'θ = {t} K < 0: χT laskee jäähdytettäessä; antiferromagneettiset vuorovaikutukset hallitsevat.', cPos: 'θ = {t} K > 0: χT nousee jäähdytettäessä; ferromagneettiset vuorovaikutukset hallitsevat.', cBad: 'T = {T} K ei ole suurempi kuin |θ|: Curien–Weissin lakia ei voi käyttää.',
    oIn: '{i}: mitattu {o} μ_B, sama tai lähes sama kuin pelkän spinin arvo.', oWide: '{i}: mitattu {o} μ_B; alaraja vastaa pelkän spinin arvoa {s}, yläraja on suurempi ympäristöstä riippuvan rataosuuden vuoksi.', oHigh: '{i}: mitattu {o} μ_B on suurempi kuin pelkän spinin {s}: rataliikemäärämomentti ei ole täysin sammunut.',
    cHalf: 'T½ = ΔH/ΔS = {t} K: puolet korkeaspinisiä, puolet matalaspinisiä.', cGrad: 'Γ = {G} on alle kriittisen arvon 2RT½ = {c} kJ mol⁻¹: jatkuva siirtymä ilman hystereesiä.', cLoop: 'Γ = {G} on yli kriittisen arvon 2RT½ = {c} kJ mol⁻¹: lämmitettäessä hyppy korkeaspintilaan {a} K:ssa, jäähdytettäessä takaisin {b} K:ssa; silmukan leveys {w} K.', cTrap: 'Γ = {G} on yli kriittisen arvon 2RT½ = {c} kJ mol⁻¹: lämmitettäessä hyppy korkeaspintilaan {a} K:ssa; jäähdytettäessä korkeaspintila pysyy metastabiilina eikä malli hyppää takaisin.', cNow: '{T} K ({d}): {p} % korkeaspinisiä, χT = {x} cm³ K mol⁻¹.', cEnt: 'Spindegeneraatio antaa vain R ln 5 = 13,4 J mol⁻¹ K⁻¹, {f} % ΔS:stä; loppu on pääosin värähtelyistä.',
    cJ: 'J = J_F − Δe²/U = {f} − {a} = {J} cm⁻¹.', cAF: 'J < 0, antiferromagneettinen: perustila on singletti, χT lähestyy nollaa jäähdytettäessä; χ on suurin {t} K:ssa.', cF: 'J > 0, ferromagneettinen: perustila on tripletti, χT nousee jäähdytettäessä kohti S = 1 -arvoa {x}.', c0: 'J = 0: spinit eivät vaikuta toisiinsa, χT on aina {x}; tämä on Curien laki.', cPop: '{T} K:ssa {p} % pareista on triplettejä; χT = {x} cm³ K moolia dimeeriä kohti.', cMaxOut: 'J < 0, antiferromagneettinen: perustila on singletti, χT lähestyy nollaa jäähdytettäessä; χ:n maksimi on {t} K:ssa, kuvan ulkopuolella.',
    aria: 'Magnetismi lämpötilan funktiona: {y}, arvo {T} K:ssa: {v}',
  },
});

type Y = 'chiT' | 'chi' | 'inv' | 'mu' | 'gamma';
interface State { ion: string; u: number; g: number; theta: number; T: number; y: Y; dH: number; dS: number; G: number; dir: 'heat' | 'cool'; JF: number; de: number; U: number }
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const fx = (x: number, k: number) => (Math.abs(x) < 0.5 * 10 ** -k ? 0 : x).toFixed(k).replace('-', '−');
const nice = (x: number) => {
  const p = 10 ** Math.floor(Math.log10(x));
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((k) => k >= x - 1e-9)!;
};
const TMAX = 400;

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as MagnetismData;
  const problems = checkMagnetismData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const base = item.defaults ?? {};
  const cv = document.createElement('canvas');
  cv.className = 'lowleg';
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  const YS: Y[] = data.mode === 'crossover' ? ['gamma', 'chiT', 'mu'] : ['chiT', 'chi', 'inv', 'mu'];
  let v: State = { ion: '', u: 1, g: 2, theta: 0, T: 300, y: YS[0], dH: 15, dS: 65, G: 0, dir: 'heat', JF: 0, de: 0.2, U: 5 };

  const constrain = (p: ParamValues): ParamValues => {
    const val = (k: keyof typeof RANGES, d: number) => Math.min(RANGES[k][1], Math.max(RANGES[k][0], num(p[k] ?? base[k], d)));
    const s: State = {
      ion: 'custom', u: Math.min(7, Math.max(1, Math.round(num(p.u ?? base.u, 1)))), g: val('g', 2), theta: Math.round(val('theta', 0)), T: Math.round(val('T', 300)),
      y: YS.includes(p.y as Y) ? (p.y as Y) : YS.includes(base.y as Y) ? (base.y as Y) : YS[0],
      dH: val('dH', 15), dS: val('dS', 65), G: val('G', 0), dir: p.dir === 'cool' ? 'cool' : 'heat', JF: val('JF', 0), de: val('de', 0.2), U: val('U', 5),
    };
    const ion = data.mode === 'ion' ? data.ions.find((i) => i.id === p.ion) : undefined;
    // a newly chosen ion sets the number of unpaired electrons; changing that number afterwards makes it "custom"
    if (ion && (p.ion !== v.ion || s.u === ion.u)) {
      s.u = ion.u;
      s.ion = ion.id;
    }
    return { ...s };
  };
  const params = (): ParamSpec[] => {
    const range = (id: keyof typeof RANGES): ParamSpec => ({ id, label: T(id), type: RANGES[id][2] === 1 ? 'int' : 'range', min: RANGES[id][0], max: RANGES[id][1], step: RANGES[id][2] });
    const y: ParamSpec = { id: 'y', label: T('y'), type: 'select', options: YS.map((k) => ({ value: k, label: T(k) })) };
    if (data.mode === 'ion')
      return [
        { id: 'ion', label: T('ion'), type: 'select', options: [{ value: 'custom', label: T('custom') }, ...data.ions.map((i) => ({ value: i.id, label: i.label }))] },
        { id: 'u', label: T('u'), type: 'int', min: 1, max: 7, step: 1 },
        range('g'), range('theta'), range('T'), y,
      ];
    if (data.mode === 'crossover') return [range('dH'), range('dS'), range('G'), { id: 'dir', label: T('dir'), type: 'select', options: [{ value: 'heat', label: T('heat') }, { value: 'cool', label: T('cool') }] }, range('T'), y];
    return [range('JF'), range('de'), range('U'), range('g'), range('T'), y];
  };

  /* ---------- model ---------- */
  const xo = (): Crossover => ({ dH: v.dH, dS: v.dS, G: v.G });
  const J = () => exchangeJ(v.JF, v.de, v.U);
  const HS = 2; // d⁶ high spin
  const conv = (chiT: number, t: number): number => (v.y === 'chiT' ? chiT : v.y === 'chi' ? (1000 * chiT) / t : v.y === 'inv' ? t / chiT : v.y === 'mu' ? muEff(chiT) : NaN);
  const fromGamma = (x: number) => (v.y === 'gamma' ? x : conv(x * curieChiT(HS, 2), 1));
  /** χT at temperature t for the current parameters */
  const chiTAt = (t: number): number => {
    if (data.mode === 'ion') return t > v.theta ? curieWeiss(v.u / 2, v.g, v.theta, t) : NaN;
    if (data.mode === 'pair') return bleaneyBowers(J().J, v.g, t);
    return highSpin(xo(), t, v.dir === 'heat') * curieChiT(HS, 2);
  };
  const value = (t: number) => (data.mode === 'crossover' ? fromGamma(highSpin(xo(), t, v.dir === 'heat')) : conv(chiTAt(t), t));

  interface Curve { f: (t: number) => number; color: string; w: number; dash?: number[]; label: string }
  const curves = (): Curve[] => {
    if (data.mode === 'ion')
      return [
        { f: (t) => conv(curieChiT(v.u / 2, v.g), t), color: FAINT, w: 1.8, dash: [6, 4], label: T('lCurie') },
        { f: value, color: ACCENT, w: 2.6, label: T('lCurve') },
      ];
    if (data.mode === 'pair')
      return [
        { f: (t) => conv(curieChiT(1, v.g), t), color: RED, w: 1.4, dash: [2, 3], label: T('lTrip') },
        { f: (t) => conv(bleaneyBowers(0, v.g, t), t), color: FAINT, w: 1.8, dash: [6, 4], label: T('lFree') },
        { f: value, color: ACCENT, w: 2.6, label: T('lPair') },
      ];
    return [];
  };
  const yMax = (): number => {
    if (v.y === 'gamma') return 1;
    const top = (x: number) => nice(x * 1.12);
    if (data.mode === 'crossover') return top(conv(curieChiT(HS, 2), 1));
    if (data.mode === 'pair') {
      if (v.y === 'chi') {
        const m = chiMaximum(J().J, v.g);
        return top(m ? Math.max(1.6 * conv(bleaneyBowers(J().J, v.g, Math.max(5, m)), Math.max(5, m)), 1) : conv(curieChiT(1, v.g), 40));
      }
      return top(v.y === 'inv' ? conv(bleaneyBowers(0, v.g, TMAX), TMAX) * 1.3 : conv(curieChiT(1, v.g), 1));
    }
    if (v.y === 'chi') return top(conv(curieChiT(v.u / 2, v.g), 30));
    if (v.y === 'inv') return top(conv(curieChiT(v.u / 2, v.g), TMAX) * (v.theta < 0 ? 1 - v.theta / TMAX : 1));
    return top(conv(curieChiT(v.u / 2, v.g), 1) * (v.y === 'mu' ? 1.25 : 1.6));
  };

  /* ---------- main plot ---------- */
  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(300, host.clientWidth || 640);
    const H = Math.max(300, host.clientHeight || 480);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    // keep clear of the title and the legend, wherever the page has put them
    const box = (id: string) => host.parentElement?.querySelector<HTMLElement>(id);
    const t = box('#ovTitle');
    const l = box('#ovLegend');
    const lLow = !!l && l.offsetTop > H / 2;
    let y0 = (t ? t.offsetTop + t.offsetHeight : 40) + 36;
    if (l && !lLow) y0 = Math.max(y0, l.offsetTop + l.offsetHeight + 30);
    const y1 = (lLow ? l!.offsetTop : H - 14) - 44;
    const x0 = 62;
    const x1 = W - 26;
    const Ym = yMax();
    const X = (a: number) => x0 + (a / TMAX) * (x1 - x0);
    const Yp = (a: number) => y1 - (a / Ym) * (y1 - y0);
    ctx.font = `12px ${FONT}`;
    ctx.strokeStyle = '#dde3e9';
    ctx.lineWidth = 1;
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'right';
    const lead = Math.round(Ym / 10 ** Math.floor(Math.log10(Ym) + 1e-9) * 10) / 10;
    const nT = lead === 1.5 || lead === 3 || lead === 6 ? 3 : lead === 1 || lead === 5 ? 5 : 4;
    for (let i = 0; i <= nT; i++) {
      const a = (Ym * i) / nT;
      ctx.beginPath();
      ctx.moveTo(x0, Yp(a));
      ctx.lineTo(x1, Yp(a));
      ctx.stroke();
      ctx.fillText(String(Math.round(a * 1000) / 1000), x0 - 8, Yp(a));
    }
    ctx.textAlign = 'center';
    for (let a = 0; a <= TMAX; a += W < 480 ? 100 : 50) {
      ctx.beginPath();
      ctx.moveTo(X(a), y1);
      ctx.lineTo(X(a), y1 + 5);
      ctx.strokeStyle = MUTED;
      ctx.stroke();
      ctx.fillText(String(a), X(a), y1 + 16);
    }
    ctx.fillText(T('xT'), (x0 + x1) / 2, y1 + 34);
    ctx.textAlign = 'left';
    ctx.fillText(T(v.y), 10, y0 - 18);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0 - 6, x1 - x0, y1 - y0 + 7);
    ctx.clip();
    if (data.mode === 'ion' && v.theta) {
      ctx.fillStyle = 'rgba(176,53,42,.08)';
      ctx.fillRect(x0, y0, X(Math.abs(v.theta)) - x0, y1 - y0);
    }
    const line = (pts: [number, number][], color: string, w: number, dash: number[] = []) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.beginPath();
      let open = false;
      for (const [a, b] of pts) {
        if (!Number.isFinite(b)) {
          open = false;
          continue;
        }
        const y = Math.max(y0 - 3000, Yp(b));
        if (open) ctx.lineTo(X(a), y);
        else ctx.moveTo(X(a), y);
        open = true;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const grid = Array.from({ length: 800 }, (_, i) => 1 + (i * (TMAX - 1)) / 799);
    if (data.mode === 'crossover') {
      const c = xo();
      const h = hysteresis(c);
      const loop = h.up - h.down > 0.02;
      const branch = (heating: boolean): [number, number][] => {
        const j = heating ? h.up : h.down;
        const ts = loop ? [...grid.filter((a) => a < j - 1e-6), j - 1e-5, j + 1e-5, ...grid.filter((a) => a > j + 1e-6)].filter((a) => a > 0.9) : grid;
        return ts.map((a) => [a, fromGamma(highSpin(c, a, heating))]);
      };
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(X(tHalf(c)), y0);
      ctx.lineTo(X(tHalf(c)), y1);
      ctx.stroke();
      ctx.setLineDash([]);
      if (loop) {
        const mid = Array.from({ length: 200 }, (_, i) => Math.max(1, h.down) + ((h.up - Math.max(1, h.down)) * (i + 0.5)) / 200);
        line(mid.map((a) => { const r = roots(c, a); return [a, r.length === 3 ? fromGamma(r[1]) : NaN]; }), FAINT, 1.4, [5, 4]);
        line(branch(false), '#2f6fde', 2.6);
        line(branch(true), RED, 2.6);
      } else line(branch(true), RED, 2.6);
    } else for (const c of curves()) line(grid.map((a) => [a, c.f(a)]), c.color, c.w, c.dash);
    const m = data.mode === 'pair' && v.y === 'chi' ? chiMaximum(J().J, v.g) : null;
    if (m && m < TMAX && m > 2) {
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(X(m), Yp(value(m)));
      ctx.lineTo(X(m), y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(`T(χ max) = ${fx(m, 0)} K`, Math.min(X(m) + 6, x1 - 120), y1 - 12);
    }
    ctx.restore();
    if (data.mode === 'crossover' && tHalf(xo()) <= TMAX) {
      // above the frame, right of the axis title
      const text = `T½ = ${fx(tHalf(xo()), 0)} K`;
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(text, Math.min(Math.max(X(tHalf(xo())) - 20, 150), x1 - ctx.measureText(text).width), y0 - 18);
    }
    // current temperature
    const b = value(v.T);
    if (Number.isFinite(b)) {
      const inside = b <= Ym;
      const [px, py] = [X(v.T), Yp(Math.min(b, Ym))];
      ctx.fillStyle = INK;
      if (inside) {
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      const text = `${v.T} K：${valueText(b)}${inside ? '' : ' ↑'}`;
      ctx.font = `600 12.5px ${FONT}`;
      const w = ctx.measureText(text).width;
      const tx = Math.min(x1 - w - 6, Math.max(x0 + 6, px - w / 2));
      const ty = py - 20 < y0 + 2 ? py + 20 : py - 20;
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      ctx.fillRect(tx - 5, ty - 10, w + 10, 20);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(text, tx, ty);
    }
  };
  const valueText = (b: number) => (v.y === 'gamma' ? fx(b, 3) : v.y === 'inv' ? fx(b, b < 10 ? 2 : 0) : fx(b, 2));
  const ro = new ResizeObserver(draw);
  ro.observe(host);

  /* ---------- side panel ---------- */
  const txt = (x: number, y: number, s: string, a = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="kn-ax"${extra}>${esc(s)}</text>`;
  const svg = (W: number, H: number, label: string, body: string) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" style="cursor:default">${body}</svg>`;
  const sideHtml = () => {
    if (data.mode === 'ion') {
      const W = 340;
      const X = (m: number) => 44 + ((m - 1) / 6) * (W - 60);
      const rows = data.ions.map((i, k) => {
        const y = 16 + k * 24;
        const [a, b] = i.obs;
        const on = i.id === v.ion;
        return `${on ? `<rect x="0" y="${y - 11}" width="${W}" height="22" fill="#e0ecf1" rx="4"/>` : ''}${txt(4, y + 4, i.label, 'start', on ? ' font-weight="700"' : '')}${a === b ? '' : `<rect x="${X(a)}" y="${y - 4}" width="${X(b) - X(a)}" height="8" fill="#8d97a2"/>`}
          <line x1="${X(spinOnly(i.u))}" x2="${X(spinOnly(i.u))}" y1="${y - 9}" y2="${y + 9}" stroke="${ACCENT}" stroke-width="2.4"/><line x1="${X(spinOrbit(i.u / 2, i.L))}" x2="${X(spinOrbit(i.u / 2, i.L))}" y1="${y - 7}" y2="${y + 7}" stroke="${RED}" stroke-width="1.6" stroke-dasharray="3 2"/>${a === b ? `<circle cx="${X(a)}" cy="${y}" r="4.5" fill="#8d97a2" stroke="#fff"/>` : ''}`;
      });
      const yb = 16 + data.ions.length * 24;
      const ax = [1, 2, 3, 4, 5, 6, 7].map((m) => `<line x1="${X(m)}" x2="${X(m)}" y1="${yb - 8}" y2="${yb - 4}" class="ax"/>${txt(X(m), yb + 6, String(m), 'middle')}`).join('');
      side.innerHTML = `${svg(W, yb + 24, T('sIons'), `${rows.join('')}<line x1="${X(1)}" x2="${X(7)}" y1="${yb - 8}" y2="${yb - 8}" class="ax"/>${ax}${txt(X(4), yb + 20, 'μ / μ_B', 'middle')}`)}<p class="kfig">${esc(T('sIons'))}</p>`;
    } else if (data.mode === 'crossover') {
      const c = xo();
      const [W, H] = [340, 190];
      const xs = Array.from({ length: 201 }, (_, i) => i / 200);
      const g = xs.map((x) => gibbs(c, v.T, x));
      const [lo, hi] = [Math.min(...g), Math.max(...g)];
      const pad = Math.max(0.1, (hi - lo) * 0.12);
      const X = (x: number) => 44 + x * (W - 60);
      const Yq = (e: number) => 12 + ((hi + pad - e) / (hi - lo + 2 * pad)) * (H - 50);
      const rs = roots(c, v.T);
      const now = highSpin(c, v.T, v.dir === 'heat');
      const label = T('sGibbs', { T: v.T });
      side.innerHTML = `${svg(W, H, label, `<line x1="44" x2="44" y1="8" y2="${H - 38}" class="ax"/><line x1="44" x2="${W - 16}" y1="${H - 38}" y2="${H - 38}" class="ax"/>
        ${[0, 0.25, 0.5, 0.75, 1].map((x) => txt(X(x), H - 24, String(x), 'middle')).join('')}${txt(X(0.5), H - 8, T('gamma'), 'middle')}
        ${[lo, (lo + hi) / 2, hi].map((e) => txt(39, Yq(e) + 3, fx(e, 1), 'end')).join('')}
        <path class="curve" d="${xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Yq(g[i]).toFixed(1)}`).join('')}"/>
        ${rs.map((x) => `<circle cx="${X(x)}" cy="${Yq(gibbs(c, v.T, x))}" r="4.5" fill="${x === now ? RED : '#fff'}" stroke="${RED}" stroke-width="1.5"/>`).join('')}`)}<p class="kfig">${esc(label)}</p>`;
    } else {
      const j = J().J;
      const [W, H] = [340, 128];
      const share = tripletShare(j, v.T);
      // triplet and singlet in the right order; the gap is drawn on a square-root scale and labelled with its value
      const gap = Math.sign(j) * Math.min(1, Math.sqrt(Math.abs(j) / 650)) * 62;
      const yT = 60 + gap / 2;
      const yS = 60 - gap / 2;
      const spread = Math.abs(gap) < 26 ? (26 - Math.abs(gap)) / 2 : 0;
      const up = j > 0 ? -1 : 1; // singlet label up for J > 0
      const tS = yS + up * spread + 4;
      const tT = yT - up * spread + 4;
      const lev = (y: number, n: number, p: number, color: string) => Array.from({ length: n }, (_, i) => `<line x1="${112 + i * 22}" x2="${130 + i * 22}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="3"/>`).join('') + `<rect x="${186}" y="${y - 5}" width="${(p * 60).toFixed(1)}" height="10" fill="${color}" opacity=".35"/>`;
      const label = `${T('sSing')} / ${T('sTrip')}`;
      const conv3 = [['H = −J S₁·S₂', j], ['H = −2J S₁·S₂', j / 2], ['H = J S₁·S₂', -j]] as const;
      side.innerHTML = `${svg(W, H, label, `${lev(yS, 1, 1 - share, ACCENT)}${lev(yT, 3, share, RED)}${txt(104, tS, T('sSing'), 'end')}${txt(104, tT, T('sTrip'), 'end')}
        ${txt(252, tS, T('sPop', { p: fx(100 * (1 - share), 1) }))}${txt(252, tT, T('sPop', { p: fx(100 * share, 1) }))}${txt(8, 122, `E(S) − E(T) = J = ${fx(j, 0)} cm⁻¹`)}`)}
        <table class="ktab"><thead><tr><th>${esc(T('sConv'))}</th><th>${esc(T('sJ'))}</th></tr></thead><tbody>${conv3.map(([h, x], i) => `<tr${i ? '' : ' class="cur"'}><td>${h}</td><td>${fx(x, 0)}</td></tr>`).join('')}</tbody></table>`;
    }
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as unknown as State;
    draw();
    sideHtml();
    cv.setAttribute('aria-label', T('aria', { y: T(v.y), T: v.T, v: valueText(value(v.T)) }));
  };
  const conclusion = (): string => {
    const out: string[] = [];
    if (data.mode === 'ion') {
      const ion = data.ions.find((i) => i.id === v.ion);
      const bad = v.theta !== 0 && v.T <= Math.abs(v.theta);
      const c = bad ? curieChiT(v.u / 2, v.g) : chiTAt(v.T);
      if (bad) out.push(T('cBad', { T: v.T }));
      else out.push(T('cSpin', { u: v.u, S: v.u % 2 ? `${v.u}/2` : v.u / 2, c: fx(c, 3), m: fx(muEff(c), 2), s: fx(spinOnly(v.u), 2) }));
      out.push(v.theta === 0 ? T('cCurie') : T(v.theta < 0 ? 'cNeg' : 'cPos', { t: fx(v.theta, 0) }));
      if (ion) {
        const o = ion.obs[0] === ion.obs[1] ? `≈ ${ion.obs[0]}` : `${ion.obs[0]}–${ion.obs[1]}`;
        out.push(T(ion.obs[0] > spinOnly(ion.u) + 0.15 ? 'oHigh' : ion.obs[1] > spinOnly(ion.u) + 0.4 ? 'oWide' : 'oIn', { i: ion.label, o, s: fx(spinOnly(ion.u), 2) }));
      }
    } else if (data.mode === 'crossover') {
      const c = xo();
      const h = hysteresis(c);
      const x = highSpin(c, v.T, v.dir === 'heat');
      const crit = fx(criticalG(c), 2);
      out.push(T('cHalf', { t: fx(tHalf(c), 0) }));
      if (h.up - h.down < 0.02) out.push(T('cGrad', { G: fx(v.G, 2), c: crit }));
      else if (h.down === 0) out.push(T('cTrap', { G: fx(v.G, 2), c: crit, a: fx(h.up, 0) }));
      else out.push(T('cLoop', { G: fx(v.G, 2), c: crit, a: fx(h.up, 1), b: fx(h.down, 1), w: fx(h.up - h.down, 1) }));
      out.push(T('cNow', { T: v.T, d: T(v.dir), p: fx(100 * x, 1), x: fx(x * curieChiT(HS, 2), 2) }));
      out.push(T('cEnt', { f: fx((100 * 13.38) / v.dS, 0) }));
    } else {
      const e = J();
      const x1 = fx(curieChiT(1, v.g), 2);
      out.push(T('cJ', { f: fx(e.JF, 0), a: fx(-e.JAF, 0), J: fx(e.J, 0) }));
      if (Math.abs(e.J) < 0.5) out.push(T('c0', { x: fx(bleaneyBowers(0, v.g, 100), 3) }));
      else if (e.J > 0) out.push(T('cF', { x: x1 }));
      else {
        const m = chiMaximum(e.J, v.g)!;
        out.push(T(m > TMAX ? 'cMaxOut' : 'cAF', { t: fx(m, 0) }));
      }
      out.push(T('cPop', { T: v.T, p: fx(100 * tripletShare(e.J, v.T), 1), x: fx(bleaneyBowers(e.J, v.g, v.T), 3) }));
    }
    return out.join(' ');
  };
  const key = (color: string, text: string, dash = false) => `<div><span class="ln${dash ? ' dash' : ''}" style="border-top-color:${color}"></span>${esc(text)}</div>`;
  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () =>
      data.mode === 'ion'
        ? key(ACCENT, T('lCurve')) + key(FAINT, T('lCurie'), true) + `<div><span class="sw" style="background:rgba(176,53,42,.2);border-radius:2px"></span>${esc(T('lBand'))}</div>`
        : data.mode === 'pair'
          ? key(ACCENT, T('lPair')) + key(FAINT, T('lFree'), true) + key(RED, T('lTrip'), true)
          : key(RED, T('lHeat')) + key('#2f6fde', T('lCool')) + key(FAINT, T('lUn'), true),
    canvas: () => cv,
    debug: () => {
      const chiT = chiTAt(v.T);
      // null: below the Weiss temperature the Curie–Weiss law gives no value
      const known = Number.isFinite(chiT);
      const o: Record<string, unknown> = { ...v, chiT: known ? chiT : null, mu: known ? muEff(chiT) : null, value: known ? value(v.T) : null };
      if (data.mode === 'crossover') Object.assign(o, { gamma: highSpin(xo(), v.T, v.dir === 'heat'), tHalf: tHalf(xo()), loop: hysteresis(xo()) });
      if (data.mode === 'pair') Object.assign(o, { J: J().J, triplet: tripletShare(J().J, v.T), tMax: chiMaximum(J().J, v.g) });
      return o;
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
