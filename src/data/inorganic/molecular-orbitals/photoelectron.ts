// IN-K17 光电子能谱与分子轨道能级（知识页，可视化类型 photoelectron-spectrum）
import type { Knowledge } from '../../../knowledge/types.ts';
import { EV_CM, type PesSpectrumData } from '../../../knowledge/pes-spectrum.ts';

const HH = 'Huber 与 Herzberg 常数表（NIST Chemistry WebBook）';
const KR = 'Krupenie 1966（NSRDS-NBS 5，表 1）';
const AL = 'Albright 第 2 版，第 6.5 节';
const A7 = 'Albright 第 2 版，第 7.5 节与图 7.9、7.10';
/** 0–0 line of an excited ion state: I(X) + [Te + (ωe − ωe(X))/2] */
const ex = (i0: number, wX: number, te: number, w: number) => i0 + (te + (w - wX) / 2) / EV_CM;

const data: PesSpectrumData = {
  fwhm: [0.02, 0.6, 0.03],
  molecules: [
    {
      id: 'N2', name: 'N₂', w0: 2358.57, re0: 1.09768, mu: 7.0015,
      orbitals: [{ id: '2σg', n: 2 }, { id: '1πu', n: 4 }, { id: '1σu', n: 2 }, { id: '1σg', n: 2 }],
      bands: [
        { id: 'X', orbital: '2σg', state: 'X ²Σg⁺', electrons: 2, ie: 15.581, w: 2207.0, re: 1.11642, source: HH, note: '几乎只有一条线：电离前后键长变化很小。' },
        { id: 'A', orbital: '1πu', state: 'A ²Πu', electrons: 4, ie: ex(15.581, 2207.0, 9166.95, 1903.7), w: 1903.7, re: 1.1749, source: HH, note: '出现一长串振动峰，最强的不是第一条：失去一个强成键电子后，键明显变长。' },
        { id: 'B', orbital: '1σu', state: 'B ²Σu⁺', electrons: 2, ie: ex(15.581, 2207.0, 25461.46, 2419.84), w: 2419.84, re: 1.0742, source: HH, note: '1σu 名义上是反键轨道，但 s–p 混合使它接近非键，所以振动波数只略微升高。' },
        { id: 'C', orbital: '1σg', state: '²Σg⁺', electrons: 2, ie: 37.3, width: 1.2, source: AL, note: '能量超过 He I 光子，只有用 He II 才能看到。峰宽为示意。' },
      ],
      note: 'N₂ 的次序是 2σg 最先电离，1πu 其次。这是 1πu 低于 2σg 的实验依据。',
    },
    {
      id: 'O2', name: 'O₂', w0: 1580.19, re0: 1.20752, mu: 7.9975, openShell: true,
      orbitals: [{ id: '1πg', n: 2 }, { id: '1πu', n: 4 }, { id: '2σg', n: 2 }, { id: '1σu', n: 2 }, { id: '1σg', n: 2 }],
      missing: [{ orbital: '1σg', why: '没有查到可靠的数值' }],
      bands: [
        { id: 'X', orbital: '1πg', state: 'X ²Πg', electrons: 2, ie: 12.07, w: 1904.77, re: 1.1164, source: HH, note: '失去一个反键电子，键变短、变强，振动波数升高约两成。' },
        { id: 'a', orbital: '1πu', state: 'a ⁴Πu', electrons: 4, part: 2 / 3, ie: ex(12.07, 1904.77, 32964, 1035.69), w: 1035.69, re: 1.38138, source: HH, note: '失去成键电子，留下的三个单电子自旋全部平行，得到四重态。' },
        { id: 'A', orbital: '1πu', state: 'A ²Πu', electrons: 4, part: 1 / 3, ie: ex(12.07, 1904.77, 40669.3, 898.25), w: 898.25, re: 1.40905, source: HH, note: '与 a ⁴Πu 来自同一个 1πu 轨道，只是自旋排列不同，所以能量也不同。' },
        { id: 'b', orbital: '2σg', state: 'b ⁴Σg⁻', electrons: 2, part: 2 / 3, ie: ex(12.07, 1904.77, 49552, 1196.77), w: 1196.77, re: 1.27964, source: HH, note: '2σg 在 1πu 之后电离，次序与 N₂ 相反，说明 O₂ 中 2σg 低于 1πu。' },
        { id: 'B', orbital: '2σg', state: 'B ²Σg⁻', electrons: 2, part: 1 / 3, ie: ex(12.07, 1904.77, 66719, 1156), w: 1156, re: 1.298, source: HH, note: '与 b ⁴Σg⁻ 来自同一个 2σg 轨道，是自旋排列不同的双重态。' },
        { id: 'c', orbital: '1σu', state: 'c ⁴Σu⁻', electrons: 2, ie: 198125 / EV_CM, w: 1545, re: 1.162, source: HH, note: '只有用 He II 才能看到。同一轨道还应有双重态，这里没有收入。' },
      ],
      note: 'O₂ 本来就有两个未成对电子，同一个轨道电离后会得到自旋不同的几个离子态，所以一个轨道可以对应两条谱带。',
    },
    {
      id: 'CO', name: 'CO', w0: 2169.81, re0: 1.12832, mu: 6.8562,
      orbitals: [{ id: '3σ', n: 2 }, { id: '1π', n: 4 }, { id: '2σ', n: 2 }, { id: '1σ', n: 2 }],
      bands: [
        { id: 'X', orbital: '3σ', state: 'X ²Σ⁺', electrons: 2, ie: 14.014, w: 2214.24, re: 1.11516, source: `${HH}；${KR}`, note: '几乎只有一条线，振动波数还略有升高：3σ 是碳上的孤对电子，略带反键性。' },
        { id: 'A', orbital: '1π', state: 'A ²Π', electrons: 4, ie: 14.014 + 20407.47 / EV_CM, w: 1562.06, re: 1.24378, source: `${HH}；${KR}`, note: '振动序列很长：1π 是强成键轨道。' },
        { id: 'B', orbital: '2σ', state: 'B ²Σ⁺', electrons: 2, ie: 14.014 + 45633.52 / EV_CM, w: 1734.18, re: 1.16878, source: `${HH}；${KR}`, note: '教材把 2σ 归为反键轨道，但电离后振动波数下降约两成，说明它实际上有成键作用。' },
        { id: 'C', orbital: '1σ', state: '²Σ⁺', electrons: 2, ie: 38.9, width: 1.2, source: 'NIST Chemistry WebBook（X 射线光电子能谱，表中记作 3σ）', note: '能量超过 He I 光子，只有用 He II 才能看到。峰宽为示意。' },
      ],
      note: 'CO 与 N₂ 等电子，谱图也相似：先是孤对型的 3σ，再是成键的 1π，然后是 2σ。',
    },
    {
      id: 'H2O', name: 'H₂O',
      orbitals: [{ id: '1b2', n: 2 }, { id: '2a1', n: 2 }, { id: '1b1', n: 2 }, { id: '1a1', n: 2 }],
      bands: [
        { id: 'b', orbital: '1b2', state: '²B₂', electrons: 2, ie: 12.62, w: 3200, S: 0.25, source: `${A7}；NIST CCCBDB（12.621 eV）`, note: '第一条线最强：1b₂ 是垂直于分子平面的非键孤对电子，电离后构型几乎不变。' },
        { id: 'a', orbital: '2a1', state: '²A₁', electrons: 2, ie: 13.8, w: 980, S: 7.4, source: A7, note: '一长串弯曲振动峰：失去一个 2a₁ 电子后，离子趋向直线形，键角变化很大。' },
        { id: 'c', orbital: '1b1', state: '²B₁', electrons: 2, ie: 17.0, w: 1600, S: 7.5, width: 0.08, source: A7, note: '1b₁ 是 O–H 成键轨道：电离后 O–H 键变长、键角变小，谱带很宽。' },
        { id: 'd', orbital: '1a1', state: '²A₁', electrons: 2, ie: 32.2, width: 1.5, source: A7, note: '主要是 O 的 2s，能量超过 He I 光子。峰宽为示意。' },
      ],
      note: 'H₂O 有四条能量不同的谱带，而不是两对等价的键和两对等价的孤对电子：支持离域的分子轨道图像。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'photoelectron',
  title: '光电子能谱与分子轨道能级（Photoelectron spectroscopy）',
  viz: 'photoelectron-spectrum',
  data,
  defaults: { mol: 'N2', band: 'A', lamp: 'HeI', fwhm: 0.03, zoom: false },
  formulas: [
    { tex: String.raw`I=h\nu-E_k`, note: '能量守恒：光子能量减去光电子的动能，等于电离能。只有 I < hν 的电子能被打出来。忽略离子的反冲。' },
    { tex: String.raw`I_i\approx-\varepsilon_i`, note: 'Koopmans 近似：假定电离后其余电子的轨道不变，并忽略电子相关。两种误差的符号相反，常常部分抵消，但能级靠得近时次序可能出错。对开壳层分子不能直接使用。' },
    { tex: String.raw`P(0\to v')\propto\left|\int\psi_{v'}^{*}(r)\,\psi_{0}(r)\,\mathrm dr\right|^2`, note: 'Franck–Condon 原理：电离极快，原子核来不及移动。这里用简谐振子计算，并假定分子起初处于振动基态；忽略非谐性和转动。' },
    { tex: String.raw`P(0\to v')=\mathrm e^{-S}\frac{S^{v'}}{v'!},\quad S=\frac{I_{\text{垂直}}-I_{\text{绝热}}}{\hbar\omega}`, note: '只有一个振动模式，且电离前后波数相同时成立。H₂O 用这个公式作示意。' },
  ],
  conventions: [
    '纵轴是电离能，向下增大，这样左边的能级次序与分子轨道能级图一致。能级线画在各谱带的重心位置（垂直电离能）。',
    '绝热电离能对应 0–0 线；垂直电离能对应谱带重心，也大致是最强峰。',
    '谱带位置、振动波数和键长是实验值；振动峰的相对强度由简谐模型算出，只作示意。H₂O 的振动参数是从教材谱图读出的近似值。',
    '每条谱带的面积取为与轨道中的电子数成正比，O₂ 再按自旋多重度分配。实际截面还与光子能量有关。',
    '轨道名称与“同核双原子分子轨道”等条目一致，只数价层。H₂O 的 b₁、b₂ 按分子在 xz 平面的约定，与 Albright 一书相反。',
  ],
  steps: [
    { title: '读一条谱带', text: '默认选中 N₂ 的 1πu 谱带。最上面的第一条线是绝热电离能，往下每条线相差离子的一个振动量子。' },
    { title: '从振动结构看成键性质', text: '依次选择 N₂ 的三条谱带：成键电子电离时峰多，振动波数下降；非键电子电离时几乎只有一条峰。' },
    { title: '降低分辨率', text: '增大“分辨率”的数值：振动峰先连成一片，最后每个轨道只剩一个宽峰。' },
    { title: 'N₂ 与 O₂ 的次序', text: '切换到 O₂：2σg 的谱带出现在 1πu 之后，与 N₂ 相反。这正是 s–p 混合减弱的结果。' },
    { title: '换光源', text: '把光源换成 He II：最深的价层轨道出现，它主要由 2s 组成。用 He I 时这些电子打不出来。' },
    { title: 'H₂O', text: '切换到 H₂O：两对孤对电子的谱带不同，一条尖锐，一条很宽，可见它们并不等价。' },
    { title: '存在争议：能不能说测到了“轨道能量”', text: '严格地说，谱图测的是离子各个状态与中性分子的能量差，轨道只是模型。把两者等同要靠 Koopmans 近似。N₂ 就是例子：有些计算给出的轨道次序与谱图不同。Miessler 的图把 O₂ 约 20.3 eV 的谱带画在 1σu 旁边；但这个离子态是 g 对称的，应归于 2σg，这里按对称性标注。' },
  ],
  crossLinks: ['inorganic/molecular-orbitals/heteronuclear-mo', 'inorganic/molecular-orbitals/polyatomic-mo', 'organic/structure-determination/ir-modes'],
  prerequisites: ['inorganic/molecular-orbitals/homonuclear-mo'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 6 章，6.5 Photoelectron Spectroscopy；第 7 章，7.5（H₂O 的光电子能谱，图 7.9、7.10）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.2.4 Photoelectron Spectroscopy（图 5.10、5.11）与图 5.13',
    'K. P. Huber, G. Herzberg, Constants of Diatomic Molecules，见 NIST Chemistry WebBook, SRD 69（N₂、N₂⁺、O₂、O₂⁺、CO）',
    'P. H. Krupenie, The Band Spectrum of Carbon Monoxide, NSRDS-NBS 5, National Bureau of Standards, 1966：表 1（CO⁺ 的常数）',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（H₂O 的电离能）',
  ],
};

export default item;
