// Molecule library of the knowledge pages: id → SMILES (with stereo) and name. 3D coordinates are generated
// from the SMILES by `node scripts/gen-molecules.ts` (OpenChemLib conformer + MMFF94s minimisation) into
// molecules.generated.ts; `npm run validate` checks that the R/S of every centre computed from those
// coordinates agrees with OpenChemLib's CIP assignment from the SMILES.

export interface MoleculeSpec {
  id: string;
  smiles: string;
  /** name without the stereodescriptor (the page computes R/S from the coordinates) */
  name: string;
  /** Fischer projection: main-chain atoms (heavy-atom indices in SMILES order), top to bottom */
  fischer?: number[];
  /** Newman projection: the bond to look along, [front atom, back atom] */
  newman?: [number, number];
}

export const MOLECULE_LIST: MoleculeSpec[] = [
  { id: 'bromochlorofluoromethane', smiles: 'F[C@H](Cl)Br', name: '溴氯氟甲烷（bromochlorofluoromethane）' },
  { id: '2-butanol', smiles: 'C[C@H](O)CC', name: '2-丁醇（butan-2-ol）' },
  { id: 'alanine', smiles: 'N[C@@H](C)C(=O)O', name: '丙氨酸（alanine，中性形式）', fischer: [3, 1, 2] },
  { id: 'glyceraldehyde', smiles: 'O=C[C@H](O)CO', name: '甘油醛（glyceraldehyde）', fischer: [1, 2, 4], newman: [2, 1] },
  { id: '3-methylcyclohexanone', smiles: 'C[C@@H]1CCCC(=O)C1', name: '3-甲基环己酮（3-methylcyclohexanone）' },
  { id: '2-bromo-3-chlorobutane', smiles: 'C[C@@H](Br)[C@H](Cl)C', name: '2-溴-3-氯丁烷（2-bromo-3-chlorobutane）', fischer: [0, 1, 3, 5], newman: [1, 3] },
  { id: 'tartaric-acid', smiles: 'OC(=O)[C@@H](O)[C@H](O)C(=O)O', name: '酒石酸（tartaric acid）', fischer: [1, 3, 5, 7], newman: [3, 5] },
  { id: '1,2-dimethylcyclohexane', smiles: 'C[C@@H]1CCCC[C@H]1C', name: '1,2-二甲基环己烷（1,2-dimethylcyclohexane）' },
  { id: 'butane', smiles: 'CCCC', name: '丁烷（butane）', newman: [1, 2] },
  { id: 'acetophenone', smiles: 'CC(=O)c1ccccc1', name: '苯乙酮（acetophenone）' },
  { id: 'butan-2-one', smiles: 'CCC(C)=O', name: '2-丁酮（butan-2-one）' },
  { id: 'acetaldehyde', smiles: 'CC=O', name: '乙醛（acetaldehyde）' },
  { id: 'ethanol', smiles: 'CCO', name: '乙醇（ethanol）' },
];
