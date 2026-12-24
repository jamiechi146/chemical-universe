// Open data (CLAUDE.md, "开放数据导出"): every dataset as flat rows with described columns. Built from the same data
// modules as the site; nothing is retyped here. The format is described in README ("开放数据" / "Open data"): a
// change of columns, file names or structure raises FORMAT and gets a line there.
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import type { CatalogEntry, ModuleMeta } from '../../src/data/organic/catalog-types.ts';
import { catalogs } from '../catalogs.ts';
import { BOOKS } from '../../src/data/sources/books.ts';
import { isBookRef, type ReactionSources, type SourceRef } from '../../src/data/sources/types.ts';
import { REVIEW } from '../../src/data/review.ts';
import { NAMES } from '../../src/i18n/names.ts';
import type { Term } from '../../src/data/glossary/types.ts';
import { PATHS } from '../../src/data/paths/index.ts';
import { closure, graphOf, ordered } from '../../src/paths.ts';
import { SECTIONS } from '../../src/data/tables/registry.ts';
import type { TableSource } from '../../src/data/tables/types.ts';
import { ELEMENTS } from '../../src/data/tables/elements/elements.generated.ts';
import { ISOTOPES } from '../../src/data/tables/elements/isotopes.generated.ts';
import { SOURCES as ELEMENT_SOURCES } from '../../src/data/tables/elements/sources.ts';
import { block, group, period } from '../../src/tables/elements.ts';
import { abundance } from '../../src/tables/isotopes.ts';
import { CONSTANTS } from '../../src/data/tables/constants/constants.generated.ts';
import { CONST_GROUPS, CONST_PICKS } from '../../src/data/tables/constants/picks.ts';
import { CODATA } from '../../src/data/tables/constants/sources.ts';
import { UNIT_GROUPS, numeric } from '../../src/tables/units.ts';
import { PKA_WATER } from '../../src/data/tables/equilibria/pka-water.generated.ts';
import { KSP_CLASSES, KSP_PICKS } from '../../src/data/tables/equilibria/ksp-picks.ts';
import { AQUA_PICKS } from '../../src/data/tables/equilibria/aqua-picks.ts';
import { LIGANDS, STABILITY_PICKS } from '../../src/data/tables/equilibria/stability-picks.ts';
import { MINTEQ_SOURCE, SRD46_SOURCE } from '../../src/data/tables/equilibria/srd46-source.ts';
import { aquaPka, row as srd, spread, steps } from '../../src/tables/inorganic.ts';
import { COUPLE_GROUPS, COUPLE_PICKS } from '../../src/data/tables/electrochemistry/couple-picks.ts';
import { CRYSTAL_CLASSES, CRYSTAL_PICKS, ION_PICKS } from '../../src/data/tables/structure/lattice-picks.ts';
import { MINTEQ_E, NBS_SOURCE } from '../../src/data/tables/nbs/source.ts';
import { coupleName, nbs, nbsNum, potential } from '../../src/tables/potentials.ts';
import { hydration, lattice, saltHydration, solution } from '../../src/tables/lattice.ts';
import { PKA_CLASSES, PKA_PICKS } from '../../src/data/tables/equilibria/pka-picks.ts';
import { PKA_SOURCES } from '../../src/data/tables/equilibria/sources.ts';
import { C_CLASSES, C_SHIFTS, H_CLASSES, H_SHIFTS, type Shift } from '../../src/data/tables/spectroscopy/shifts.ts';
import { COUPLINGS, FRAGMENTS, IR_BANDS, IR_CLASSES, J_CLASSES } from '../../src/data/tables/spectroscopy/bands.ts';
import { BOND_CLASSES, HF, LENGTHS, LENGTH_CLASSES } from '../../src/data/tables/structure/bonds.ts';
import { A_CLASSES, A_VALUES, SIGMA } from '../../src/data/tables/substituents/values.ts';
import { SRC } from '../../src/data/tables/organic-sources.ts';
import { bondEnergies } from '../../src/tables/organic.ts';

/** version of the export format, see README */
export const FORMAT = '1.0';

export type Cell = string | number | boolean | null | string[];
export type Row = Record<string, Cell>;
export interface Column {
  key: string;
  zh: string;
  en: string;
}
export interface Dataset {
  /** file name without extension; tables are "table-<table id>" */
  id: string;
  zh: string;
  en: string;
  licence: 'CC BY 4.0' | 'CC BY-NC 4.0';
  columns: Column[];
  sources: TableSource[];
  rows: Row[];
}

const root = fileURLToPath(new URL('../..', import.meta.url));
/** "key|中文|English" lines → columns */
const cols = (...l: string[]): Column[] => l.map((x) => { const [key, zh, en] = x.split('|'); return { key, zh, en }; });
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', '-': '⁻' };
/** the little HTML in symbols and units as plain text: N<sub>A</sub> → N_A, cm<sup>−1</sup> → cm⁻¹ */
const plain = (h: string) => h.replace(/<sup>(.*?)<\/sup>/g, (_, x: string) => [...x].map((c) => SUP[c] ?? c).join('')).replace(/<sub>(.*?)<\/sub>/g, '_$1').replace(/<[^>]*>/g, '');

/** one reference as a line of text (the wording of the "Sources" section) */
export function citation(r: SourceRef): string {
  if (!isBookRef(r)) return `${r.authors}, ${r.journal} ${r.year}, ${r.volume ? `${r.volume}, ` : ''}${r.pages}. doi:${r.doi}`;
  const b = BOOKS.find((x) => x.id === r.book)!;
  const ch = r.chapter === undefined ? '' : `Chapter ${r.chapter}, ${b.toc.find((c) => c.n === r.chapter)!.title}. `;
  return `${b.authors}, ${b.title}, ${b.edition}, ${b.publisher}, ${b.year}. ${ch}${r.section ?? ''}`.trim();
}

const ITEM = [
  'code|编号|code', 'id|条目 ID|item id', 'subject|学科|subject', 'module|模块 ID|module id', 'module_zh|模块（中文）|module (Chinese)', 'module_en|模块（英文）|module (English)',
  'name_zh|名称（中文）|name (Chinese)', 'name_en|名称（英文）|name (English)', 'level|最早学段|earliest level', 'disputed|争议：no / partial / yes|disputed: no / partial / yes', 'dispute_note|争议内容|what is disputed',
  'prerequisites|先修条目（编号）|prerequisites (codes)', 'review|审核状态|review status', 'route|站内地址|address on the site',
];
const item = (e: CatalogEntry, mods: ModuleMeta[], subject: string): Row => ({
  code: e.code, id: e.id, subject, module: e.module, module_zh: mods.find((m) => m.id === e.module)!.zh, module_en: NAMES.en.modules[e.module] ?? null,
  name_zh: e.name, name_en: NAMES.en.reactions[e.id] ?? null, level: e.level ?? null, disputed: e.disputed, dispute_note: e.disputeNote || null,
  prerequisites: e.prerequisites ?? [], review: REVIEW[`${subject}/${e.module}/${e.id}`]?.status ?? 'unreviewed', route: `#/${subject}/${e.module}/${e.id}`,
});

const shifts = (id: string, list: Shift[], cls: Partial<Record<string, string>>, zh: string, en: string): Dataset => ({
  id, zh, en, licence: 'CC BY 4.0', sources: [SRC.fulmer],
  columns: cols('compound_zh|化合物（中文）|compound (Chinese)', 'compound_en|化合物（英文）|compound (English)', 'atoms|原子|atoms', 'shift_min|化学位移下限 / ppm|shift, lower end / ppm', 'shift_max|化学位移上限 / ppm（单值时与下限相同）|shift, upper end / ppm (same as the lower end for a single value)', 'multiplicity|裂分（仅 ¹H）|multiplicity (1H only)', 'class|环境分类 ID|class id', 'class_zh|环境分类|class (Chinese)', 'solvent|溶剂|solvent'),
  rows: list.map((s) => ({ compound_zh: s.zh, compound_en: s.en, atoms: s.at, shift_min: Array.isArray(s.d) ? s.d[0] : s.d, shift_max: Array.isArray(s.d) ? s.d[1] : s.d, multiplicity: s.m ?? null, class: s.cls, class_zh: cls[s.cls]!, solvent: 'CDCl3' })),
});

/** all datasets of the site */
export async function datasets(): Promise<Dataset[]> {
  // items that have a page; the catalogues also list items still to be built
  const all = catalogs();
  const file = (subject: string, e: CatalogEntry) => join(root, 'src/data', subject, e.module, `${e.id}.ts`);
  const done = (kind: 'reactions' | 'knowledge') =>
    all.flatMap((c) => c[kind].entries.filter((e) => existsSync(file(c.subject, e))).map((e) => ({ e, mods: c[kind].modules, subject: c.subject })));
  const g = graphOf(...all.flatMap((c) => [c.reactions.entries, c.knowledge.entries]));
  const reactionSources: ReactionSources = {};
  for (const c of all) {
    const f = join(root, 'src/data', c.subject, 'reaction-sources.ts');
    if (existsSync(f)) Object.assign(reactionSources, ((await import(pathToFileURL(f).href)) as { SOURCES: ReactionSources }).SOURCES);
  }
  const knowledgeSources = new Map<string, string[]>();
  for (const { e, subject } of done('knowledge')) {
    const m = (await import(pathToFileURL(file(subject, e)).href)) as { default: { sources: string[] } };
    knowledgeSources.set(e.code, m.default.sources);
  }
  // glossary: one file per subject, in the order of the subjects on the site
  const glossaryDir = join(root, 'src/data/glossary');
  const terms: Term[] = [];
  for (const { subject } of all) {
    const f = join(glossaryDir, `${subject}.ts`);
    if (existsSync(f)) terms.push(...((await import(pathToFileURL(f).href)) as { TERMS: Term[] }).TERMS);
  }
  const src = (...ids: string[]) => ELEMENT_SOURCES.filter((s) => ids.includes(s.id));
  const table = (id: string) => {
    const t = SECTIONS.flatMap((s) => s.tables).find((x) => x.id === id)!;
    return { id: `table-${id}`, zh: t.zh, en: t.en, licence: 'CC BY 4.0' as const };
  };
  const list: Dataset[] = [
    {
      id: 'reactions', zh: '反应', en: 'Reactions', licence: 'CC BY 4.0', sources: [],
      columns: cols(...ITEM, 'name_ja|名称（日文，未经母语者核实）|name (Japanese, not verified by a native speaker)', 'name_fi|名称（芬兰文，未经母语者核实）|name (Finnish, not verified by a native speaker)', 'example|代表性底物和试剂|representative substrate and reagents', 'related_modules|相关模块|related modules', 'sources|出处|sources'),
      rows: done('reactions').map(({ e, mods, subject }) => ({ ...item(e, mods, subject), name_ja: NAMES.ja.reactions[e.id] ?? null, name_fi: NAMES.fi.reactions[e.id] ?? null, example: e.substrate, related_modules: e.crossLinks, sources: (reactionSources[`${e.module}/${e.id}`] ?? []).map(citation) })),
    },
    {
      id: 'knowledge', zh: '知识条目', en: 'Knowledge items', licence: 'CC BY 4.0', sources: [],
      columns: cols(...ITEM, 'visualization|可视化类型|visualization type', 'textbook_chapters|对应教材章节|textbook chapters', 'links|交叉链接|cross-links', 'sources|出处|sources'),
      rows: done('knowledge').map(({ e, mods, subject }) => ({ ...item(e, mods, subject), visualization: e.viz ?? null, textbook_chapters: e.chapters ?? null, links: e.links ?? [], sources: knowledgeSources.get(e.code)! })),
    },
    {
      id: 'glossary', zh: '术语表', en: 'Glossary', licence: 'CC BY 4.0', sources: [],
      columns: cols('id|术语 ID|term id', 'subject|学科|subject', 'zh|中文|Chinese', 'en|英文|English', 'ja|日文|Japanese', 'ja_verified|日文已核实|Japanese verified', 'ja_source|日文写法的来源|source of the Japanese form', 'fi|芬兰文|Finnish', 'fi_verified|芬兰文已核实|Finnish verified', 'fi_source|芬兰文写法的来源|source of the Finnish form', 'definition_zh|定义（中文）|definition (Chinese)', 'synonyms|同义词与缩写|synonyms and abbreviations', 'related|相关条目|related items'),
      rows: terms.map((x) => ({ id: x.id, subject: x.subject, zh: x.zh, en: x.en, ja: x.ja.text, ja_verified: x.ja.verified, ja_source: x.ja.source, fi: x.fi.text, fi_verified: x.fi.verified, fi_source: x.fi.source, definition_zh: x.def, synonyms: x.synonyms, related: x.related })),
    },
    {
      id: 'learning-paths', zh: '学习路径', en: 'Learning paths', licence: 'CC BY 4.0', sources: [],
      columns: cols('path|路径 ID|path id', 'path_zh|路径（中文）|path (Chinese)', 'path_en|路径（英文）|path (English)', 'level|学段|level', 'status|状态：draft / approved|status: draft / approved', 'step|第几步|step', 'stage|第几阶段|stage number', 'stage_zh|阶段|stage (Chinese)', 'stage_why_zh|为什么排在这里|why the stage comes here (Chinese)', 'code|条目编号|item code', 'needs|直接需要|needed directly (codes)', 'needs_all|全部需要（含间接）|needed in all, directly or not (codes)'),
      rows: PATHS.flatMap((p) => {
        let n = 0;
        return p.stages.flatMap((s, i) => ordered(g, s.items).map((c) => ({ path: p.id, path_zh: p.zh, path_en: p.en, level: p.level, status: p.status, step: ++n, stage: i + 1, stage_zh: s.title, stage_why_zh: s.why, code: c, needs: g.get(c)!.prerequisites ?? [], needs_all: [...closure(g, c)].sort() })));
      }),
    },
    {
      ...table('periodic-table'), sources: src('ciaaw', 'ciaaw-abridged', 'nist-asd', 'wikidata'),
      columns: cols('z|原子序数|atomic number', 'symbol|符号|symbol', 'name_en|英文名|English name', 'name_zh|中文名（待核实）|Chinese name (to be verified)', 'period|周期|period', 'group|族（镧系、锕系为空）|group (empty for lanthanides and actinides)', 'block|区|block', 'atomic_weight|标准原子量（原文写法）|standard atomic weight as printed', 'atomic_weight_abridged|简化原子量|abridged atomic weight', 'configuration|基态电子排布（NIST 写法）|ground-state configuration, NIST notation', 'ionization_energy_ev|第一电离能 / eV（原文数字）|first ionization energy / eV, digits as printed', 'ionization_energy_unc_ev|不确定度 / eV|uncertainty / eV', 'ionization_energy_kind|exp 实验，semi 内插或半经验，theory 理论|exp evaluated, semi interpolated or semi-empirical, theory theoretical'),
      rows: ELEMENTS.map((e) => ({ z: e.z, symbol: e.sym, name_en: e.en, name_zh: e.zh, period: period(e.z), group: group(e.z), block: block(e.z), atomic_weight: e.aw, atomic_weight_abridged: e.awShort, configuration: e.conf, ionization_energy_ev: e.ie, ionization_energy_unc_ev: e.ieUnc, ionization_energy_kind: e.ieKind })),
    },
    {
      ...table('isotopes'), sources: src('ciaaw-iso'),
      columns: cols('symbol|元素|element', 'mass_number|质量数|mass number', 'abundance|丰度，摩尔分数（原文写法）|abundance, mole fraction, as printed', 'abundance_min|下限|lower limit', 'abundance_max|上限|upper limit'),
      rows: ISOTOPES.flatMap((r) => r.isos.map((i) => { const a = abundance(i.x); return { symbol: r.sym, mass_number: i.a, abundance: i.x, abundance_min: +a.lo.toPrecision(12), abundance_max: +a.hi.toPrecision(12) }; })),
    },
    {
      ...table('constants'), sources: [CODATA],
      columns: cols('id|ID|id', 'symbol|符号|symbol', 'name_zh|名称（中文）|name (Chinese)', 'name_en|名称（CODATA）|name (CODATA)', 'group|类别|group (Chinese)', 'digits|数值的数字部分（原文；… 表示截断的精确值）|digits as printed (... marks a truncated exact value)', 'exponent|10 的幂|power of ten', 'value|数值|value', 'uncertainty|标准不确定度（空 = 精确）|standard uncertainty (empty = exact)', 'unit|单位|unit'),
      rows: CONSTANTS.map((c, i) => ({ id: c.id, symbol: plain(CONST_PICKS[i][2]), name_zh: CONST_PICKS[i][3], name_en: CONST_PICKS[i][1], group: CONST_GROUPS[CONST_PICKS[i][4]], digits: c.v, exponent: c.exp, value: numeric(c), uncertainty: c.u === null ? null : numeric({ ...c, v: c.u, exp: c.uexp }), unit: c.unit })),
    },
    {
      ...table('units'), sources: [CODATA],
      columns: cols('group|量|quantity', 'group_zh|量（中文）|quantity (Chinese)', 'unit|单位|unit', 'name_zh|名称|name (Chinese)', 'relation|linear：基准值 = 系数 × x + 常数；inverse：基准值 = 系数 / x|linear: base = factor × x + offset; inverse: base = factor / x', 'factor|系数|factor', 'offset|常数|offset', 'base|基准单位|base unit'),
      rows: UNIT_GROUPS.flatMap((q) => {
        const base = { energy: 'J per particle', photon: 'J per photon', pressure: 'Pa', length: 'm', temperature: 'K', dipole: 'C m' }[q.id]!;
        return q.units.map((u) => {
          const inverse = Math.abs(u.to(2) * 2 - u.to(1)) < 1e-9 * Math.abs(u.to(1));
          const offset = inverse ? 0 : +u.to(0).toPrecision(12);
          return { group: q.id, group_zh: q.zh, unit: plain(u.label), name_zh: u.name, relation: inverse ? 'inverse' : 'linear', factor: +(inverse ? u.to(1) : (u.to(1000) - u.to(0)) / 1000).toPrecision(12), offset, base };
        });
      }),
    },
    {
      ...table('pka-water'), licence: 'CC BY-NC 4.0', sources: PKA_SOURCES,
      columns: cols('compound_zh|化合物（中文）|compound (Chinese)', 'compound_en|化合物（英文）|compound (English)', 'smiles|SMILES|SMILES', 'class|类别|class (Chinese)', 'step|第几步电离|ionization step', 'kind|pKa：酸；pKaH：碱的共轭酸|pKa: acid; pKaH: conjugate acid of a base', 'value|数值（原文数字）|value, digits as printed', 'rating|数据集的评级|rating in the dataset', 'conditions|备注（原文）|remark as printed', 'temperature_c|温度 / °C|temperature / °C', 'reference|原始文献|original literature', 'dataset_entry|数据集条目|dataset entry', 'dataset_reference|数据集文献代码|reference code in the dataset', 'note_zh|本站说明|note of this site (Chinese)'),
      rows: PKA_WATER.map((r) => { const p = PKA_PICKS[r.i]; return { compound_zh: p.zh, compound_en: p.en, smiles: p.smiles, class: PKA_CLASSES[p.cls], step: r.step, kind: p.cls === 'amine' || p.cls === 'aryl' ? 'pKaH' : 'pKa', value: r.v, rating: r.rating, conditions: r.remark || null, temperature_c: 25, reference: r.lit || null, dataset_entry: r.entry, dataset_reference: r.ref, note_zh: p.note ?? null }; }),
    },
    {
      ...table('solubility-products'), sources: [SRD46_SOURCE('溶度积和硫化物的酸溶平衡常数')],
      columns: cols('solid|固相|solid', 'name_zh|名称（中文）|name (Chinese)', 'name_en|名称（英文）|name (English)', 'phase|晶型或矿物|modification or mineral', 'class|类别|class (Chinese)', 'equilibrium|平衡式|equilibrium', 'lg_k|lg K（原文写法；括号 = 数据库认为不够确定）|lg K as printed (in parentheses: less certain)', 'spread|离散程度|spread', 'temperature_c|温度 / °C|temperature / °C', 'ionic_strength|离子强度 / (mol/L)|ionic strength / (mol/L)', 'srd46_row|SRD 46 数据库行号|row in the SRD 46 database', 'note_zh|备注|remark (Chinese)'),
      rows: KSP_PICKS.map((p) => { const r = srd(p.ref); return { solid: p.solid, name_zh: p.zh, name_en: p.en, phase: p.phase ?? null, class: KSP_CLASSES[p.cls], equilibrium: p.eq, lg_k: r.v, spread: spread(r.v, r.err) || null, temperature_c: +r.T, ionic_strength: +r.I, srd46_row: p.ref[0], note_zh: p.note ?? null }; }),
    },
    {
      ...table('aqua-ion-pka'), sources: [SRD46_SOURCE('lg K₁ 和 pKw；pKa 由本站换算'), MINTEQ_SOURCE],
      columns: cols('ion|离子|ion', 'name_zh|名称（中文）|name (Chinese)', 'name_en|名称（英文）|name (English)', 'atomic_number|原子序数|atomic number', 'charge|电荷|charge', 'lg_k1_oh|lg K₁（M + OH⁻ ⇌ MOH；空 = pKa 直接取自另一个来源）|lg K₁ of M + OH⁻ ⇌ MOH (empty: pKa taken from the other source)', 'pka|pKa = 13.997 − lg K₁|pKa = 13.997 − lg K₁', 'temperature_c|温度 / °C|temperature / °C', 'ionic_strength|离子强度 / (mol/L)|ionic strength / (mol/L)', 'source|来源 ID|source id', 'srd46_row|SRD 46 数据库行号|row in the SRD 46 database', 'note_zh|备注|remark (Chinese)'),
      rows: AQUA_PICKS.map((p) => ({ ion: p.ion, name_zh: p.zh, name_en: p.en, atomic_number: p.z, charge: p.q, lg_k1_oh: p.ref?.[1] ?? null, pka: aquaPka(p).text, temperature_c: 25, ionic_strength: +(p.other?.I ?? srd(p.ref!).I), source: p.other ? 'minteq' : 'srd46', srd46_row: p.ref?.[0] ?? null, note_zh: p.note ?? null })),
    },
    {
      ...table('stability-constants'), sources: [SRD46_SOURCE('全部稳定常数；逐级常数 lg Kₙ 由本站从 lg βₙ 相减得到')],
      columns: cols('metal|金属离子|metal ion', 'ligand|配体|ligand', 'ligand_zh|配体（中文）|ligand (Chinese)', 'ligand_en|配体（英文）|ligand (English)', 'n|n|n', 'lg_beta|lg βₙ（原文写法；括号 = 数据库认为不够确定）|lg βₙ as printed (in parentheses: less certain)', 'spread|离散程度|spread', 'lg_k_step|lg Kₙ（空 = 缺上一步，或两步的离子强度不同）|lg Kₙ (empty: no preceding step at the same ionic strength)', 'temperature_c|温度 / °C|temperature / °C', 'ionic_strength|离子强度 / (mol/L)|ionic strength / (mol/L)', 'srd46_row|SRD 46 数据库行号|row in the SRD 46 database', 'note_zh|备注|remark (Chinese)'),
      rows: STABILITY_PICKS.flatMap((p) => { const k = steps(p); return p.betas.map(([n, ref], i) => { const r = srd(ref); const l = LIGANDS[p.ligand]; const v = k[i].lgK; return { metal: p.metal, ligand: l.formula, ligand_zh: l.zh, ligand_en: l.en, n, lg_beta: r.v, spread: spread(r.v, r.err) || null, lg_k_step: v === null ? null : +v.toFixed(3), temperature_c: +r.T, ionic_strength: +r.I, srd46_row: ref[0], note_zh: p.note ?? null }; }); }),
    },
    {
      ...table('standard-potentials'), sources: [NBS_SOURCE('除铬、钒、锰的 7 个电对以外，全部电对所用的 ΔfG°；电势由本站计算'), MINTEQ_E],
      columns: cols('couple|电对|couple', 'half_reaction|半反应（写成还原）|half-reaction, written as a reduction', 'medium|介质：acid = pH 0，base = pH 14|medium: acid = pH 0, base = pH 14', 'n|电子数|number of electrons', 'e_standard_v|E° / V|E° / V', 'temperature_k|温度 / K|temperature / K', 'pressure_bar|标准压力 / bar|standard pressure / bar', 'source|来源 ID|source id', 'terms|计算用的数据：物种 = ΔfG°（kJ/mol），或 反应 = lg K|data used: species = ΔfG° (kJ/mol), or reaction = lg K', 'class|类别|class (Chinese)', 'note_zh|备注|remark (Chinese)'),
      rows: COUPLE_PICKS.map((p) => { const x = potential(p); return { couple: coupleName(p), half_reaction: x.eq, medium: p.medium, n: x.n, e_standard_v: +x.text, temperature_k: 298.15, pressure_bar: 1, source: p.lgK ? 'minteq' : 'nbs', terms: p.lgK ? p.lgK.map(([, r, v]) => `${r}: ${v}`) : x.terms.map(([, s]) => `${s} = ${nbsNum(nbs(s).G)}`), class: COUPLE_GROUPS[p.group], note_zh: p.note ?? null }; }),
    },
    {
      ...table('lattice-enthalpies'), sources: [NBS_SOURCE('全部 ΔfH°；晶格焓、水合焓和溶解焓由本站计算')],
      columns: cols('kind|种类：crystal 晶体，ion 离子|kind: crystal or ion', 'formula|化学式|formula', 'name_zh|名称（中文）|name (Chinese)', 'name_en|名称（英文）|name (English)', 'class|类别|class (Chinese)', 'charge|离子的电荷|charge of the ion', 'dfh_cation_gas|ΔfH°(阳离子, g) / (kJ/mol)|ΔfH°(cation, g) / (kJ/mol)', 'dfh_anion_gas|ΔfH°(阴离子, g) / (kJ/mol)|ΔfH°(anion, g) / (kJ/mol)', 'dfh_solid|ΔfH°(晶体) / (kJ/mol)|ΔfH°(crystal) / (kJ/mol)', 'lattice_enthalpy|晶格焓（晶体 → 气态离子）/ (kJ/mol)|lattice enthalpy (crystal → gaseous ions) / (kJ/mol)', 'salt_hydration|盐中全部离子的水合焓之和 / (kJ/mol)|hydration enthalpy of all ions of the salt / (kJ/mol)', 'solution_enthalpy|溶解焓（无限稀）/ (kJ/mol)|enthalpy of solution at infinite dilution / (kJ/mol)', 'dfh_ion_gas|ΔfH°(离子, g) / (kJ/mol)|ΔfH°(ion, g) / (kJ/mol)', 'dfh_ion_aq|ΔfH°(离子, aq) / (kJ/mol)|ΔfH°(ion, aq) / (kJ/mol)', 'hydration_relative|水合焓，H⁺ 规定为 0 / (kJ/mol)|hydration enthalpy, H⁺ set to 0 / (kJ/mol)', 'temperature_k|温度 / K|temperature / K', 'note_zh|备注|remark (Chinese)'),
      rows: [
        ...CRYSTAL_PICKS.map((p) => { const l = lattice(p); const [w, s] = [saltHydration(p), solution(p)]; return { kind: 'crystal', formula: p.solid, name_zh: p.zh, name_en: p.en, class: CRYSTAL_CLASSES[p.cls], charge: null, dfh_cation_gas: nbsNum(l.cation), dfh_anion_gas: nbsNum(l.anion), dfh_solid: nbsNum(l.solid), lattice_enthalpy: +l.text, salt_hydration: w ? +w.text : null, solution_enthalpy: s ? +s.text : null, dfh_ion_gas: null, dfh_ion_aq: null, hydration_relative: null, temperature_k: 298.15, note_zh: p.note ?? null }; }),
        ...ION_PICKS.map((p) => { const h = hydration(p); return { kind: 'ion', formula: p.ion, name_zh: p.zh, name_en: p.en, class: null, charge: p.z, dfh_cation_gas: null, dfh_anion_gas: null, dfh_solid: null, lattice_enthalpy: null, salt_hydration: null, solution_enthalpy: null, dfh_ion_gas: nbsNum(h.gas), dfh_ion_aq: nbsNum(h.aq), hydration_relative: +h.rel.text, temperature_k: 298.15, note_zh: p.note ?? null }; }),
      ],
    },
    { ...shifts('table-h1-shifts', H_SHIFTS, H_CLASSES, table('h1-shifts').zh, table('h1-shifts').en) },
    { ...shifts('table-c13-shifts', C_SHIFTS, C_CLASSES, table('c13-shifts').zh, table('c13-shifts').en) },
    {
      ...table('j-couplings'), sources: [SRC.duke],
      columns: cols('structure_zh|结构|structure (Chinese)', 'atoms|偶合的原子|coupled atoms', 'type|类型|type', 'j_min_hz|J 下限 / Hz|J, lower end / Hz', 'j_max_hz|J 上限 / Hz|J, upper end / Hz', 'class|分类|class (Chinese)'),
      rows: COUPLINGS.map((c) => ({ structure_zh: c.zh, atoms: c.path, type: c.type, j_min_hz: c.j[0], j_max_hz: c.j[1], class: J_CLASSES[c.cls] })),
    },
    {
      ...table('ir-bands'), sources: [SRC.ir],
      columns: cols('band|吸收编号（同号的几行属于同一吸收）|band number (rows with the same number belong together)', 'group_zh|官能团|functional group (Chinese)', 'vibration_zh|振动|vibration (Chinese)', 'min_cm1|波数下限 / cm⁻¹|wavenumber, lower end / cm⁻¹', 'max_cm1|波数上限 / cm⁻¹|wavenumber, upper end / cm⁻¹', 'intensity|强度：str 强，med 中，wk 弱，var 可变|intensity: str strong, med medium, wk weak, var variable', 'class|分类|class (Chinese)', 'note_zh|备注|remark (Chinese)'),
      rows: IR_BANDS.flatMap((b, i) => b.at.map(([lo, hi]) => ({ band: i + 1, group_zh: b.zh, vibration_zh: b.vib, min_cm1: lo, max_cm1: hi, intensity: b.int, class: IR_CLASSES[b.cls], note_zh: b.note ?? null }))),
    },
    {
      ...table('ms-fragments'), sources: [SRC.ms],
      columns: cols('kind|ion 碎片离子，loss 中性丢失|ion fragment ion, loss neutral loss', 'mass|质量数|nominal mass', 'formulas|可能的组成|possible compositions', 'note_zh|备注|remark (Chinese)'),
      rows: FRAGMENTS.map((f) => ({ kind: f.kind, mass: f.m, formulas: f.f, note_zh: f.note ?? null })),
    },
    {
      ...table('bond-energies'), sources: [SRC.hf],
      columns: cols('bond|键|bond', 'compound_zh|化合物|compound (Chinese)', 'd298_kj_mol|解离能 / kJ mol⁻¹（由右侧生成焓计算）|dissociation energy / kJ mol⁻¹ (computed from the enthalpies)', 'uncertainty_kj_mol|不确定度 / kJ mol⁻¹|uncertainty / kJ mol⁻¹', 'hf_molecule|分子的 ΔfH°(298 K) / kJ mol⁻¹|ΔfH°(298 K) of the molecule / kJ mol⁻¹', 'hf_fragment_1|自由基 1 的 ΔfH°|ΔfH° of radical 1', 'hf_fragment_2|自由基 2 的 ΔfH°|ΔfH° of radical 2', 'references|CCCBDB 文献代码（同一顺序）|CCCBDB reference codes (same order)', 'class|分类|class (Chinese)'),
      rows: bondEnergies().map((b) => ({ bond: b.bond, compound_zh: b.name, d298_kj_mol: +b.d.toFixed(2), uncertainty_kj_mol: b.u === null ? null : +b.u.toFixed(2), hf_molecule: HF[b.ids[0]][0], hf_fragment_1: HF[b.ids[1]][0], hf_fragment_2: HF[b.ids[2]][0], references: b.ids.map((k) => HF[k][2]), class: BOND_CLASSES[b.cls] })),
    },
    {
      ...table('bond-lengths'), sources: [SRC.geo],
      columns: cols('bond|键|bond', 'type_zh|类型|type (Chinese)', 'compound_zh|化合物（中文）|compound (Chinese)', 'compound_en|化合物（英文）|compound (English)', 'length_angstrom|键长 / Å|length / Å', 'structure|结构类型（re、r0、rs、rm；空 = 来源未说明）|structure type (re, r0, rs, rm; empty = not stated)', 'reference|CCCBDB 文献代码|CCCBDB reference code', 'class|分类|class (Chinese)'),
      rows: LENGTHS.map(([c, bond, kind, zh, en, r, ref, type]) => ({ bond, type_zh: kind || null, compound_zh: zh, compound_en: en, length_angstrom: r, structure: type ?? null, reference: ref, class: LENGTH_CLASSES[c] })),
    },
    {
      ...table('hammett-sigma'), sources: [SRC.lmu, SRC.wired],
      columns: cols('substituent|取代基|substituent', 'name_zh|名称|name (Chinese)', 'sigma_m|σm|σm', 'sigma_p|σp|σp', 'sigma_p_plus|σp⁺（空 = 来源没有）|σp⁺ (empty = not given)', 'sigma_p_plus_bracketed|来源中 σp⁺ 标了括号|σp⁺ is in brackets in the source', 'source|来源 ID|source id'),
      rows: SIGMA.map(([x, zh, m, p, pp, s, br]) => ({ substituent: x, name_zh: zh, sigma_m: m, sigma_p: p, sigma_p_plus: pp, sigma_p_plus_bracketed: !!br, source: s })),
    },
    {
      ...table('a-values'), sources: [SRC.ubc],
      columns: cols('substituent|取代基|substituent', 'name_zh|名称|name (Chinese)', 'a_min_kcal_mol|A 值下限 / kcal mol⁻¹|A value, lower end / kcal mol⁻¹', 'a_max_kcal_mol|A 值上限（空 = 来源只给下限）|A value, upper end (empty = only a lower limit is given)', 'note_zh|备注|remark (Chinese)', 'class|分类|class (Chinese)'),
      rows: A_VALUES.map(([c, x, zh, a, note]) => ({ substituent: x, name_zh: zh, a_min_kcal_mol: Array.isArray(a) ? a[0] : a, a_max_kcal_mol: note === '>' ? null : Array.isArray(a) ? a[1] : a, note_zh: note === '>' ? '只有下限' : (note ?? null), class: A_CLASSES[c] })),
    },
  ];
  return list;
}
