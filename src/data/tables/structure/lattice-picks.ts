// Halides and ions of the table of lattice and hydration enthalpies. Content of this site: the selection and the
// remarks (CC BY 4.0). Every number is computed (src/tables/lattice.ts) from ΔfH° of the NBS tables.
import type { CrystalClass, CrystalPick, IonPick } from '../nbs/types.ts';

export const CRYSTAL_CLASSES: Record<CrystalClass, string> = {
  f1: '1∶1 氟化物', cl1: '1∶1 氯化物', br1: '1∶1 溴化物', i1: '1∶1 碘化物', cl2: '1∶2 氯化物', f2: '1∶2 氟化物',
};
/** ions of the hydration part, by charge */
export const ION_CLASSES: Record<string, string> = { '1': '1+', '2': '2+', '3': '3+', '-1': '1−' };

const METAL: Record<string, [zh: string, en: string]> = {
  Li: ['锂', 'Lithium'], Na: ['钠', 'Sodium'], K: ['钾', 'Potassium'], Rb: ['铷', 'Rubidium'], Cs: ['铯', 'Caesium'], Ag: ['银', 'Silver'], Tl: ['铊', 'Thallium'], Cu: ['铜', 'Copper'],
  Mg: ['镁', 'Magnesium'], Ca: ['钙', 'Calcium'], Sr: ['锶', 'Strontium'], Ba: ['钡', 'Barium'], V: ['钒', 'Vanadium'], Cr: ['铬', 'Chromium'], Mn: ['锰', 'Manganese'], Fe: ['铁', 'Iron'], Co: ['钴', 'Cobalt'], Ni: ['镍', 'Nickel'], Zn: ['锌', 'Zinc'],
  Cd: ['镉', 'Cadmium'], Hg: ['汞', 'Mercury'], Pb: ['铅', 'Lead'], Al: ['铝', 'Aluminium'], Sc: ['钪', 'Scandium'], Ga: ['镓', 'Gallium'], La: ['镧', 'Lanthanum'], Lu: ['镥', 'Lutetium'],
};
const HALIDE: Record<string, [zh: string, en: string]> = { F: ['氟', 'fluoride'], Cl: ['氯', 'chloride'], Br: ['溴', 'bromide'], I: ['碘', 'iodide'] };
/** metals with more than one common oxidation state carry a numeral in the name */
const roman = (m: string, z: number) => ('Tl Cu V Cr Mn Fe Co Ni Hg Pb'.split(' ').includes(m) ? `(${['', 'I', 'II', 'III'][z]})` : '');
const LINK = {
  haber: 'inorganic/solids/born-haber', lattice: 'inorganic/solids/lattice-energy', structures: 'inorganic/solids/ionic-structures', lfse: 'inorganic/ligand-field/lfse',
  acid: 'inorganic/acid-base-concepts/aqua-cation-acidity', hsab: 'inorganic/acid-base-concepts/hsab', inert: 'inorganic/main-group-trends/inert-pair', irving: 'inorganic/ligand-field/irving-williams',
};

const COVALENT = '金属与卤离子之间有明显的共价成分，用离子模型（Born–Landé、Kapustinskii 公式）算出的值会比这个循环值小。';
const JT = 'Cu²⁺ 是 d⁹，晶体中配位八面体被拉长（Jahn–Teller 畸变）。';
const NOTES: Record<string, string> = {
  LiF: 'Brown 第 12 版表 8.2 写 1030 kJ/mol，Miessler 第 5 版的两处是 1050 和 1025 kJ/mol，各书的取值不同，温度约定也不同。',
  NaCl: 'Brown 第 12 版表 8.2 写 788 kJ/mol。站内“Born–Haber 循环”用 Brown 附录 C 的数据算得 787 kJ/mol；“晶格能”用 Levine 的 786 kJ/mol，是 0 K 的晶格能，与 298 K 的晶格焓含义不同。',
  CsCl: 'CsCl 结构，配位数 8。Brown 第 12 版表 8.2 写 657 kJ/mol，比这里低约 11 kJ/mol，原因不明，待核实。',
  CsBr: 'CsCl 结构，配位数 8。', CsI: 'CsCl 结构，配位数 8。', TlCl: `CsCl 结构。${COVALENT}`,
  AgCl: COVALENT, AgBr: COVALENT, AgI: `常温下是 ZnS 型结构，配位数 4，而不是 NaCl 型。${COVALENT}`, CuCl: `ZnS 型结构，配位数 4。${COVALENT}`,
  MgCl2: 'Brown 第 12 版表 8.2 写 2326 kJ/mol，与这里相差约 200。由生成焓算出的值支持 2524，教材那一处可能是印刷错误，待核实。',
  CrCl2: 'Cr²⁺ 是高自旋 d⁴，配位八面体被拉长（Jahn–Teller 畸变）。', CuCl2: JT, CrF2: 'Cr²⁺ 是高自旋 d⁴，配位八面体被拉长（Jahn–Teller 畸变）。', CuF2: JT,
  ZnCl2: 'Zn²⁺ 在 ZnCl₂ 中是四面体配位，与同一行其他二氯化物的八面体不同，比较时要留意。',
};
const UP = (z: number) => (z === 1 ? '⁺' : z === 2 ? '²⁺' : '³⁺');

const crystal = (m: string, x: string, n: 1 | 2): CrystalPick => {
  const id = `${m}${x}${n > 1 ? n : ''}`;
  const d = ['V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn'].includes(m) && n === 2;
  return {
    id, solid: `${m}${x}${n > 1 ? '₂' : ''}`,
    zh: `${HALIDE[x][0]}化${METAL[m][0]}${roman(m, n)}`, en: `${METAL[m][1]}${roman(m, n)} ${HALIDE[x][1]}`,
    cation: `${m}${UP(n)}`, anion: `${x}⁻`, n, cls: `${x.toLowerCase()}${n}` as CrystalClass, ...(NOTES[id] ? { note: NOTES[id] } : {}),
    links: [LINK.haber, LINK.lattice, ...(d ? [LINK.lfse] : [LINK.structures]), ...(['Ag', 'Cu', 'Tl'].includes(m) && n === 1 ? [LINK.hsab] : [])],
  };
};
const w = (s: string) => s.split(' ');
export const CRYSTAL_PICKS: CrystalPick[] = [
  ...w('F Cl Br I').flatMap((x) => [...w('Li Na K Rb Cs Ag'), ...(x === 'Cl' ? w('Tl Cu') : [])].map((m) => crystal(m, x, 1))),
  ...w('Mg Ca Sr Ba V Cr Mn Fe Co Ni Cu Zn').map((m) => crystal(m, 'Cl', 2)),
  ...w('Mg Ca Sr Ba Cr Fe Co Ni Cu Zn').map((m) => crystal(m, 'F', 2)),
];

const ION_NOTES: Record<string, string> = {
  Li1: '同族中最小，水合放热最多。这就是 Li⁺/Li 的电极电势在碱金属中最负的原因。',
  Cr2: '来源：NBS 表的 ΔfH°(Cr²⁺, aq) = −143.5 kJ/mol。站内“晶体场稳定化能”用的 OBIGT 数据库是 −163.2 kJ/mol，相差约 20，待核实。',
  Mn2: '高自旋 d⁵，没有晶体场稳定化能，落在 Ca²⁺ 与 Zn²⁺ 之间的平滑曲线附近。',
  Cu2: '水合离子的配位八面体被拉长（Jahn–Teller 畸变），水合放热是这一行最多的。',
  Hg2: '与 Ca²⁺ 大小相近，水合放热却多得多：Hg–O 键有明显的共价成分。',
  Al3: '电荷高、半径小，水合放热很多，所以 Al³⁺(aq) 能稳定存在，尽管前三级电离能之和很大。',
  'F-1': '卤离子中最小，水合放热最多。',
};
const ion = (m: string, z: 1 | 2 | 3): IonPick => ({
  id: `${m}${z}`, ion: `${m}${UP(z)}`, zh: `${METAL[m][0]}${roman(m, z)}离子`, en: `${METAL[m][1]}${roman(m, z)} ion`, z, ...(ION_NOTES[`${m}${z}`] ? { note: ION_NOTES[`${m}${z}`] } : {}),
  links: z === 2 && w('Ca Cr Mn Fe Co Ni Cu Zn').includes(m) ? [LINK.lfse, LINK.irving] : m === 'Tl' || m === 'Pb' ? [LINK.inert] : z > 1 || m === 'Ag' ? [LINK.acid] : [LINK.haber],
});
export const ION_PICKS: IonPick[] = [
  ...w('Li Na K Rb Cs Ag Tl').map((m) => ion(m, 1)),
  ...w('Mg Ca Sr Ba Cr Mn Fe Co Ni Cu Zn Cd Hg Pb').map((m) => ion(m, 2)),
  ...w('Al Sc Fe Ga La Lu').map((m) => ion(m, 3)),
  ...w('F Cl Br I').map((x): IonPick => ({ id: `${x}-1`, ion: `${x}⁻`, zh: `${HALIDE[x][0]}离子`, en: `${HALIDE[x][1][0].toUpperCase()}${HALIDE[x][1].slice(1)} ion`, z: -1, ...(ION_NOTES[`${x}-1`] ? { note: ION_NOTES[`${x}-1`] } : {}), links: [LINK.haber] })),
];
/** first-row M²⁺ in the order of their d electrons, for the plot; missing data leave a gap */
export const D_ROW = w('Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn');
