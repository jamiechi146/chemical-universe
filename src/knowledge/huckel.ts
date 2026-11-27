// Simple Hückel molecular orbital (HMO) theory, written for the "huckel" visualization type and the
// validation script (pure functions, no DOM).
//
// Conventions: α = Coulomb integral of a carbon 2p orbital, β = resonance integral between bonded
// neighbours (β < 0), overlap neglected (S = 0). Orbital energies are written E = α + xβ; the matrix that is
// diagonalized is M with M_ij = 1 for bonded carbons and 0 otherwise (heteroatoms: M_ii = h, M_ij = k), so
// its eigenvalues are the x values. Because β < 0, a larger x means a lower (more bonding) energy.

/** eigenvalues (descending, i.e. most bonding first) and unit eigenvectors (columns) of a symmetric matrix */
export function jacobi(A: number[][]): { values: number[]; vectors: number[][] } {
  const n = A.length;
  const a = A.map((r) => r.slice());
  const v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => v.map((row) => row[i])) };
}

/** Hückel matrix of a carbon chain (open = true) or ring of n atoms */
export function polyeneMatrix(n: number, open: boolean): number[][] {
  const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i + 1 < n; i++) M[i][i + 1] = M[i + 1][i] = 1;
  if (!open && n > 2) M[0][n - 1] = M[n - 1][0] = 1;
  return M;
}

export interface Mo {
  /** E = α + xβ */
  x: number;
  /** coefficients on the atoms (unit vector) */
  c: number[];
  /** electrons in this orbital (0, 1 or 2) */
  occ: number;
  /** monocycle orbitals: c_j = cos(kθ_j) or sin(kθ_j) with θ_j = 2πj/n; chain orbitals: c_j ∝ sin(jkπ/(n+1)) */
  k?: number;
  form?: 'cos' | 'sin' | 'chain';
}

/**
 * Nodes of a chain orbital along the chain, as fractional atom positions counted from 0: the zeros of
 * sin(jkπ/(n+1)) at j = m(n+1)/k (m = 1 … k−1), shifted by one because atoms are numbered from 1 there.
 */
export function chainNodes(m: Mo, n: number): number[] {
  if (m.form !== 'chain' || !m.k) return [];
  return Array.from({ length: m.k - 1 }, (_, i) => ((i + 1) * (n + 1)) / m.k! - 1);
}

/** angles (0 ≤ φ < π) of the nodal planes of a monocycle orbital: the zeros of cos(kφ) or sin(kφ) */
export function ringNodalPlanes(m: Mo): number[] {
  if (!m.k || (m.form !== 'cos' && m.form !== 'sin')) return [];
  return Array.from({ length: m.k }, (_, i) => ((m.form === 'cos' ? Math.PI / 2 : 0) + i * Math.PI) / m.k!);
}

/**
 * Orbitals of a monocycle C_n with closed-form, real coefficients (the degenerate pairs as cos / sin
 * combinations, so the pictures do not depend on an arbitrary rotation inside a degenerate pair):
 *   x_k = 2 cos(2πk/n);  c_j ∝ cos(2πkj/n) and sin(2πkj/n),  j = 0 … n−1.
 */
export function ringOrbitals(n: number): Mo[] {
  const out: Mo[] = [];
  const norm = (c: number[]) => {
    const s = Math.sqrt(c.reduce((a, b) => a + b * b, 0));
    return c.map((x) => x / s);
  };
  for (let k = 0; k <= Math.floor(n / 2); k++) {
    const x = 2 * Math.cos((2 * Math.PI * k) / n);
    const cos = Array.from({ length: n }, (_, j) => Math.cos((2 * Math.PI * k * j) / n));
    out.push({ x, c: norm(cos), occ: 0, k, form: 'cos' });
    if (k > 0 && 2 * k !== n) out.push({ x, c: norm(Array.from({ length: n }, (_, j) => Math.sin((2 * Math.PI * k * j) / n))), occ: 0, k, form: 'sin' });
  }
  return out.sort((a, b) => b.x - a.x);
}

/** orbitals of a linear chain C_n: x_k = 2 cos(kπ/(n+1)), c_j ∝ sin(jkπ/(n+1)), j = 1 … n */
export function chainOrbitals(n: number): Mo[] {
  const out: Mo[] = [];
  for (let k = 1; k <= n; k++) {
    const c = Array.from({ length: n }, (_, j) => Math.sin(((j + 1) * k * Math.PI) / (n + 1)));
    const s = Math.sqrt(c.reduce((a, b) => a + b * b, 0));
    out.push({ x: 2 * Math.cos((k * Math.PI) / (n + 1)), c: c.map((v) => v / s), occ: 0, k, form: 'chain' });
  }
  return out;
}

const DEG = 1e-6;

/**
 * Fill electrons by the Aufbau principle; inside a degenerate set that is only partly filled, Hund's rule
 * (one electron per orbital first, parallel spins). Mutates and returns the list.
 */
export function fill(mos: Mo[], electrons: number): Mo[] {
  let left = Math.max(0, Math.min(2 * mos.length, electrons));
  for (const m of mos) m.occ = 0;
  let i = 0;
  while (left > 0 && i < mos.length) {
    let j = i;
    while (j + 1 < mos.length && Math.abs(mos[j + 1].x - mos[i].x) < DEG) j++;
    const set = mos.slice(i, j + 1);
    if (left >= 2 * set.length) {
      for (const m of set) m.occ = 2;
      left -= 2 * set.length;
    } else {
      // partly filled degenerate set
      for (const m of set) if (left > 0) (m.occ = 1), left--;
      for (const m of set) if (left > 0) (m.occ = 2), left--;
      left = 0;
    }
    i = j + 1;
  }
  return mos;
}

/** total π energy in units of β beyond nα: E_π = Σ occ·x (multiply by β, which is negative) */
export const piEnergy = (mos: Mo[]) => mos.reduce((s, m) => s + m.occ * m.x, 0);

/** number of unpaired electrons (Hund's rule within degenerate sets) */
export const unpaired = (mos: Mo[]) => mos.filter((m) => m.occ === 1).length;

/** index of the HOMO and LUMO (−1 when absent) */
export function frontier(mos: Mo[]): { homo: number; lumo: number } {
  let homo = -1;
  mos.forEach((m, i) => {
    if (m.occ > 0) homo = i;
  });
  const lumo = mos.findIndex((m, i) => i > homo && m.occ === 0);
  return { homo, lumo };
}

/** Hückel's rule for a planar monocycle: 4n+2 or 4n π electrons */
export const huckelClass = (electrons: number): '4n+2' | '4n' | 'odd' =>
  electrons % 2 ? 'odd' : electrons % 4 === 2 ? '4n+2' : '4n';

/** M·c − x·c (largest component), for checks */
export function residual(M: number[][], m: Mo): number {
  let r = 0;
  for (let i = 0; i < M.length; i++) r = Math.max(r, Math.abs(M[i].reduce((s, v, j) => s + v * m.c[j], 0) - m.x * m.c[i]));
  return r;
}

/** the monocycle C_n with charge q: orbitals, filling and the comparison with the open chain C_n */
export function monocycle(n: number, q: number) {
  const electrons = n - q;
  const ring = fill(ringOrbitals(n), electrons);
  const chain = fill(chainOrbitals(n), electrons);
  return {
    n,
    q,
    electrons,
    ring,
    chain,
    eRing: piEnergy(ring),
    eChain: piEnergy(chain),
    unpaired: unpaired(ring),
    cls: huckelClass(electrons),
  };
}

/**
 * π-electron populations: charge on atom r, 1 − Σ n_i c_ir² (relative to a neutral sp² carbon with one π
 * electron), and the π bond order of bonded pairs, Σ n_i c_ir c_is (Coulson).
 */
export function populations(mos: Mo[], open: boolean): { charges: number[]; bondOrders: number[] } {
  const n = mos[0]?.c.length ?? 0;
  const charges = Array.from({ length: n }, (_, r) => 1 - mos.reduce((s2, m) => s2 + m.occ * m.c[r] * m.c[r], 0));
  const pairs = Array.from({ length: open ? n - 1 : n }, (_, r) => [r, (r + 1) % n]);
  const bondOrders = pairs.map(([r, t]) => mos.reduce((s2, m) => s2 + m.occ * m.c[r] * m.c[t], 0));
  return { charges, bondOrders };
}

/**
 * π energy of the localized reference: ⌊n/2⌋ isolated C=C π bonds (x = ±1) and, for odd n, one isolated
 * p orbital (x = 0), filled with the same electrons. E_π − E_loc is the delocalization energy.
 */
export function localizedEnergy(n: number, electrons: number): number {
  const lv: Mo[] = [];
  for (let i = 0; i < Math.floor(n / 2); i++) lv.push({ x: 1, c: [], occ: 0 });
  if (n % 2) lv.push({ x: 0, c: [], occ: 0 });
  for (let i = 0; i < Math.floor(n / 2); i++) lv.push({ x: -1, c: [], occ: 0 });
  return piEnergy(fill(lv, electrons));
}

/** the open chain C_n with charge q */
export function chainSystem(n: number, q: number) {
  const electrons = n - q;
  const mos = fill(chainOrbitals(n), electrons);
  const ePi = piEnergy(mos);
  const { homo, lumo } = frontier(mos);
  return { n, q, electrons, mos, ePi, eLoc: localizedEnergy(n, electrons), unpaired: unpaired(mos), homo, lumo, ...populations(mos, true) };
}

/* ---------- rings with heteroatoms ---------- */

/**
 * Heteroatom parameters (Streitwieser): α_X = α + h·β, β_CX = k·β. "N1" pyridine-type nitrogen (one π electron,
 * lone pair in the ring plane), "N2" pyrrole-type nitrogen (two π electrons), "O2" furan-type oxygen.
 */
export const HETERO: Record<'N1' | 'N2' | 'O2', { el: string; e: number; h: number; k: number }> = {
  N1: { el: 'N', e: 1, h: 0.5, k: 1.0 },
  N2: { el: 'N', e: 2, h: 1.5, k: 0.8 },
  O2: { el: 'O', e: 2, h: 2.0, k: 0.8 },
};
export type RingAtom = 'C' | keyof typeof HETERO;

export interface HuckelMolecule {
  id: string;
  name: string;
  /** ring atoms in order (planar monocycle) */
  ring: RingAtom[];
  charge: number;
  /** one or two sentences shown in the conclusion (content, Chinese) */
  note: string;
}

/** Hückel matrix of a ring with heteroatoms (units of β) */
export function heteroMatrix(ring: RingAtom[]): number[][] {
  const n = ring.length;
  const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  ring.forEach((a, i) => {
    if (a !== 'C') M[i][i] = HETERO[a].h;
    const j = (i + 1) % n;
    const b = ring[j];
    const k = a !== 'C' ? HETERO[a].k : b !== 'C' ? HETERO[b].k : 1;
    M[i][j] = M[j][i] = k;
  });
  return M;
}

/** π electrons each ring atom brings */
export const ringElectrons = (ring: RingAtom[]) => ring.map((a) => (a === 'C' ? 1 : HETERO[a].e));

/** a ring molecule: orbitals (closed form for all-carbon rings, Jacobi otherwise), filling, populations */
export function heteroSystem(m: HuckelMolecule) {
  const n = m.ring.length;
  const own = ringElectrons(m.ring);
  const electrons = own.reduce((a, b) => a + b, 0) - m.charge;
  const allC = m.ring.every((a) => a === 'C');
  const M = heteroMatrix(m.ring);
  const mos: Mo[] = allC
    ? ringOrbitals(n)
    : (() => {
        const j = jacobi(M);
        return j.values.map((x, i) => ({ x, c: j.vectors[i], occ: 0 }));
      })();
  fill(mos, electrons);
  const pop = populations(mos, false);
  // π charge relative to the electrons the atom brings: e_r − Σ n_i c_ir²
  const charges = pop.charges.map((q, r) => q - 1 + own[r]);
  const { homo, lumo } = frontier(mos);
  return { n, electrons, mos, M, ePi: piEnergy(mos), charges, bondOrders: pop.bondOrders, unpaired: unpaired(mos), homo, lumo, cls: huckelClass(electrons) };
}

/* ---------- electrocyclic reactions (Woodward–Hoffmann, frontier-orbital form) ---------- */

/**
 * Ring closure of a linear polyene C_n (n even, n π electrons). The frontier orbital is the HOMO of the ground
 * state (thermal) or the singly occupied former LUMO of the first excited state (photochemical). Closing the ring
 * joins the terminal p lobes: conrotatory motion brings together the upper lobe of C1 and the lower lobe of Cn,
 * disrotatory motion the two upper lobes. The motion is allowed when the lobes that meet have the same phase:
 * conrotatory if c₁·c_n < 0, disrotatory if c₁·c_n > 0.
 * Symmetry labels of orbital k (c_j ∝ sin(jkπ/(n+1))): under the mirror plane σ (kept by disrotation) S for odd k,
 * A for even k; under the C₂ axis (kept by conrotation) the opposite.
 */
export function electrocyclic(n: number, photo: boolean) {
  const mos = chainOrbitals(n);
  const homo = n / 2 - 1;
  const used = photo ? homo + 1 : homo;
  fill(mos, n);
  if (photo) {
    mos[homo].occ = 1;
    mos[homo + 1].occ = 1;
  }
  const f = mos[used];
  const prod = f.c[0] * f.c[n - 1];
  return {
    mos,
    used,
    c1: f.c[0],
    cn: f.c[n - 1],
    allowed: (prod < 0 ? 'con' : 'dis') as 'con' | 'dis',
    sym: mos.map((_, i) => ({ sigma: (i + 1) % 2 ? 'S' : 'A', c2: (i + 1) % 2 ? 'A' : 'S' })),
    cls: huckelClass(n),
  };
}

/** lobes that meet at the end of the motion: same sign → bonding (allowed) */
export function terminalOverlap(c1: number, cn: number, mode: 'con' | 'dis') {
  const left = Math.sign(c1);
  const right = mode === 'dis' ? Math.sign(cn) : -Math.sign(cn);
  return left * right > 0;
}

/* ---------- data of the "huckel" visualization type ---------- */

export interface HuckelData {
  /**
   * 'monocycle': planar ring C_n; 'chain': linear conjugated chain C_n (both carbon only, size and charge are
   * parameters); 'molecules': a list of planar rings, possibly with heteroatoms
   */
  mode: 'monocycle' | 'chain' | 'molecules' | 'wh';
  /** sizes offered (nMin = nMax fixes the size); not used by 'molecules' */
  nMin: number;
  nMax: number;
  /** charges offered (default −2 … +2) */
  qMin?: number;
  qMax?: number;
  /** 'molecules' mode */
  molecules?: HuckelMolecule[];
}

export function checkHuckelData(d: unknown): string[] {
  const x = d as Partial<HuckelData> | undefined;
  if (!x || !['monocycle', 'chain', 'molecules', 'wh'].includes(x.mode as string)) return ['huckel: data.mode 必须是 monocycle、chain、molecules 或 wh'];
  const out: string[] = [];
  if (x.mode === 'wh') return x.nMin! >= 4 && x.nMax! <= 8 && x.nMin! % 2 === 0 && x.nMax! % 2 === 0 ? [] : ['huckel: wh 模式的 n 应为 4–8 的偶数'];
  if (x.mode === 'molecules') {
    if (!x.molecules?.length) return ['huckel: molecules 模式需要分子列表'];
    for (const m of x.molecules) {
      if (m.ring.length < 3 || m.ring.length > 12) out.push(`huckel: ${m.id} 的环大小无效`);
      if (m.ring.some((a) => a !== 'C' && !(a in HETERO))) out.push(`huckel: ${m.id} 含未知的环原子`);
      if (!m.name || !m.note) out.push(`huckel: ${m.id} 缺少名称或说明`);
    }
    return out;
  }
  const lo = x.mode === 'monocycle' ? 3 : 2;
  if (!Number.isInteger(x.nMin) || !Number.isInteger(x.nMax) || x.nMin! < lo || x.nMax! > 12 || x.nMin! > x.nMax!) out.push(`huckel: nMin / nMax 无效（${lo} ≤ nMin ≤ nMax ≤ 12）`);
  const qMin = x.qMin ?? -2;
  const qMax = x.qMax ?? 2;
  if (!Number.isInteger(qMin) || !Number.isInteger(qMax) || qMin > qMax || qMin < -2 || qMax > 2) out.push('huckel: qMin / qMax 无效（−2 ≤ qMin ≤ qMax ≤ 2）');
  return out;
}
