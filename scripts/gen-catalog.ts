// Regenerates src/data/<subject>/{catalog,knowledge-catalog}.generated.ts from the catalogues in docs/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { catalogs } from './catalogs.ts';

const all = catalogs();
const problems = all.flatMap((c) => [...c.reactions.problems, ...c.knowledge.problems].map((p) => `${c.subject}: ${p}`));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
for (const c of all) {
  mkdirSync(new URL(`../src/data/${c.subject}/`, import.meta.url), { recursive: true });
  for (const g of c.generated) writeFileSync(new URL(`../${g.path}`, import.meta.url), g.text);
  console.log(`${c.subject}: ${c.reactions.modules.length} modules, ${c.reactions.entries.length} reactions; ${c.knowledge.modules.length} modules, ${c.knowledge.entries.length} knowledge items`);
}
