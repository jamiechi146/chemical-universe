// OG-K13 前手性、异位面与面选择性（知识页，可视化类型 molecule-3d）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Molecule3dData } from '../../../knowledge/cip.ts';

const data: Molecule3dData = { mode: 'prochiral', molecules: ['acetophenone', 'butan-2-one', 'acetaldehyde', 'ethanol'] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'prochirality',
  title: '前手性、异位面与面选择性（Prochirality and heterotopic faces）',
  viz: 'molecule-3d',
  data,
  defaults: { mol: 'acetophenone', labels: true, add: '' },
  formulas: [
    {
      tex: String.raw`\text{从某一面看 }1\to2\to3\ \text{顺时针}\Rightarrow Re,\qquad \text{逆时针}\Rightarrow Si`,
      note: '平面三角形碳（如羰基碳）的三个取代基按 CIP 规则排出 1、2、3；分子平面的两侧称为两个异位面。两面不同（对映异位）时，碳原子是前手性的。',
    },
    {
      tex: String.raw`Re\ \text{面加成}\ \mathrm{H^-}\Rightarrow S,\qquad Si\ \text{面加成}\ \mathrm{H^-}\Rightarrow R`,
      note: '前提：进攻基团在产物中优先级最低，且原有三个基团的次序不变（例如苯乙酮被还原成 1-苯乙醇）。不满足这两个条件时，要对产物重新判断，不能套用。',
    },
    {
      tex: String.raw`\mathrm{CH_2}:\ \text{H 被 D 取代后为 }R\Rightarrow\text{该 H 为 pro-}R`,
      note: '四面体碳上的两个相同基团（如 CH₂ 中的两个 H）：把其中一个换成优先级稍高的同位素 D，若得到 R 构型，被换掉的就是 pro-R 氢，另一个是 pro-S 氢。',
    },
  ],
  conventions: [
    'Re/Si 与 pro-R/pro-S 都由本页按 CIP 规则从三维坐标算出；加成产物的 R/S 也另用 OpenChemLib 从三维坐标独立判定，校验脚本核对两者一致。',
    '“从 Re / Si 面加 H⁻”只是几何操作：沿该面法线方向加一个氢，原有三个取代基后退成四面体，C=O 变为 C–OH；不表示真实的反应路径或速率。',
    '判断 pro-R/pro-S 时把 D 当作优先级仅高于 H 的基团（同位素规则 1b）；本页的通用 CIP 计算不实现规则 1b，这一步单独处理。',
  ],
  steps: [
    { title: '两个异位面', text: '苯乙酮的羰基碳连有 O、苯基、甲基（优先级 1、2、3）。从标“Re”的一侧看，1 → 2 → 3 为顺时针；从另一侧（Si）看为逆时针。两面互为镜像关系，称为对映异位面。' },
    { title: '面选择性决定构型', text: '按“从 Re 面加 H⁻”：得到 (S)-1-苯乙醇；从 Si 面加得到 (R)-1-苯乙醇。用 NaBH₄ 这样的非手性试剂时，两面进攻速率相同，得到外消旋体。' },
    { title: '不对称还原', text: '手性催化剂（如 CBS 还原中的噁唑硼烷、Noyori 催化剂）能区分两个对映异位面，只（或主要）从一面加氢，所以得到单一对映体。' },
    { title: '不产生立体中心的情况', text: '乙醛也有 Re、Si 两面，但加 H⁻ 后碳上有两个 H，不是立体中心，两面加成得到同一个产物。' },
    { title: '对映异位氢', text: '乙醇 CH₂ 中的两个 H 是对映异位的（pro-R 和 pro-S）。化学试剂一般不区分它们，但酶可以：同位素实验表明，酵母醇脱氢酶只把乙醇的 pro-R 氢转移给 NAD⁺。' },
  ],
  crossLinks: ['organic/addition/felkin-anh', 'organic/reduction/cbs', 'organic/organometallic/noyori'],
  prerequisites: ['organic/stereochemistry/stereoisomers'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：立体选择性与前手性相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：拓扑关系与前手性相关章节（章节号待核实）',
    'K. R. Hanson, J. Am. Chem. Soc. 1966, 88, 2731（Re/Si 与 pro-R/pro-S 命名）',
  ],
};

export default item;
