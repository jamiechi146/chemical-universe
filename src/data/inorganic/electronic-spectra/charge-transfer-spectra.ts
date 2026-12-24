// IN-K67 电荷转移光谱（LMCT、MLCT）（知识页，可视化类型 uv-vis-spectrum 的 ct 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { UvVisData } from '../../../knowledge/uvvis.ts';

const M = 'Miessler 等，Inorganic Chemistry，第 5 版';
const D2 = `${M}，习题 11.26（位置）`;
const data: UvVisData = {
  mode: 'ct',
  dd: { nu: 17000, eps: 20, kind: 'd-d', label: 'd–d', epsNote: 'assumed' },
  species: [
    { id: 'mno4', label: 'MnO₄⁻', seen: '紫', bands: [{ nu: 19050, eps: 3340, kind: 'LMCT', label: 'O 2p → Mn 3d（e）', epsNote: 'tbd' }], src: 'S. T. McBeath 等，Chemosphere 2020, 251, 126626（525 nm，ε；只读了摘要）；归属见 Brown 等，第 12 版，23.6', note: 'Mn(VII) 是 d⁰，不可能有 d–d 跃迁。真实谱带有振动精细结构，这里画成一条。Brown 一书写最大吸收在 565 nm，与 525 nm 不同（待核实）。' },
    { id: 'cro4', label: 'CrO₄²⁻', seen: '黄', bands: [{ nu: 26954, eps: 4830, kind: 'LMCT', label: 'O 2p → Cr 3d（第一谱带）' }, { nu: 36697, eps: 3660, kind: 'LMCT', label: 'O 2p → Cr 3d（第二谱带）' }], src: 'G. W. Haupt, J. Res. Natl. Bur. Stand. 1952, 48, 414，表 2（0.05 mol/L KOH 中，371.0 与 272.5 nm）', note: '最大吸收在紫外，只有尾部伸进紫光区，所以显黄色。Cr(VI) 的 3d 轨道比 Mn(VII) 高，跃迁需要的能量更大。' },
    { id: 'feo4', label: 'FeO₄²⁻（d²）', bands: [{ nu: 21000, eps: 3000, kind: 'LMCT', label: 'O 2p → Fe 3d', epsNote: 'assumed' }], src: D2, note: '与下面两个是等电子的 d² 离子。金属的氧化态最高，3d 轨道最低，LMCT 能量最小。' },
    { id: 'mno4-3', label: 'MnO₄³⁻（d²）', bands: [{ nu: 33000, eps: 3000, kind: 'LMCT', label: 'O 2p → Mn 3d', epsNote: 'assumed' }], src: D2, note: 'Mn(V)：比 FeO₄²⁻ 少一个核电荷，谱带移到紫外。它的颜色来自弱的 d–d 谱带，这里没有画。' },
    { id: 'cro4-4', label: 'CrO₄⁴⁻（d²）', bands: [{ nu: 43000, eps: 3000, kind: 'LMCT', label: 'O 2p → Cr 3d', epsNote: 'assumed' }], src: D2, note: 'Cr(IV)：三个等电子离子中 3d 轨道最高，LMCT 能量最大。' },
    { id: 'irbr6-2', label: '[IrBr₆]²⁻（d⁵）', bands: [{ nu: 16667, eps: 3000, kind: 'LMCT', label: 'Br → t₂g', epsNote: 'assumed' }, { nu: 37037, eps: 3000, kind: 'LMCT', label: 'Br → e_g', epsNote: 'assumed' }], src: `${M}，11.3.7（600 nm 与 270 nm）`, note: 't₂g⁵ 还有一个空位，所以除了到 e_g 的谱带，还有一条能量低的、到 t₂g 的谱带。' },
    { id: 'irbr6-3', label: '[IrBr₆]³⁻（d⁶）', bands: [{ nu: 40000, eps: 3000, kind: 'LMCT', label: 'Br → e_g', epsNote: 'assumed' }], src: `${M}，11.3.7（250 nm 附近）`, note: 't₂g⁶ 已经填满，到 t₂g 的谱带消失，只剩到 e_g 的谱带。' },
    { id: 'rubpy', label: '[Ru(bpy)₃]²⁺（d⁶）', bands: [{ nu: 22124, eps: 14600, w: 4000, kind: 'MLCT', label: 'Ru t₂g → bpy π*', epsNote: 'tbd' }], src: '452 nm 与 ε = 14 600 见 A. Juris 等，Coord. Chem. Rev. 1988, 84, 85（待核实，没有看到原文，数值取自网上二手资料）；归属见 Miessler 第 5 版 11.3.8', note: '电子从金属的 t₂g 转到联吡啶的 π* 轨道，激发态可以写成 Ru(III) 加上被还原的配体。它与甲基紫精的反应见相关条目。配体自身的 π → π* 谱带在紫外，没有画。' },
    { id: 'wphen', label: 'W(CO)₄(phen)（d⁶）', bands: [{ nu: 18315, eps: 3000, kind: 'MLCT', label: 'W 5d → phen π*', epsNote: 'assumed' }, { nu: 27322, eps: 1500, kind: 'd-d', label: '配体场谱带', epsNote: 'assumed' }], src: 'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals，第 7 版，4.7（546 nm 与 366 nm）', note: '同一个分子里两类谱带都有：366 nm 归为配体场（d–d）谱带，546 nm 归为 MLCT。谱带的能量高低不能用来区分类型。' },
    { id: 'fedtc', label: 'Fe(S₂CNEt₂)₃（d⁵）', bands: [{ nu: 28571, eps: 11700, kind: 'CT', label: '350 nm' }, { nu: 19455, eps: 2660, kind: 'CT', label: '514 nm' }, { nu: 16949, eps: 1850, kind: 'CT', label: '590 nm' }], src: `${M}，习题 11.29：由 2.00 × 10⁻⁴ mol/L 溶液的吸光度算出，光程按 1 cm`, note: '由吸光度算出三条可见和紫外谱带的 ε 都超过 1000，应归为电荷转移；1540 nm 处还有一条 ε ≈ 8 的弱带，没有画，更像 d–d 跃迁。电荷转移的方向题目没有给出。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'charge-transfer-spectra',
  title: '电荷转移光谱：LMCT 与 MLCT（Charge-transfer spectra）',
  viz: 'uv-vis-spectrum',
  data,
  defaults: { sys: 'mno4', A: 1, w: 4000, log: true, dd: true, unit: 'nm' },
  formulas: [
    {
      tex: String.raw`\begin{gathered}\text{LMCT}:\ \mathrm{M}^{z+}\!-\!\mathrm{L}\xrightarrow{h\nu}\mathrm{M}^{(z-1)+}\!-\!\mathrm{L}^{+\bullet}\\ \text{MLCT}:\ \mathrm{M}^{z+}\!-\!\mathrm{L}\xrightarrow{h\nu}\mathrm{M}^{(z+1)+}\!-\!\mathrm{L}^{-\bullet}\end{gathered}`,
      note: '形式上的写法：LMCT 使金属被还原，MLCT 使金属被氧化。实际转移的电荷小于一个电子，因为初态和终态的轨道都有金属和配体两种成分。',
    },
    {
      tex: String.raw`\begin{gathered}h\nu_{\mathrm{LMCT}}\approx E(\mathrm{M}\,d)-E(\mathrm{L}\,p)\\ h\nu_{\mathrm{MLCT}}\approx E(\mathrm{L}\,\pi^*)-E(\mathrm{M}\,d)\end{gathered}`,
      note: '只用于判断趋势：略去了激发前后电子排斥和溶剂化的变化。金属氧化态越高，d 轨道越低，LMCT 移向长波，MLCT 移向短波。',
    },
    {
      tex: String.raw`A=\varepsilon\,l\,c`,
      note: 'Beer–Lambert 定律，适用于稀溶液和单色光。ε 差 1000 倍，得到同样颜色深浅所需的浓度就差 1000 倍。',
    },
  ],
  conventions: [
    'ε 的单位是 L mol⁻¹ cm⁻¹。纵坐标默认取对数，每一大格差 10 倍；取消勾选后变为线性坐标，这时 d–d 谱带几乎贴在横轴上。',
    '棕色虚线是用来对比的 d–d 谱带：ε = 20 取自教材对八面体配合物的说法，位置 17 000 cm⁻¹ 是示意。',
    '标“示意”的 ε 没有出处，统一取 3000 左右，只有位置可信。标“待核实”的没有核对原始文献。',
    '谱带画成波数坐标下的高斯曲线，没有给出带宽的用滑块的值；真实谱带更宽、不对称，还有相邻谱带重叠。',
    '颜色的算法与“配合物的颜色与 d–d 吸收”一页相同：等能白光，CIE 1931 匹配函数的解析近似。只用画出的谱带算，所以与实物可能有差别。',
    '能级示意图只表示电子从哪里到哪里，不表示能量大小（定性示意）。',
  ],
  steps: [
    { title: '默认：MnO₄⁻', text: 'Mn(VII) 没有 d 电子，颜色来自 LMCT：电子从氧的 2p 轨道转到锰的 3d 空轨道。ε 达到几千，比虚线的 d–d 谱带高两个数量级。' },
    { title: '取消对数坐标', text: '关掉“纵坐标取对数”：d–d 谱带几乎看不见。这就是电荷转移谱带常把 d–d 谱带盖住的原因。' },
    { title: 'LMCT 的趋势', text: '依次选 CrO₄⁴⁻、MnO₄³⁻、FeO₄²⁻，三者都是 d²：谱带从 43 000 移到 33 000，再到 21 000 cm⁻¹。金属的有效核电荷越大，d 轨道越低，越容易接受电子。CrO₄²⁻ 与 MnO₄⁻ 的比较也是同样的道理。' },
    { title: '空位决定谱带的数目', text: '比较 [IrBr₆]²⁻ 和 [IrBr₆]³⁻：前者 t₂g 有空位，多出一条 600 nm 的谱带；后者 t₂g 填满，这条谱带消失。' },
    { title: 'MLCT', text: '选 [Ru(bpy)₃]²⁺：方向反过来，电子从金属转到配体的 π* 轨道。它需要低氧化态的金属和有低能 π* 轨道的配体，例如 CO、CN⁻、bpy。' },
    { title: '怎样区分', text: '先看 ε：上千的多为电荷转移。再看趋势：换成更易被氧化的配体，LMCT 移向长波；换成 π* 更低的配体，MLCT 移向长波。d–d 谱带则随光谱化学序列移动。' },
  ],
  crossLinks: ['inorganic/photochemistry/ferrioxalate', 'inorganic/photochemistry/rubpy-quenching', 'inorganic/electronic-spectra/complex-colour'],
  prerequisites: ['inorganic/electronic-spectra/selection-rules', 'inorganic/ligand-field/pi-effects'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.3.7 Charge-Transfer Spectra、11.3.8 Charge-Transfer and Energy Applications',
    'T. L. Brown, H. E. LeMay, B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 23 章，23.6 的专栏 Charge-Transfer Color',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 4 章，4.7 Photochemical Substitution',
    'G. W. Haupt, J. Res. Natl. Bur. Stand. 1952, 48, 414, doi:10.6028/jres.048.053（CrO₄²⁻ 的数据）',
  ],
};

export default item;
