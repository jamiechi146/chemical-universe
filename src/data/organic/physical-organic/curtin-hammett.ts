// OG-K18 Curtin–Hammett 原理（知识页，可视化类型 energy-surface）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PesData } from '../../../knowledge/pes.ts';

const data: PesData = { mode: 'curtin-hammett' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'curtin-hammett',
  title: 'Curtin–Hammett 原理（The Curtin–Hammett principle）',
  viz: 'energy-surface',
  data,
  qualitative: true,
  defaults: { dG: 4, barrier: 50, dTS: -3 },
  formulas: [
    {
      tex: String.raw`\frac{[\mathrm{P_B}]}{[\mathrm{P_A}]}=e^{-\Delta\Delta G^\ddagger/RT},\qquad \Delta\Delta G^\ddagger=G(\ddagger_B)-G(\ddagger_A)`,
      note: '适用条件：两个构象（或异构体）A、B 之间的互变远快于它们各自生成产物的反应。此时产物比例只由两个过渡态的自由能差决定，与 A、B 本身的比例无关。',
    },
    {
      tex: String.raw`\frac{d}{dt}\begin{pmatrix}[\mathrm{A}]\\ {[\mathrm{B}]}\end{pmatrix}=\begin{pmatrix}-(k_{AB}+k_A)&k_{BA}\\k_{AB}&-(k_{BA}+k_B)\end{pmatrix}\begin{pmatrix}[\mathrm{A}]\\ {[\mathrm{B}]}\end{pmatrix}`,
      note: '本页直接解这个一级反应体系（精确解，不作近似），产物 P_A、P_B 分别以速率 k_A[A]、k_B[B] 生成；起始时 A、B 处于平衡。',
    },
    {
      tex: String.raw`k=\frac{k_BT}{h}\,e^{-\Delta G^\ddagger/RT}`,
      note: 'Eyring 方程：由各步的活化自由能得到速率常数（298 K）。',
    },
  ],
  conventions: [
    '自由能以 A 为零点，单位 kJ·mol⁻¹，数值只是示意：A 生成产物的能垒固定为 80，可调的是 A、B 的能量差、互变能垒和两个过渡态的能量差。',
    '“产物比（模拟）”是解动力学方程得到的最终比例；“Curtin–Hammett 极限”和“构象比例”是两种极端情况下的预测，用于对照。',
  ],
  steps: [
    { title: '快速互变', text: '默认情况：A ⇌ B 的能垒（50）远低于生成产物的能垒（80）。B 比 A 高 4 kJ·mol⁻¹，只占约 17%，但 B 的过渡态比 A 的低 3 kJ·mol⁻¹，所以主要产物是 P_B，比例 ≈ e^{3/RT} ≈ 3.4，与 Curtin–Hammett 预测一致。' },
    { title: '与构象比例无关', text: '拖动“B 相对 A 的自由能”：只要互变仍然很快，产物比几乎不变——不能用基态构象的比例来预测产物比例。' },
    { title: '慢速互变', text: '把互变能垒调到 100 以上（高于反应能垒）：A、B 来不及互变就各自反应了（动力学“冻结”），产物比等于起始的构象比例。' },
    { title: '中间情况', text: '互变能垒与反应能垒相近时，产物比介于两种极限之间；右图的浓度–时间曲线显示了 A、B 的消耗与产物的生成。' },
  ],
  crossLinks: ['organic/addition/diene-hx', 'organic/carbonyl/enolate-control'],
  prerequisites: ['organic/physical-organic/energy-surfaces', 'organic/conformation/acyclic-conformations'],
  sources: [
    'J. I. Seeman, Chem. Rev. 1983, 83, 83（Curtin–Hammett 原理与 Winstein–Holness 动力学）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：Curtin–Hammett 原理（章节号待核实）',
  ],
};

export default item;
