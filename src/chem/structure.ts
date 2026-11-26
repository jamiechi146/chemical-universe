// Chemical structures with OpenChemLib (BSD-3-Clause), loaded only on pages that need it:
// SMILES parsing, 2D depiction (SVG), molecular formula, canonical comparison (ID codes, stereo included)
// and the structure editor.
import type * as OCLType from 'openchemlib';

let ocl: Promise<typeof OCLType> | null = null;
/** the OpenChemLib module (one shared, lazily loaded copy) */
export const loadOCL = () => (ocl ??= import('openchemlib'));

export interface StructureInfo {
  ok: boolean;
  error?: string;
  svg: string;
  formula: string;
  /** canonical isomeric SMILES */
  smiles: string;
  /** canonical ID code (stereo included); equal ID codes = same compound, same stereoisomer */
  idcode: string;
  /** stereocentres with their CIP labels, e.g. ["C2: R"] */
  stereo: string[];
}

export async function describe(smiles: string, size = { w: 320, h: 220 }): Promise<StructureInfo> {
  const OCL = await loadOCL();
  try {
    const mol = OCL.Molecule.fromSmiles(smiles.trim());
    if (!mol.getAllAtoms()) throw new Error('empty');
    mol.inventCoordinates();
    const stereo: string[] = [];
    for (let i = 0; i < mol.getAllAtoms(); i++) {
      const cip = mol.getAtomCIPParity(i);
      if (cip === 1 || cip === 2) stereo.push(`${mol.getAtomLabel(i)}${i + 1}: ${cip === 1 ? 'R' : 'S'}`);
    }
    return {
      ok: true,
      svg: mol.toSVG(size.w, size.h, undefined, { autoCrop: true, autoCropMargin: 12, suppressChiralText: true }),
      formula: mol.getMolecularFormula().formula,
      smiles: mol.toIsomericSmiles(),
      idcode: mol.getIDCode(),
      stereo,
    };
  } catch (e) {
    return { ok: false, error: String((e as Error)?.message ?? e), svg: '', formula: '', smiles: '', idcode: '', stereo: [] };
  }
}

/** same compound, including stereochemistry, judged by canonical ID codes */
export async function sameStructure(a: string, b: string): Promise<boolean | null> {
  const [x, y] = await Promise.all([describe(a), describe(b)]);
  if (!x.ok || !y.ok) return null;
  return x.idcode === y.idcode;
}

/** mount the structure editor in an element; returns a handle to read and set the molecule */
export async function mountEditor(host: HTMLElement, smiles: string, onChange: (smiles: string) => void) {
  const OCL = await loadOCL();
  const editor = new OCL.CanvasEditor(host, { initialMode: 'molecule' });
  const mol = OCL.Molecule.fromSmiles(smiles || 'C');
  editor.setMolecule(mol);
  editor.setOnChangeListener((ev) => {
    if (ev.isUserEvent) onChange(editor.getMolecule().toIsomericSmiles());
  });
  return {
    set(s: string) {
      try {
        editor.setMolecule(OCL.Molecule.fromSmiles(s));
      } catch {
        /* invalid SMILES: keep the current drawing */
      }
    },
    smiles: () => editor.getMolecule().toIsomericSmiles(),
    destroy: () => editor.destroy(),
  };
}
