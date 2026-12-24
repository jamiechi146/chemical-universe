// Fast evaluation of Σ c·χ(r − at) for Slater functions on a grid: functions are grouped by atom and shell, so that
// the radial part is computed once per shell and point. Same values as a sum of aoValue (eht.ts); a shell is skipped
// where exp(−ζ r) < 1e-9.
export interface Sto { n: number; l: number; m: number; z: [number, number][]; c: number; at: [number, number, number] }
interface ShellSum { n: number; l: number; z: number[]; w: number[]; zmin: number; c: number[] }

const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
const Y0 = Math.sqrt(1 / (4 * Math.PI));
const Y1 = Math.sqrt(3 / (4 * Math.PI));
const Y2 = Math.sqrt(5 / (4 * Math.PI));
const R3 = Math.sqrt(3);

export function stoField(sto: Sto[]): (x: number, y: number, z: number) => number {
  const atoms: { at: Sto['at']; sh: Map<string, ShellSum> }[] = [];
  for (const s of sto) {
    let a = atoms.find((q) => q.at[0] === s.at[0] && q.at[1] === s.at[1] && q.at[2] === s.at[2]);
    if (!a) atoms.push((a = { at: s.at, sh: new Map() }));
    const k = `${s.n}|${s.l}|${s.z}`;
    let h = a.sh.get(k);
    if (!h) a.sh.set(k, (h = { n: s.n, l: s.l, z: s.z.map((q) => q[0]), w: s.z.map(([z, c]) => (c * Math.pow(2 * z, s.n + 0.5)) / Math.sqrt(fact(2 * s.n))), zmin: Math.min(...s.z.map((q) => q[0])), c: new Array<number>(2 * s.l + 1).fill(0) }));
    h.c[s.m] += s.c;
  }
  const list = atoms.map((a) => ({ at: a.at, sh: [...a.sh.values()] }));
  return (px, py, pz) => {
    let sum = 0;
    for (const a of list) {
      const x = px - a.at[0];
      const y = py - a.at[1];
      const z = pz - a.at[2];
      const r = Math.sqrt(x * x + y * y + z * z);
      const q = Math.max(r, 1e-9);
      for (const s of a.sh) {
        if (s.zmin * r > 20.7) continue;
        if (r < 1e-9 && s.l) continue;
        let rad = 0;
        for (let i = 0; i < s.z.length; i++) rad += s.w[i] * Math.exp(-s.z[i] * q);
        for (let i = 1; i < s.n; i++) rad *= q;
        const c = s.c;
        if (s.l === 0) sum += rad * Y0 * c[0];
        else if (s.l === 1) sum += ((rad * Y1) / r) * (c[0] * x + c[1] * y + c[2] * z);
        else sum += ((rad * Y2) / (r * r)) * ((c[0] * (3 * z * z - r * r)) / 2 + R3 * ((c[1] * (x * x - y * y)) / 2 + c[2] * x * z + c[3] * y * z + c[4] * x * y));
      }
    }
    return sum;
  };
}
