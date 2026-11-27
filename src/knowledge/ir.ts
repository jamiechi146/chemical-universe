// Infrared spectroscopy for the "ir-spectrum" visualization type (pure functions, also used by the validation
// script). Band positions are literature data (item data file); computed here: IR activity of normal modes from
// the change of the dipole moment (point charges), the number of normal modes, and Hooke's-law wavenumbers
// ν̃ = (1/2πc)·√(k/μ) including the effect of replacing H by D.

export const AMU = 1.66053907e-27;
export const C_CM = 2.99792458e10;
export const MASSES: Record<string, number> = { H: 1.00783, D: 2.0141, C: 12, N: 14.00307, O: 15.99491 };

export const reduced = (a: string, b: string) => (MASSES[a] * MASSES[b]) / (MASSES[a] + MASSES[b]);
/** Hooke: wavenumber (cm⁻¹) of a diatomic oscillator with force constant k (N/m) and atoms a, b */
export const hooke = (k: number, a: string, b: string) => Math.sqrt(k / (reduced(a, b) * AMU)) / (2 * Math.PI * C_CM);

export interface ModeAtom {
  el: string;
  x: number;
  y: number;
  /** partial charge (illustrative) */
  q: number;
}

export interface NormalMode {
  id: string;
  label: string;
  /** observed fundamental (gas phase, cm⁻¹) */
  nu: number;
  /** displacement of each atom (Å, schematic amplitude) */
  d: [number, number][];
  /** degeneracy (2 for the bend of a linear molecule) */
  deg?: number;
}

export interface ModeMolecule {
  id: string;
  name: string;
  linear: boolean;
  atoms: ModeAtom[];
  modes: NormalMode[];
}

/** change of the dipole moment along a mode: Σ qᵢ dᵢ (charge × Å); zero → IR inactive */
export function dipoleChange(m: ModeMolecule, mode: NormalMode): number {
  const dx = m.atoms.reduce((s, a, i) => s + a.q * mode.d[i][0], 0);
  const dy = m.atoms.reduce((s, a, i) => s + a.q * mode.d[i][1], 0);
  return Math.hypot(dx, dy);
}
export const irActive = (m: ModeMolecule, mode: NormalMode) => dipoleChange(m, mode) > 1e-6;

/** the centre of mass must not move in a vibration: Σ mᵢ dᵢ = 0 */
export function comShift(m: ModeMolecule, mode: NormalMode): number {
  const sx = m.atoms.reduce((s, a, i) => s + MASSES[a.el] * mode.d[i][0], 0);
  const sy = m.atoms.reduce((s, a, i) => s + MASSES[a.el] * mode.d[i][1], 0);
  return Math.hypot(sx, sy);
}

export interface Band {
  id: string;
  /** assignment (content) */
  label: string;
  /** range (cm⁻¹) from correlation tables */
  from: number;
  to: number;
  /** relative depth 0–1 and width style (illustrative) */
  strength: number;
  broad?: boolean;
  /** the bond, for the Hooke estimate: atoms and an illustrative force constant (N/m) */
  bond?: { a: string; b: string; k: number };
}

export interface GroupMolecule {
  id: string;
  name: string;
  bands: Band[];
}

export type IrData = { modes: ModeMolecule[]; molecules: GroupMolecule[] };

export function checkIrData(d: unknown): string[] {
  const x = d as Partial<IrData> | undefined;
  if (!x?.modes?.length || !x.molecules?.length) return ['ir-spectrum: modes 与 molecules 不能为空'];
  const out: string[] = [];
  for (const m of x.modes) for (const md of m.modes) if (md.d.length !== m.atoms.length) out.push(`ir-spectrum: ${m.id}/${md.id} 位移个数与原子数不符`);
  for (const g of x.molecules) for (const b of g.bands) if (!(b.from < b.to)) out.push(`ir-spectrum: ${g.id}/${b.id} 范围无效`);
  return out;
}
