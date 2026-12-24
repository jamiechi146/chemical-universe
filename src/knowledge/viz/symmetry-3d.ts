// Visualization type "symmetry-3d": a molecule with its symmetry elements. Operations, elements, atom permutations
// and the point group are all found from the coordinates (src/knowledge/symmetry.ts).
//   operations  choose an element and one of its operations; the atoms move, and their permutation is listed.
//               The progress slider stops the movement anywhere; with prefers-reduced-motion nothing runs by itself.
//   flow        the flow chart for the point group, one question per step, with the elements that answer it
import { esc, reduceMotion } from '../../dom.ts';
import { t } from '../../i18n/index.ts';
import { dict } from '../../i18n/local.ts';
import { shapeById } from '../shape-molecules.ts';
import {
  allowsDipole, analyse, apply, axisMatrix, classNames, elementLabel, flowChart, groupHtml, groupText, isChiral, mismatch, mul, opName, sub,
  type FlowQuestion, type FlowStep, type Mat, type Op, type PointGroup, type SymElement, type Vec,
} from '../symmetry.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { clearView, Stage, V, type Stick } from './ball-stick.ts';
import type * as THREE from 'three';

export interface SymmetryData {
  mode: 'operations' | 'flow';
  /** ids in shape-molecules.ts */
  molecules: string[];
}

const COLOR = { C: 0x155e7a, S: 0x7a4fb5, s: 0xa86400, i: 0xc8372d } as const;
const CSS = { C: '#155e7a', S: '#6a3fa6', s: '#8a5200', i: '#b02a22' } as const;
const DURATION = 1500;

const T = dict({
  zh: {
    mol: '分子', el: '对称元素', op: '操作', t: '操作进度', play: '执行操作', all: '显示全部元素', num: '原子编号', step: '步骤', next: '下一步', restart: '从头开始',
    rot: '绕{e}轴逆时针转 {a}°', srot: '绕{e}轴逆时针转 {a}°，再对垂直于轴的平面反映', refl: '对{e}平面反映', inv: '每个原子穿过中心，到达等距的对面', any: '（任意角度，这里取 {a}°）',
    have: '{name} 有 {n} 个对称元素、{h} 个对称操作（含 E），点群是 {g}。', haveLin: '{name} 是直线分子，对称操作有无穷多个，点群是 {g}。图中每种元素只画一个代表。', none: '{name} 除 E 以外没有对称操作，点群是 {g}。',
    now: '当前操作 {o}：{d}。', moves: '原子的去向：{c}。', fixed: '不动的原子：{c}。', noFixed: '没有原子留在原位。', allFixed: '所有原子都留在原位。', order: '连续做 {n} 次回到原样。',
    mid: '现在停在 {p}%。这时分子与原来的位置不重合（最大偏差 {x} Å），所以这个角度不是对称操作。', midOk: '现在停在 {p}%。这时分子也与原来重合。',
    thEl: '元素', thN: '个数', thOps: '每个元素的操作', legC: '旋转轴 Cₙ', legS: '映轴 Sₙ', legP: '对称面 σ', legI: '对称中心 i', aria: '{name} 的三维模型，点群 {g}，显示：{e}', nothing: '无',
    q_axis: '有旋转轴 Cₙ（n ≥ 2）吗？', q_mirror: '有对称面吗？', q_centre: '有对称中心吗？', q_linear: '是直线分子吗？', q_linCentre: '有对称中心吗？', q_cubic: '有几根不同方向的高次轴（n ≥ 3）吗？', q_five: '有 C₅ 轴吗？', q_four: '有 C₄ 轴吗？', q_cubicPlane: '有对称面吗？', q_principal: '主轴是哪一根（n 最大的旋转轴）？', q_c2: '有垂直于主轴的 C₂ 轴吗？', q_sh: '有垂直于主轴的对称面 σₕ 吗？', q_sv: '有包含主轴的对称面吗？', q_s2n: '有与主轴重合的 S₂ₙ 轴吗？',
    yes: '有', no: '没有', isYes: '是', isNo: '不是', answer: '第 {i} 步：{q}{a}。', result: '所以点群是 {g}。', check: '程序数出的对称操作有 {h} 个，与 {g} 的阶一致。', checkLin: '直线分子的对称操作有无穷多个。',
    dipYes: '这种对称性允许分子有偶极矩。', dipNo: '这种对称性不允许分子有偶极矩。', chiYes: '没有任何 σ、i 或 Sₙ，分子是手性的。', chiNo: '有 σ、i 或 Sₙ，分子没有手性。', todo: '还没有问到', ops: '全部操作', goOn: '还没有得出结论，继续下一步。',
  },
  en: {
    mol: 'Molecule', el: 'Symmetry element', op: 'Operation', t: 'Progress', play: 'Carry out', all: 'Show all elements', num: 'Number the atoms', step: 'Step', next: 'Next step', restart: 'Start again',
    rot: 'rotate {a}° counterclockwise about the {e} axis', srot: 'rotate {a}° counterclockwise about the {e} axis, then reflect in the plane perpendicular to it', refl: 'reflect in the {e} plane', inv: 'every atom passes through the centre to the same distance on the other side', any: ' (any angle will do; here {a}°)',
    have: '{name} has {n} symmetry elements and {h} operations (E included); its point group is {g}.', haveLin: '{name} is linear and has infinitely many operations; its point group is {g}. One element of each kind is drawn.', none: '{name} has no operation except E; its point group is {g}.',
    now: 'Operation {o}: {d}.', moves: 'Atoms move as follows: {c}.', fixed: 'Atoms that stay: {c}.', noFixed: 'No atom stays in place.', allFixed: 'All atoms stay in place.', order: 'Doing it {n} times restores the start.',
    mid: 'Stopped at {p}%. The molecule does not coincide with its first position (largest gap {x} Å), so this angle is not a symmetry operation.', midOk: 'Stopped at {p}%. The molecule coincides with its first position here too.',
    thEl: 'Element', thN: 'Count', thOps: 'Operations of each', legC: 'rotation axis Cₙ', legS: 'improper axis Sₙ', legP: 'mirror plane σ', legI: 'inversion centre i', aria: '3D model of {name}, point group {g}, showing: {e}', nothing: 'none',
    q_axis: 'Is there a rotation axis Cₙ (n ≥ 2)?', q_mirror: 'Is there a mirror plane?', q_centre: 'Is there an inversion centre?', q_linear: 'Is the molecule linear?', q_linCentre: 'Is there an inversion centre?', q_cubic: 'Are there several axes with n ≥ 3 in different directions?', q_five: 'Is there a C₅ axis?', q_four: 'Is there a C₄ axis?', q_cubicPlane: 'Is there a mirror plane?', q_principal: 'Which is the principal axis (largest n)?', q_c2: 'Are there C₂ axes perpendicular to the principal axis?', q_sh: 'Is there a mirror plane σₕ perpendicular to the principal axis?', q_sv: 'Are there mirror planes that contain the principal axis?', q_s2n: 'Is there an S₂ₙ axis along the principal axis?',
    yes: 'Yes', no: 'No', isYes: 'Yes', isNo: 'No', answer: 'Step {i}: {q} {a}.', result: 'So the point group is {g}.', check: 'The program counts {h} operations, the order of {g}.', checkLin: 'A linear molecule has infinitely many operations.',
    dipYes: 'This symmetry allows a dipole moment.', dipNo: 'This symmetry forbids a dipole moment.', chiYes: 'There is no σ, i or Sₙ: the molecule is chiral.', chiNo: 'There is a σ, i or Sₙ: the molecule is not chiral.', todo: 'not asked yet', ops: 'All operations', goOn: 'No conclusion yet; go on to the next step.',
  },
  ja: {
    mol: '分子', el: '対称要素', op: '対称操作', t: '進み具合', play: '操作を行う', all: 'すべての要素を表示', num: '原子の番号', step: '段階', next: '次へ', restart: '最初から',
    rot: '{e} 軸のまわりに反時計回りに {a}° 回転', srot: '{e} 軸のまわりに反時計回りに {a}° 回転し、軸に垂直な面で鏡映', refl: '{e} 面で鏡映', inv: '各原子が中心を通って反対側の等距離の位置へ移る', any: '（任意の角度でよく、ここでは {a}°）',
    have: '{name} の対称要素は {n} 個、対称操作は {h} 個（E を含む）、点群は {g} です。', haveLin: '{name} は直線分子で、対称操作は無限にあります。点群は {g} です。図では各種類の要素を一つだけ描きます。', none: '{name} には E 以外の対称操作がなく、点群は {g} です。',
    now: '現在の操作 {o}：{d}。', moves: '原子の移動：{c}。', fixed: '動かない原子：{c}。', noFixed: '元の位置に残る原子はありません。', allFixed: 'すべての原子が元の位置に残ります。', order: '{n} 回続けると元に戻ります。',
    mid: '{p}% で止まっています。元の位置と重ならない（最大のずれ {x} Å）ので、この角度は対称操作ではありません。', midOk: '{p}% で止まっています。ここでも元の位置と重なります。',
    thEl: '要素', thN: '数', thOps: '各要素の操作', legC: '回転軸 Cₙ', legS: '回映軸 Sₙ', legP: '鏡映面 σ', legI: '対称中心 i', aria: '{name} の 3D モデル、点群 {g}、表示：{e}', nothing: 'なし',
    q_axis: '回転軸 Cₙ（n ≥ 2）はあるか。', q_mirror: '鏡映面はあるか。', q_centre: '対称中心はあるか。', q_linear: '直線分子か。', q_linCentre: '対称中心はあるか。', q_cubic: '向きの異なる高次の軸（n ≥ 3）が複数あるか。', q_five: 'C₅ 軸はあるか。', q_four: 'C₄ 軸はあるか。', q_cubicPlane: '鏡映面はあるか。', q_principal: '主軸（n が最大の回転軸）はどれか。', q_c2: '主軸に垂直な C₂ 軸はあるか。', q_sh: '主軸に垂直な鏡映面 σₕ はあるか。', q_sv: '主軸を含む鏡映面はあるか。', q_s2n: '主軸と重なる S₂ₙ 軸はあるか。',
    yes: 'ある', no: 'ない', isYes: 'はい', isNo: 'いいえ', answer: '第 {i} 段階：{q}{a}。', result: 'したがって点群は {g} です。', check: 'プログラムが数えた対称操作は {h} 個で、{g} の位数と一致します。', checkLin: '直線分子の対称操作は無限にあります。',
    dipYes: 'この対称性では双極子モーメントをもつことができます。', dipNo: 'この対称性では双極子モーメントをもつことができません。', chiYes: 'σ、i、Sₙ がないので、分子はキラルです。', chiNo: 'σ、i、Sₙ のいずれかがあるので、分子はキラルではありません。', todo: 'まだ尋ねていない', ops: 'すべての操作', goOn: 'まだ結論は出ていません。次へ進んでください。',
  },
  fi: {
    mol: 'Molekyyli', el: 'Symmetria-alkio', op: 'Operaatio', t: 'Eteneminen', play: 'Suorita', all: 'Näytä kaikki alkiot', num: 'Numeroi atomit', step: 'Vaihe', next: 'Seuraava', restart: 'Alusta',
    rot: 'kierto {a}° vastapäivään akselin {e} ympäri', srot: 'kierto {a}° vastapäivään akselin {e} ympäri ja peilaus sitä vastaan kohtisuorassa tasossa', refl: 'peilaus tasossa {e}', inv: 'jokainen atomi siirtyy keskipisteen kautta yhtä kauas vastakkaiselle puolelle', any: ' (mikä tahansa kulma käy; tässä {a}°)',
    have: 'Molekyylillä {name} on {n} symmetria-alkiota ja {h} operaatiota (E mukaan lukien); pisteryhmä on {g}.', haveLin: '{name} on lineaarinen, ja operaatioita on äärettömästi; pisteryhmä on {g}. Kustakin alkiolajista on piirretty yksi.', none: 'Molekyylillä {name} ei ole muita operaatioita kuin E; pisteryhmä on {g}.',
    now: 'Operaatio {o}: {d}.', moves: 'Atomit siirtyvät: {c}.', fixed: 'Paikallaan pysyvät: {c}.', noFixed: 'Mikään atomi ei pysy paikallaan.', allFixed: 'Kaikki atomit pysyvät paikallaan.', order: 'Kun se tehdään {n} kertaa, palataan alkuun.',
    mid: 'Pysäytetty kohtaan {p} %. Molekyyli ei yhdy alkuperäiseen asentoon (suurin poikkeama {x} Å), joten tämä kulma ei ole symmetriaoperaatio.', midOk: 'Pysäytetty kohtaan {p} %. Molekyyli yhtyy tässäkin alkuperäiseen asentoon.',
    thEl: 'Alkio', thN: 'Määrä', thOps: 'Kunkin operaatiot', legC: 'kiertoakseli Cₙ', legS: 'kiertopeilausakseli Sₙ', legP: 'peilitaso σ', legI: 'inversiokeskus i', aria: '{name}, 3D-malli, pisteryhmä {g}, näkyvissä: {e}', nothing: 'ei mitään',
    q_axis: 'Onko kiertoakselia Cₙ (n ≥ 2)?', q_mirror: 'Onko peilitasoa?', q_centre: 'Onko inversiokeskusta?', q_linear: 'Onko molekyyli lineaarinen?', q_linCentre: 'Onko inversiokeskusta?', q_cubic: 'Onko useita erisuuntaisia akseleita, joilla n ≥ 3?', q_five: 'Onko C₅-akselia?', q_four: 'Onko C₄-akselia?', q_cubicPlane: 'Onko peilitasoa?', q_principal: 'Mikä on pääakseli (suurin n)?', q_c2: 'Onko pääakselia vastaan kohtisuoria C₂-akseleita?', q_sh: 'Onko pääakselia vastaan kohtisuoraa peilitasoa σₕ?', q_sv: 'Onko pääakselin sisältäviä peilitasoja?', q_s2n: 'Onko pääakselin suuntaista S₂ₙ-akselia?',
    yes: 'On', no: 'Ei', isYes: 'On', isNo: 'Ei', answer: 'Vaihe {i}: {q} {a}.', result: 'Pisteryhmä on siis {g}.', check: 'Ohjelma löytää {h} operaatiota, mikä on ryhmän {g} kertaluku.', checkLin: 'Lineaarisella molekyylillä on äärettömästi operaatioita.',
    dipYes: 'Tämä symmetria sallii dipolimomentin.', dipNo: 'Tämä symmetria kieltää dipolimomentin.', chiYes: 'Alkioita σ, i tai Sₙ ei ole: molekyyli on kiraalinen.', chiNo: 'Molekyylillä on σ, i tai Sₙ: se ei ole kiraalinen.', todo: 'ei vielä kysytty', ops: 'Kaikki operaatiot', goOn: 'Vielä ei ole tulosta; jatka seuraavaan vaiheeseen.',
  },
});
type K = Parameters<typeof T>[0];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** the operation carried out to the fraction f: rotations turn, reflection and inversion move along straight lines */
export function partial(o: Op, f: number): Mat {
  if (f >= 1) return o.m;
  const line = (n: Vec, s: number): Mat => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - 2 * s * n[i] * n[j]));
  if (o.kind === 'C') return axisMatrix(o.axis!, o.angle * f);
  if (o.kind === 's') return line(o.axis!, f);
  if (o.kind === 'i') return [1 - 2 * f, 0, 0, 0, 1 - 2 * f, 0, 0, 0, 1 - 2 * f];
  if (o.kind === 'S') return mul(line(o.axis!, clamp01(2 * f - 1)), axisMatrix(o.axis!, o.angle * clamp01(2 * f)));
  return o.m;
}

/** cycles of a permutation, e.g. H1 -> H2 -> H3 -> H1, and the atoms that stay */
export function cycles(perm: number[]): { moved: number[][]; fixed: number[] } {
  const seen = new Set<number>();
  const moved: number[][] = [];
  const fixed: number[] = [];
  perm.forEach((_, i) => {
    if (seen.has(i)) return;
    const c: number[] = [];
    for (let j = i; !seen.has(j); j = perm[j]) {
      seen.add(j);
      c.push(j);
    }
    if (c.length > 1) moved.push(c);
    else fixed.push(i);
  });
  return { moved, fixed };
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as SymmetryData;
  const flow = data.mode === 'flow';
  const st = new Stage(host);
  const cache = new Map<string, { g: PointGroup; steps: FlowStep[]; names: string[]; pos: Vec[]; ext: number }>();
  const info = (id: string) => {
    let x = cache.get(id);
    if (!x) {
      const { atoms } = shapeById(id)!;
      const g = analyse(atoms);
      const n: Record<string, number> = {};
      const names = atoms.map((a) => (atoms.filter((b) => b.el === a.el).length > 1 ? a.el + (n[a.el] = (n[a.el] ?? 0) + 1) : a.el));
      const pos = atoms.map((a) => [a.x - g.centre[0], a.y - g.centre[1], a.z - g.centre[2]] as Vec);
      x = { g, steps: flowChart(g), names, pos, ext: Math.max(...pos.map((p) => Math.hypot(...p))) };
      cache.set(id, x);
    }
    return x;
  };
  let v = { mol: data.molecules[0], el: '0', op: '0', t: 1, all: false, num: true, step: 1 };
  const spec = () => shapeById(v.mol)!;
  let run = false;
  let playing = false;

  /* ---------- parameters ---------- */
  const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d);
  const constrain = (p: ParamValues): ParamValues => {
    const mol = data.molecules.includes(p.mol as string) ? (p.mol as string) : data.molecules[0];
    const { g, steps } = info(mol);
    const common = { mol, all: p.all === true, num: p.num !== false };
    if (flow) return { ...common, step: Math.round(num(p.step, 1, steps.length, 1)) };
    const el = Number(p.el) >= 0 && Number(p.el) < g.elements.length ? String(p.el) : '0';
    const n = g.elements[Number(el)]?.ops.length ?? 0;
    return { ...common, el, op: Number(p.op) >= 0 && Number(p.op) < n ? String(p.op) : '0', t: num(p.t, 0, 1, 1) };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    const { g, steps } = info(c.mol);
    const mol: ParamSpec = { id: 'mol', label: T('mol'), type: 'select', options: data.molecules.map((id) => ({ value: id, label: shapeById(id)!.name })) };
    const tail: ParamSpec[] = [{ id: 'all', label: T('all'), type: 'toggle' }, { id: 'num', label: T('num'), type: 'toggle' }];
    if (flow) return [mol, { id: 'step', label: T('step'), type: 'int', min: 1, max: steps.length, step: 1 }, { id: 'next', label: T(c.step < steps.length ? 'next' : 'restart'), type: 'action' }, ...tail];
    // C₁: no element, nothing to choose or to carry out
    if (!g.elements.length) return [mol, ...tail];
    const seen: Record<string, number> = {};
    const labels = g.elements.map(elementLabel);
    const e = g.elements[Number(c.el)];
    return [
      mol,
      { id: 'el', label: T('el'), type: 'select', options: labels.map((l, i) => ({ value: String(i), label: labels.filter((x) => x === l).length > 1 ? `${l} (${(seen[l] = (seen[l] ?? 0) + 1)})` : l })) },
      { id: 'op', label: T('op'), type: 'select', options: e.ops.map((o, i) => ({ value: String(i), label: opName(g, o) + (g.ops[o].kind === 'C' || g.ops[o].kind === 'S' ? ` (${Math.round((g.ops[o].angle * 180) / Math.PI)}°)` : '') })) },
      { id: 't', label: T('t'), type: 'range', min: 0, max: 1, step: 0.05 },
      { id: 'play', label: T('play'), type: 'action' },
      ...tail,
    ];
  };
  const action = (id: string, p: ParamValues): ParamValues => {
    const c = constrain(p) as typeof v;
    if (id === 'next') return { ...c, step: c.step < info(c.mol).steps.length ? c.step + 1 : 1 };
    if (id === 'play') {
      run = true;
      return { ...c, t: 1 };
    }
    return c;
  };

  /* ---------- drawing ---------- */
  const drawElement = (e: SymElement, ext: number, strong: boolean, label: boolean) => {
    const R = ext + 0.6;
    const text = (p: Vec) => label && st.label(elementLabel(e), p, { color: CSS[e.kind], size: 0.4 });
    if (e.kind === 'i') {
      st.ball([0, 0, 0], strong ? 0.13 : 0.09, COLOR.i);
      text([0.32, 0, 0.32]);
      return;
    }
    const n = e.dir!;
    const end = (s: number): Vec => [n[0] * s, n[1] * s, n[2] * s];
    if (e.kind === 'C') {
      st.stick(end(-R), end(R), strong ? 0.035 : 0.018, COLOR.C);
      text(end(R + 0.28));
    } else if (e.kind === 'S') {
      st.dashed(end(-R), end(R), strong ? 0.045 : 0.024, COLOR.S);
      if (strong) st.disc(n, ext * 0.8, COLOR.S, 0.1);
      text(end(-R - 0.28));
    } else {
      st.disc(n, ext + 0.25, COLOR.s, strong ? 0.2 : 0.07);
      // a direction in the plane, away from the principal axis
      const { g } = info(v.mol);
      const P = g.elements[g.principal]?.dir ?? [0, 0, 1];
      let w: Vec = [n[1] * P[2] - n[2] * P[1], n[2] * P[0] - n[0] * P[2], n[0] * P[1] - n[1] * P[0]];
      if (Math.hypot(...w) < 0.1) w = Math.abs(n[0]) < 0.8 ? [0, -n[2], n[1]] : [n[2], 0, -n[0]];
      // on the rim; for planes that contain the principal axis well above the horizontal, where atoms are fewer
      const up = Math.abs(n[0] * P[0] + n[1] * P[1] + n[2] * P[2]) < 0.01 ? 0.8 : 0;
      const l = ((ext + 0.45) * Math.sqrt(1 - up * up)) / Math.hypot(...w);
      const h = (ext + 0.45) * up;
      text([w[0] * l + P[0] * h, w[1] * l + P[1] * h, w[2] * l + P[2] * h]);
    }
  };

  interface Part { atoms: THREE.Object3D[]; labels: THREE.Object3D[]; sticks: Stick[] }
  let part: Part = { atoms: [], labels: [], sticks: [] };
  const drawMolecule = (opacity: number, labels: boolean): Part => {
    const { pos, names, ext } = info(v.mol);
    const m = spec();
    const small = m.atoms.length > 14;
    return {
      atoms: m.atoms.map((a, i) => st.atom(a.el, pos[i], opacity, small ? 0.72 : 0.9)),
      labels: labels ? pos.map((p, i) => st.label(names[i], p, { size: small ? 0.26 : Math.min(0.3, 0.2 + ext * 0.05) })) : [],
      sticks: m.bonds.flatMap(([a, b, o]) => st.bond(pos[a], pos[b], o, opacity)),
    };
  };
  const pose = (M: Mat) => {
    const { pos } = info(v.mol);
    pos.forEach((p, i) => {
      const q = V(apply(M, p));
      part.atoms[i].position.copy(q);
      part.labels[i]?.position.copy(q);
    });
    for (const s of part.sticks) st.place(s.m, V(apply(M, s.a)), V(apply(M, s.b)), s.r);
    st.invalidate();
  };
  const current = () => {
    const { g } = info(v.mol);
    const e = g.elements[Number(v.el)];
    return { g, e, o: g.ops[e.ops[Number(v.op)]], i: e.ops[Number(v.op)] };
  };

  let viewKey = '';
  const set = async (p: ParamValues) => {
    v = { ...v, ...(constrain(p) as Partial<typeof v>) };
    const { g, steps, ext } = info(v.mol);
    st.tick = null;
    playing = false;
    st.clear();
    const shown = new Set<number>();
    if (flow) {
      const s = steps[v.step - 1];
      // once the principal axis is known it stays visible
      if (steps.slice(0, v.step).some((x) => x.q === 'principal')) shown.add(g.principal);
      s.show.forEach((i) => shown.add(i));
    } else if (g.elements.length) shown.add(Number(v.el));
    // many elements at once (cubic groups): thin lines, one label of each kind
    const crowded = shown.size > 8;
    const labelled = new Set<string>();
    g.elements.forEach((e, i) => {
      const l = elementLabel(e);
      if (shown.has(i)) drawElement(e, ext, !crowded, !crowded || !labelled.has(l));
      if (shown.has(i)) labelled.add(l);
      else if (v.all) drawElement(e, ext, false, false);
    });
    if (!flow && g.elements.length && (v.t > 0 || run)) drawMolecule(0.2, false);
    part = drawMolecule(1, v.num);
    if (viewKey !== v.mol) st.view(ext + 1.15, clearView(info(v.mol).pos, g.elements.filter((e) => e.kind === 's').map((e) => e.dir!)));
    viewKey = v.mol;
    if (!flow && g.elements.length) {
      const { o } = current();
      if (run && !reduceMotion()) {
        const t0 = performance.now();
        playing = true;
        pose(partial(o, 0));
        st.tick = (now) => {
          const f = clamp01((now - t0) / DURATION);
          pose(partial(o, f * f * (3 - 2 * f)));
          playing = f < 1;
          return playing;
        };
      } else pose(partial(o, v.t));
    }
    run = false;
    if (flow) sideFlow();
    else sideTable();
    st.cv.setAttribute('aria-label', T('aria', { name: spec().name, g: groupText(g.name), e: [...shown].map((i) => elementLabel(g.elements[i])).join(t('listSep')) || T('nothing') }));
  };

  /* ---------- text ---------- */
  const operationList = (g: PointGroup) => (g.linear ? '' : classNames(g).join(t('listSep')));
  const sideTable = () => {
    const { g } = info(v.mol);
    const rows = new Map<string, { n: number; ops: string; cur: boolean }>();
    g.elements.forEach((e, i) => {
      const k = elementLabel(e);
      const r = rows.get(k);
      rows.set(k, { n: (r?.n ?? 0) + 1, ops: r?.ops ?? e.ops.map((o) => opName(g, o)).join(t('listSep')), cur: !!r?.cur || i === Number(v.el) });
    });
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('thEl'))}</th><th>${esc(T('thN'))}</th><th>${esc(T('thOps'))}</th></tr></thead><tbody>${[...rows]
      .map(([k, r]) => `<tr${r.cur ? ' class="cur"' : ''}><td>${esc(k)}</td><td>${g.linear && (k === 'σᵥ' || k === 'C₂') ? '∞' : r.n}</td><td>${esc(r.ops)}</td></tr>`)
      .join('')}</tbody></table>${g.linear ? '' : `<p class="kfig">${esc(T('ops'))}: ${esc(operationList(g))}</p>`}`;
  };
  const answer = (s: FlowStep) => (s.q === 'principal' ? `C${sub(s.n!)}` : s.q === 'linear' ? T(s.yes ? 'isYes' : 'isNo') : T(s.yes ? 'yes' : 'no'));
  const question = (q: FlowQuestion) => T(`q_${q}` as K);
  const sideFlow = () => {
    const { g, steps } = info(v.mol);
    const done = v.step === steps.length;
    side.innerHTML = `<table class="ktab"><tbody>${steps
      .slice(0, v.step)
      .map((s, i) => `<tr${i === v.step - 1 ? ' class="cur"' : ''}><td>${i + 1}</td><td>${esc(question(s.q))}</td><td>${esc(answer(s))}</td></tr>`)
      .join('')}${done ? `<tr><td></td><td>→</td><td><b>${groupHtml(g.name)}</b></td></tr>` : ''}</tbody></table>${done && !g.linear ? `<p class="kfig">${esc(T('ops'))}: ${esc(operationList(g))}</p>` : ''}`;
  };
  const conclusion = () => {
    const { g, steps, names } = info(v.mol);
    const gn = groupText(g.name);
    if (flow) {
      const s = steps[v.step - 1];
      const out = [T('answer', { i: v.step, q: question(s.q), a: answer(s) })];
      if (v.step < steps.length) out.push(T('goOn'));
      else out.push(T('result', { g: gn }), g.linear ? T('checkLin') : T('check', { h: g.order, g: gn }), T(allowsDipole(g) ? 'dipYes' : 'dipNo'), T(isChiral(g) ? 'chiYes' : 'chiNo'));
      return out.join(' ');
    }
    if (!g.elements.length) return T('none', { name: spec().name, g: gn });
    const { e, o, i } = current();
    const a = Math.round((o.angle * 180) / Math.PI);
    const el = ` ${elementLabel(e)} `;
    const d = o.kind === 'i' ? T('inv') : o.kind === 's' ? T('refl', { e: el.trim() }) : T(o.kind === 'C' ? 'rot' : 'srot', { e: el.trim(), a }) + (g.linear && !Number.isFinite(o.n) ? T('any', { a }) : '');
    const { moved, fixed } = cycles(o.perm);
    const out = [T(g.linear ? 'haveLin' : 'have', { name: spec().name, g: gn, n: g.elements.length, h: String(g.order) }), T('now', { o: opName(g, i), d })];
    if (moved.length) out.push(T('moves', { c: moved.map((c) => [...c, c[0]].map((x) => names[x]).join(' → ')).join(t('listSep')) }));
    out.push(!moved.length ? T('allFixed') : fixed.length ? T('fixed', { c: fixed.map((x) => names[x]).join(t('listSep')) }) : T('noFixed'));
    if (Number.isFinite(o.n) || o.kind === 's' || o.kind === 'i') out.push(T('order', { n: o.kind === 's' || o.kind === 'i' ? 2 : o.kind === 'S' && o.n % 2 ? 2 * o.n : o.n }));
    // positions on the way are only compared while the molecule is rigid: rotation, or the rotation half of S_n
    if (v.t > 0.001 && (o.kind === 'C' ? v.t < 0.999 : o.kind === 'S' && v.t <= 0.5)) {
      const x = mismatch(spec().atoms, partial(o, v.t));
      out.push(T(x < 0.01 ? 'midOk' : 'mid', { p: Math.round(100 * v.t), x: x.toFixed(2) }));
    }
    return out.join(' ');
  };

  return {
    params, constrain, set, action, conclusion,
    legend: () => ([['C', 'legC'], ['S', 'legS'], ['s', 'legP'], ['i', 'legI']] as const).map(([k, l]) => `<div><span class="sw" style="background:${CSS[k]}"></span>${esc(T(l))}</div>`).join(''),
    canvas: () => (st.render(), st.cv),
    debug: () => {
      const { g, steps } = info(v.mol);
      const base = { mode: data.mode, mol: v.mol, group: g.name, order: g.linear ? 'infinite' : g.order, elements: g.elements.map(elementLabel), playing };
      if (flow) return { ...base, step: v.step, steps: steps.length, question: steps[v.step - 1].q, answer: steps[v.step - 1].yes, result: v.step === steps.length ? g.name : '' };
      return g.elements.length ? { ...base, op: opName(g, current().i), t: v.t, perm: current().o.perm } : base;
    },
    destroy() {
      st.destroy();
      side.innerHTML = '';
    },
  };
}
