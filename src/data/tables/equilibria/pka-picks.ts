// Compounds of table T05 (pKa in water) and, for each ionization step, the determination chosen from the IUPAC
// Digitized pKa Dataset by the rule approved in docs/data/tables-organic.md: 25 °C, ordinary water without
// co-solvent; best rating first; then dilute solution. A pick names the printed value and the dataset's reference
// code; scripts/fetch-tables.ts looks it up and fails when it is not there. Values are never averaged.
export type PkaClass = 'acid' | 'poly' | 'phenol' | 'ch' | 'amine' | 'aryl';
export const PKA_CLASSES: Record<PkaClass, string> = { acid: '羧酸', poly: '多元酸', phenol: '酚与硫醇', ch: '醇，C–H 与 N–H 酸', amine: '脂肪胺（共轭酸）', aryl: '芳胺与杂环（共轭酸）' };

export interface PkaPick {
  zh: string;
  en: string;
  smiles: string;
  cls: PkaClass;
  /** [step in the dataset, printed value, reference code] */
  steps: [string, string, string][];
  /** remark of ours (content), e.g. why the pick departs from the rule */
  note?: string;
}
const P = (cls: PkaClass, zh: string, en: string, smiles: string, steps: string, note?: string): PkaPick => ({
  cls, zh, en, smiles, note, steps: steps.split('; ').map((s) => s.split(' ') as [string, string, string]),
});

export const PKA_PICKS: PkaPick[] = [
  P('acid', '甲酸', 'formic acid', 'O=CO', 'pKa1 3.737 B53'),
  P('acid', '乙酸', 'acetic acid', 'CC(=O)O', 'pKa1 4.76 E13'),
  P('acid', '丙酸', 'propanoic acid', 'CCC(=O)O', 'pKa1 4.86 M82', '数据集中评为“可靠”的 4.875，备注写的是离子强度 1.0，但和其他高离子强度下的数值（约 4.7）不一致，所以改取稀溶液的数值。'),
  P('acid', '丁酸', 'butanoic acid', 'CCCC(=O)O', 'pKa1 4.82 E13'),
  P('acid', '新戊酸', 'pivalic acid', 'CC(C)(C)C(=O)O', 'pKa1 5.032 W29'),
  P('acid', '氟乙酸', 'fluoroacetic acid', 'OC(=O)CF', 'pKa1 2.72 B51'),
  P('acid', '氯乙酸', 'chloroacetic acid', 'OC(=O)CCl', 'pKa1 2.866 S89'),
  P('acid', '溴乙酸', 'bromoacetic acid', 'OC(=O)CBr', 'pKa1 2.92 B51'),
  P('acid', '碘乙酸', 'iodoacetic acid', 'OC(=O)CI', 'pKa1 3.19 B51'),
  P('acid', '二氯乙酸', 'dichloroacetic acid', 'OC(=O)C(Cl)Cl', 'pKa1 1.35 K69'),
  P('acid', '三氯乙酸', 'trichloroacetic acid', 'OC(=O)C(Cl)(Cl)Cl', 'pKa1 0.512 K69'),
  P('acid', '三氟乙酸', 'trifluoroacetic acid', 'OC(=O)C(F)(F)F', 'pKa1 0.52 K69'),
  P('acid', '3-氯丁酸', '3-chlorobutanoic acid', 'CC(Cl)CC(=O)O', 'pKa1 4.2 C57'),
  P('acid', '乙醇酸', 'glycolic acid', 'OCC(=O)O', 'pKa1 3.62 M54', '离子强度 1.0 下的数值，比稀溶液中的低。数据集里另有一条稀溶液的 3.83，但溶剂标成了重水；从同一文献的其他酸看，它更像是普通水中的数值（待核实），所以没有采用。'),
  P('acid', '丙烯酸', 'acrylic acid', 'C=CC(=O)O', 'pKa1 4.247 G51'),
  P('acid', '苯乙酸', 'phenylacetic acid', 'OC(=O)Cc1ccccc1', 'pKa1 4.307 K30'),
  P('acid', '苯甲酸', 'benzoic acid', 'OC(=O)c1ccccc1', 'pKa1 4.204 B91'),
  P('acid', '4-硝基苯甲酸', '4-nitrobenzoic acid', 'OC(=O)c1ccc(cc1)[N+](=O)[O-]', 'pKa1 3.426 B91'),
  P('acid', '4-甲氧基苯甲酸', '4-methoxybenzoic acid', 'COc1ccc(cc1)C(=O)O', 'pKa1 4.496 B91'),
  P('acid', '4-氯苯甲酸', '4-chlorobenzoic acid', 'OC(=O)c1ccc(Cl)cc1', 'pKa1 3.988 B91'),
  P('acid', '水杨酸', 'salicylic acid', 'OC(=O)c1ccccc1O', 'pKa1 2.97 E24; pKa2 13.6 E24'),
  P('poly', '草酸', 'oxalic acid', 'OC(=O)C(=O)O', 'pKa1 1.252 M3; pKa2 3.81 M2'),
  P('poly', '丙二酸', 'malonic acid', 'OC(=O)CC(=O)O', 'pKa1 2.847 I27; pKa2 5.696 I27'),
  P('poly', '丁二酸', 'succinic acid', 'OC(=O)CCC(=O)O', 'pKa1 4.206 W29; pKa2 5.639 W29'),
  P('poly', '富马酸', 'fumaric acid', 'OC(=O)/C=C/C(=O)O', 'pKa1 3.095 D2; pKa2 4.602 D2'),
  P('poly', '邻苯二甲酸', 'phthalic acid', 'OC(=O)c1ccccc1C(=O)O', 'pKa1 2.76 Y10; pKa2 4.92 Y10'),
  P('poly', '柠檬酸', 'citric acid', 'OC(=O)CC(O)(CC(=O)O)C(=O)O', 'pKa1 2.63 R4; pKa2 4.11 R4; pKa3 5.34 R4', '离子强度 1.0 下的数值，比稀溶液中的低；不能直接和其他酸比较。'),
  P('poly', '抗坏血酸', 'ascorbic acid', 'OC[C@H](O)[C@H]1OC(=O)C(O)=C1O', 'pKa1 4.04 K25; pKa2 11.34 K26'),
  P('phenol', '苯酚', 'phenol', 'Oc1ccccc1', 'pKa1 9.994 F12'),
  P('phenol', '4-甲基苯酚', '4-methylphenol', 'Cc1ccc(O)cc1', 'pKa1 10.276 C40'),
  P('phenol', '4-氯苯酚', '4-chlorophenol', 'Oc1ccc(Cl)cc1', 'pKa1 9.42 B77'),
  P('phenol', '3-硝基苯酚', '3-nitrophenol', 'Oc1cccc(c1)[N+](=O)[O-]', 'pKa1 8.355 R38'),
  P('phenol', '4-硝基苯酚', '4-nitrophenol', 'Oc1ccc(cc1)[N+](=O)[O-]', 'pKa1 7.151 F12'),
  P('phenol', '苦味酸', 'picric acid', 'Oc1c(cc(cc1[N+](=O)[O-])[N+](=O)[O-])[N+](=O)[O-]', 'pKa1 0.33 D20'),
  P('phenol', '2-萘酚', '2-naphthol', 'Oc1ccc2ccccc2c1', 'pKa1 9.51 M30'),
  P('phenol', '苯硫酚', 'thiophenol', 'Sc1ccccc1', 'pKa1 6.615 D28'),
  P('phenol', '乙硫醇', 'ethanethiol', 'CCS', 'pKa1 10.61 I20'),
  P('ch', '甲醇', 'methanol', 'CO', 'pKa1 15.5 B8'),
  P('ch', '乙醇', 'ethanol', 'CCO', 'pKa1 15.93 M126'),
  P('ch', '2,2,2-三氟乙醇', '2,2,2-trifluoroethanol', 'OCC(F)(F)F', 'pKa1 12.37 B6'),
  P('ch', '乙酰丙酮', 'acetylacetone', 'CC(=O)CC(C)=O', 'pKa1 8.95 E18'),
  P('ch', '乙酰乙酸乙酯', 'ethyl acetoacetate', 'CCOC(=O)CC(C)=O', 'pKa1 10.68 E1l'),
  P('ch', '硝基甲烷', 'nitromethane', 'C[N+](=O)[O-]', 'pKa1 10.21 T67'),
  P('ch', '丁二酰亚胺', 'succinimide', 'O=C1CCC(=O)N1', 'pKa1 9.62 W6'),
  P('amine', '甲胺', 'methylamine', 'CN', 'pKaH1 10.657 H31'),
  P('amine', '二甲胺', 'dimethylamine', 'CNC', 'pKaH1 10.732 H31'),
  P('amine', '三甲胺', 'trimethylamine', 'CN(C)C', 'pKaH1 9.81 M15'),
  P('amine', '乙胺', 'ethylamine', 'CCN', 'pKaH1 10.7 S61'),
  P('amine', '三乙胺', 'triethylamine', 'CCN(CC)CC', 'pKaH1 10.75 S61'),
  P('amine', '吡咯烷', 'pyrrolidine', 'C1CCNC1', 'pKaH1 11.305 H33'),
  P('amine', '哌啶', 'piperidine', 'C1CCNCC1', 'pKaH1 11.123 B28'),
  P('amine', '吗啉', 'morpholine', 'C1COCCN1', 'pKaH1 8.492 H34'),
  P('amine', '苄胺', 'benzylamine', 'NCc1ccccc1', 'pKaH1 9.33 C9'),
  P('amine', '乙二胺', 'ethylenediamine', 'NCCN', 'pKaH1 9.928 E36; pKaH2 6.848 E36'),
  P('amine', '三羟甲基氨基甲烷', 'tris(hydroxymethyl)aminomethane, Tris', 'NC(CO)(CO)CO', 'pKaH1 8.076 B31'),
  P('aryl', '苯胺', 'aniline', 'Nc1ccccc1', 'pKaH1 4.603 B66'),
  P('aryl', '4-硝基苯胺', '4-nitroaniline', 'Nc1ccc(cc1)[N+](=O)[O-]', 'pKaH1 1.019 B58'),
  P('aryl', '4-甲氧基苯胺', '4-methoxyaniline', 'COc1ccc(N)cc1', 'pKaH1 5.357 B58'),
  P('aryl', 'N,N-二甲基苯胺', 'N,N-dimethylaniline', 'CN(C)c1ccccc1', 'pKaH1 5.068 F14'),
  P('aryl', '吡啶', 'pyridine', 'c1ccncc1', 'pKaH1 5.22 A63'),
  P('aryl', '4-二甲氨基吡啶', '4-dimethylaminopyridine, DMAP', 'CN(C)c1ccncc1', 'pKaH1 9.61 C34'),
  P('aryl', '咪唑', 'imidazole', 'c1c[nH]cn1', 'pKaH1 6.953 K32'),
];

/** related items of the chemistry library */
export const PKA_LINKS: Record<PkaClass, string[]> = {
  acid: ['OG-K09', 'S21'], poly: ['OG-K09'], phenol: ['OG-K09'], ch: ['OG-K09', 'C08'], amine: ['OG-K09', 'C14'], aryl: ['OG-K09', 'OG-K07'],
};
