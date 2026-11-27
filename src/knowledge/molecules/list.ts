// Molecule library of the knowledge pages: id → SMILES (with stereo) and name. 3D coordinates are generated
// from the SMILES by `node scripts/gen-molecules.ts` (OpenChemLib conformer + MMFF94s minimisation) into
// molecules.generated.ts; `npm run validate` checks that the R/S of every centre computed from those
// coordinates agrees with OpenChemLib's CIP assignment from the SMILES.

export interface MoleculeSpec {
  id: string;
  smiles: string;
  /** name without the stereodescriptor (the page computes R/S from the coordinates) */
  name: string;
}

export const MOLECULE_LIST: MoleculeSpec[] = [
  { id: 'bromochlorofluoromethane', smiles: 'F[C@H](Cl)Br', name: '溴氯氟甲烷（bromochlorofluoromethane）' },
  { id: '2-butanol', smiles: 'C[C@H](O)CC', name: '2-丁醇（butan-2-ol）' },
  { id: 'alanine', smiles: 'N[C@@H](C)C(=O)O', name: '丙氨酸（alanine，中性形式）' },
  { id: 'glyceraldehyde', smiles: 'O=C[C@H](O)CO', name: '甘油醛（glyceraldehyde）' },
  { id: '3-methylcyclohexanone', smiles: 'C[C@@H]1CCCC(=O)C1', name: '3-甲基环己酮（3-methylcyclohexanone）' },
];
