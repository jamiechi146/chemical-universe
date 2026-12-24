// Checks of the visualization type "ir-spectrum" for its newer modes (the organic data without a mode are checked in validate.ts).
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkCarbonyl, isCarbonyl } from '../../src/knowledge/carbonyl.ts';
import { checkVib, isSymmetryIr } from '../../src/knowledge/vibmodes.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    if (isCarbonyl(k.data)) out.push(...checkCarbonyl(k.data).map((m) => `${id}: ${m}`));
    if (isSymmetryIr(k.data)) out.push(...checkVib(k.data).map((m) => `${id}: ${m}`));
  }
  return out;
}
