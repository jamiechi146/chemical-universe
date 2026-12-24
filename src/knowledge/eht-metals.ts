// Extended Hückel parameters for transition-metal complexes (H in eV, Slater exponents; d orbitals double-ζ).
// Source: parameter file eht_parms.dat of the program YAeHMOP (G. A. Landrum, github.com/greglandrum/yaehmop,
// tightbind/eht_parms.dat). The file does not name the original papers of the single entries: to be verified.
// Main-group elements keep the values of eht-params.ts (Albright, charts 1.3 and 2.9). With them the HOMO of CO has
// its larger part on C, as it must; with the main-group values of the YAeHMOP file it would be on O.
import type { Shell } from './eht.ts';
import { VALENCE } from './eht-params.ts';

const sp = (n: number, Hs: number, zs: number, Hp: number, zp: number): Shell[] => [{ n, l: 0, H: Hs, z: zs }, { n, l: 1, H: Hp, z: zp }];
// the file lists some d contractions unnormalised (Ni, Mo, Ta, W, Re: ⟨d|d⟩ = 1.07 … 1.25); both coefficients are divided by √⟨d|d⟩
const tm = (n: number, Hs: number, zs: number, Hp: number, zp: number, Hd: number, z: number, z2: number, c1: number, c2: number): Shell[] => {
  const q = Math.sqrt(c1 * c1 + c2 * c2 + 2 * c1 * c2 * ((2 * Math.sqrt(z * z2)) / (z + z2)) ** (2 * n - 1));
  return [...sp(n, Hs, zs, Hp, zp), { n: n - 1, l: 2, H: Hd, z, z2, c1: c1 / q, c2: c2 / q }];
};

export const COMPLEX_PAR: Record<string, Shell[]> = {
  ...VALENCE,
  Ti: tm(4, -8.97, 1.075, -5.44, 1.075, -10.81, 4.55, 1.4, 0.4206, 0.7839),
  V: tm(4, -8.81, 1.3, -5.52, 1.3, -11.0, 4.75, 1.7, 0.4755, 0.7052),
  Cr: tm(4, -8.66, 1.7, -5.24, 1.7, -11.22, 4.95, 1.8, 0.506, 0.675),
  Mn: tm(4, -9.75, 0.97, -5.89, 0.97, -11.67, 5.15, 1.7, 0.5139, 0.6929),
  Fe: tm(4, -9.1, 1.9, -5.32, 1.9, -12.6, 5.35, 2.0, 0.5505, 0.626),
  Co: tm(4, -9.21, 2.0, -5.29, 2.0, -13.18, 5.55, 2.1, 0.568, 0.606),
  Ni: tm(4, -10.95, 2.1, -6.27, 2.1, -14.2, 5.75, 2.3, 0.5683, 0.6292),
  Zr: tm(5, -9.87, 1.817, -6.76, 1.776, -11.18, 3.835, 1.505, 0.621, 0.5769),
  Mo: tm(5, -8.34, 1.96, -5.24, 1.9, -10.5, 4.54, 1.9, 0.6097, 0.6097),
  Ta: tm(6, -10.1, 2.28, -6.86, 2.241, -12.1, 4.762, 1.938, 0.6815, 0.6815),
  W: tm(6, -8.26, 2.341, -5.17, 2.309, -10.37, 4.982, 2.068, 0.694, 0.5631),
  Re: tm(6, -9.36, 2.398, -5.96, 2.372, -12.66, 5.343, 2.277, 0.6662, 0.591),
  Pt: tm(6, -9.077, 2.554, -5.475, 2.554, -12.59, 6.013, 2.696, 0.6334, 0.5513),
};
/** wording for the conventions of the items */
export const COMPLEX_PAR_SOURCE = '主族元素的轨道能量和 Slater 指数取自 Albright 一书的图表 2.9 和 1.3。金属的数值取自程序 YAeHMOP 的参数文件 eht_parms.dat（G. A. Landrum，github.com/greglandrum/yaehmop）；该文件没有注明每个数值的原始文献（待核实）';
