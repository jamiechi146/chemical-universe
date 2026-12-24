// Photoelectron spectra (pure functions; also run by scripts/checks/photoelectron-spectrum.ts).
//   band position   adiabatic ionization energy (0–0 line) from the literature
//   vibrations      I(v') ∝ |⟨v'|0⟩|² of harmonic oscillators: displaced by the change of bond length and with
//                   the wavenumbers of molecule and ion (diatomics), or a single mode with a given Huang–Rhys
//                   factor S = (I_vertical − I_adiabatic)/ħω (polyatomics, illustration)
//   area            number of electrons in the orbital; split by spin multiplicity for open-shell molecules
//   line shape      Gaussian, full width at half maximum = resolution (combined with the natural width)

export const EV_CM = 8065.544; // cm⁻¹ per eV
/** photon energies in eV (Albright et al., section 6.5) */
export const LAMPS = { HeI: 21.1, HeII: 40.8 } as const;
export type Lamp = keyof typeof LAMPS;

export interface PesBand {
  id: string;
  /** orbital that loses the electron (names of the mo-diagram items) */
  orbital: string;
  /** state of the ion */
  state: string;
  /** electrons in the orbital */
  electrons: number;
  /** share of the orbital's intensity (open shells: ratio of the spin multiplicities); default 1 */
  part?: number;
  /** adiabatic ionization energy, eV */
  ie: number;
  /** vibration of the ion, cm⁻¹ */
  w?: number;
  /** bond length of the ion, Å */
  re?: number;
  /** Huang–Rhys factor instead of w0, re0, re (illustrative) */
  S?: number;
  /** natural width, eV (illustrative) */
  width?: number;
  /** what the numbers come from */
  source: string;
  note: string;
}
export interface PesMolecule {
  id: string;
  name: string;
  /** neutral molecule: wavenumber cm⁻¹, bond length Å, reduced mass u (diatomics) */
  w0?: number;
  re0?: number;
  mu?: number;
  /** occupied valence orbitals from high to low */
  orbitals: { id: string; n: number }[];
  openShell?: boolean;
  /** occupied orbitals without a usable value */
  missing?: { orbital: string; why: string }[];
  bands: PesBand[];
  note: string;
}
export interface PesSpectrumData { molecules: PesMolecule[]; fwhm: [number, number, number] }

const VMAX = 24;
const cache = new Map<string, number[]>();
/** |⟨v'|0⟩|² for v' = 0 … VMAX; d in Å, w in cm⁻¹, mu in u */
export function franckCondon(w0: number, w1: number, d: number, mu: number): number[] {
  const k = [w0, w1, d, mu].join();
  const hit = cache.get(k);
  if (hit) return hit;
  // oscillator length √(ħ/μω) in Å
  const len = (w: number) => 5.80649 / Math.sqrt(mu * w);
  const a = len(w0);
  const b = len(w1);
  const lo = -7 * a;
  const hi = 7 * a;
  const N = 1400;
  const h = (hi - lo) / N;
  const out = new Array<number>(VMAX + 1).fill(0);
  for (let i = 0; i <= N; i++) {
    const x = lo + i * h;
    const g = Math.exp(-(x * x) / (2 * a * a)) / Math.sqrt(a * Math.sqrt(Math.PI));
    const y = (x - d) / b;
    // normalised Hermite functions by recursion
    let p0 = 0;
    let p1 = Math.exp((-y * y) / 2) / Math.sqrt(b * Math.sqrt(Math.PI));
    for (let v = 0; v <= VMAX; v++) {
      out[v] += g * p1 * h;
      [p0, p1] = [p1, Math.sqrt(2 / (v + 1)) * y * p1 - Math.sqrt(v / (v + 1)) * p0];
    }
  }
  const r = out.map((s) => s * s);
  cache.set(k, r);
  return r;
}
/** Poisson distribution e^(−S) S^v / v! (equal wavenumbers) */
export function poisson(S: number): number[] {
  const out = [Math.exp(-S)];
  for (let v = 1; v <= VMAX; v++) out.push((out[v - 1] * S) / v);
  return out;
}

export interface Line { v: number; E: number; I: number }
/** vibrational lines of a band; intensities add up to (almost) 1 */
export function lines(m: PesMolecule, b: PesBand): Line[] {
  if (!b.w) return [{ v: 0, E: b.ie, I: 1 }];
  const f = b.S !== undefined ? poisson(b.S) : franckCondon(m.w0!, b.w, b.re! - m.re0!, m.mu!);
  return f.map((I, v) => ({ v, E: b.ie + (v * b.w!) / EV_CM, I }));
}
export const strongest = (l: Line[]): Line => l.reduce((a, x) => (x.I > a.I ? x : a));
/** centre of gravity of a band = vertical ionization energy in the harmonic model */
export const vertical = (l: Line[]): number => l.reduce((s, x) => s + x.E * x.I, 0) / l.reduce((s, x) => s + x.I, 0);

export function intensity(m: PesMolecule, fwhm: number, hv: number, E: number, only?: string): number {
  if (E > hv) return 0;
  let y = 0;
  for (const b of m.bands) {
    if (only && b.id !== only) continue;
    const s = Math.hypot(fwhm, b.width ?? 0) / 2.354820045;
    for (const l of lines(m, b)) {
      if (l.E > hv) continue;
      const q = (E - l.E) / s;
      if (Math.abs(q) < 7) y += (b.electrons * (b.part ?? 1) * l.I * Math.exp(-q * q / 2)) / (s * Math.sqrt(2 * Math.PI));
    }
  }
  return y;
}
/** relative change of the wavenumber on ionization (undefined for polyatomic illustrations) */
export const shift = (m: PesMolecule, b: PesBand): number | undefined => (b.w && m.w0 ? b.w / m.w0 - 1 : undefined);
/** bonding character of the orbital read from the change of the wavenumber */
export const character = (x: number): 'b' | 'n' | 'a' => (x < -0.1 ? 'b' : x > 0.1 ? 'a' : 'n');

export function checkPesSpectrum(d: unknown): string[] {
  const x = d as Partial<PesSpectrumData>;
  if (!x.molecules?.length || !x.fwhm) return ['photoelectron-spectrum: 缺少分子或分辨率范围'];
  const out: string[] = [];
  for (const m of x.molecules)
    for (const b of m.bands) {
      const w = `photoelectron-spectrum: ${m.name} ${b.id}`;
      if (!b.source || !b.note) out.push(`${w} 缺少出处或说明`);
      if (!m.orbitals.some((o) => o.id === b.orbital && o.n === b.electrons)) out.push(`${w} 的轨道 ${b.orbital} 不在占据轨道表中，或电子数不符`);
      if (b.w && b.S === undefined && !(m.w0 && m.re0 && m.mu && b.re)) out.push(`${w} 缺少计算 Franck–Condon 因子的数据`);
    }
  return out;
}
