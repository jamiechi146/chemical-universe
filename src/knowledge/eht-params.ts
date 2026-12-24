// Valence-shell parameters of main-group elements for extended Hückel calculations.
//   H   orbital energy = state-averaged experimental ionization potential with a minus sign (eV):
//       Albright, Burdett, Whangbo, Orbital Interactions in Chemistry, 2nd ed., chart 2.9 (after Allen); the same
//       data as Miessler 5th ed., table 5.2 (Mann, Meek, Allen, J. Am. Chem. Soc. 2000, 122, 2780).
//       2p of Li and Be are calculated values (marked with an asterisk there).
//   z   energy-optimised Slater exponent, same book, chart 1.3. It has no entry for 2p of Li and Be: the 2s
//       exponent is used for both shells (our assumption).
import type { Shell } from './eht.ts';

const sp = (n: number, Hs: number, zs: number, Hp: number, zp: number): Shell[] => [{ n, l: 0, H: Hs, z: zs }, { n, l: 1, H: Hp, z: zp }];

export const VALENCE: Record<string, Shell[]> = {
  H: [{ n: 1, l: 0, H: -13.6, z: 1.3 }],
  Li: sp(2, -5.4, 0.64, -3.6, 0.64),
  Be: sp(2, -9.3, 0.96, -6.1, 0.96),
  B: sp(2, -14.0, 1.29, -8.3, 1.21),
  C: sp(2, -19.4, 1.61, -10.7, 1.57),
  N: sp(2, -25.5, 1.92, -13.2, 1.92),
  O: sp(2, -32.4, 2.24, -15.8, 2.23),
  F: sp(2, -40.2, 2.56, -18.6, 2.55),
  Ne: sp(2, -48.5, 2.88, -21.6, 2.88),
  P: sp(3, -18.8, 1.88, -9.6, 1.63),
  S: sp(3, -22.7, 2.12, -11.6, 1.83),
  Cl: sp(3, -25.2, 2.36, -13.7, 2.04),
  Xe: sp(5, -23.4, 2.84, -12.6, 2.48),
};

/** valence electrons of the neutral atom */
export const VALENCE_E: Record<string, number> = { H: 1, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Ne: 8, P: 5, S: 6, Cl: 7, Xe: 8 };
