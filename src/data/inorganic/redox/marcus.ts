// IN-K72 Marcus 电子转移理论（知识页，可视化类型 energy-surface 的 marcus 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PesData } from '../../../knowledge/pes.ts';

const data: PesData = { mode: 'marcus' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'marcus',
  title: 'Marcus 电子转移理论（Marcus theory of electron transfer）',
  viz: 'energy-surface',
  data,
  defaults: { lam: 1, dG: -0.5, H: 20, T: 298 },
  formulas: [
    { tex: String.raw`G_{\mathrm R}(q)=\lambda q^2,\qquad G_{\mathrm P}(q)=\lambda(q-1)^2+\Delta G^\circ`, note: '反应物和产物的自由能都近似为曲率相同的抛物线。q 是把所有键长和溶剂取向的变化合成的一个坐标，反应物的极小值在 q = 0，产物的在 q = 1。' },
    { tex: String.raw`\Delta G^\ddagger=\frac{(\lambda+\Delta G^\circ)^2}{4\lambda}=\frac{\lambda}{4}\left(1+\frac{\Delta G^\circ}{\lambda}\right)^2`, note: '交点的高度。没有计入把两个反应物带到一起所需的功；如果要计入，用 ΔG° + w 代替 ΔG°。' },
    { tex: String.raw`\lambda=\lambda_{\mathrm i}+\lambda_{\mathrm o}`, note: 'λᵢ 来自键长的变化，λₒ 来自溶剂的重新取向。典型值共 0.3–1.5 eV（Bard 3.5.3）。' },
    { tex: String.raw`E_\pm=\frac{G_{\mathrm R}+G_{\mathrm P}}{2}\pm\frac12\sqrt{(G_{\mathrm R}-G_{\mathrm P})^2+4H_{ab}^2}`, note: '计入电子耦合后的两个能面，在交点处分开 2Hab。' },
    { tex: String.raw`k=\frac{2\pi}{\hbar}\,\frac{H_{ab}^2}{\sqrt{4\pi\lambda k_{\mathrm B}T}}\,e^{-\Delta G^\ddagger/k_{\mathrm B}T}`, note: '弱耦合（非绝热）极限，核运动按经典处理。耦合超过约 kT 时不再适用，页面会提示。这个前因子的形式没有在手头的教材中核对（待核实）。' },
  ],
  conventions: [
    '能量用 eV：1 eV = 96.485 kJ/mol = 8065.5 cm⁻¹。',
    '右图只比较相对速率 k/kmax，它与耦合强度无关，只取决于 λ、ΔG° 和 T。',
    'λ、ΔG° 和耦合的取值都是示意，不对应某个具体反应。',
  ],
  steps: [
    { title: '为什么要先变形', text: '电子转移比原子移动快得多，转移的瞬间原子来不及动。所以反应物要先变形到两条曲线的交点，两边能量相同，电子才能转移。' },
    { title: '自交换', text: '把 ΔG° 调到 0：活化自由能正好是 λ/4。键长变化越大的电对 λ 越大，自交换越慢。' },
    { title: '改变重组能', text: '保持 ΔG° = 0，把 λ 从 0.3 拖到 2：两条抛物线变陡，交点升高，右图的最大值向右移。' },
    { title: '增大推动力', text: '回到 λ = 1，把 ΔG° 从 0 往 −1 拖：交点沿反应物曲线下降，到 ΔG° = −λ 时降到谷底，没有能垒，速率最大。' },
    { title: '反转区', text: '继续把 ΔG° 拖到 −2：交点跑到反应物曲线的左侧，又升高了。反应更有利，却更慢。' },
    { title: '实验证据', text: 'Miller、Closs 等人用刚性骨架固定给体和受体的距离，只改变推动力：八个分子的速率先升后降，相差三个数量级以上。溶液中自由扩散的反应受扩散限制，通常看不到反转区。' },
    { title: '电子耦合', text: '加大耦合：两条实线在交点处分得更开，低能面上的峰变圆变低。耦合足够大时，电子不再“跳”，而是两边共有，见“混合价配合物”。' },
  ],
  crossLinks: ['inorganic/electron-transfer/outer-self-exchange', 'inorganic/electron-transfer/outer-cross'],
  prerequisites: ['organic/physical-organic/energy-surfaces'],
  sources: [
    'A. J. Bard, L. R. Faulkner, H. S. White, Electrochemical Methods: Fundamentals and Applications, 3rd ed., Wiley, 2022：第 3 章，3.5.3 The Marcus Microscopic Model、3.5.4 Implications of the Marcus Theory',
    'G. L. Closs, L. T. Calcaterra, N. J. Green, K. W. Penfield, J. R. Miller, J. Phys. Chem. 1986, 90, 3673–3683, doi:10.1021/j100407a039（只读到摘要）',
    'J. R. Miller, L. T. Calcaterra, G. L. Closs, J. Am. Chem. Soc. 1984, 106, 3047, doi:10.1021/ja00322a058（只读到摘要）',
  ],
};

export default item;
