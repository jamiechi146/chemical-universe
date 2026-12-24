// Sections and tables of the data-table library (approved in docs/proposals/data-tables.md and
// docs/data/tables-organic.md). Table ids are lower case with at least three letters, so they never collide with
// an element symbol in #/data/elements/<symbol>. A section or table that is not ready shows "under construction".
import type { SectionMeta, TableMeta } from './types.ts';

const T = (id: string, zh: string, en: string, desc: string, ready = false): TableMeta => ({ id, zh, en, desc, ready });

export const SECTIONS: SectionMeta[] = [
  {
    id: 'elements', zh: '元素与周期表', en: 'Elements and the periodic table', subjects: [],
    desc: '118 种元素的基本性质、周期性趋势和同位素丰度。',
    tables: [
      T('periodic-table', '元素周期表与趋势', 'Periodic table and trends', '原子量、基态电子排布和第一电离能；用颜色和折线看它们随原子序数怎样变化。', true),
      T('isotopes', '同位素丰度', 'Isotopic abundances', '天然存在的同位素及其丰度。', true),
    ],
  },
  {
    id: 'constants', zh: '物理常数与单位换算', en: 'Physical constants and units', subjects: [],
    desc: 'CODATA 推荐的物理常数，以及化学中常用单位的换算。',
    tables: [T('constants', '物理常数', 'Physical constants', '化学计算常用的物理常数。', true), T('units', '单位换算', 'Unit conversion', '能量、压力、长度、温度、偶极矩等单位的换算。', true)],
  },
  {
    id: 'equilibria', zh: '酸碱、溶解与配位平衡', en: 'Acid–base, solubility and complexation equilibria', subjects: ['organic', 'analytical', 'inorganic'],
    desc: '酸碱的 pKa、溶度积、水合金属离子的酸性和配合物的稳定常数；以后加入溶解性表。',
    tables: [
      T('pka-water', '水中的 pKa', 'pKa in water', '62 种有机酸和有机碱在水中的 pKa（25 °C）。', true), T('pka-dmso', 'DMSO 中的 pKa', 'pKa in DMSO', '弱酸在 DMSO 中的 pKa。'),
      T('solubility-products', '溶度积', 'Solubility products', '68 种难溶盐的溶度积，以及 14 种硫化物在酸中的溶解平衡（25 °C）。', true),
      T('aqua-ion-pka', '水合阳离子的 pKa', 'pKa of aqua cations', '35 种水合金属离子第一步解离的 pKa（25 °C），用周期表显示趋势。', true),
      T('stability-constants', '配合物稳定常数', 'Stability constants of complexes', '91 组金属离子与 16 种配体的稳定常数（25 °C），逐级列出。', true),
    ],
  },
  {
    id: 'spectroscopy', zh: '谱学', en: 'Spectroscopy', subjects: ['organic', 'analytical'],
    desc: '解析有机结构常用的谱学数据。',
    tables: [
      T('h1-shifts', '¹H NMR 化学位移', '1H NMR chemical shifts', '50 个实测的氢化学位移（CDCl₃），按化学环境分组。', true),
      T('c13-shifts', '¹³C NMR 化学位移', '13C NMR chemical shifts', '48 个实测的碳化学位移（CDCl₃），按化学环境分组。', true),
      T('j-couplings', '偶合常数', 'Coupling constants', '常见结构单元的偶合常数范围。', true),
      T('ir-bands', 'IR 特征吸收', 'IR absorption bands', '官能团的特征吸收范围和强度。', true),
      T('ms-fragments', 'MS 常见碎片', 'Common MS fragments', '常见的碎片离子和中性丢失。', true),
    ],
  },
  {
    id: 'structure', zh: '结构与键', en: 'Structure and bonding', subjects: ['organic', 'inorganic'],
    desc: '键的解离能和键长，离子晶体的晶格焓和离子的水合焓；以后加入离子半径。',
    tables: [T('bond-energies', '键解离能', 'Bond dissociation energies', '29 个化学键在 298 K 的解离能，由实验生成焓算出。', true), T('bond-lengths', '键长', 'Bond lengths', '33 个化学键的实验键长。', true),
      T('lattice-enthalpies', '晶格焓与水合焓', 'Lattice and hydration enthalpies', '48 种卤化物的晶格焓和 31 种离子的水合焓（298 K），由生成焓算出。', true)],
  },
  {
    id: 'substituents', zh: '取代基参数', en: 'Substituent parameters', subjects: ['organic', 'medicinal'],
    desc: '描述取代基电子效应和体积的参数。',
    tables: [T('hammett-sigma', 'Hammett σ 与 σ⁺', 'Hammett sigma constants', '21 个取代基的 σm、σp 和 σp⁺。', true), T('a-values', '环己烷 A 值', 'Cyclohexane A values', '25 个取代基处于直立与平伏位置的自由能差。', true)],
  },
  { id: 'thermodynamics', zh: '热力学', en: 'Thermodynamics', subjects: ['physical'], desc: '标准生成焓、标准熵和标准生成吉布斯能。', tables: [] },
  { id: 'electrochemistry', zh: '电化学', en: 'Electrochemistry', subjects: ['physical', 'analytical', 'inorganic'], desc: '标准电极电势。', tables: [T('standard-potentials', '标准电极电势', 'Standard electrode potentials', '122 个半反应在酸性（pH 0）和碱性（pH 14）溶液中的标准电极电势（298.15 K），由生成吉布斯能算出。', true)] },
  { id: 'polymers', zh: '高分子性质', en: 'Polymer properties', subjects: ['polymer'], desc: '玻璃化转变温度和熔点。', tables: [] },
  { id: 'biomolecules', zh: '生物分子', en: 'Biomolecules', subjects: ['biochemistry'], desc: '氨基酸的性质与侧链 pKa，遗传密码。', tables: [] },
  { id: 'drug-properties', zh: '类药性参数', en: 'Drug-like properties', subjects: ['medicinal'], desc: '类药性规则与示例药物的参数。', tables: [] },
  { id: 'solids', zh: '晶体与能带', en: 'Crystals and bands', subjects: ['materials'], desc: '晶体结构、晶格参数和带隙。', tables: [] },
];

export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id);
