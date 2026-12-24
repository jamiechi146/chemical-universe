// Checks of the four "coord-" modes of the type "molecule-3d"; called from scripts/checks/molecule-3d.ts.
import * as C from './complex.ts';
import { analyse, isChiral, norm, type SymAtom, type Vec } from './symmetry.ts';

const near = (a: number, b: number, t = 1e-6) => Math.abs(a - b) < t;

function poly(d: C.PolyData): string[] {
  const out: string[] = [];
  for (const s of C.SHAPES) {
    const v = C.vertices(s);
    if (v.length !== C.cnOf(s) || !v.every((p) => near(norm(p), 1))) out.push(`${s}：顶点数或长度不对`);
    const g = analyse([{ el: 'M', x: 0, y: 0, z: 0 }, ...v.map(([x, y, z]): SymAtom => ({ el: 'X', x, y, z }))]).name;
    if (g !== C.groupOf(s)) out.push(`${s}：点群是 ${g}，应为 ${C.groupOf(s)}`);
    // Euler: V - E + F = 2 for the solid polyhedra
    if (!['line', 'triangle', 'square'].includes(s) && v.length - C.edges(v).length + C.faces(v).length !== 2) out.push(`${s}：不满足 V − E + F = 2`);
    if (!d.examples.some((e) => e.shape === s)) out.push(`${s}：没有实例`);
  }
  const E = (s: C.Shape) => C.repulsion(C.vertices(s));
  if (!(E('tetrahedron') < E('square') && E('tbp') < E('spy') && E('octahedron') < E('prism') && E('sap') < E('dodecahedron') && E('dodecahedron') < E('cube'))) out.push('排斥能的次序不对');
  for (const e of d.examples) {
    if (!e.source) out.push(`${e.id}：没有出处`);
    if (Array.isArray(e.ligands) && e.ligands.length !== C.cnOf(e.shape)) out.push(`${e.id}：配体数与配位数不符`);
  }
  return out;
}

/** Miessler 5e, Table 9.6: number of stereoisomers and of enantiomer pairs */
const TABLE: [string, number, number][] = [
  ['a a a a a a', 1, 0], ['a a a a a b', 1, 0], ['a a a a b b', 2, 0], ['a a a b b b', 2, 0], ['a a a a b c', 2, 0], ['a a a b c d', 5, 1], ['a a b c d e', 15, 6], ['a b c d e f', 30, 15], ['a a b b c c', 6, 1], ['a a b b c d', 8, 2],
  ['a a a b b c', 3, 0], ['AA BC d e', 10, 5], ['AB AB c d', 11, 5], ['AB CD e f', 20, 10], ['AB AB AB', 4, 2], ['ABA c d e', 9, 3], ['ABC ABC', 11, 5], ['ABBA c d', 7, 3], ['ABCBA d', 7, 3],
];
function isomers(d: C.IsoData): string[] {
  const out: string[] = [];
  for (const [f, n, pairs] of TABLE) {
    const { cls } = C.isomerClasses('octahedron', C.placementsOf('octahedron', f.split(' ')));
    const k = cls.filter((c) => c.chiral).length / 2;
    if (cls.length !== n || k !== pairs) out.push(`M(${f})：算出 ${cls.length} 种、${k} 对，教材表 9.6 为 ${n} 种、${pairs} 对`);
  }
  for (const f of d.families) {
    if (!f.source) out.push(`${f.id}：没有出处`);
    if (f.type === 'list') {
      for (const a of f.compounds) for (const b of f.compounds) {
        const r = C.constitution(a, b);
        if (a === b ? r !== 'same' : r !== f.id) out.push(`${f.id}：${a.id} 与 ${b.id} 判定为 ${r}`);
      }
      continue;
    }
    if (f.ligands.join('').length !== C.SITES[f.sites].length || [...f.ligands.join('')].some((x) => !(x in f.letters))) out.push(`${f.id}：配体数不对或字母没有对应的配体`);
    const list = C.placementsOf(f.sites, f.ligands);
    const { cls, of } = C.isomerClasses(f.sites, list);
    if (cls.some((c) => c.mirror < 0)) out.push(`${f.id}：缺少镜像`);
    // pairwise comparison and classes agree, and structures of one class share their name
    for (const i of [0, 1, list.length >> 1, list.length - 1]) for (let j = 0; j < list.length; j++) {
      const r = C.compare(f.sites, list[i], list[j]).rel;
      const want = of[i] === of[j] ? 'same' : cls[of[i]].mirror === of[j] ? 'enantiomer' : 'diastereomer';
      if (r !== want) out.push(`${f.id}：摆法 ${i + 1} 与 ${j + 1} 判定为 ${r}，应为 ${want}`);
      if (of[i] === of[j] && C.geoName(f, list[i]) !== C.geoName(f, list[j])) out.push(`${f.id}：同一异构体有两个名称`);
    }
  }
  return out;
}

/** descriptors given by the textbook for the listed complexes (either enantiomer) */
const KNOWN: Record<string, string> = { 'co-en3': 'DDD', 'cr-ox3': 'DDD', 'cis-en2': 'D', 'trans-en2': '', 'co-edta': 'DLL' };
function chiral(d: C.ChiralData): string[] {
  const out: string[] = [];
  const sorted = (s: string) => [...s].sort().join('');
  for (const c of d.complexes) {
    const lines = C.ringLines(c.rings.map((r) => r.at));
    const s = C.descriptor(lines);
    const m = C.descriptor(C.ringLines(c.rings.map((r) => r.at), true));
    if (m !== [...s].map((x) => (x === 'D' ? 'L' : 'D')).join('')) out.push(`${c.id}：镜像的标记没有全部反转`);
    if (![sorted(s), sorted(m)].includes(KNOWN[c.id])) out.push(`${c.id}：标记 ${s} 与教材不符`);
    const g = analyse(C.skeleton(c));
    const r = C.compare('octahedron', C.placementOf(c), C.mirrorOf('octahedron', C.placementOf(c))).rel;
    if (isChiral(g) !== (r === 'enantiomer') || isChiral(g) !== s.length > 0) out.push(`${c.id}：点群 ${g.name}、叠合检验（${r}）和 Δ/Λ 标记不一致`);
    if (c.rings.length * 2 + c.mono.length !== 6 && c.id !== 'co-edta') out.push(`${c.id}：配位数不是 6`);
    if (!c.source) out.push(`${c.id}：没有出处`);
    // the front line can be either one
    for (const p of C.ringPairs(lines)) if (p.skew && C.skew(...lines[p.j], ...lines[p.i]).sign !== p.skew.sign) out.push(`${c.id}：交换前后两条线后结果改变`);
  }
  // independent test of the rule: points of a right-handed helix (turning clockwise while moving away) give delta
  const h = (t: number, k: number): Vec => [Math.cos(t), Math.sin(t), k * t];
  const right: [Vec, Vec][] = [0, 1, 2].map((i) => { const o = (2 * Math.PI * i) / 3; const [a, b] = [h(-0.5, 1), h(0.5, 1)]; const q = (p: Vec): Vec => [p[0] * Math.cos(o) - p[1] * Math.sin(o), p[0] * Math.sin(o) + p[1] * Math.cos(o), p[2]]; return [q(a), q(b)]; });
  if (C.descriptor(right) !== 'DDD') out.push('右手螺旋桨没有判定为 Δ');
  return out;
}

function chelate(d: C.ChelateData): string[] {
  const out: string[] = [];
  if (!d.gapSource || !(d.gap > 0)) out.push('能量差没有出处');
  for (let tau = -60; tau <= 60; tau += 5) {
    const r = C.chelateRing([1, 0, 0], [0, 1, 0], tau);
    const len = (a: Vec, b: Vec) => norm(C.sub(a, b));
    if (!near(C.dihedral(r.D1, r.C1, r.C2, r.D2), tau, 1e-4)) out.push(`扭转角 ${tau}° 没有实现`);
    if (!near(len(r.D1, r.C1), C.RING.DC) || !near(len(r.D2, r.C2), C.RING.DC) || !near(len(r.C1, r.C2), C.RING.CC)) out.push(`扭转角 ${tau}°：键长改变`);
    const s = C.ringHand(r).sign;
    if (s !== (tau > 0 ? 'D' : tau < 0 ? 'L' : '0')) out.push(`扭转角 ${tau}°：构象判定为 ${s}`);
  }
  // Miessler 9.3.6: lambda rings are favoured in delta complexes, delta rings in lambda complexes; these are the lel rings
  for (const [h, lel] of [['D', 'l'], ['L', 'd']] as const) for (const c of ['ddd', 'ddl', 'dll', 'lll']) {
    const conf = [...c] as ('d' | 'l')[];
    const { rings, folds } = C.trisEn(h, conf);
    conf.forEach((x, i) => {
      if (C.ringHand(rings[i]).sign !== x.toUpperCase()) out.push(`${h}(${c})：第 ${i + 1} 个环的构象不对`);
      if ((folds[i].fold === 'lel') !== (x === lel)) out.push(`${h}(${c})：第 ${i + 1} 个环的 lel / ob 不对`);
    });
  }
  for (const T of [200, 298, 400]) {
    const s = C.shares(d.gap / 3, T);
    if (!near(s.reduce((a, b) => a + b, 0), 1) || !s.every(Number.isFinite)) out.push(`${T} K：占比之和不为 1`);
  }
  // Miessler 9.3.6: the most abundant form at room temperature has two rings of one kind and one of the other
  const s = C.shares(d.gap / 3, 298);
  if (s.indexOf(Math.max(...s)) !== 1) out.push('298 K 下占比最大的不是 lel₂ob');
  return out;
}

export function checkComplex(w: string, d: C.ComplexData): string[] {
  const p = d.mode === 'coord-poly' ? poly(d) : d.mode === 'coord-isomers' ? isomers(d) : d.mode === 'coord-chiral' ? chiral(d) : chelate(d);
  return p.map((x) => `${w}: ${x}`);
}
