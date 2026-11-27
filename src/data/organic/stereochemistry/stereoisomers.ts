// OG-K11 对映体、非对映体与内消旋体（知识页，可视化类型 molecule-3d）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Molecule3dData } from '../../../knowledge/cip.ts';

const data: Molecule3dData = {
  mode: 'isomers',
  molecules: ['2-bromo-3-chlorobutane', 'tartaric-acid', '1,2-dimethylcyclohexane'],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'stereoisomers',
  title: '对映体、非对映体与内消旋体（Enantiomers, diastereomers and meso compounds）',
  viz: 'molecule-3d',
  data,
  defaults: { mol: '2-bromo-3-chlorobutane', labels: true, inv: 0, mirror: false },
  formulas: [
    {
      tex: String.raw`N_{\text{立体异构体}}\le 2^n`,
      note: 'n 个立体中心最多有 2ⁿ 个立体异构体；分子有对称性、出现内消旋体时，实际数目更少（如酒石酸 n = 2，只有 3 个）。',
    },
    {
      tex: String.raw`(R,R)\leftrightarrow(S,S):\ \text{对映体}\qquad (R,R)\leftrightarrow(R,S):\ \text{非对映体}`,
      note: '所有立体中心的构型都相反：对映体（互为不能重合的镜像）；只有一部分相反：非对映体（不是镜像关系）。',
    },
  ],
  conventions: [
    '“翻转立体中心”通过交换该中心上两个不含其他立体中心的最小取代基来实现（一次交换使构型反转），其余立体中心保持不变。',
    '“相同 / 对映体 / 非对映体 / 内消旋”由 OpenChemLib 比较含立体信息的规范编码（ID code）得出；R/S 由本页按 CIP 规则从三维坐标算出，校验脚本核对两者一致。',
    '立体中心按原子编号排序；原子编号是 SMILES 中的顺序，不一定是系统命名中的位次。',
  ],
  steps: [
    { title: '两个不同的立体中心', text: '2-溴-3-氯丁烷有两个立体中心、四个立体异构体：(R,R)、(S,S)、(R,S)、(S,R)。依次按“翻转立体中心 1”“翻转立体中心 2”，右栏会说出当前结构与起始结构的关系。' },
    { title: '对映体', text: '两个中心都翻转（或按“镜像”）：得到起始结构的对映体。对映体的熔点、沸点、溶解度等都相同，只有旋光方向相反、与其他手性物质作用不同。' },
    { title: '非对映体', text: '只翻转一个中心：得到非对映体。非对映体不是镜像关系，物理性质一般不同，可以用普通方法（重结晶、色谱）分离。' },
    { title: '内消旋体', text: '切换到酒石酸，翻转其中一个中心：得到 (R,S) 构型，它与自己的镜像相同——分子内有一个对称面，两个立体中心的旋光作用互相抵消，称为内消旋体。所以酒石酸只有 3 个立体异构体。' },
    { title: '环上的立体中心', text: '1,2-二甲基环己烷：起始的 (R,R) 是反式，有一对对映体；翻转一个中心得到顺式，它是内消旋体。' },
  ],
  crossLinks: ['organic/addition/halogen-addition', 'organic/oxidation/osmium-dihydroxylation'],
  prerequisites: ['organic/stereochemistry/chirality-cip'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：立体化学相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：立体化学相关章节（章节号待核实）',
  ],
};

export default item;
