// Learning paths of organic chemistry. Division into paths and stages approved on 2026-12-22.
import type { LearningPath, Stage } from './types.ts';

const S = (title: string, items: string, why: string): Stage => ({ title, why, items: items.split(' ').map((c) => (c.startsWith('K') ? `OG-${c}` : c)) });

export const PATHS: LearningPath[] = [
  {
    id: 'organic-high-school', subject: 'organic', level: 'high-school', zh: '高中有机化学', en: 'High-school organic chemistry', status: 'approved',
    desc: '从化学键出发，认识加成、消除、取代三类最基本的反应，最后看懂简单的谱图。',
    stages: [
      S('分子里的键', 'K01 K02', '先弄清 σ 键和 π 键：后面所有反应，都是旧键断开、新键形成。'),
      S('不饱和键的加成', 'A01 A02 A03 A09 D05', 'π 键比 σ 键弱，又露在分子平面外，所以最先反应的是双键和三键。'),
      S('消除与氧化', 'E02 O01', '消除是加成的逆过程；醇既能脱水成烯，也能被氧化成醛、酮。'),
      S('苯的取代与酯', 'S07 S08 S09 S21', '苯也有 π 电子，却更愿意取代而不是加成；酯化和水解则发生在羰基上。'),
      S('自由基取代', 'S19', '烷烃没有 π 键，要靠光照产生自由基才能反应。'),
      S('认识谱图', 'K25 K26 K23', '学了官能团之后，再看怎样用仪器认出它们。'),
    ],
  },
  {
    id: 'organic-undergraduate', subject: 'organic', level: 'undergraduate', zh: '大学有机化学', en: 'Undergraduate organic chemistry', status: 'approved',
    desc: '本科有机化学的主干：先学分子的形状和电子，再按反应类型逐步展开，最后到周环反应和金属催化。',
    stages: [
      S('分子的形状与能量', 'K10 K11 K12 K14 K15 K16 K17', '反应的立体化学取决于分子的三维形状；反应快慢取决于过渡态的能量。这两件事后面处处要用。'),
      S('电子的离域与酸碱', 'K03 K04 K05 K06 K07 K08 K09', '共振、超共轭和前线轨道解释哪个中间体更稳定、电子往哪里走；酸性决定用什么碱。'),
      S('取代与消除', 'S01 S02 S04 S05 S06 E01 E03 E04 E05 E07 E06 E11 E12', '饱和碳上的反应最简单，适合练习弯箭头，也第一次用上立体化学和碳正离子的稳定性。'),
      S('烯烃与炔烃', 'A04 A05 A06 A07 A08 A10 A11 A18 A19 O04 O06 O07 O10 D06', '在高中加成反应的基础上，解释区域选择性和顺反加成从哪里来。'),
      S('芳香化合物', 'S10 S11 R13 S13 S14 S17', '有了芳香性和碳正离子，就能讲清楚芳环上的亲电取代和亲核取代。'),
      S('羰基的加成、还原与氧化', 'A12 A13 A14 M01 M02 D01 D02 D03 D09 D10 D11 D13 C15 O02 O03 O08 C12 C13', '羰基碳缺电子，亲核试剂直接加上去；换不同的亲核试剂，就得到这一阶段的各个反应。'),
      S('烯醇与缩合', 'S22 C01 C03 C04 C06 C07 C08 C09 C10 A16 C11 M03 M13', '羰基旁边的氢有酸性，去掉它就得到亲核的碳。这是构建碳碳键最常用的办法。'),
      S('重排', 'R01 R02 R04 R06 R07 R08 R09 R11', '基团迁移到缺电子的碳、氮、氧上；看懂前面的机理后，重排只是多了一步迁移。'),
      S('自由基与单电子转移', 'S20 X04 X07 O12 D07 D08 X05 X06', '从电子成对移动，换成单个电子移动，箭头也改用鱼钩箭头。'),
      S('周环反应', 'P01 P02 P03 P04 P06 P09 P10', '键的断裂和生成同时发生，没有中间体，要用轨道的相位来判断。'),
      S('金属催化与结构测定', 'K27 M04 M05 M06 M09 K24', '先会数金属的价电子，再看催化循环；最后用 ¹³C NMR 补全结构测定的方法。'),
    ],
  },
  {
    id: 'organic-mechanism', subject: 'organic', level: 'graduate', zh: '反应机理与物理有机', en: 'Mechanisms and physical organic chemistry', status: 'approved',
    desc: '学习怎样用实验研究机理，再看不走寻常路线的取代、卡宾和自由基反应。',
    stages: [
      S('研究机理的工具', 'K18 K19 K20 K21', '取代基效应、同位素效应和立体电子效应，是判断一个机理对不对的依据。'),
      S('少见的取代机理', 'S03 S16 S12 S15 S18 S23 S24 S25', '同样是取代，可以保持构型、可以走自由基链，也可以在硅上进行。对照着学，更能看清 SN1 和 SN2 的边界。'),
      S('卡宾与热消除', 'A20 E10 E08 E09', '卡宾的自旋状态决定立体化学；几种热消除则都经过环状过渡态。'),
      S('自由基合成', 'X01 X02 X03 X08', '把自由基链反应用到合成上：成环、脱氧、脱羧和远程官能团化。'),
    ],
  },
  {
    id: 'organic-pericyclic', subject: 'organic', level: 'graduate', zh: '周环反应与重排', en: 'Pericyclic reactions and rearrangements', status: 'approved',
    desc: '先学轨道对称守恒，再把它用到各类周环反应，最后是研究生阶段的重排。',
    stages: [
      S('轨道对称守恒', 'K22', '一条规则就能判断哪些周环反应在加热或光照下允许，所以放在最前面。'),
      S('环加成与电环化', 'P05 P07 P08 P14 P13', '把同一套规则用到阳离子、累积双键、1,3-偶极和螯变反应上。'),
      S('σ 迁移', 'P11 P12 O11', '迁移的可以是氢或碳负离子；Riley 氧化正好是烯反应接一次 [2,3]-迁移。'),
      S('重排', 'R03 R05 R10 R12 R14 R15', '有的重排按电子对迁移，有的断成自由基对再结合，要分清是哪一种。'),
    ],
  },
  {
    id: 'organic-stereo-catalysis', subject: 'organic', level: 'graduate', zh: '立体选择与金属催化', en: 'Stereoselectivity and metal catalysis', status: 'approved',
    desc: '怎样只得到一种立体异构体，以及怎样用少量金属完成成键。',
    stages: [
      S('面选择性', 'K13 A15 D04 D12 C05', '先分清羰基的两个面，再看底物、试剂和过渡态怎样让反应只从一面发生。'),
      S('烯醇与极性反转', 'C02 C14 A17 C16', '控制烯醇负离子在哪个原子上反应，以及让本来亲电的羰基碳变成亲核。'),
      S('不对称氧化与氢化', 'O05 M10', '手性配体把面选择性变成催化剂的性质，少量手性就能得到大量单一对映体。'),
      S('催化循环', 'O09 M07 M08 M11 M12 M14', '把氧化加成、迁移插入、还原消除这些基元步骤拼成不同的循环。'),
    ],
  },
];
