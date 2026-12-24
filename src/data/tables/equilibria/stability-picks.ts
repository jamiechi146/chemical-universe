// Metal–ligand pairs of the table of stability constants (docs/proposals/inorganic-data-tables.md, batch 1) and, for each
// overall constant βₙ = [MLₙ]/[M][L]ⁿ, the row of NIST SRD 46 with the printed lg β: 25 °C, water. Ionic strength 0 where
// the database has it, otherwise one ionic strength for the whole pair (EDTA and NTA: 0.1 mol/L). Parentheses are the
// database's own mark for uncertain values. scripts/fetch-srd46.ts looks every row up and fails when it differs.
// β need not rise with n (Ni²⁺–NH₃, Ag⁺–Cl⁻): do not "correct" such rows.
import type { LigandId, Ref, StabilityPick } from './srd46-types.ts';

/** q = charge; dent = usual number of donor atoms bound to one metal */
export const LIGANDS: Record<LigandId, { formula: string; zh: string; en: string; q: number; dent: number }> = {
  nh3: { formula: 'NH₃', zh: '氨', en: 'ammonia', q: 0, dent: 1 },
  en: { formula: 'en', zh: '乙二胺', en: 'ethylenediamine', q: 0, dent: 2 },
  edta: { formula: 'EDTA⁴⁻', zh: '乙二胺四乙酸根', en: 'ethylenediaminetetraacetate', q: -4, dent: 6 },
  cn: { formula: 'CN⁻', zh: '氰根', en: 'cyanide', q: -1, dent: 1 },
  scn: { formula: 'SCN⁻', zh: '硫氰酸根', en: 'thiocyanate', q: -1, dent: 1 },
  cl: { formula: 'Cl⁻', zh: '氯离子', en: 'chloride', q: -1, dent: 1 },
  br: { formula: 'Br⁻', zh: '溴离子', en: 'bromide', q: -1, dent: 1 },
  i: { formula: 'I⁻', zh: '碘离子', en: 'iodide', q: -1, dent: 1 },
  f: { formula: 'F⁻', zh: '氟离子', en: 'fluoride', q: -1, dent: 1 },
  oh: { formula: 'OH⁻', zh: '氢氧根', en: 'hydroxide', q: -1, dent: 1 },
  s2o3: { formula: 'S₂O₃²⁻', zh: '硫代硫酸根', en: 'thiosulfate', q: -2, dent: 1 },
  ox: { formula: 'C₂O₄²⁻', zh: '草酸根', en: 'oxalate', q: -2, dent: 2 },
  phen: { formula: 'phen', zh: '邻菲咯啉', en: '1,10-phenanthroline', q: 0, dent: 2 },
  bipy: { formula: 'bipy', zh: '2,2′-联吡啶', en: '2,2′-bipyridine', q: 0, dent: 2 },
  gly: { formula: 'gly⁻', zh: '甘氨酸根', en: 'glycinate', q: -1, dent: 2 },
  nta: { formula: 'NTA³⁻', zh: '次氨基三乙酸根', en: 'nitrilotriacetate', q: -3, dent: 4 },
};

const CHELATE = 'inorganic/coordination/chelate-effect';
const STEPWISE = 'inorganic/coordination/stability-constants';
const GEOMETRY = 'inorganic/coordination/coordination-geometries';
const IRVING = 'inorganic/ligand-field/irving-williams';
const LFSE = 'inorganic/ligand-field/lfse';
const SPIN = 'inorganic/ligand-field/spin-states';
const PLANAR = 'inorganic/ligand-field/planar-tetrahedral';
const HSAB = 'inorganic/acid-base-concepts/hsab';
const AQUA = 'inorganic/acid-base-concepts/aqua-cation-acidity';
const HYDROLYSIS = 'inorganic/acid-base/aqua-hydrolysis';
const AMPHOTERIC = 'inorganic/acid-base/aluminium-amphoterism';
const CU_NH3 = 'inorganic/octahedral-substitution/copper-ammine';
const AG_NH3 = 'inorganic/octahedral-substitution/silver-ammine';
const NI_NH3 = 'inorganic/octahedral-substitution/eigen-wilkins';
const NI_EN = 'inorganic/octahedral-substitution/chelation';
const FE_SCN = 'inorganic/octahedral-substitution/iron-thiocyanate';
const CR_SCN = 'inorganic/octahedral-substitution/associative-chromium';
const CISPLATIN = 'inorganic/square-planar-substitution/cisplatin-aquation';
const CYANOFERRATE = 'inorganic/electron-transfer/outer-cross';
const SELF_EXCHANGE = 'inorganic/electron-transfer/outer-self-exchange';
const AGBR = 'inorganic/photochemistry/silver-halide';
const FERRIOXALATE = 'inorganic/photochemistry/ferrioxalate';
const RACEMIZATION = 'inorganic/isomerization/dissociative-racemization';
const TWIST = 'inorganic/isomerization/trigonal-twist';
const LINKAGE = 'inorganic/isomerization/linkage-isomerization';

// Remarks which several pairs share
const only = (I: string) => `数据库没有 I = 0 的值，这里取 I = ${I} mol/L。`;
const falls = (n: string, m: string) => `lg β${n} 小于 lg β${m}，数据库原值如此：这一步的 K 小于 1。`;
const EDTA_K = 'I = 0.1 mol/L，钾盐介质。K⁺ 也与 EDTA⁴⁻ 微弱结合，所以数值比四烷基铵盐介质中略低。';
const EDTA_01 = 'I = 0.1 mol/L，数据库没有 I = 0 的值。';
const NTA_K = 'I = 0.1 mol/L，钾盐介质，数据库没有 I = 0 的值。';
const iw = (d: string) => `“Irving–Williams 序列”条目用的是换算到 I = 0 的数据，比这里约大 ${d}。`;

const SUP: Record<string, string> = { 1: '', 2: '²', 3: '³' };
/** id = <element><charge>-<ligand>; betas = 'n row printed-value; …' */
const P = (id: string, betas: string, links: string[], note?: string): StabilityPick => {
  const [m, ligand] = id.split('-');
  return {
    id, ligand: ligand as LigandId, links, note,
    metal: `${m[0].toUpperCase()}${m.slice(1, -1)}${SUP[m.slice(-1)]}⁺`,
    betas: betas.split('; ').map((s): [number, Ref] => {
      const [n, row, v] = s.split(' ');
      return [+n, [+row, v]];
    }),
  };
};

export const STABILITY_PICKS: StabilityPick[] = [
  // NH₃
  P('ag1-nh3', '1 173350 3.31; 2 173375 7.22', [AG_NH3, STEPWISE]),
  P('cu2-nh3', '1 173246 4.02; 2 173258 7.40; 3 173270 10.2; 4 173282 12.3', [CU_NH3, STEPWISE, CHELATE], '“逐级稳定常数与物种分布”条目用的是另一本书在 30 °C 的数据，累加得 lg β₄ = 12.03。'),
  P('ni2-nh3', '1 173185 2.72; 2 173197 4.88; 3 173208 6.54; 4 173218 7.67; 5 173227 8.33; 6 173235 8.30', [NI_NH3, STEPWISE], `${falls('₆', '₅')}“逐级稳定常数与物种分布”条目引自另一本书，累加得 lg β₆ = 8.74。`),
  P('zn2-nh3', '1 173397 2.21; 2 173402 4.50; 3 173407 6.86; 4 173412 8.89', [STEPWISE]),
  P('cd2-nh3', '1 173419 2.55; 2 173431 4.56; 3 173443 5.90; 4 173455 6.72', [STEPWISE]),
  P('co2-nh3', '1 173166 2.31; 2 173171 4.14; 3 173174 5.43; 4 173177 6.36; 5 173180 6.68', [STEPWISE], '五个值取自同一组数据：NH₄NO₃ 介质，I = 5.0 mol/kg。I 较小时数据库只有 β₁（I = 0 时 2.03）。不宜与 I = 0 的其他金属比较。'),
  P('hg2-nh3', '2 173466 17.3; 3 173469 18.3; 4 173473 19.0', [STEPWISE], 'I = 2.0 mol/L，NH₄NO₃ 介质，只有这一组成套。数据库在 25 °C 没有 β₁。'),
  // en
  P('cu2-en', '1 122418 10.50; 2 122435 19.58', [CHELATE, IRVING, STEPWISE], '数据库没有 β₃：Cu²⁺ 的 Jahn–Teller 伸长使第三个 en 很难结合。'),
  P('ni2-en', '1 122371 7.32; 2 122386 13.50; 3 122401 17.61', [NI_EN, IRVING, STEPWISE]),
  P('zn2-en', '1 122515 5.66; 2 122527 10.63; 3 122537 (13.9)', [IRVING, CHELATE]),
  P('cd2-en', '1 122549 5.41; 2 122559 9.91', [CHELATE]),
  P('co2-en', '1 122350 5.5; 2 122355 10.1; 3 122360 13.4', [IRVING, CHELATE], only('0.1')),
  P('mn2-en', '1 122330 2.60; 2 122334 4.5', [IRVING, CHELATE], only('0.1')),
  P('hg2-en', '1 122573 14.3; 2 122578 23.19', [CHELATE], only('0.1')),
  P('fe2-en', '1 122341 4.13; 2 122344 7.32; 3 122347 9.12', [IRVING, CHELATE], only('1.0')),
  // EDTA⁴⁻
  P('mg2-edta', '1 108326 8.79', [CHELATE], `${EDTA_K}后者是 8.96。`),
  P('ca2-edta', '1 108344 10.65', [CHELATE], `${EDTA_K}后者是 10.81。`),
  P('sr2-edta', '1 108362 8.72', [CHELATE], EDTA_K),
  P('ba2-edta', '1 108371 7.88', [CHELATE], EDTA_K),
  P('fe2-edta', '1 108566 14.30', [IRVING, CHELATE], EDTA_K + iw('1.7')),
  P('fe3-edta', '1 108639 25.1', [CHELATE], EDTA_K),
  P('co2-edta', '1 108572 16.45', [IRVING, CHELATE], EDTA_K + iw('1.7')),
  P('ni2-edta', '1 108585 18.4', [IRVING, CHELATE], EDTA_K + iw('1.7')),
  P('cu2-edta', '1 108604 18.78', [IRVING, CHELATE], EDTA_K + iw('1.7')),
  P('zn2-edta', '1 108707 16.5', [IRVING, CHELATE], '取 I = 0.1 mol/L，便于和其他金属比较。I = 0 时是 18.0，“Irving–Williams 序列”条目用的就是这个条件。'),
  P('cd2-edta', '1 108725 16.5', [CHELATE], '取 I = 0.1 mol/L，便于和其他金属比较。I = 0 时是 18.1。'),
  P('pb2-edta', '1 108762 18.0', [CHELATE], EDTA_01),
  P('al3-edta', '1 108770 16.4', [CHELATE], EDTA_01),
  P('la3-edta', '1 108389 15.36', [CHELATE], EDTA_01),
  // CN⁻
  P('ag1-cn', '2 171954 20.48; 3 171958 21.7', [AG_NH3, HSAB]),
  P('cu1-cn', '2 171937 (23.9)', [HSAB], '数据库标为不太确定；I = 0.1 mol/L 时它给 21.7，差 2.2，待核实。由 NBS 热力学表算得 24.0，与这里的值相符。'),
  P('zn2-cn', '2 171985 11.07; 3 171994 16.05; 4 172003 19.62', [STEPWISE], '由 NBS 热力学表算得 lg β₄ = 16.8，比这里小 2.9，原因不明，待核实。'),
  P('cd2-cn', '1 172013 6.01; 2 172024 11.12; 3 172035 15.65; 4 172046 17.92', [HSAB, STEPWISE]),
  P('hg2-cn', '1 172056 17.00; 2 172066 32.75; 3 172075 36.31; 4 172084 38.97', [HSAB, STEPWISE], '由 NBS 热力学表算得 18.0/34.5/38.3/41.3，比这里大 1.0–2.3，原因不明，待核实。'),
  P('ni2-cn', '4 171924 30.2', [PLANAR, GEOMETRY]),
  P('fe2-cn', '6 171914 35.4', [CYANOFERRATE, LFSE], '由 NBS 热力学表算得 45.6，相差约 10 个数量级，原因不明，待核实。'),
  P('fe3-cn', '6 171933 43.6', [CYANOFERRATE, LFSE], '由 NBS 热力学表算得 52.6，相差约 9 个数量级，原因不明，待核实。'),
  // SCN⁻
  P('fe3-scn', '1 172294 3.03', [FE_SCN, LINKAGE], 'SCN⁻ 以 N 端配位，写成 [Fe(NCS)]²⁺ 更准确。离子强度影响很大：I = 0.1 mol/L 时降到 2.37，I = 1.0 mol/L 时是 2.08。'),
  P('co2-scn', '1 172224 1.72', [LINKAGE], 'SCN⁻ 以 N 端配位。'),
  P('cr3-scn', '1 172278 3.09', [CR_SCN, LINKAGE], 'SCN⁻ 以 N 端配位，写成 [Cr(NCS)]²⁺ 更准确。'),
  P('ag1-scn', '1 172337 4.8; 2 172343 8.23; 3 172347 9.5; 4 172351 9.7', [LINKAGE, HSAB], 'Ag⁺ 是软酸，SCN⁻ 以 S 端配位。'),
  P('hg2-scn', '1 172457 9.64; 2 172463 17.50', [LINKAGE, HSAB], 'Hg²⁺ 是软酸，SCN⁻ 以 S 端配位。'),
  // Cl⁻
  P('ag1-cl', '1 177433 3.31; 2 177440 5.25; 3 177445 5.2', [HSAB], falls('₃', '₂')),
  P('cu1-cl', '1 177416 3.10; 2 177420 5.42', [HSAB]),
  P('cd2-cl', '1 177548 1.98; 2 177558 2.6; 3 177567 2.4', [HSAB], falls('₃', '₂')),
  P('pb2-cl', '1 177645 1.55; 2 177655 2.2; 3 177665 1.8', [HSAB], falls('₃', '₂')),
  P('hg2-cl', '1 177575 7.30; 2 177583 14.00; 3 177592 15.0; 4 177601 15.6', [HSAB]),
  P('fe3-cl', '1 177396 1.48; 2 177402 2.13', [HSAB]),
  // I = 1.0 although the database has I = 0 (rows 177505, 177509, 177513, 177518): that set disagrees with the NBS tables
  P('pd2-cl', '1 177504 4.47; 2 177508 7.74; 3 177512 10.2; 4 177517 11.5', [HSAB], '这里取 I = 1.0 mol/L，与 Pt²⁺ 的条件相同。数据库另有 I = 0 的一组：6.1/10.7/13.1/15.4，比由 NBS 热力学表算得的 4.0/7.5/10.3/12.0 大得多，原因不明，待核实。'),
  P('pt2-cl', '1 177521 5.0; 2 177522 9.0; 3 177523 11.9; 4 177524 14.0', [CISPLATIN], only('1.0')),
  // Br⁻
  P('ag1-br', '1 178015 4.6; 2 178017 7.5; 3 178020 8.1; 4 178024 8.7', [HSAB, AGBR]),
  P('cd2-br', '1 178109 2.15; 2 178123 3.0; 3 178137 3.0; 4 178148 2.9', [HSAB], falls('₄', '₃')),
  P('pb2-br', '1 178204 1.7; 2 178216 2.6', [HSAB]),
  P('hg2-br', '1 178151 9.07; 2 178159 17.27; 3 178165 19.7; 4 178171 21.2', [HSAB], only('0.5')),
  // I⁻
  P('ag1-i', '3 178432 (12.6)', [HSAB], 'I = 0 时数据库只有这一个值，而且标为不太确定。I = 4.0 mol/L（NaClO₄ 介质）时四级是 (8.1)/11.0/13.8/14.3。'),
  P('cd2-i', '1 178494 2.28; 2 178505 3.92; 3 178514 5.0; 4 178524 6.0', [HSAB]),
  P('pb2-i', '1 178557 2.0; 2 178563 3.2; 3 178569 3.9; 4 178575 4.5', [HSAB]),
  P('hg2-i', '1 178529 12.87; 2 178533 23.82; 3 178536 27.6; 4 178537 29.8', [HSAB], only('0.5')),
  // F⁻
  P('al3-f', '1 177123 7.00; 2 177134 12.6; 3 177142 16.7; 4 177150 19.4', [HSAB]),
  P('fe3-f', '1 176998 6.04', [HSAB]),
  P('cr3-f', '1 176987 5.2', [HSAB]),
  // OH⁻
  P('al3-oh', '1 171113 9.00; 2 171117 17.9; 3 171118 25.2; 4 171120 33.3', [AMPHOTERIC, AQUA]),
  P('zn2-oh', '1 170931 5.0; 2 170935 (10.2); 3 170937 13.9; 4 170939 15.5', [AMPHOTERIC, AQUA]),
  P('pb2-oh', '1 171072 6.4; 2 171075 10.9; 3 171079 13.9', [AQUA]),
  P('cu2-oh', '1 170717 6.5; 2 170721 11.8', [AQUA]),
  P('fe3-oh', '1 170797 11.81; 2 170807 23.4; 4 170808 34.4', [HYDROLYSIS, AQUA], '数据库在 25 °C 没有 β₃。'),
  // S₂O₃²⁻
  P('ag1-s2o3', '2 176261 13.5', [AG_NH3, AGBR], 'S₂O₃²⁻ 以 S 配位。黑白照相的定影就用这个反应溶解 AgBr。'),
  // Oxalate
  P('co2-ox', '1 151754 4.71; 2 151760 7.15', [IRVING, CHELATE]),
  P('ni2-ox', '1 151767 5.16', [IRVING, CHELATE]),
  P('zn2-ox', '1 151829 4.87; 2 151833 7.69', [IRVING, CHELATE]),
  P('cu2-ox', '1 151776 4.85; 2 151781 8.85', [IRVING, CHELATE], '取 I = 0.1 mol/L。I = 0 时数据库只有一个不太确定的 β₂：(10.23)。所以不能和 I = 0 的 Co²⁺、Ni²⁺、Zn²⁺ 直接比较。'),
  P('al3-ox', '3 151866 15.8', [CHELATE], `${only('0.1')}这个条件下只有 β₃。`),
  P('fe3-ox', '1 151794 7.58; 2 151798 13.81; 3 151801 18.6', [FERRIOXALATE], `${only('1.0')}NaClO₄ 介质。`),
  // phen
  P('fe2-phen', '3 139270 21.0', [RACEMIZATION, SELF_EXCHANGE, SPIN], 'I = 0.1 mol/L 时三级是 5.85/11.15/21.0，第三步的 K 最大：接上第三个 phen 时，Fe²⁺ 由高自旋变成低自旋。'),
  P('ni2-phen', '1 139285 8.6; 2 139290 16.7; 3 139295 24.3', [RACEMIZATION, IRVING]),
  P('cu2-phen', '1 139300 (9.14); 2 139307 (16.01); 3 139313 (21.43)', [IRVING, CHELATE], '数据库把 I = 0 的三个值都标为不太确定。I = 0.1 mol/L 时是 9.13/15.84/21.03，没有这个标记。'),
  // bipy
  P('fe2-bipy', '3 138568 17.4', [IRVING, SPIN], 'I = 0.1 mol/L 时三级是 4.20/7.90/17.2，第三步的 K 最大：接上第三个 bipy 时，Fe²⁺ 由高自旋变成低自旋。'),
  P('ni2-bipy', '1 138591 7.04; 2 138597 13.9; 3 138603 20.2', [IRVING, TWIST], only('0.1')),
  P('cu2-bipy', '1 138609 8.12; 2 138617 13.63; 3 138625 17.0', [IRVING, CHELATE], only('0.1')),
  // Glycinate
  P('mn2-gly', '1 93737 3.19', [IRVING]),
  P('fe2-gly', '1 93752 4.31', [IRVING]),
  P('co2-gly', '1 93766 5.07', [IRVING]),
  P('ni2-gly', '1 93805 6.15', [IRVING]),
  P('cu2-gly', '1 93854 8.56', [IRVING]),
  P('zn2-gly', '1 93929 5.38', [IRVING]),
  // NTA³⁻
  P('mn2-nta', '1 105487 7.46', [IRVING, CHELATE], NTA_K + iw('1.1')),
  P('fe2-nta', '1 105495 8.90', [IRVING, CHELATE], NTA_K + iw('1.3')),
  P('co2-nta', '1 105502 10.38', [IRVING, CHELATE], NTA_K + iw('1.3')),
  P('ni2-nta', '1 105515 11.51', [IRVING, CHELATE], NTA_K + iw('1.3')),
  P('cu2-nta', '1 105535 13.0', [IRVING, CHELATE], `${NTA_K}校正 K⁺ 的影响后是 13.3。${iw('1.4')}`),
  P('zn2-nta', '1 105633 10.66', [IRVING, CHELATE], NTA_K + iw('1.3')),
];
