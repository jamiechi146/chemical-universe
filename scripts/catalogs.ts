// The catalogues of every subject that has one (docs/catalog.md, docs/catalog/<subject>-*.md). Adding a subject
// means adding its two files here; the generator, the validation and the open-data export all read this list.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { parseCatalog, parseKnowledgeCatalog, renderGenerated, renderKnowledgeGenerated, type ParsedCatalog } from './catalog-parse.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

const FILES: { subject: string; reactions: string; knowledge: string }[] = [
  { subject: 'organic', reactions: 'docs/catalog.md', knowledge: 'docs/catalog/organic-knowledge.md' },
  { subject: 'inorganic', reactions: 'docs/catalog/inorganic-reactions.md', knowledge: 'docs/catalog/inorganic-knowledge.md' },
];

export interface SubjectCatalog {
  subject: string;
  reactions: ParsedCatalog;
  knowledge: ParsedCatalog;
  /** generated modules: path (from the project root), source file and contents */
  generated: { path: string; source: string; text: string }[];
}

export const catalogs = (): SubjectCatalog[] =>
  FILES.map((f) => {
    const reactions = parseCatalog(readFileSync(join(root, f.reactions), 'utf8'), f.subject);
    const knowledge = parseKnowledgeCatalog(readFileSync(join(root, f.knowledge), 'utf8'));
    const types = f.subject === 'organic' ? './catalog-types.ts' : '../organic/catalog-types.ts';
    return {
      subject: f.subject,
      reactions,
      knowledge,
      generated: [
        { path: `src/data/${f.subject}/catalog.generated.ts`, source: f.reactions, text: renderGenerated(reactions, f.reactions, types) },
        { path: `src/data/${f.subject}/knowledge-catalog.generated.ts`, source: f.knowledge, text: renderKnowledgeGenerated(knowledge, f.knowledge, types) },
      ],
    };
  });
