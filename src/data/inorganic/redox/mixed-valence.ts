// IN-K73 混合价配合物（知识页，可视化类型 energy-surface 的 mixed-valence 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PesData } from '../../../knowledge/pes.ts';

const data: PesData = { mode: 'mixed-valence' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'mixed-valence',
  title: '混合价配合物（Mixed-valence complexes）',
  viz: 'energy-surface',
  data,
  defaults: { lam: 0.8, ratio: 0.4, e: 0, T: 298 },
  formulas: [
    { tex: String.raw`\begin{aligned}E_\pm(q)={}&\frac{\lambda q^2+\lambda(q-1)^2+\Delta E}{2}\\&\pm\frac12\sqrt{\left[\lambda(1-2q)+\Delta E\right]^2+4H_{ab}^2}\end{aligned}`, note: '两态模型：多出的电子在 A 端或 B 端，两种状态通过耦合 Hab 混合。对称的配合物 ΔE = 0。' },
    { tex: String.raw`\begin{aligned}2H_{ab}<\lambda:&\quad q_{\min}=\tfrac12\left(1\mp\sqrt{1-(2H_{ab}/\lambda)^2}\right)\\2H_{ab}\ge\lambda:&\quad q_{\min}=\tfrac12\end{aligned}`, note: 'ΔE = 0 时低能面的极小值。两个极小值对应定域（II 类），一个极小值对应离域（III 类）。' },
    { tex: String.raw`\Delta G^\ddagger=\frac{(\lambda-2H_{ab})^2}{4\lambda}`, note: 'ΔE = 0 的 II 类体系中，热电子转移的能垒；Hab = 0 时回到 λ/4。' },
    { tex: String.raw`h\nu_{\text{竖直}}=\lambda\ (\text{II 类}),\qquad h\nu_{\text{竖直}}=2H_{ab}\ (\text{III 类})`, note: 'ΔE = 0 时，从极小值出发的竖直跃迁能量。II 类的谱带位置给出 λ，III 类的谱带位置直接给出 Hab。跃迁矩随能量变化，所以 II 类谱带的最高点比 λ 略低。' },
    { tex: String.raw`\Delta\bar\nu_{1/2}=\sqrt{16\ln2\;k_{\mathrm B}T\,\lambda}`, note: '弱耦合、高温极限下谱带的半高宽（Hush 公式，这里用同样单位的能量表示）。耦合变强后谱带变窄、不对称。' },
  ],
  conventions: [
    'I、II、III 类是 Robin–Day 分类：I 类没有相互作用，II 类有相互作用但电荷定域，III 类电荷完全离域。',
    '谱带由经典模型算出：按 Boltzmann 分布取低能面上的各点，竖直跃迁，跃迁矩与 2Hab/ΔE 成正比，不计入分子振动的量子化和溶剂的动态。所以它有一个陡的低能边，真实谱带会被展宽。',
    'λ、耦合和 ΔE 的取值是示意，不是 Creutz–Taube 离子的实测参数。',
  ],
  steps: [
    { title: '什么是混合价', text: '同一种金属在一个分子里有两种氧化态。Creutz–Taube 离子是 [(NH₃)₅Ru–吡嗪–Ru(NH₃)₅]⁵⁺，两个 Ru 合起来是 +5 价：写成 Ru(II)–Ru(III)，还是两个 Ru(2.5)？' },
    { title: 'II 类：电荷定域', text: '默认耦合较弱，低能面有两个谷。电子主要在 A 端，要转到 B 端，可以加热越过中间的能垒，也可以吸收一个光子（红色箭头），这就是价间跃迁带。' },
    { title: '加大耦合', text: '把 2Hab/λ 从 0.4 拖到 1：能垒降低并消失，两个谷合成一个，上方两个圆里的电子变成各一半。右图的谱带变窄，低能边在 2Hab 处。' },
    { title: 'III 类：电荷离域', text: '继续增大到 1.2：谱带的位置改由 2Hab 决定，而且与溶剂几乎无关，因为激发前后电荷分布没有变。' },
    { title: '让两端不等价', text: '在 2Hab/λ = 1.2 时把 ΔE 调大：电子重新偏向一端。实验上，冠醚只结合 Creutz–Taube 离子的一端，就观察到定域的迹象。' },
    { title: '存在争议：Creutz–Taube 离子属于哪一类', text: '主流看法是 III 类：两端的键长相同或几乎相同，近红外谱带窄、位置几乎不随溶剂变化，DFT 计算也支持。另一种看法认为它在 II 类与 III 类的分界附近：有人用 0.75 < 2Hab/λ < 1 的双谷势能面解释它的性质，谷太浅，电荷留不住。' },
    { title: '分界处为什么难判断', text: '把 2Hab/λ 放在 0.9 附近：能垒已经比 kT 小，电子转移和溶剂的运动一样快，不同的实验方法看到的结果就不同。有人因此加了一个“II–III 类”。' },
  ],
  crossLinks: ['inorganic/electron-transfer/bridging-ligand'],
  prerequisites: ['inorganic/redox/marcus'],
  sources: [
    'J. W. Steed, J. L. Atwood, Supramolecular Chemistry, 3rd ed., Wiley, 2022：第 12 章，12.2.3 Bimetallic Systems and Mixed Valence',
    'B. S. Brunschwig, C. Creutz, N. Sutin, Chem. Soc. Rev. 2002, 31, 168–184, doi:10.1039/b008034i（只读到摘要：势能面与谱带随耦合的变化）',
    'V. Petrov, J. T. Hupp, C. Mottley, L. C. Mann, J. Am. Chem. Soc. 1994, 116, 2171, doi:10.1021/ja00084a078（只读到摘要：离域的证据）',
    'J. R. Reimers, B. B. Wallace, N. S. Hush, Phil. Trans. R. Soc. A 2008, 366, 15–31, doi:10.1098/rsta.2007.2136（只读到摘要：分界附近的看法）',
    'J. J. Concepcion, D. M. Dattelbaum, T. J. Meyer, R. C. Rocha, Phil. Trans. R. Soc. A 2008, 366, 163–175, doi:10.1098/rsta.2007.2148（只读到摘要：II–III 类）',
    'Y. Dong, J. T. Hupp, D. I. Yoon, J. Am. Chem. Soc. 1993, 115, 4379, doi:10.1021/ja00063a073（只读到摘要：冠醚引起的定域）',
    'A. Bencini, I. Ciofini, C. A. Daul, A. Ferretti, J. Am. Chem. Soc. 1999, 121, 11418, doi:10.1021/ja9920258（只读到摘要：DFT 归为 III 类）',
  ],
};

export default item;
