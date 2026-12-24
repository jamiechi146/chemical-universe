// IN-K62 配合物的颜色与 d–d 吸收（知识页，可视化类型 uv-vis-spectrum 的 colour 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { UvVisData } from '../../../knowledge/uvvis.ts';

const M = 'Miessler 等，Inorganic Chemistry，第 5 版';
const data: UvVisData = {
  mode: 'colour',
  model: { label: 'd¹ 模型（起点 [Ti(H₂O)₆]³⁺）', start: 20200, min: 10000, max: 30000, eps: 5, note: '默认的 Δo = 20 200 cm⁻¹ 对应 495 nm，是 [Ti(H₂O)₆]³⁺ 的吸收位置，它的溶液呈红紫色。' },
  species: [
    { id: 'ti-ncs', label: '[Ti(NCS)₆]³⁻', bands: [{ nu: 18400, eps: 5, kind: 'd-d', label: '²T₂g → ²E_g', epsNote: 'assumed' }], src: `${M}，习题 11.14b`, note: '真实谱带略微分裂，这里画成一条。NCS⁻ 从 N 端配位，它的 Δo 比 H₂O 小，吸收移向长波。' },
    {
      id: 'co-aqua', label: '[Co(H₂O)₆]²⁺', seen: '粉红', src: `${M}，图 11.8（读图值）；颜色见第 10 章`, note: '主要吸收绿光。左侧 8000 cm⁻¹ 附近的弱带在近红外，不影响颜色。',
      bands: [{ nu: 8000, eps: 1.2, w: 3000, kind: 'd-d', label: '⁴T₁g(F) → ⁴T₂g', epsNote: 'read' }, { nu: 19500, eps: 4.7, w: 4500, kind: 'd-d', label: '⁴T₁g(F) → ⁴T₁g(P)', epsNote: 'read' }],
    },
    {
      id: 'ni-aqua', label: '[Ni(H₂O)₆]²⁺', seen: '绿', src: `${M}，习题 11.30（位置）、图 11.8（ε 与带宽为读图值）、习题 11.27（颜色）`, note: '红光和紫光都被吸收，绿光和蓝光之间留下一个窗口。',
      bands: [{ nu: 8500, eps: 2, w: 3000, kind: 'd-d', label: '³A₂g → ³T₂g', epsNote: 'read' }, { nu: 15400, eps: 2.1, w: 3800, kind: 'd-d', label: '³A₂g → ³T₁g(F)', epsNote: 'read' }, { nu: 26000, eps: 5, w: 4000, kind: 'd-d', label: '³A₂g → ³T₁g(P)', epsNote: 'read' }],
    },
    {
      id: 'ni-ammine', label: '[Ni(NH₃)₆]²⁺', seen: '蓝', src: `${M}，习题 11.30（位置）、习题 11.27（颜色）`, note: 'ε 没有出处，三条谱带取相同强度。与水合离子相比，三条谱带都移向短波。',
      bands: [{ nu: 10750, eps: 5, kind: 'd-d', label: '³A₂g → ³T₂g', epsNote: 'assumed' }, { nu: 17500, eps: 5, kind: 'd-d', label: '³A₂g → ³T₁g(F)', epsNote: 'assumed' }, { nu: 28200, eps: 5, kind: 'd-d', label: '³A₂g → ³T₁g(P)', epsNote: 'assumed' }],
    },
    {
      id: 'ni-en', label: '[Ni(en)₃]²⁺', seen: '紫', src: `${M}，习题 11.14c（位置）、习题 11.27（颜色）`, note: 'ε 没有出处，三条谱带取相同强度。en 的场最强，中间的谱带移到黄绿光区。',
      bands: [{ nu: 11200, eps: 5, kind: 'd-d', label: '³A₂g → ³T₂g', epsNote: 'assumed' }, { nu: 18350, eps: 5, kind: 'd-d', label: '³A₂g → ³T₁g(F)', epsNote: 'assumed' }, { nu: 29000, eps: 5, kind: 'd-d', label: '³A₂g → ³T₁g(P)', epsNote: 'assumed' }],
    },
    { id: 'cu-aqua', label: '[Cu(H₂O)₆]²⁺', seen: '浅蓝', src: `${M}，图 11.8（读图值）；颜色见 Brown 等，Chemistry: The Central Science，第 12 版，23.5`, note: '谱带的最大值在近红外，只有短波一侧伸进红光区，所以颜色浅。谱带宽而不对称，与 Jahn–Teller 畸变有关。', bands: [{ nu: 12500, eps: 11.3, w: 5500, kind: 'd-d', label: '²E_g → ²T₂g', epsNote: 'read' }] },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'complex-colour',
  title: '配合物的颜色与 d–d 吸收（Colour of complexes and d–d absorption）',
  viz: 'uv-vis-spectrum',
  data,
  defaults: { sys: 'model', delta: 20200, A: 1, w: 4000, unit: 'nm' },
  formulas: [
    {
      tex: String.raw`\Delta_o=h\nu=hc\tilde\nu=\frac{hc}{\lambda},\qquad \lambda/\mathrm{nm}=\frac{10^{7}}{\tilde\nu/\mathrm{cm^{-1}}}`,
      note: '跃迁能等于 Δo 只对 d¹、d⁹，以及高自旋的 d⁴、d⁶ 成立；d³、d⁸ 是第一个谱带等于 Δo。d²、d⁷ 要用 Tanabe–Sugano 图求。',
    },
    {
      tex: String.raw`A=\log_{10}\frac{I_0}{I}=\varepsilon\,l\,c,\qquad \frac{I}{I_0}=10^{-A}`,
      note: 'Beer–Lambert 定律。适用于稀溶液、单色光，并忽略散射和反射。A = 1 时透过 10% 的光。',
    },
    {
      tex: String.raw`\varepsilon(\tilde\nu)=\sum_k \varepsilon_k\,\exp\!\left[-4\ln 2\,\frac{(\tilde\nu-\tilde\nu_k)^2}{w_k^2}\right]`,
      note: '每条谱带画成波数坐标下的高斯曲线，w 是半高宽。真实谱带常不对称，带宽来自跃迁时伴随的振动激发。',
    },
    {
      tex: String.raw`X=k\int S(\lambda)\,10^{-A(\lambda)}\,\bar x(\lambda)\,\mathrm d\lambda\quad(Y,\,Z\ \text{同理})`,
      note: '由光谱算颜色：S 是光源，x̄、ȳ、z̄ 是 CIE 1931 标准观察者（2° 视场）的匹配函数。再换算成屏幕的 sRGB。只说明透过溶液的光，不含荧光和散射。',
    },
  ],
  conventions: [
    '光源取等能白光（各波长强度相同）。算出的颜色再用 Bradford 变换调整到屏幕的白点 D65，所以没有吸收时显示纯白。',
    '匹配函数用 Wyman、Sloan、Shirley（2013）的解析近似，在 380–780 nm 每 5 nm 取一点求和。超出 sRGB 的颜色向同亮度的灰色收缩。',
    '“可见区最大吸光度”代替浓度乘光程：把整条光谱按比例缩放，使可见区的最大值等于所选的值。',
    '标“读图值”的 ε 和带宽是从教材图 11.8 目视读出的，大约准到 10%；标“示意”的没有出处，只有位置可信。没有给出带宽的谱带都用滑块的值。',
    '颜色的名称按 CIELAB 色相角分段，分段的界线是本站的约定；屏幕颜色只是近似。',
    '波长与波数成反比：横坐标可以切换成波数，这时能量向右增大。',
  ],
  steps: [
    { title: '默认：[Ti(H₂O)₆]³⁺', text: '唯一的 d 电子从 t₂g 激发到 e_g，在 495 nm 附近吸收绿光和蓝光。留下红光和紫光，所以看到红紫色。' },
    { title: '改变 Δo', text: '拖动 Δo 到 25 000 以上：吸收移到紫光，溶液显黄色。拖到 16 000 左右：吸收移到橙光和红光，溶液显蓝绿色。看到的颜色是被吸收颜色的补色。' },
    { title: '可见区以外', text: 'Δo 小于约 11 000 cm⁻¹ 时吸收在近红外，溶液几乎无色。d⁰ 和 d¹⁰ 的离子没有 d–d 跃迁，也常是无色的。' },
    { title: '浓度与带宽', text: '增大最大吸光度，颜色变深；增大带宽，更多波长被吸收，颜色变暗、变灰。色调主要由谱带位置决定。' },
    { title: '同一金属，不同配体', text: '依次选 Ni(II) 与 H₂O、NH₃、en 的配合物：场强增大，三条谱带一起移向短波，颜色从绿变为蓝，再变为紫。' },
    { title: '两个吸收带之间的窗口', text: '再看 [Ni(H₂O)₆]²⁺：它的绿色不是某一种光的补色，而是红端和紫端都被吸收后剩下的部分。算出的颜色偏蓝绿，因为读图得到的强度和带宽不够准。' },
  ],
  crossLinks: ['inorganic/electronic-spectra/selection-rules', 'inorganic/electronic-spectra/tanabe-sugano', 'inorganic/electronic-spectra/charge-transfer-spectra', 'inorganic/ligand-field/jahn-teller'],
  prerequisites: ['inorganic/ligand-field/crystal-field'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.1 Absorption of Light（表 11.1）、11.3.3（图 11.8）、11.3.5；第 10 章 10.3.1、10.7',
    'T. L. Brown, H. E. LeMay, B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 23 章，23.5 Color and Magnetism in Coordination Chemistry、23.6 Crystal-Field Theory（[Ti(H₂O)₆]³⁺ 在 495 nm 吸收）',
    'C. Wyman, P.-P. Sloan, P. Shirley, Simple Analytic Approximations to the CIE XYZ Color Matching Functions, J. Comput. Graph. Tech. 2013, 2(2), 1–11（匹配函数）',
  ],
};

export default item;
