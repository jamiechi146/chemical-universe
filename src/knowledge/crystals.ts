// Crystal structures of the type "crystal-cell": lattice parameters and coordinates as published. The entries were
// read in the Crystallography Open Database (COD number) or in the search record named in `source`.
import type { Crystal, V3 } from './crystal.ts';

const cubic = (a: number) => ({ a, b: a, c: a, al: 90, be: 90, ga: 90 });
const hex = (a: number, c: number) => ({ a, b: a, c, al: 90, be: 90, ga: 120 });
const F: V3[] = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
const Q: V3 = [0.25, 0.25, 0.25];
const H: V3 = [0.5, 0.5, 0.5];
const T3 = 1 / 3;
const S3 = 2 / 3;
/** crystal radii (Å), six-coordinate: Miessler 5e, tables 2.9 and 2.12 */
export const R_ION: Record<string, number> = { Li: 0.9, Na: 1.16, Cs: 1.81, Mg: 0.86, Ca: 1.14, Sr: 1.32, Al: 0.68, Zn: 0.88, F: 1.19, Cl: 1.67, O: 1.26, S: 1.7, Ti: 0.75 };
// radii typed directly in an entry (Ag, Fe, Si) are not tabulated ones: shortest distance minus the anion radius above
const r = (...e: string[]) => Object.fromEntries(e.map((x) => [x, R_ION[x]]));
/** van der Waals radii (Å), Bondi 1964 */
const VDW = { C: 1.7, O: 1.52, P: 1.8, S: 1.8 };
const WY = 'R. W. G. Wyckoff, Crystal Structures, 2nd ed., vol. 1, Interscience, 1963';
/** positions of the spinel type (Fd-3m, origin at the centre of symmetry); F centring separately */
const SPINEL = ['x,y,z', '3/4-x,1/4-y,1/2+z', '1/4-x,1/2+y,3/4-z', '1/2+x,3/4-y,1/4-z', '3/4+y,1/4+x,1/2-z', '-x,-y,-z', '1/4+x,1/2-y,3/4+z', '1/2-x,3/4+y,1/4+z'];
const bccT: V3[] = [];
for (const z of [0, 0.5]) for (const [p, q] of [[0.5, 0.25], [0.5, 0.75], [0.25, 0.5], [0.75, 0.5]]) if (z === 0) bccT.push([p, q, 0], [p, 0, q], [0, p, q]);
const fccT: V3[] = [0.25, 0.75].flatMap((x) => [0.25, 0.75].flatMap((y) => [0.25, 0.75].map((z): V3 => [x, y, z])));
const fccO: V3[] = [H, [0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5]];

const LIST: Crystal[] = [
  { id: 'po', Z: 1, formula: [['Po', 1]], cell: cubic(3.345), sites: [{ el: 'Po', at: [0, 0, 0] }], bonds: [['Po', 'Po', 3.6]], holes: { C: [H] }, cn: { Po: 6 }, source: 'W. H. Beamer, C. R. Maxwell, J. Chem. Phys. 1949, 17, 1293（COD 1509138）' },
  { id: 'fe', Z: 2, formula: [['Fe', 1]], cell: cubic(2.8665), sites: [{ el: 'Fe', at: [0, 0, 0] }, { el: 'Fe', at: H }], bonds: [['Fe', 'Fe', 2.6]], holes: { T: bccT }, cn: { Fe: 8 }, source: WY + '（α-Fe，COD 9008536）' },
  { id: 'cu', Z: 4, formula: [['Cu', 1]], cell: cubic(3.61496), sites: [{ el: 'Cu', at: [0, 0, 0] }], cen: F, bonds: [['Cu', 'Cu', 2.7]], holes: { T: fccT, O: fccO }, cn: { Cu: 12 }, source: WY + '（COD 9008468）' },
  // origin moved to an atom: published position (1/3, 2/3, 1/4)
  { id: 'mg', Z: 2, formula: [['Mg', 1]], cell: hex(3.20927, 5.21033), sites: [{ el: 'Mg', at: [0, 0, 0] }, { el: 'Mg', at: [T3, S3, 0.5] }], bonds: [['Mg', 'Mg', 3.3]], holes: { O: [[S3, T3, 0.25], [S3, T3, 0.75]] }, cn: { Mg: 12 }, source: WY + '（COD 9008506）' },
  { id: 'nacl', Z: 4, formula: [['Na', 1], ['Cl', 1]], cell: cubic(5.6401), sites: [{ el: 'Cl', at: [0, 0, 0], q: -1 }, { el: 'Na', at: H, q: 1 }], cen: F, bonds: [['Na', 'Cl', 2.9]], radii: r('Na', 'Cl'), cn: { Na: 6, Cl: 6 }, source: 'D. Walker et al., Am. Mineral. 2004, 89, 204（COD 9003308）' },
  { id: 'agcl', Z: 4, formula: [['Ag', 1], ['Cl', 1]], cell: cubic(5.47), sites: [{ el: 'Cl', at: [0, 0, 0], q: -1 }, { el: 'Ag', at: H, q: 1 }], cen: F, bonds: [['Ag', 'Cl', 2.9]], radii: { Ag: 1.07, Cl: 1.67 }, cn: { Ag: 6, Cl: 6 }, source: WY + '（COD 9008597）' },
  { id: 'wustite', Z: 4, formula: [['Fe', 1], ['O', 1]], cell: cubic(4.3108), sites: [{ el: 'O', at: [0, 0, 0], q: -2 }, { el: 'Fe', at: H, q: 2 }], cen: F, bonds: [['Fe', 'O', 2.3]], radii: { Fe: 0.9, O: 1.26 }, cn: { Fe: 6, O: 6 }, source: WY + '（COD 9008636）' },
  { id: 'cscl', Z: 1, formula: [['Cs', 1], ['Cl', 1]], cell: cubic(4.123), sites: [{ el: 'Cl', at: [0, 0, 0], q: -1 }, { el: 'Cs', at: H, q: 1 }], bonds: [['Cs', 'Cl', 3.7]], radii: r('Cs', 'Cl'), cn: { Cs: 8, Cl: 8 }, source: WY + '（COD 9008789）' },
  { id: 'sphalerite', Z: 4, formula: [['Zn', 1], ['S', 1]], cell: cubic(5.4093), sites: [{ el: 'S', at: [0, 0, 0], q: -2 }, { el: 'Zn', at: Q, q: 2 }], cen: F, bonds: [['Zn', 'S', 2.5]], radii: r('Zn', 'S'), cn: { Zn: 4, S: 4 }, source: 'B. J. Skinner, Am. Mineral. 1961, 46, 1399' },
  // origin moved to S; published positions Zn (1/3, 2/3, 0), S (1/3, 2/3, 0.3748)
  { id: 'wurtzite', Z: 2, formula: [['Zn', 1], ['S', 1]], cell: hex(3.8227, 6.2607), sites: [{ el: 'S', at: [0, 0, 0], q: -2 }, { el: 'S', at: [T3, S3, 0.5], q: -2 }, { el: 'Zn', at: [0, 0, 0.6252], q: 2 }, { el: 'Zn', at: [T3, S3, 0.1252], q: 2 }], bonds: [['Zn', 'S', 2.5]], radii: r('Zn', 'S'), cn: { Zn: 4, S: 4 }, source: 'E. H. Kisi, M. M. Elcombe, Acta Crystallogr. C 1989, 45, 1867, doi:10.1107/S0108270189004269（COD 1100044）' },
  { id: 'fluorite', Z: 4, formula: [['Ca', 1], ['F', 2]], cell: cubic(5.46295), sites: [{ el: 'Ca', at: [0, 0, 0], q: 2 }, { el: 'F', at: Q, q: -1 }, { el: 'F', at: [0.75, 0.75, 0.75], q: -1 }], cen: F, bonds: [['Ca', 'F', 2.5]], radii: r('Ca', 'F'), cn: { Ca: 8, F: 4 }, source: WY + '（COD 9009005）' },
  { id: 'li2o', Z: 4, formula: [['Li', 2], ['O', 1]], cell: cubic(4.619), sites: [{ el: 'O', at: [0, 0, 0], q: -2 }, { el: 'Li', at: Q, q: 1 }, { el: 'Li', at: [0.75, 0.75, 0.75], q: 1 }], cen: F, bonds: [['Li', 'O', 2.2]], radii: r('Li', 'O'), cn: { Li: 4, O: 8 }, source: WY + '（COD 9009059）' },
  { id: 'co2', Z: 4, formula: [['C', 1], ['O', 2]], cell: cubic(5.624), sites: [{ el: 'C', at: [0, 0, 0] }, { el: 'O', at: [0.1185, 0.1185, 0.1185] }], ops: ['x,y,z', '1/2-x,-y,1/2+z', '-x,1/2+y,1/2-z', '1/2+x,1/2-y,-z', '-x,-y,-z', '1/2+x,y,1/2-z', 'x,1/2-y,1/2+z', '1/2-x,1/2+y,z'], bonds: [['C', 'O', 1.3]], molecular: true, radii: VDW, cn: { C: 2, O: 1 }, source: 'A. Simon, K. Peters, Acta Crystallogr. B 1980, 36, 2750, doi:10.1107/S0567740880009879（150 K，COD 9007643）' },
  { id: 'diamond', Z: 8, formula: [['C', 1]], cell: cubic(3.56658), sites: [{ el: 'C', at: [0, 0, 0] }, { el: 'C', at: Q }], cen: F, bonds: [['C', 'C', 1.7]], cn: { C: 4 }, source: 'T. Yamanaka, S. Morimoto, Acta Crystallogr. B 1996, 52, 232（COD 2101499）' },
  { id: 'graphite', Z: 4, formula: [['C', 1]], cell: hex(2.464, 6.711), sites: [{ el: 'C', at: [0, 0, 0.25] }, { el: 'C', at: [T3, S3, 0.25] }, { el: 'C', at: [0, 0, 0.75] }, { el: 'C', at: [S3, T3, 0.75] }], bonds: [['C', 'C', 1.6]], radii: VDW, rep: [4, 4, 1], cn: { C: 3 }, source: 'P. Trucano, R. Chen, Nature 1975, 258, 136, doi:10.1038/258136a0（COD 9011577）' },
  { id: 'p-white', Z: 6, formula: [['P', 4]], cell: { a: 11.45, b: 5.503, c: 11.261, al: 71.84, be: 90.37, ga: 71.56 },
    sites: ([[0.67802, 0.3937, 0.00247], [0.52922, 0.88513, 0.17722], [0.18938, 0.92202, 0.05123], [0.55505, 0.84909, 0.3736], [0.02641, 0.34671, 0.3149], [0.87186, 0.35722, 0.01126], [0.67157, 0.53535, 0.30808], [0.4775, 0.58127, 0.31956], [0.13526, 0.55621, 0.37416], [0.81346, 0.05347, 0.14518], [0.14244, 0.15713, 0.49419], [0.22608, 0.20514, 0.31893]] as V3[]).map((at) => ({ el: 'P', at })),
    ops: ['x,y,z', '-x,-y,-z'], bonds: [['P', 'P', 2.4]], molecular: true, radii: VDW, rep: [1, 2, 1], cn: { P: 3 }, source: 'A. Simon, H. Borrmann, H. Craubner, Phosphorus Sulfur Relat. Elem. 1987, 30, 507, doi:10.1080/03086648708080631（β 型，158 K，COD 9013110）' },
  { id: 'p-black', Z: 8, formula: [['P', 1]], cell: { a: 3.3133, b: 10.473, c: 4.374, al: 90, be: 90, ga: 90 }, sites: [{ el: 'P', at: [0, 0.1034, 0.0806] }],
    ops: ['x,y,z', 'x,1/2-y,1/2+z', '-x,1/2+y,1/2-z', 'x,-y,-z'], cen: [[0, 0, 0], [0.5, 0.5, 0]], bonds: [['P', 'P', 2.4]], radii: VDW, rep: [4, 1, 3], cn: { P: 3 }, source: 'L. Cartz et al., J. Chem. Phys. 1979, 71, 1718, doi:10.1063/1.438523（COD 9012486）' },
  { id: 's8', Z: 16, formula: [['S', 8]], cell: { a: 10.4646, b: 12.866, c: 24.486, al: 90, be: 90, ga: 90 },
    sites: ([[0.85584, -0.04733, -0.04854], [0.70733, -0.02023, 0.00409], [0.78415, 0.03022, 0.07623], [0.78596, -0.09232, 0.12947]] as V3[]).map((at) => ({ el: 'S', at })),
    ops: ['x,y,z', '3/4+x,-y,3/4+z', '3/4-x,y,3/4-z', '-x,3/4+y,3/4+z', 'x,3/4-y,3/4-z', '3/4+x,3/4+y,-z', '3/4-x,3/4-y,z', '-x,-y,-z'], cen: F, bonds: [['S', 'S', 2.2]], molecular: true, radii: VDW, rep: [1, 1, 1], cn: { S: 2 }, source: 'S. J. Rettig, J. Trotter, Acta Crystallogr. C 1987, 43, 2260, doi:10.1107/S0108270187088152（298 K，COD 9011362）' },
  { id: 'rutile', Z: 2, formula: [['Ti', 1], ['O', 2]], cell: { a: 4.593, b: 4.593, c: 2.959, al: 90, be: 90, ga: 90 }, sites: [{ el: 'Ti', at: [0, 0, 0], q: 4 }, { el: 'O', at: [0.3051, 0.3051, 0], q: -2 }],
    ops: ['x,y,z', '-x,-y,z', '1/2+x,1/2-y,1/2+z', '1/2-x,1/2+y,1/2+z'], bonds: [['Ti', 'O', 2.1]], radii: r('Ti', 'O'), rep: [2, 2, 3], cn: { Ti: 6, O: 3 }, source: 'E. P. Meagher, G. A. Lager, Can. Mineral. 1979, 17, 77（COD 9004141）' },
  { id: 'perovskite', Z: 1, formula: [['Sr', 1], ['Ti', 1], ['O', 3]], cell: cubic(3.90528), sites: [{ el: 'Sr', at: H, q: 2 }, { el: 'Ti', at: [0, 0, 0], q: 4 }, { el: 'O', at: [0.5, 0, 0], q: -2 }, { el: 'O', at: [0, 0.5, 0], q: -2 }, { el: 'O', at: [0, 0, 0.5], q: -2 }], bonds: [['Ti', 'O', 2.1], ['Sr', 'O', 2.9]], radii: r('Sr', 'Ti', 'O'), cn: { Sr: 12, Ti: 6, O: 6 }, source: 'R. H. Mitchell, A. R. Chakhmouradian, P. M. Woodward, Phys. Chem. Miner. 2000, 27, 583, doi:10.1007/s002690000103（SrTiO₃，COD 9006864）' },
  { id: 'spinel', Z: 8, formula: [['Mg', 1], ['Al', 2], ['O', 4]], cell: cubic(8.08435), sites: [{ el: 'Mg', at: [0.125, 0.125, 0.125], q: 2 }, { el: 'Al', at: H, q: 3 }, { el: 'O', at: [0.26148, 0.26148, 0.26148], q: -2 }], ops: SPINEL, cen: F, bonds: [['Mg', 'O', 2.1], ['Al', 'O', 2.1]], radii: r('Mg', 'Al', 'O'), rep: [1, 1, 1], cn: { Mg: 4, Al: 6, O: 4 }, source: 'R. C. Peterson, G. A. Lager, R. L. Hitterman, Am. Mineral. 1991, 76, 1455（293 K，COD 9001364）' },
  { id: 'magnetite', Z: 8, formula: [['Fe', 3], ['O', 4]], cell: cubic(8.3941), sites: [{ el: 'Fe', s: 'T', at: [0.125, 0.125, 0.125], q: 3 }, { el: 'Fe', s: 'O', at: H, q: 2.5 }, { el: 'O', at: [0.2549, 0.2549, 0.2549], q: -2 }], ops: SPINEL, cen: F, bonds: [['Fe', 'O', 2.2]], radii: { Fe: 0.8, O: 1.26 }, rep: [1, 1, 1], cn: { FeT: 4, FeO: 6, O: 4 }, source: 'M. E. Fleet, Acta Crystallogr. B 1981, 37, 917, doi:10.1107/S0567740881004597（COD 9007644）' },
  { id: 'quartz', Z: 3, formula: [['Si', 1], ['O', 2]], cell: hex(4.916, 5.4054), sites: [{ el: 'Si', at: [0.4697, 0, 0], q: 4 }, { el: 'O', at: [0.4135, 0.2669, 0.1191], q: -2 }], ops: ['x,y,z', 'y,x,2/3-z', '-y,x-y,2/3+z', '-x,-x+y,1/3-z', '-x+y,-x,1/3+z', 'x-y,-y,-z'], bonds: [['Si', 'O', 1.8]], radii: { Si: 0.35, O: 1.26 }, rep: [2, 2, 2], cn: { Si: 4, O: 2 }, source: 'L. Levien, C. T. Prewitt, D. J. Weidner, Am. Mineral. 1980, 65, 920（COD 9000775）' },
];
export const CRYSTALS: Record<string, Crystal> = Object.fromEntries(LIST.map((k) => [k.id, k]));
