// NMR spectrum simulation for the "nmr-spectrum" visualization type (pure functions, also used by the validation
// script). Chemical shifts and coupling constants are literature data from the item's data file; the code builds
// first-order multiplets (successive splitting, binomial intensities), the exact AB quartet, Lorentzian line shapes
// and DEPT phases.

export interface ProtonGroup {
  id: string;
  label: string;
  /** number of equivalent protons */
  n: number;
  /** chemical shift (ppm) */
  delta: number;
  /** couplings to sets of equivalent neighbours: J (Hz) and how many neighbours */
  couplings: { J: number; n: number }[];
}

export interface HMolecule {
  id: string;
  name: string;
  groups: ProtonGroup[];
  /** an AB pair (two protons, strongly coupled at low field) instead of first-order groups */
  ab?: { deltaA: number; deltaB: number; J: number };
  tbd?: boolean;
}

export interface CarbonSignal {
  id: string;
  label: string;
  delta: number;
  /** attached hydrogens */
  nH: 0 | 1 | 2 | 3;
  /** equivalent carbons */
  n?: number;
}

export interface CMolecule {
  id: string;
  name: string;
  carbons: CarbonSignal[];
  tbd?: boolean;
}

export type NmrData = { mode: 'H'; molecules: HMolecule[] } | { mode: 'C'; molecules: CMolecule[] };

export interface Line {
  /** position (ppm) */
  ppm: number;
  /** area */
  I: number;
  group: string;
}

/** first-order multiplet of one group: successive splitting, total area = number of protons */
export function multiplet(g: ProtonGroup, mhz: number): Line[] {
  let lines = [{ hz: 0, I: g.n }];
  for (const c of g.couplings)
    for (let k = 0; k < c.n; k++) lines = lines.flatMap((l) => [{ hz: l.hz - c.J / 2, I: l.I / 2 }, { hz: l.hz + c.J / 2, I: l.I / 2 }]);
  // merge coincident lines
  const merged = new Map<string, { hz: number; I: number }>();
  for (const l of lines) {
    const k = l.hz.toFixed(4);
    const m = merged.get(k);
    if (m) m.I += l.I;
    else merged.set(k, { ...l });
  }
  return [...merged.values()].map((l) => ({ ppm: g.delta + l.hz / mhz, I: l.I, group: g.id }));
}

/**
 * Exact AB spectrum (two spin-½ nuclei): centre ν₀, Δν = (δA − δB)·MHz, C = ½√(Δν² + J²); lines at
 * ν₀ ± (C ± J/2); the inner lines have intensity 1 + sin 2θ, the outer 1 − sin 2θ, sin 2θ = J / 2C (total area 2).
 */
export function abQuartet(a: { deltaA: number; deltaB: number; J: number }, mhz: number): Line[] {
  const dv = (a.deltaA - a.deltaB) * mhz;
  const C = 0.5 * Math.sqrt(dv * dv + a.J * a.J);
  const s2 = a.J / (2 * C);
  const v0 = ((a.deltaA + a.deltaB) / 2) * mhz;
  const L = (hz: number, I: number, g: string) => ({ ppm: (v0 + hz) / mhz, I: I / 2, group: g });
  return [L(C + a.J / 2, 1 - s2, 'A'), L(C - a.J / 2, 1 + s2, 'A'), L(-(C - a.J / 2), 1 + s2, 'B'), L(-(C + a.J / 2), 1 - s2, 'B')];
}

export function hLines(m: HMolecule, mhz: number): Line[] {
  return m.ab ? abQuartet(m.ab, mhz) : m.groups.flatMap((g) => multiplet(g, mhz));
}

/** Lorentzian spectrum on a ppm grid; half width at half height w (Hz) */
export function spectrum(lines: Line[], mhz: number, wHz: number, from: number, to: number, n = 2400) {
  const w = wHz / mhz;
  const xs = Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
  const ys = xs.map((x) => lines.reduce((s, l) => s + (l.I * w) / (Math.PI * ((x - l.ppm) ** 2 + w * w)), 0));
  return { xs, ys };
}

/** DEPT phase: decoupled (all positive), DEPT-90 (CH only), DEPT-135 (CH, CH₃ up; CH₂ down; C absent) */
export function deptSign(nH: number, mode: 'bb' | 'dept90' | 'dept135'): number {
  if (mode === 'bb') return 1;
  if (mode === 'dept90') return nH === 1 ? 1 : 0;
  return nH === 0 ? 0 : nH === 2 ? -1 : 1;
}

export function checkNmrData(d: unknown): string[] {
  const x = d as Partial<{ mode: string; molecules: unknown[] }> | undefined;
  if (!x || (x.mode !== 'H' && x.mode !== 'C') || !x.molecules?.length) return ['nmr-spectrum: data.mode 必须是 H 或 C，并给出分子'];
  return [];
}
