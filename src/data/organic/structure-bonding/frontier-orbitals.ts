// OG-K08 前线轨道与反应性（HOMO–LUMO）（知识页，可视化类型 mo-diagram）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MoData } from '../../../knowledge/mo.ts';

const data: MoData = { mode: 'fmo' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'frontier-orbitals',
  title: '前线轨道与反应性（Frontier orbitals: HOMO–LUMO）',
  viz: 'mo-diagram',
  data,
  qualitative: true,
  defaults: { electrons: '2', gap: 1, s: 0.15 },
  formulas: [
    {
      tex: String.raw`\Delta E=-\left(\sqrt{\Delta^2+4\beta^2}-\Delta\right)\ \approx\ -\frac{2\beta^2}{\Delta},\qquad \Delta=E_\text{LUMO}-E_\text{HOMO}`,
      note: '一个充满的轨道（HOMO，两个电子）与一个空轨道（LUMO）相互作用：2 × 2 久期方程的精确解，以及能隙 Δ 远大于 |β| 时的二阶微扰近似。β 正比于两个轨道的重叠。',
    },
    {
      tex: String.raw`\Delta E_{\text{轨道}}\approx\sum_{\text{占据 }r}\sum_{\text{空 }s}\frac{2\left(\sum_{ab}c_{ra}c_{sb}\beta_{ab}\right)^2}{E_r-E_s}`,
      note: 'Klopman–Salem 方程中的轨道项：所有“占据–空”轨道对都有贡献，但分母最小的一对（HOMO–LUMO）通常贡献最大，这就是只看前线轨道的理由。方程中还有电荷（库仑）项和充满–充满项，本页分开讨论。',
    },
    {
      tex: String.raw`\Delta E_{4e}>0\quad(\text{需要重叠 }S\neq0)`,
      note: '两个充满的轨道相互作用（四个电子）：反键组合升高得比成键组合降低得多，净效果是排斥。忽略重叠时两者正好抵消，所以这一项必须考虑重叠才能看到。',
    },
  ],
  conventions: [
    '能量为示意单位：HOMO 在 −1 − Δ/2，LUMO（或另一个充满轨道）在 −1 + Δ/2；β = −K·S，K = 1.75。只表示趋势，不代表真实的活化能。',
    '双电子情形忽略重叠积分（Hückel 型）；四电子情形保留重叠（解 det(H − ES) = 0，Wolfsberg–Helmholz 近似）。',
    '只讨论轨道控制的部分；带电或强极性的反应物之间，Klopman–Salem 方程的电荷项（静电吸引）也可能起主导作用（电荷控制）。',
  ],
  steps: [
    { title: '给体与受体', text: '亲核试剂（给体）提供充满的 HOMO，亲电试剂（受体）提供空的 LUMO。两者组合后，两个电子进入比原 HOMO 更低的成键组合，体系稳定化——这是成键开始的地方。' },
    { title: '能隙', text: '拖动能隙 Δ：Δ 越小，稳定化越大。在 Diels–Alder 反应中，在亲双烯体上引入吸电子基会降低它的 LUMO，缩小与双烯 HOMO 的能隙，反应加快。' },
    { title: '重叠', text: '拖动重叠 S：重叠越大，稳定化越大。所以进攻的方向很重要，例如 SN2 中亲核试剂从离去基团的背面进攻，因为 σ*(C–X) 的大瓣在背面。' },
    { title: '二阶近似的范围', text: '右侧曲线中虚线是二阶近似 −2β²/Δ。能隙很小时它明显高估了稳定化；Δ ≫ |β| 时与精确解一致。' },
    { title: '两个充满轨道', text: '切换到“HOMO–HOMO（四电子）”：净能量变化为正，即排斥。这解释了为什么两个闭壳层分子靠近时互相排斥（空间位阻的轨道来源），也解释了 He₂ 不成键。' },
  ],
  crossLinks: ['organic/substitution/sn2', 'organic/pericyclic/diels-alder', 'organic/pericyclic/diels-alder-regio'],
  prerequisites: ['organic/structure-bonding/huckel-polyenes'],
  sources: [
    'I. Fleming, Molecular Orbitals and Organic Chemical Reactions, Wiley, 2009（前线轨道理论；章节号待核实）',
    'G. Klopman, J. Am. Chem. Soc. 1968, 90, 223；L. Salem, J. Am. Chem. Soc. 1968, 90, 543（Klopman–Salem 方程）',
    'K. Fukui, T. Yonezawa, H. Shingu, J. Chem. Phys. 1952, 20, 722（前线轨道）',
  ],
};

export default item;
