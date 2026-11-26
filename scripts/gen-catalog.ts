// Regenerates src/data/organic/catalog.generated.ts from docs/catalog.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseCatalog, parseKnowledgeCatalog, renderGenerated, renderKnowledgeGenerated } from './catalog-parse.ts';

const md = readFileSync(new URL('../docs/catalog.md', import.meta.url), 'utf8');
const parsed = parseCatalog(md);
if (parsed.problems.length) {
  console.error(parsed.problems.join('\n'));
  process.exit(1);
}
writeFileSync(new URL('../src/data/organic/catalog.generated.ts', import.meta.url), renderGenerated(parsed));
console.log(`catalog: ${parsed.modules.length} modules, ${parsed.entries.length} reactions`);

// knowledge catalogue of organic chemistry
const kmd = readFileSync(new URL('../docs/catalog/organic-knowledge.md', import.meta.url), 'utf8');
const k = parseKnowledgeCatalog(kmd);
if (k.problems.length) {
  console.error(k.problems.join('\n'));
  process.exit(1);
}
writeFileSync(new URL('../src/data/organic/knowledge-catalog.generated.ts', import.meta.url), renderKnowledgeGenerated(k, 'docs/catalog/organic-knowledge.md'));
console.log(`knowledge catalog: ${k.modules.length} modules, ${k.entries.length} items`);
