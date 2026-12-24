// Checks of the visualization type "nmr-spectrum" for its newer modes (modes "H" and "C" are checked in validate.ts).
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkExchange, isExchange } from '../../src/knowledge/exchange.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    if (isExchange(k.data)) out.push(...checkExchange(k.data).map((m) => `${id}: ${m}`));
  }
  return out;
}
