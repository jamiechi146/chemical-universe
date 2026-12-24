// Madelung sums and the Born–Landé lattice energy (pure functions, no DOM), for the type "lattice-sum".
//
// M is defined with the nearest-neighbour distance r0: potential at an ion of charge q₊ = −M·|q₋|e/(4πε₀r₀).
// Coordinates are integers in units of u, chosen so that every lattice plane is an integer:
//   NaCl  u = r0:       cation where x+y+z is even, anion where it is odd
//   CsCl  u = a/2:      cation where x, y, z are all even, anion where they are all odd
//   ZnS   u = a/4:      cation all even with x+y+z = 0 mod 4, anion all odd with x+y+z = 3 mod 4
// Two orders of summation:
//   blocks   (Evjen) cubes around the cation; an ion on a face, edge or corner counts ½, ¼, ⅛, so that every block is
//            neutral. The block may keep a surface term: a cube built from cells with Σqr² ≠ 0 shifts the potential
//            everywhere inside by the same constant. It cancels between a cation-faced and an anion-faced block
//            (CsCl) or between a cation and an anion in the same block (ZnS); in NaCl it is zero.
//   spheres  all ions up to a distance; the spheres are not neutral and the sum does not converge

export type Structure = 'nacl' | 'cscl' | 'zns';
export type Method = 'blocks' | 'spheres';

export interface Salt {
  id: string;
  /** content label, e.g. "NaCl（氯化钠型）" */
  label: string;
  structure: Structure;
  /** element symbols for colours and labels */
  ions: [string, string];
  /** charge of both ions (absolute value) */
  z: number;
  /** nearest-neighbour distance, pm */
  r0: number;
  r0Source: string;
  /** energy (kJ/mol, positive) to take the crystal apart into gaseous ions, from a thermochemical cycle */
  exp?: number;
  expSource?: string;
  /** what to say about the experimental value (content) */
  note: string;
}
export interface LatticeData { salts: Salt[] }

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** charge number of the site x, y, z: +1, −1 or 0 (empty) */
export function site(s: Structure, x: number, y: number, z: number): number {
  if (s === 'nacl') return mod(x + y + z, 2) ? -1 : 1;
  const e = mod(x, 2);
  if (mod(y, 2) !== e || mod(z, 2) !== e) return 0;
  if (s === 'cscl') return e ? -1 : 1;
  return mod(x + y + z, 4) === (e ? 3 : 0) ? (e ? -1 : 1) : 0;
}
/** nearest-neighbour distance in units of u; half width of block N; position of a nearest anion */
export const D0: Record<Structure, number> = { nacl: 1, cscl: Math.sqrt(3), zns: Math.sqrt(3) };
export const half = (s: Structure, N: number) => (s === 'zns' ? 2 * N : N);
const ANION: Record<Structure, [number, number, number]> = { nacl: [1, 0, 0], cscl: [1, 1, 1], zns: [1, 1, 1] };
export const N_MAX: Record<Method, number> = { blocks: 10, spheres: 40 };

export interface Block { v: number; charge: number; ions: number }
/** one Evjen block of half width m: M seen from the cation at the centre ('+') or from a neighbouring anion ('-') */
export function block(s: Structure, m: number, from: '+' | '-' = '+'): Block {
  const [a, b, c] = from === '+' ? [0, 0, 0] : ANION[s];
  let v = 0, charge = 0, ions = 0;
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) for (let z = -m; z <= m; z++) {
    const q = site(s, x, y, z);
    if (!q) continue;
    const w = (Math.abs(x) === m ? 0.5 : 1) * (Math.abs(y) === m ? 0.5 : 1) * (Math.abs(z) === m ? 0.5 : 1);
    charge += w * q;
    ions += w;
    const r = Math.hypot(x - a, y - b, z - c);
    if (r > 0) v += (w * q) / r;
  }
  return { v: (from === '+' ? -v : v) * D0[s], charge, ions };
}
export interface Shell { r: number; n: number; q: number; sum: number; charge: number; ions: number }
/** coordination shells in order of distance (r in units of r0), with the running sum */
export function shells(s: Structure, count: number): Shell[] {
  const R = s === 'nacl' ? 8 : 14;
  const map = new Map<number, number>();
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const q = site(s, x, y, z), d2 = x * x + y * y + z * z;
    if (q && d2 && d2 <= R * R) map.set(d2, (map.get(d2) ?? 0) + q);
  }
  let sum = 0, charge = 1, ions = 1;
  return [...map].sort((p, q) => p[0] - q[0]).slice(0, count).map(([d2, q]) => {
    const r = Math.sqrt(d2) / D0[s];
    sum -= q / r;
    charge += q;
    ions += Math.abs(q);
    return { r, n: Math.abs(q), q: Math.sign(q), sum, charge, ions };
  });
}

function erfc(x: number): number {
  // series for small x, continued fraction for large x (relative error below 1e-12 in the range used)
  if (x < 2.5) {
    let t = x, s = x;
    for (let n = 1; n < 80; n++) { t *= (-x * x) / n; s += t / (2 * n + 1); }
    return 1 - (2 / Math.sqrt(Math.PI)) * s;
  }
  let f = 0;
  for (let k = 60; k > 0; k--) f = k / 2 / (x + f);
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}
/** Ewald sum: the reference value of M, computed from the structure alone */
export function ewald(s: Structure): number {
  const L = s === 'zns' ? 4 : 2, al = Math.sqrt(Math.PI) / L, V = L ** 3, R = 4 * L;
  let v = (-2 * al) / Math.sqrt(Math.PI);
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
    const q = site(s, x, y, z), r = Math.hypot(x, y, z);
    if (q && r > 0 && r <= R) v += (q * erfc(al * r)) / r;
  }
  const cell: [number, number, number, number][] = [];
  for (let x = 0; x < L; x++) for (let y = 0; y < L; y++) for (let z = 0; z < L; z++) { const q = site(s, x, y, z); if (q) cell.push([x, y, z, q]); }
  const g = (2 * Math.PI) / L;
  for (let h = -5; h <= 5; h++) for (let k = -5; k <= 5; k++) for (let l = -5; l <= 5; l++) {
    const k2 = g * g * (h * h + k * k + l * l);
    if (!k2) continue;
    const S = cell.reduce((t, [x, y, z, q]) => t + q * Math.cos(g * (h * x + k * y + l * z)), 0);
    v += ((4 * Math.PI) / (V * k2)) * Math.exp(-k2 / (4 * al * al)) * S;
  }
  return -v * D0[s];
}
/**
 * the constant that a block with cation faces adds to M: (2π/3)·Σqr²/V, second moment of the repeated cell about its
 * centre (cations on the cell corners)
 */
export function surfaceTerm(s: Structure): number {
  if (s === 'nacl') return 0;
  const L = s === 'zns' ? 4 : 2;
  let t = 0;
  for (let x = 0; x <= L; x++) for (let y = 0; y <= L; y++) for (let z = 0; z <= L; z++) {
    const w = [x, y, z].reduce((p, c) => p * (c === 0 || c === L ? 0.5 : 1), 1);
    t += w * site(s, x, y, z) * ((x - L / 2) ** 2 + (y - L / 2) ** 2 + (z - L / 2) ** 2);
  }
  return ((2 * Math.PI) / 3) * (t / L ** 3) * D0[s];
}

export interface Series {
  /** running sum seen from the cation, step 1 … */
  raw: number[];
  /** second sequence: seen from an anion of the same block (ZnS) */
  anion?: number[];
  /** estimate with the surface term cancelled (NaN where it cannot be formed) */
  est: number[];
  charge: number[];
  ions: number[];
}
const cache = new Map<string, Series>();
export function series(s: Structure, method: Method): Series {
  const key = s + method;
  let r = cache.get(key);
  if (r) return r;
  if (method === 'spheres') {
    const h = shells(s, N_MAX.spheres);
    r = { raw: h.map((x) => x.sum), est: h.map(() => NaN), charge: h.map((x) => x.charge), ions: h.map((x) => x.ions) };
  } else {
    const Ns = Array.from({ length: N_MAX.blocks }, (_, i) => i + 1);
    const b = Ns.map((N) => block(s, half(s, N)));
    const raw = b.map((x) => x.v);
    const anion = s === 'zns' ? Ns.map((N) => block(s, half(s, N), '-').v) : undefined;
    const est = raw.map((v, i) => (s === 'nacl' ? v : anion ? (v + anion[i]) / 2 : i ? (v + raw[i - 1]) / 2 : NaN));
    r = { raw, anion, est, charge: b.map((x) => x.charge), ions: b.map((x) => x.ions) };
  }
  cache.set(key, r);
  return r;
}

const NA = 6.02214076e23, QE = 1.602176634e-19, EPS0 = 8.8541878128e-12;
/** N_A e²/(4πε₀) in kJ·pm/mol */
export const KC = ((NA * QE * QE) / (4 * Math.PI * EPS0)) * 1e12 / 1000;
export interface Born { coulomb: number; repulsion: number; U: number; at(r: number): { c: number; p: number; u: number } }
/** Born–Landé energy (kJ/mol, negative = bound); the repulsion constant follows from dU/dr = 0 at r0 */
export function born(M: number, z: number, r0: number, n: number): Born {
  const A = KC * M * z * z, B = (A * r0 ** (n - 1)) / n;
  const at = (r: number) => ({ c: -A / r, p: B / r ** n, u: -A / r + B / r ** n });
  const e = at(r0);
  return { coulomb: e.c, repulsion: e.p, U: e.u, at };
}
/** the exponent with which the model would give the energy exp (positive); NaN if the Coulomb part is smaller */
export const exponentFor = (coulomb: number, exp: number) => (exp < -coulomb ? 1 / (1 - exp / -coulomb) : NaN);

export function checkLatticeData(d: unknown): string[] {
  const x = d as LatticeData | undefined;
  if (!x?.salts?.length) return ['lattice-sum: data.salts 不能为空'];
  return x.salts.flatMap((s) => [
    ...(D0[s.structure] ? [] : [`lattice-sum: ${s.id} 的结构类型无效`]),
    ...(s.r0 > 150 && s.r0 < 500 ? [] : [`lattice-sum: ${s.id} 的 r₀ 应以 pm 为单位`]),
    ...(s.r0Source && (s.exp === undefined || s.expSource) && s.note ? [] : [`lattice-sum: ${s.id} 有数值缺少出处或说明`]),
  ]);
}
