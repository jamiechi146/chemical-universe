// Visualization type "band-structure" (2D canvas): the tight-binding chain.
//   chain    levels of the finite chain | band e(k) with the same levels as points | density of states; below, the
//            orbital of the chosen wavevector on the atoms
//   peierls  band | density of states | energy against the dimerization d; below, the orbital on the distorted chain
// Energies in units of |β| relative to α (src/knowledge/band.ts).
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { amplitudes, bestDistortion, checkBandData, distortion, dos, electronic, energy, fermi, gap, levels, occupation, upperEdge, type BandData, type Chain } from '../band.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, LINE, MUTED, num, plotCanvas, RED, richFill } from './plot2d.ts';

const PH_A = '#2f6fde';
const PH_B = '#e0812a';
const GREEN = '#1d7a3e';

const T = dict({
  zh: {
    N: '原子数 N', D: '两种原子的能级差 Δ', f: '每个原子的电子数', x: '波矢 k（单位 π/a）', d: '二聚程度 δ', kappa: '骨架刚度 κ', fold: '折叠到缩小的布里渊区', relax: '移到最低点',
    lev: 'N = {n} 的能级', band: '能带 E(k)', dos: '态密度', tot: '畸变的能量', e: '(E − α) / |β|', k: '波矢 k', n: 'n(E)', dd: 'δ', el: '电子', ela: '骨架', sum: '合计', ef: 'E_{F}', gap: '能隙 {g}|β|', min: '最低点',
    orb: 'k = {x} π/a 的晶体轨道，E = α {e}|β|', node: '虚线：节面', filled: '已填充', empty: '未填充', now: '当前状态 k', pA: 'ψ > 0', pB: 'ψ < 0', short: '短键', long: '长键',
    cN: '{n} 个原子的链有 {n} 个能级，分布在 {lo} 到 {hi}|β| 之间；无限链的能带是 {blo} 到 {bhi}|β|。能级就是从 E(k) 曲线上等间隔取出的点。', cOcc: '{q} 个电子填到第 {h} 个能级，最高占有与最低空能级相差 {g}|β|。', cFull: '{q} 个电子填满了全部能级。', cNone: '没有电子。',
    cMetal: '无限链：填到 k = {x} π/a，能带部分填充，E_F 处还有空态，是金属。', cGap: '无限链：下面的带填满，上面的带全空，中间有 {g}|β| 的能隙。能隙小是半导体，大是绝缘体。', cBandFull: '无限链：能带全满。只有这一条带时是绝缘体；若它与更高的空带重叠，仍是金属。', cEmpty: '无限链：能带全空，没有电子可以导电。',
    o0: 'k = 0：所有相邻原子同相，全是成键，能量最低。', o1: 'k = π/a：相邻原子全部反相，全是反键，能量最高。', oe: 'k = π/2a：每隔两个原子变号，波长是 4a。', oeA: '成键与反键各半，等于非键。', oeD: '下带的轨道只在能级较低的 Y 原子上，能量 −Δ。', oeU: '短键内同相，长键上反相，所以能量低于 α。', oeUp: '（稍大于 π/2a 时进入上带。）', om: 'k = {x} π/a：每前进一个原子，相位转 {a}°，介于成键与反键之间。', omC: 'k = {x} π/a：每前进一个晶胞（两个原子），相位转 {a}°；这个状态在{b}。', low: '下带', up: '上带',
    cD: '二聚程度 δ = {d}：短键的 |β| 变为 {t1}，长键变为 {t2}，能隙 4δ|β| = {g}|β|。', cDn: '链没有畸变（δ = 0），上下两带在 k = π/2a 处相接，没有能隙。', cHalf: '半满时，下带填满，只有被压低的状态有电子。', cAway: '每个原子 {f} 个电子，E_F 不在能隙里，体系仍是金属，电子得到的稳定较小。',
    cE: '每个原子的能量：电子 {el}，骨架 +{ela}，合计 {t}|β|。', cBest: '在当前的 κ 和电子数下，最低点在 δ = {b}，链会自发畸变。', cStay: '在当前的 κ 和电子数下，δ = 0 能量最低，链保持均匀。',
    aria: '一维链的能带图：能带从 {lo} 到 {hi}，能隙 {g}，费米能级 {ef}，单位 |β|', th: '量', val: '值（|β|）', tW: '能带范围', tG: '能隙', tF: '费米能级 E_F', tk: '当前 k 的能量', tE: '电子能量 / 原子', tB: '最佳 δ',
  },
  en: {
    N: 'Number of atoms N', D: 'Site energy difference Δ', f: 'Electrons per atom', x: 'Wavevector k (units π/a)', d: 'Dimerization δ', kappa: 'Stiffness of the frame κ', fold: 'Fold into the reduced zone', relax: 'Go to the minimum',
    lev: 'Levels, N = {n}', band: 'Band E(k)', dos: 'Density of states', tot: 'Energy of distortion', e: '(E − α) / |β|', k: 'wavevector k', n: 'n(E)', dd: 'δ', el: 'electrons', ela: 'frame', sum: 'total', ef: 'E_{F}', gap: 'gap {g}|β|', min: 'minimum',
    orb: 'Crystal orbital at k = {x} π/a, E = α {e}|β|', node: 'dashed: nodes', filled: 'filled', empty: 'empty', now: 'chosen state k', pA: 'ψ > 0', pB: 'ψ < 0', short: 'short', long: 'long',
    cN: 'A chain of {n} atoms has {n} levels between {lo} and {hi}|β|; the band of the infinite chain runs from {blo} to {bhi}|β|. The levels are evenly spaced samples of the curve E(k).', cOcc: '{q} electrons fill up to level {h}; the gap to the next empty level is {g}|β|.', cFull: '{q} electrons fill all levels.', cNone: 'There are no electrons.',
    cMetal: 'Infinite chain: filled up to k = {x} π/a; the band is partly filled with empty states at E_F, a metal.', cGap: 'Infinite chain: the lower band is full, the upper one empty, with a gap of {g}|β|. A small gap makes a semiconductor, a large one an insulator.', cBandFull: 'Infinite chain: the band is full. With this band alone it is an insulator; overlap with a higher empty band would make it a metal.', cEmpty: 'Infinite chain: the band is empty, nothing can conduct.',
    o0: 'k = 0: all neighbours in phase, fully bonding, lowest energy.', o1: 'k = π/a: all neighbours out of phase, fully antibonding, highest energy.', oe: 'k = π/2a: the sign changes every two atoms, the wavelength is 4a.', oeA: 'Bonding and antibonding cancel: nonbonding.', oeD: 'The orbital of the lower band sits only on the Y atoms, at energy −Δ.', oeU: 'In phase within the short bonds, out of phase across the long ones, so it lies below α.', oeUp: '(Just above π/2a the upper band begins.)', om: 'k = {x} π/a: the phase turns by {a}° from atom to atom, between bonding and antibonding.', omC: 'k = {x} π/a: the phase turns by {a}° from cell to cell (two atoms); this state is in the {b}.', low: 'lower band', up: 'upper band',
    cD: 'Dimerization δ = {d}: |β| becomes {t1} in the short and {t2} in the long bonds; the gap is 4δ|β| = {g}|β|.', cDn: 'No distortion (δ = 0): the two bands touch at k = π/2a, there is no gap.', cHalf: 'At half filling the lower band is full and only the lowered states hold electrons.', cAway: 'With {f} electrons per atom E_F is not in the gap; the chain stays metallic and gains less.',
    cE: 'Energy per atom: electrons {el}, frame +{ela}, total {t}|β|.', cBest: 'For this κ and electron count the minimum is at δ = {b}: the chain distorts by itself.', cStay: 'For this κ and electron count δ = 0 is lowest: the chain stays uniform.',
    aria: 'Bands of a chain: from {lo} to {hi}, gap {g}, Fermi level {ef}, in units of |β|', th: 'Quantity', val: 'Value (|β|)', tW: 'Band range', tG: 'Gap', tF: 'Fermi level E_F', tk: 'Energy at this k', tE: 'Electronic energy / atom', tB: 'Best δ',
  },
  ja: {
    N: '原子数 N', D: '二種の原子の準位差 Δ', f: '原子あたりの電子数', x: '波数 k（単位 π/a）', d: '二量化の程度 δ', kappa: '骨格の硬さ κ', fold: '縮小ゾーンに折りたたむ', relax: '最小点へ移動',
    lev: 'N = {n} の準位', band: 'バンド E(k)', dos: '状態密度', tot: 'ひずみのエネルギー', e: '(E − α) / |β|', k: '波数 k', n: 'n(E)', dd: 'δ', el: '電子', ela: '骨格', sum: '合計', ef: 'E_{F}', gap: 'ギャップ {g}|β|', min: '最小点',
    orb: 'k = {x} π/a の結晶軌道、E = α {e}|β|', node: '破線：節', filled: '占有', empty: '空', now: '選んだ状態 k', pA: 'ψ > 0', pB: 'ψ < 0', short: '短い結合', long: '長い結合',
    cN: '{n} 個の原子の鎖には {n} 個の準位があり、{lo} から {hi}|β| に分布します。無限鎖のバンドは {blo} から {bhi}|β| です。準位は E(k) 曲線から等間隔にとった点です。', cOcc: '{q} 個の電子が第 {h} 準位まで入り、次の空準位との差は {g}|β| です。', cFull: '{q} 個の電子がすべての準位を満たします。', cNone: '電子はありません。',
    cMetal: '無限鎖：k = {x} π/a まで占有され、バンドは部分的に満ち、E_F に空の状態があるので金属です。', cGap: '無限鎖：下のバンドは満ち、上のバンドは空で、ギャップは {g}|β| です。小さければ半導体、大きければ絶縁体です。', cBandFull: '無限鎖：バンドは満ちています。このバンドだけなら絶縁体ですが、上の空バンドと重なれば金属です。', cEmpty: '無限鎖：バンドは空で、伝導する電子がありません。',
    o0: 'k = 0：隣どうしがすべて同位相で、完全に結合性、エネルギーは最低です。', o1: 'k = π/a：隣どうしがすべて逆位相で、完全に反結合性、エネルギーは最高です。', oe: 'k = π/2a：原子二つごとに符号が変わり、波長は 4a です。', oeA: '結合性と反結合性が半分ずつで、非結合性です。', oeD: '下のバンドの軌道は準位の低い Y 原子だけにあり、エネルギーは −Δ です。', oeU: '短い結合の中は同位相、長い結合では逆位相なので、α より低くなります。', oeUp: '（π/2a をわずかに超えると上のバンドに移ります。）', om: 'k = {x} π/a：原子ごとに位相が {a}° 回り、結合性と反結合性の中間です。', omC: 'k = {x} π/a：単位胞（原子二つ）ごとに位相が {a}° 回ります。この状態は{b}にあります。', low: '下のバンド', up: '上のバンド',
    cD: '二量化 δ = {d}：短い結合の |β| は {t1}、長い結合は {t2} になり、ギャップは 4δ|β| = {g}|β| です。', cDn: 'ひずみなし（δ = 0）：二つのバンドは k = π/2a で接し、ギャップはありません。', cHalf: '半充填では下のバンドが満ち、下がった状態だけに電子が入ります。', cAway: '原子あたり {f} 個の電子では E_F はギャップの中になく、金属のままで、安定化は小さくなります。',
    cE: '原子あたりのエネルギー：電子 {el}、骨格 +{ela}、合計 {t}|β|。', cBest: 'この κ と電子数では最小点は δ = {b} で、鎖は自発的にひずみます。', cStay: 'この κ と電子数では δ = 0 が最も低く、鎖は均一のままです。',
    aria: '一次元鎖のバンド図：{lo} から {hi}、ギャップ {g}、フェルミ準位 {ef}、単位 |β|', th: '量', val: '値（|β|）', tW: 'バンドの範囲', tG: 'ギャップ', tF: 'フェルミ準位 E_F', tk: 'この k のエネルギー', tE: '電子エネルギー / 原子', tB: '最適な δ',
  },
  fi: {
    N: 'Atomien määrä N', D: 'Atomien energiaero Δ', f: 'Elektroneja atomia kohti', x: 'Aaltovektori k (yksikkö π/a)', d: 'Dimeroituminen δ', kappa: 'Rungon jäykkyys κ', fold: 'Taita supistettuun vyöhykkeeseen', relax: 'Siirry minimiin',
    lev: 'Tasot, N = {n}', band: 'Vyö E(k)', dos: 'Tilatiheys', tot: 'Vääristymän energia', e: '(E − α) / |β|', k: 'aaltovektori k', n: 'n(E)', dd: 'δ', el: 'elektronit', ela: 'runko', sum: 'yhteensä', ef: 'E_{F}', gap: 'aukko {g}|β|', min: 'minimi',
    orb: 'Kideorbitaali, k = {x} π/a, E = α {e}|β|', node: 'katkoviiva: solmut', filled: 'täynnä', empty: 'tyhjä', now: 'valittu tila k', pA: 'ψ > 0', pB: 'ψ < 0', short: 'lyhyt', long: 'pitkä',
    cN: '{n} atomin ketjussa on {n} tasoa välillä {lo} … {hi}|β|; äärettömän ketjun vyö ulottuu {blo} … {bhi}|β|. Tasot ovat tasavälein otettuja pisteitä käyrältä E(k).', cOcc: '{q} elektronia täyttää tasot {h}. tasoon asti; ero seuraavaan tyhjään on {g}|β|.', cFull: '{q} elektronia täyttää kaikki tasot.', cNone: 'Elektroneja ei ole.',
    cMetal: 'Ääretön ketju: täynnä arvoon k = {x} π/a asti; vyö on osittain täynnä ja E_F:n kohdalla on tyhjiä tiloja, eli metalli.', cGap: 'Ääretön ketju: alempi vyö on täynnä, ylempi tyhjä, ja aukko on {g}|β|. Pieni aukko merkitsee puolijohdetta, suuri eristettä.', cBandFull: 'Ääretön ketju: vyö on täynnä. Yksinään se on eriste; jos se limittyy ylemmän tyhjän vyön kanssa, aine on metalli.', cEmpty: 'Ääretön ketju: vyö on tyhjä, mikään ei johda.',
    o0: 'k = 0: kaikki naapurit samassa vaiheessa, täysin sitova, alin energia.', o1: 'k = π/a: kaikki naapurit vastakkaisessa vaiheessa, täysin hajottava, ylin energia.', oe: 'k = π/2a: merkki vaihtuu kahden atomin välein, aallonpituus on 4a.', oeA: 'Sitova ja hajottava osuus kumoutuvat: sitomaton.', oeD: 'Alemman vyön orbitaali on vain Y-atomeilla, energia −Δ.', oeU: 'Lyhyissä sidoksissa sama vaihe, pitkissä vastakkainen, joten energia on alle α:n.', oeUp: '(Heti arvon π/2a yläpuolella alkaa ylempi vyö.)', om: 'k = {x} π/a: vaihe kiertyy {a}° atomilta toiselle, sitovan ja hajottavan välillä.', omC: 'k = {x} π/a: vaihe kiertyy {a}° kopista toiseen (kaksi atomia); tila kuuluu {b}.', low: 'alempaan vyöhön', up: 'ylempään vyöhön',
    cD: 'Dimeroituminen δ = {d}: |β| on lyhyissä sidoksissa {t1} ja pitkissä {t2}; aukko on 4δ|β| = {g}|β|.', cDn: 'Ei vääristymää (δ = 0): vyöt koskettavat kohdassa k = π/2a, aukkoa ei ole.', cHalf: 'Puolitäytöllä alempi vyö on täynnä ja vain alenneilla tiloilla on elektroneja.', cAway: 'Kun elektroneja on {f} atomia kohti, E_F ei ole aukossa; ketju pysyy metallisena ja hyöty on pienempi.',
    cE: 'Energia atomia kohti: elektronit {el}, runko +{ela}, yhteensä {t}|β|.', cBest: 'Tällä κ:lla ja elektronimäärällä minimi on kohdassa δ = {b}: ketju vääristyy itsestään.', cStay: 'Tällä κ:lla ja elektronimäärällä δ = 0 on alin: ketju pysyy tasaisena.',
    aria: 'Ketjun vyöt: {lo} … {hi}, aukko {g}, Fermi-taso {ef}, yksikkö |β|', th: 'Suure', val: 'Arvo (|β|)', tW: 'Vyön alue', tG: 'Aukko', tF: 'Fermi-taso E_F', tk: 'Energia tällä k:lla', tE: 'Elektronienergia / atomi', tB: 'Paras δ',
  },
});
const sgn = (x: number, d = 2) => (x >= 0 ? '+ ' : '− ') + Math.abs(x).toFixed(d);
const D_MAX = 0.6;

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as BandData;
  const problems = checkBandData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const peierls = data.mode === 'peierls';
  const { cv, ctx, begin } = plotCanvas(host);
  let v = { N: 8, D: 0, f: 1, x: 0, d: 0, kappa: 2, fold: false };
  const chain = (): Chain => (peierls ? { d: v.d, D: 0 } : { d: 0, D: v.D });
  const clamp = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);
  const constrain = (p: ParamValues): ParamValues => {
    const x = Math.round(clamp(p.x, 0, 1, 0) * 1000) / 1000, fold = p.fold === true;
    return peierls
      ? { d: Math.round(clamp(p.d, 0, D_MAX, 0) * 1000) / 1000, kappa: clamp(p.kappa, 1.5, 5, 2), f: Math.round(clamp(p.f, 0.6, 1.4, 1) * 100) / 100, x, fold }
      : { N: Math.round(clamp(p.N, 2, 40, 8)), D: Math.round(clamp(p.D, 0, 1.5, 0) * 100) / 100, f: Math.round(clamp(p.f, 0, 2, 1) * 100) / 100, x, fold };
  };
  const params = (): ParamSpec[] => {
    const tail: ParamSpec[] = [{ id: 'x', label: T('x'), type: 'range', min: 0, max: 1, step: 0.05 }, { id: 'fold', label: T('fold'), type: 'toggle' }];
    return peierls
      ? [{ id: 'd', label: T('d'), type: 'range', min: 0, max: D_MAX, step: 0.02 }, { id: 'kappa', label: T('kappa'), type: 'range', min: 1.5, max: 5, step: 0.1 }, { id: 'f', label: T('f'), type: 'range', min: 0.6, max: 1.4, step: 0.05 }, { id: 'relax', label: T('relax'), type: 'action' }, ...tail]
      : [{ id: 'N', label: T('N'), type: 'int', min: 2, max: 40, step: 1 }, { id: 'D', label: T('D'), type: 'range', min: 0, max: 1.5, step: 0.1 }, { id: 'f', label: T('f'), type: 'range', min: 0, max: 2, step: 0.1 }, ...tail];
  };
  const action = (id: string, p: ParamValues): ParamValues => {
    const c = constrain(p);
    return id === 'relax' ? { ...c, d: Math.min(D_MAX, bestDistortion(c.f as number, c.kappa as number)) } : c;
  };
  const finite = () => {
    const e = levels(v.N, chain()), q = Math.round(v.f * v.N), occ = occupation(v.N, q);
    return { e, q, occ, homo: Math.ceil(q / 2) - 1 };
  };

  /* ---------- drawing ---------- */
  let Y = (e: number) => e;
  let box = { y0: 0, y1: 0, lim: 2.4 };
  const frame = (x0: number, x1: number, title: string, sub: string, small: boolean) => {
    for (let t = -2; t <= 2; t++) {
      ctx.strokeStyle = t ? GRID : '#c3ccd5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, Y(t));
      ctx.lineTo(x1, Y(t));
      ctx.stroke();
    }
    ctx.strokeStyle = LINE;
    ctx.strokeRect(x0, box.y0, x1 - x0, box.y1 - box.y0);
    richFill(ctx, title, (x0 + x1) / 2, box.y0 - 13, small ? 11 : 13, { align: 'center', color: INK });
    if (sub) richFill(ctx, sub, (x0 + x1) / 2, box.y1 + 31, 12, { align: 'center', color: MUTED });
  };
  const seg = (xa: number, ya: number, xb: number, yb: number, color: string, w: number, dash: number[] = []) => {
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(xa, ya);
    ctx.lineTo(xb, yb);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const dot = (x: number, y: number, r: number, fill: string, stroke = fill, w = 1.4) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const drawLevels = (x0: number, x1: number, small: boolean) => {
    frame(x0, x1, T('lev', { n: v.N }), '', small);
    const { e, occ } = finite(), w = (x1 - x0) * 0.56, xm = (x0 + x1) / 2;
    const cur = Math.max(1, Math.min(v.N, Math.ceil(v.x * (v.N + 1) - 0.5))) - 1;
    e.forEach((y, i) => {
      seg(xm - w / 2, Y(y), xm + w / 2, Y(y), i === cur ? RED : occ[i] ? ACCENT : '#8794a1', i === cur ? 2.6 : v.N > 20 ? 1.1 : 1.8);
      if (v.N <= 16) for (let j = 0; j < occ[i]; j++) dot(xm + (occ[i] === 2 ? (j ? 6 : -6) : 0), Y(y), 2.8, INK);
    });
  };
  const drawBand = (x0: number, x1: number, small: boolean) => {
    const c = chain(), F = fermi(v.f, c), top = v.fold ? 0.5 : 1;
    const X = (x: number) => x0 + ((v.fold && x > 0.5 ? 1 - x : x) / top) * (x1 - x0);
    frame(x0, x1, T('band'), T('k'), small);
    for (const [x, l] of (v.fold ? [[0, '0'], [0.5, 'π/2a']] : [[0, '0'], [0.5, 'π/2a'], [1, 'π/a']]) as [number, string][]) richFill(ctx, l, X(x), box.y1 + 13, 12, { align: x === 0 ? 'left' : X(x) > x1 - 4 ? 'right' : 'center', color: MUTED });
    if (!v.fold) seg(X(0.5), box.y0, X(0.5), box.y1, '#c3ccd5', 1, [3, 4]);
    const run = (a: number, b: number, up: boolean, color: string, w: number) => {
      if (b - a < 1e-9) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = a + ((b - a) * i) / 80, y = Y(up && x <= 0.5 ? upperEdge(c) : energy(x, c));
        if (i) ctx.lineTo(X(x), y); else ctx.moveTo(X(x), y);
      }
      ctx.stroke();
    };
    const xf = F.xF;
    run(0, 0.5, false, '#a9b4bf', 2.2);
    run(0.5, 1, true, '#a9b4bf', 2.2);
    run(0, Math.min(0.5, xf), false, ACCENT, 4);
    run(0.5, xf, true, ACCENT, 4);
    if (F.kind === 'metal' || F.kind === 'gap') {
      seg(x0, Y(F.eF), x1, Y(F.eF), GREEN, 1.4, [6, 4]);
      richFill(ctx, T('ef'), x0 + 6, Y(F.eF) - 10, 12.5, { color: GREEN, halo: true, bold: true });
    }
    const g = gap(c);
    if (g > 0.12) {
      const xg = v.fold ? x1 - 5 : X(0.5);
      seg(xg, Y(-g / 2), xg, Y(g / 2), RED, 2);
      richFill(ctx, small ? `${g.toFixed(2)}|β|` : T('gap', { g: g.toFixed(2) }), xg + (v.fold ? -8 : 7), Y(0) + (small ? 12 : 11), small ? 11 : 12.5, { align: v.fold ? 'right' : 'left', color: RED, halo: true });
    }
    if (!peierls) { const { e, occ } = finite(); e.forEach((y, i) => dot(X((i + 1) / (v.N + 1)), Y(y), v.N > 24 ? 2.4 : 3.4, occ[i] ? ACCENT : '#ffffff', occ[i] ? ACCENT : '#7b8895')); }
    dot(X(v.x), Y(energy(v.x, c)), 6, RED, '#ffffff', 2);
  };
  const drawDos = (x0: number, x1: number, small: boolean) => {
    const c = chain(), F = fermi(v.f, c), max = 0.8, eF = F.kind === 'full' ? 9 : F.kind === 'empty' ? -9 : F.eF;
    frame(x0, x1, T('dos'), T('n'), small);
    const X = (n: number) => x0 + (Math.min(max, n) / max) * (x1 - x0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, box.y0, x1 - x0, box.y1 - box.y0);
    ctx.clip();
    const M = 1200, at = (i: number) => -box.lim + (2 * box.lim * i) / M;
    ctx.fillStyle = 'rgba(21,94,122,0.24)';
    ctx.beginPath();
    ctx.moveTo(x0, box.y1);
    for (let i = 0; i <= M && at(i) <= eF; i++) ctx.lineTo(X(dos(at(i), c)), Y(at(i)));
    ctx.lineTo(x0, Y(Math.max(-box.lim, Math.min(box.lim, eF))));
    ctx.fill();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= M; i++) { const x = X(dos(at(i), c)), y = Y(at(i)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.restore();
    if (F.kind === 'metal' || F.kind === 'gap') seg(x0, Y(F.eF), x1, Y(F.eF), GREEN, 1.4, [6, 4]);
  };
  const drawDistortion = (x0: number, x1: number, small: boolean) => {
    const lo = -0.22, hi = 0.18, { y0, y1 } = box;
    const X = (d: number) => x0 + (d / D_MAX) * (x1 - x0), E = (e: number) => y1 - ((e - lo) / (hi - lo)) * (y1 - y0);
    for (const t of [-0.2, -0.1, 0, 0.1]) {
      seg(x0, E(t), x1, E(t), t ? GRID : '#9aa6b2', 1);
      richFill(ctx, num(t, 1), x0 - 5, E(t), 11.5, { align: 'right', color: MUTED });
    }
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    richFill(ctx, T('tot'), (x0 + x1) / 2, y0 - 13, small ? 11 : 13, { align: 'center', color: INK });
    richFill(ctx, T('dd'), (x0 + x1) / 2, y1 + 31, 12, { align: 'center', color: MUTED });
    for (const t of small ? [0, 0.6] : [0, 0.2, 0.4, 0.6]) richFill(ctx, num(t, t ? 1 : 0), X(t), y1 + 13, 12, { align: t === 0 ? 'left' : t === 0.6 ? 'right' : 'center', color: MUTED });
    const pts = Array.from({ length: 61 }, (_, i) => ({ d: (i / 60) * D_MAX, ...distortion((i / 60) * D_MAX, v.f, v.kappa) }));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    for (const [k, col, w] of [['el', ACCENT, 1.6], ['elastic', GREEN, 1.6], ['total', RED, 2.8]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(X(p.d), E(p[k])) : ctx.moveTo(X(p.d), E(p[k]))));
      ctx.stroke();
    }
    seg(X(v.d), y0, X(v.d), y1, '#9aa6b2', 1, [3, 4]);
    ctx.restore();
    dot(X(v.d), Math.max(y0, E(distortion(v.d, v.f, v.kappa).total)), 5.5, RED, '#ffffff', 2);
    // name each curve where it is still inside the frame
    const name = (k: 'el' | 'elastic', t: string, dy: number, col: string) => {
      const p = [...pts].reverse().find((q) => q[k] > lo + 0.05 && q[k] < hi - 0.03)!;
      richFill(ctx, t, Math.min(X(p.d), x1 - 6), E(p[k]) + dy, small ? 11 : 12.5, { align: 'right', color: col, halo: true });
    };
    name('elastic', T('ela'), -12, GREEN);
    name('el', T('el'), 14, ACCENT);
  };
  const drawOrbital = (x0: number, x1: number, y0: number, y1: number, small: boolean) => {
    const c = chain(), n = small ? 8 : 12, amp = amplitudes(v.x, c, n).map((a) => a.re), max = Math.max(...amp.map(Math.abs), 1e-9);
    const st = (x1 - x0) / n, ym = (y0 + y1) / 2 + 9, shift = 0.32 * c.d;
    const X = (p: number) => x0 + st * (p + 0.5 + (p % 2 ? -shift : shift)), R = Math.min(st * 0.42, (y1 - y0) * (data.orbital === 's' ? 0.3 : 0.2));
    richFill(ctx, T('orb', { x: num(v.x, 2), e: sgn(energy(v.x, c)) }), x0 + 2, y0 - 2, small ? 11.5 : 13, { color: INK });
    for (let p = -1; p < n; p++) {
      const a = Math.max(x0 - 4, p < 0 ? x0 - 4 : X(p)), b = p + 1 < n ? X(p + 1) : x1 + 4, inner = p >= 0 && p % 2 === 0;
      seg(a, ym, b, ym, '#7b8895', peierls && v.d > 0 ? (inner ? 5 : 1.2) : 2);
    }
    for (let p = 0; p + 1 < n; p++) if (amp[p] * amp[p + 1] < -1e-6 * max * max) { const xm = (X(p) + X(p + 1)) / 2; seg(xm, ym - R * (data.orbital === 's' ? 1.25 : 2), xm, ym + R * (data.orbital === 's' ? 1.25 : 2), MUTED, 1.2, [3, 3]); }
    amp.forEach((a, p) => {
      const f = Math.abs(a) / max, x = X(p);
      if (f > 0.02) {
        const s = Math.sqrt(f), up = a > 0 ? PH_A : PH_B, dn = a > 0 ? PH_B : PH_A;
        ctx.globalAlpha = 0.85;
        if (data.orbital === 's') dot(x, ym, R * s, up);
        else for (const [col, k] of [[up, -1], [dn, 1]] as const) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(x, ym + k * R * s * 0.98, R * s * 0.62, R * s, 0, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      dot(x, ym, 3, INK);
      if (c.D > 0) richFill(ctx, p % 2 ? 'X' : 'Y', x, y1 + 6, 12, { align: 'center', color: MUTED });
    });
  };
  const draw = () => {
    const { W, H, narrow } = begin();
    const oh = narrow ? 96 : 128;
    const y0 = narrow ? 112 : 118, y1 = H - oh - (narrow ? 84 : 88);
    const lim = Math.max(2.3, Math.sqrt(4 + v.D * v.D * (peierls ? 0 : 1)) + 0.25);
    box = { y0, y1, lim };
    Y = (e) => (y0 + y1) / 2 - (e / lim) * ((y1 - y0) / 2);
    const x0 = narrow ? 30 : 58, x1 = W - (narrow ? 10 : 26), gp = narrow ? 10 : 24, w = x1 - x0;
    for (let t = -2; t <= 2; t++) richFill(ctx, num(t), x0 - 6, Y(t), 12, { align: 'right', color: MUTED });
    richFill(ctx, T('e'), narrow ? 6 : 14, y0 - 32, 12, { color: MUTED });
    if (peierls) {
      const a = x0 + w * 0.36, b = a + gp + w * 0.18, c = b + gp + (narrow ? 22 : 34);
      drawBand(x0, a, narrow);
      drawDos(a + gp, b, narrow);
      drawDistortion(c, x1, narrow);
    } else {
      const a = x0 + w * 0.22, b = a + gp + w * 0.46;
      drawLevels(x0, a, narrow);
      drawBand(a + gp, b, narrow);
      drawDos(b + gp, x1, narrow);
    }
    drawOrbital(x0, x1, H - oh - 24, H - 24, narrow);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /* ---------- text ---------- */
  const set = async (p: ParamValues) => {
    v = { ...v, ...(constrain(p) as Partial<typeof v>) };
    draw();
    const c = chain(), F = fermi(v.f, c), top = -energy(0, c);
    const rows: [string, string][] = [[T('tW'), `${num(-top, 2)} … ${num(top, 2)}`], [T('tG'), num(gap(c), 2)], [T('tF'), F.kind === 'full' || F.kind === 'empty' ? '—' : num(F.eF, 2)], [T('tk'), num(energy(v.x, c), 2)], [T('tE'), num(electronic(v.f, c), 3)]];
    if (peierls) rows.push([T('tB'), num(bestDistortion(v.f, v.kappa), 3)]);
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('th'))}</th><th>${esc(T('val'))}</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td>${esc(a).replace('E_F', 'E<sub>F</sub>')}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
    cv.setAttribute('aria-label', T('aria', { lo: num(-top, 2), hi: num(top, 2), g: num(gap(c), 2), ef: num(F.eF, 2) }));
  };
  const orbitalText = () => {
    const c = chain();
    if (v.x < 1e-6) return T('o0');
    if (v.x > 1 - 1e-6) return T('o1');
    if (Math.abs(v.x - 0.5) < 1e-6) return [T('oe'), c.d > 0 ? T('oeU') : c.D > 0 ? T('oeD') : T('oeA'), ...(gap(c) > 0 ? [T('oeUp')] : [])].join(' ');
    return gap(c) > 0 ? T('omC', { x: num(v.x, 2), a: num(360 * v.x), b: T(v.x <= 0.5 ? 'low' : 'up') }) : T('om', { x: num(v.x, 2), a: num(180 * v.x) });
  };
  const conclusion = () => {
    const c = chain(), F = fermi(v.f, c), top = -energy(0, c), out: string[] = [];
    if (peierls) {
      out.push(v.d > 0 ? T('cD', { d: num(v.d, 2), t1: num(1 + v.d, 2), t2: num(1 - v.d, 2), g: num(gap(c), 2) }) : T('cDn'));
      if (Math.abs(v.f - 1) < 1e-9) { if (v.d > 0) out.push(T('cHalf')); } else out.push(T('cAway', { f: num(v.f, 2) }));
      const e = distortion(v.d, v.f, v.kappa), b = bestDistortion(v.f, v.kappa);
      out.push(T('cE', { el: num(e.el, 3), ela: num(e.elastic, 3), t: num(e.total, 3) }), b > 1e-3 ? T('cBest', { b: num(b, 2) }) : T('cStay'));
    } else {
      const { e, q, homo } = finite();
      out.push(T('cN', { n: v.N, lo: num(e[0], 2), hi: num(e[v.N - 1], 2), blo: num(-top, 2), bhi: num(top, 2) }));
      out.push(q === 0 ? T('cNone') : homo >= v.N - 1 && q === 2 * v.N ? T('cFull', { q }) : T('cOcc', { q, h: homo + 1, g: num(q % 2 ? 0 : e[homo + 1] - e[homo], 2) }));
      out.push(F.kind === 'metal' ? T('cMetal', { x: num(F.xF, 2) }) : F.kind === 'gap' ? T('cGap', { g: num(gap(c), 2) }) : F.kind === 'full' ? T('cBandFull') : T('cEmpty'));
    }
    out.push(orbitalText());
    return out.join(' ').replaceAll('E_F', 'E(F)');
  };
  return {
    params, constrain, set, action, conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${PH_A}"></span>${esc(T('pA'))}　<span class="sw" style="background:${PH_B}"></span>${esc(T('pB'))}　${esc(T('node'))}</div><div><span class="sw" style="background:${ACCENT}"></span>${esc(T('filled'))}　<span class="sw" style="background:#a9b4bf"></span>${esc(T('empty'))}　<span class="sw" style="background:${RED}"></span>${esc(T('now'))}</div>`,
    canvas: () => cv,
    debug: () => {
      const c = chain(), F = fermi(v.f, c);
      return { mode: data.mode, ...v, energy: energy(v.x, c), gap: gap(c), kind: F.kind, eF: F.eF, levels: peierls ? [] : finite().e, best: peierls ? bestDistortion(v.f, v.kappa) : 0, amplitudes: amplitudes(v.x, c, 4).map((a) => a.re) };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
