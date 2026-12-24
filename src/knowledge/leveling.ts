// Leveling and discrimination windows of solvents and the Hammett acidity function (pure functions, no DOM).
// All solvents are put on the aqueous pKa scale by one anchor (the pKa in water of the solvent's own cation or of the
// solvent itself) and the ion product; ion pairing and solvation differ between solvents, so edges are qualitative.

export interface Solvent {
  id: string;
  label: string;
  /** strongest acid and strongest base that can exist in the solvent */
  cation: string; anion: string;
  /** −lg of the ion product */
  pKion: number;
  /** aqueous pKa of the cation ('low') or of the solvent as an acid ('high'), or H₀ of the pure solvent, the middle of its window ('mid') */
  anchor: { edge: 'low' | 'high' | 'mid'; pKa: number };
  source: string;
}
export interface LevAcid { id: string; label: string; pKa: number; approx?: boolean; source: string; /** measured ionization constants in other solvents */ measured?: Record<string, { K: number; source: string }>; /** behaviour known from another observation, where the common scale fails */ known?: Record<string, { fate: Fate; source: string }> }
export interface Medium { id: string; label: string; /** H₀, or its range when it depends on the composition */ H0: [number, number]; source: string }
export interface LevelingData { mode: 'leveling'; solvents: Solvent[]; acids: LevAcid[]; media: Medium[] }

/** [aqueous pKa of the strongest acid, aqueous pKa of the solvent] */
export const windowOf = (s: Solvent): [number, number] => (s.anchor.edge === 'low' ? [s.anchor.pKa, s.anchor.pKa + s.pKion] : s.anchor.edge === 'mid' ? [s.anchor.pKa - s.pKion / 2, s.anchor.pKa + s.pKion / 2] : [s.anchor.pKa - s.pKion, s.anchor.pKa]);
export type Fate = 'leveled' | 'partial' | 'weak';
export function fate(s: Solvent, a: LevAcid): Fate {
  const m = a.measured?.[s.id];
  if (m) return m.K > 1 ? 'leveled' : 'partial';
  const known = a.known?.[s.id];
  if (known) return known.fate;
  const [lo, hi] = windowOf(s);
  return a.pKa < lo ? 'leveled' : a.pKa > hi ? 'weak' : 'partial';
}
/** lg([BH⁺]/[B]) of an indicator in a medium: H₀ = pK(BH⁺) − lg([BH⁺]/[B]) */
export const lgRatio = (pK: number, H0: number) => pK - H0;
export const protonated = (pK: number, H0: number) => 1 / (1 + 10 ** (H0 - pK));

export function checkLeveling(d: LevelingData): string[] {
  const out: string[] = [];
  if (!d.solvents.length || !d.acids.length || !d.media.length) out.push('pka-ladder: leveling 数据不全');
  for (const x of [...d.solvents, ...d.acids, ...d.media]) if (!x.source) out.push(`pka-ladder: ${x.id} 缺少出处`);
  for (const m of d.media) if (!(m.H0[0] >= m.H0[1])) out.push(`pka-ladder: ${m.id} 的 H₀ 范围应从弱到强`);
  return out;
}
