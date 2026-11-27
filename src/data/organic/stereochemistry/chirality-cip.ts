// OG-K10 手性与 CIP 顺序规则（R/S）（知识页，可视化类型 molecule-3d）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Molecule3dData } from '../../../knowledge/cip.ts';

const data: Molecule3dData = {
  molecules: ['bromochlorofluoromethane', '2-butanol', 'alanine', 'glyceraldehyde', '3-methylcyclohexanone'],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'chirality-cip',
  title: '手性与 CIP 顺序规则（Chirality and the CIP rules）',
  viz: 'molecule-3d',
  data,
  defaults: { mol: 'bromochlorofluoromethane', labels: true, look: false, mirror: false, swap: false },
  formulas: [
    {
      tex: String.raw`\mathbf{v}_1\cdot(\mathbf{v}_2\times\mathbf{v}_3)<0\ \Rightarrow\ R,\qquad >0\ \Rightarrow\ S`,
      note: 'v₁、v₂、v₃ 是从立体中心指向优先级 1、2、3 的取代基的向量。这个三重积的符号等价于“从优先级 4 的对面看，1 → 2 → 3 是顺时针（R）还是逆时针（S）”。本页的 R/S 就是用原子坐标按这个式子算出来的。',
    },
    {
      tex: String.raw`\text{优先级：先比较原子序数 } Z\text{；相同则逐层向外比较取代基集合}`,
      note: 'CIP 规则 1a。每一层先比较优先级最高的分支中的原子集合（按原子序数从大到小排列后逐个比较），第一个不同之处决定先后。',
    },
    {
      tex: String.raw`\mathrm{C{=}O}\ \to\ \mathrm{C}(\mathrm{O},\mathrm{O})\qquad \mathrm{C{\equiv}N}\ \to\ \mathrm{C}(\mathrm{N},\mathrm{N},\mathrm{N})`,
      note: '重键按“复制原子”处理：双键两端各多算一个对方原子，三键各多算两个。所以 −CHO 的取代基集合是 (O, O, H)，高于 −CH₂OH 的 (O, H, H)。',
    },
  ],
  conventions: [
    '本页只实现 CIP 规则 1a（原子序数，含复制原子）。同位素（规则 1b）和规则 2–5 未实现；用到这些规则才能排序的分子不在本页收录。',
    '三维坐标由 OpenChemLib 从 SMILES 生成并用 MMFF94s 力场优化（构型来自 SMILES 的立体标记），校验脚本核对本页算出的 R/S 与 OpenChemLib 的 CIP 判定一致。',
    '“交换取代基”把优先级 3 和 4 的两个取代基对换位置：做法是把这两个分支对“立体中心与另外两个取代基所在的平面”作镜面反射。对换任意两个取代基都会使构型反转。',
    '原子颜色按 CPK 惯例；键长与键角来自力场优化，不是示意。',
  ],
  steps: [
    { title: '找立体中心', text: '连有四个不同取代基的 sp³ 碳原子是立体中心。溴氯氟甲烷的中心碳连有 Br、Cl、F、H，四个都不同。' },
    { title: '排优先级', text: '先看直接相连的原子：原子序数越大，优先级越高（Br > Cl > F > H）。直接相连的原子相同时（例如两个 C），比较它们各自连接的原子集合，右栏表格列出了这些集合。' },
    { title: '逐层比较', text: '在 2-丁醇中，−CH₂CH₃ 的集合 (C, H, H) 高于 −CH₃ 的 (H, H, H)，在第 2 层就分出先后。在 3-甲基环己酮中，环上两个 −CH₂− 的集合都是 (C, H, H)，要到第 3 层才分出：通往羰基的一侧遇到 (O, O, C)。' },
    { title: '看方向', text: '打开“从优先级 4 的对面看”，视线沿着立体中心到优先级 4 的键的反方向。此时 1 → 2 → 3 顺时针为 R，逆时针为 S；红色弯箭头画出了这个方向。' },
    { title: '镜像与交换', text: '按“镜像”得到对映体，R 变 S。按“交换取代基 3 和 4”也会使构型反转；再交换一次（或再取一次镜像）就回到原来的构型。' },
    { title: 'R/S 与旋光方向无关', text: 'R/S 只是按规则给出的名字，与旋光方向（+）/（−）没有对应关系；L-丙氨酸是 S 构型，D-甘油醛是 R 构型，这里的 D/L 是另一套基于 Fischer 投影的命名。' },
  ],
  crossLinks: ['organic/substitution/sn2'],
  prerequisites: [],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：立体化学相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：立体化学相关章节（章节号待核实）',
    'R. S. Cahn, C. K. Ingold, V. Prelog, Angew. Chem. Int. Ed. Engl. 1966, 5, 385（CIP 规则）',
  ],
};

export default item;
