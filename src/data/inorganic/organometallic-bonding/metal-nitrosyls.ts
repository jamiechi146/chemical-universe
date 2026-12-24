// IN-K83 亚硝酰配体：直线与弯曲（知识页，correlation-diagram 的 levels 模式，模型 ML₄(NO) 的扩展 Hückel 计算）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CorrelationData, Example } from '../../../knowledge/correlation.ts';
import { geoShape, geoSource } from '../../../knowledge/geolevels.ts';

const build = { kind: 'ml4no' as const, el: 'Ir', L: 'H', r: 1.7, rN: 1.8, rO: 1.16, tilt: 100 };
const M = 'Miessler 第 5 版，图 13.19（直线形 165°–180°，弯曲形 119°–140°）';
const linear = (e: number, note: string): Example => ({ e, name: `{MNO}${'⁴⁵⁶'[e - 4]} 配合物（直线形）`, x: [165, 180], note, src: `${M}；形状与电子数的关系见 Albright 第 2 版，17.5` });
const data: CorrelationData = {
  mode: 'levels',
  cases: [
    {
      id: 'ml4no', label: '模型 ML₄(NO)',
      source: geoSource({
        build, range: [110, 180], steps: 14, show: ["3a''", "8a'", "4a''", "9a'", "5a''", "10a'", "11a'"],
        about: {
          "3a''": { alias: 'yz + π*', note: '金属 d(yz) 与垂直于弯曲平面的 NO π* 成键，就是反馈 π 键。弯曲对它影响很小。' },
          "8a'": { alias: 'xz + π*', note: '金属 d(xz) 与弯曲平面内的 NO π* 成键。弯曲使重叠变小，能量升高，所以它倾向于直线形。' },
          "4a''": { alias: 'd(xy)', note: '与 NO 没有重叠，能量不随角度改变。' },
          "9a'": { alias: 'z² − n', note: 'z² 与 N 上孤对电子 n 的反键组合。弯曲后反键作用减弱，并且开始与 π* 成键，能量大幅下降，电子云移到 N 上成为孤对电子。它倾向于弯曲形。' },
          "5a''": { alias: 'π* − yz', note: '主要是 NO 的 π*，与 d(yz) 反键，垂直于弯曲平面。' },
          "10a'": { alias: 'π* − xz', note: '主要是 NO 的 π*，在弯曲平面内。它与 z² − n 对称性相同，弯曲时互相排斥而升高。' },
          "11a'": { alias: 'd(x²−y²)', note: '指向四个配体，强反键，这里始终是空的。' },
        },
      }),
      shape: geoShape(build),
      x: { label: 'M–N–O 键角', unit: '°', start: 180 }, y: { label: 'E', unit: 'eV', digits: 2 }, ends: ['弯曲 Cₛ', '直线形 C₄ᵥ'],
      electrons: { min: 4, max: 10, start: 8, label: '{MNO}ⁿ，n =' }, sum: true, sel: "9a'", noncrossing: true,
      examples: [
        linear(4, '只有两个反馈 π 轨道被占据。'),
        linear(6, '最高占据轨道是与 NO 无关的 d(xy)。硝普根 [Fe(CN)₅(NO)]²⁻ 属于 {FeNO}⁶，它是六配位，次序与这里相近。'),
        { e: 8, name: '四方锥形的 {MNO}⁸ 配合物（弯曲形）', x: [119, 140], note: '如果配位几何是三角双锥，{MNO}⁸ 也常常是直线形，这个模型不包括那种情形。', src: `${M}；Albright 第 2 版，17.5` },
      ],
      table: ({ n }) => [
        ['把 NO 当作 NO⁺ 计数', `金属 d${n}`], ['把 NO 当作中性 NO 计数', `金属 d${n - 1}`], ['把 NO 当作 NO⁻ 计数', `金属 d${n - 2}`],
      ],
      note: '习惯上直线形按 NO⁺、弯曲形按 NO⁻ 计数，两者相差两个电子。存在争议：这只是计数约定，占据轨道由金属与 NO 共有，不能据此断定 NO 的真实电荷；另一种观点主张写 {MNO}ⁿ，不指定氧化态。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'metal-nitrosyls',
  title: '亚硝酰配体：直线与弯曲（Linear and bent metal nitrosyls）',
  viz: 'correlation-diagram',
  data,
  defaults: { case: 'ml4no', x: 140, e: 8, sel: "9a'", sum: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`\{\mathrm{MNO}\}^{n}:\quad n=n_{d}+n_{\pi^*(\mathrm{NO})}`, note: 'Enemark–Feltham 记法：n 等于金属 d 电子数与 NO 的 π* 电子数之和。先去掉其他配体（按离子法带走电子对），再数剩下的 MNO 单元。n 不依赖于把 NO 看作 NO⁺、NO 还是 NO⁻。' },
    { tex: String.raw`\text{直线形}:\ \mathrm{NO^+}\qquad \text{弯曲形}:\ \mathrm{NO^-}`, note: '习惯的计数约定。按离子法两者都是 2 电子给体；按共价法，直线形给 3 个电子，弯曲形给 1 个。由直线变弯曲，金属的形式氧化态升高 2，价电子数减少 2，因此可以空出一个配位位置。' },
    { tex: String.raw`\varepsilon^{(1)}<0,\qquad \varepsilon^{(2)}\propto-\frac{1}{\varepsilon(\pi^*)-\varepsilon(z^2-n)}`, note: '弯曲时 z² − n 的能量变化。一级项：M、N、O 不再共线，z² 与 N 孤对电子的反键重叠减小。二级项：z² 与 π* 开始成键。两项都有利于弯曲。' },
  ],
  conventions: [
    '模型是四方锥形 ML₄(NO)，NO 在锥顶，O 在 xz 平面内弯曲，保持 Cₛ 对称性。L 用只有 σ 轨道的 H 代替。',
    '距离取示意值并保持不变：M–L 1.70 Å、M–N 1.80 Å、N–O 1.16 Å，N–M–L 100°。',
    'Ir 的扩展 Hückel 参数取自程序 YAeHMOP 的参数文件（文件没有写明原始文献，待核实），其余来自 Albright 的图表。能级是定性示意，次序和走向与 Albright 图 17.11 一致。',
    '低于图示范围的 18 个电子（NO 的内层 σ、π 与 M–L 成键电子）没有画出，但已计入能量之和。',
    '键角的范围取自 Miessler 图 13.19 的汇总；晶体堆积也会使直线形偏离 180°。',
  ],
  steps: [
    { title: '直线形的能级', text: '把键角拖到 180°：从下往上是两个反馈 π 轨道（xz、yz 与 π* 成键）、d(xy)、z² − n，再往上是 π*。' },
    { title: '弯曲', text: '减小键角，看高亮的 z² − n：能量大幅下降，三维图中电子云从金属移向 N 的外侧，形成孤对电子。' },
    { title: 'n = 4 到 6', text: '把 n 调到 6：z² − n 是空的，能量之和由反馈 π 轨道决定，直线形最低。' },
    { title: 'n = 7', text: '调到 7：z² − n 有一个电子，能量之和的最低点移到中间角度，介于直线与弯曲之间。' },
    { title: 'n = 8', text: '调到 8：z² − n 填满，最低点接近 125°，落在弯曲形的参考范围内。' },
    { title: '存在争议：NO 的氧化态', text: '看表格：同一个 n，金属可以写成三种 dⁿ。教材用角度选择 NO⁺ 或 NO⁻，但轨道是共有的，指定氧化态带有任意性；N–O 伸缩频率的范围也互相重叠，不能单独作为依据。' },
  ],
  crossLinks: ['inorganic/coordinated-ligands/nitroprusside-hydroxide'],
  prerequisites: ['inorganic/organometallic-bonding/metal-carbonyls', 'inorganic/molecular-orbitals/walsh'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 17 章，17.5 Pentacoordinate Nitrosyls（图 17.10、17.11）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，NO Complexes（图 13.18、13.19）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 4 章，Nitrosyls（Feltham–Enemark 记法）',
    'YAeHMOP 程序的参数文件 eht_parms.dat，github.com/greglandrum/yaehmop（Ir 的扩展 Hückel 参数）',
  ],
};

export default item;
