// Sources of the inorganic reactions. A reference is "checked" only after the section was read in the book itself.
import type { BookRef, PaperRef, ReactionSources } from '../sources/types.ts';

const M = (chapter: number, section: string): BookRef => ({ book: 'miessler-5e', chapter, section, status: 'checked' });
const B = (chapter: number, section: string): BookRef => ({ book: 'brown-12e', chapter, section, status: 'checked' });
const L = (chapter: number, section: string): BookRef => ({ book: 'lehninger-8e', chapter, section, status: 'checked' });
const C = (chapter: number, section: string): BookRef => ({ book: 'clayden-2e', chapter, section, status: 'checked' });
const A = (chapter: number, section: string): BookRef => ({ book: 'albright-2e', chapter, section, status: 'checked' });
const K = (chapter: number, section: string): BookRef => ({ book: 'crabtree-7e', chapter, section, status: 'checked' });
const V = (chapter: number, section: string): BookRef => ({ book: 'levine-6e', chapter, section, status: 'checked' });
/** papers: the DOI record (authors, journal, volume, pages) was read; the full text was not */
const paper = (doi: string, authors: string, journal: string, year: number, volume: string, pages: string): PaperRef => ({ doi, authors, journal, year, volume, pages, status: 'checked' });

export const SOURCES: ReactionSources = {
  // acid–base and adduct formation
  'acid-base/proton-transfer': [B(16, '16.2 Brønsted–Lowry Acids and Bases'), M(6, '6.3 Brønsted–Lowry Concept')],
  'acid-base/grotthuss': [L(2, 'Pure Water Is Slightly Ionized (proton hopping)')],
  'acid-base/lewis-adduct': [M(6, '6.4 Lewis Acid–Base Concept and Frontier Orbitals')],
  'acid-base/aqua-hydrolysis': [M(6, '6.3.9 Brønsted–Lowry Acidity of Aqueous Cations')],
  'acid-base/aluminium-amphoterism': [B(17, '17.5 Factors That Affect Solubility (Amphoterism)')],
  'acid-base/co2-hydration': [B(22, '22.9 Carbon'), L(5, 'Hemoglobin Also Transports H⁺ and CO₂')],
  'acid-base/superacid': [M(6, '6.3.2 Brønsted–Lowry Superacids')],
  'acid-base/flp-hydrogen': [M(6, '6.4.8 Frustrated Lewis Pairs')],
  // substitution and hydrolysis at main-group centres
  'main-group-substitution/boron-hydrolysis': [B(6, 'Sample Integrative Exercise: Putting Concepts Together (BCl₃ + H₂O)'), M(8, '8.5.2 Other Chemistry of the Group 13 Elements')],
  'main-group-substitution/diborane-cleavage': [
    M(8, '8.5.1 The Elements (Bonding in Diborane)'),
    paper('10.1021/ja203648w', 'X. Chen, X. Bao, J.-C. Zhao, S. G. Shore', 'J. Am. Chem. Soc.', 2011, '133', '14172–14175'),
  ],
  'main-group-substitution/silicon-hydrolysis': [
    C(27, 'Silicon and carbon compared'),
    paper('10.1021/jp034618h', 'S. K. Ignatov, P. G. Sennikov, A. G. Razuvaev, L. A. Chuprov, O. Schrems, B. S. Ault', 'J. Phys. Chem. A', 2003, '107', '8705–8713'),
  ],
  'main-group-substitution/pcl3-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/ncl3-hydrolysis': [paper('10.1021/ic00268a005', 'K. Kumar, R. W. Shinness, D. W. Margerum', 'Inorg. Chem.', 1987, '26', '3430–3434')],
  'main-group-substitution/pcl5-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/so3-hydration': [M(8, '8.8.1 The Elements'), paper('10.1073/pnas.97.16.8874', 'T. Loerting, K. R. Liedl', 'Proc. Natl. Acad. Sci. U.S.A.', 2000, '97', '8874–8878')],
  'main-group-substitution/sulfur-sulfite': [B(22, '22.6 The Other Group 6A Elements: S, Se, Te, and Po')],
  'main-group-substitution/xenon-fluoride-cation': [M(8, '8.10.2 Chemistry of Group 18 Elements')],
  // redox reactions of the main-group elements
  'main-group-redox/sodium-water': [M(8, '8.3.2 Chemical Properties'), paper('10.1038/nchem.2161', 'P. E. Mason, F. Uhlig, V. Vaněk, T. Buttersack, S. Bauerecker, P. Jungwirth', 'Nat. Chem.', 2015, '7', '250–254')],
  'main-group-redox/solvated-electron': [M(8, '8.3.2 Chemical Properties')],
  'main-group-redox/halogen-displacement': [B(4, 'Exercises: Oxidation–Reduction Reactions (Cl₂ + NaBr)')],
  'main-group-redox/triiodide': [M(6, '6.4.2 Spectroscopic Support for Frontier Orbital Interactions')],
  'main-group-redox/chlorine-hydrolysis': [B(7, '7.8 Trends for Selected Nonmetals'), M(8, '8.9.1 The Elements'), paper('10.1021/ic00084a014', 'T. X. Wang, D. W. Margerum', 'Inorg. Chem.', 1994, '33', '1050–1055')],
  'main-group-redox/hypochlorite-iodide': [paper('10.1021/ic00244a012', 'K. Kumar, R. A. Day, D. W. Margerum', 'Inorg. Chem.', 1986, '25', '4344–4350')],
  'main-group-redox/chloramine': [
    B(22, '22.7 Nitrogen'), paper('10.1021/es0347484', 'Z. Qiang, C. D. Adams', 'Environ. Sci. Technol.', 2004, '38', '1435–1444'),
    paper('10.1021/jp9088657', 'M. S. Rayson, M. Altarawneh, J. C. Mackie, E. M. Kennedy, B. Z. Dlugogorski', 'J. Phys. Chem. A', 2010, '114', '2597–2606'),
  ],
  'main-group-redox/peroxide-iodide': [B(14, '14.7 Catalysis'), paper('10.1039/dt9850002525', 'D. F. Evans, M. W. Upton', 'J. Chem. Soc., Dalton Trans.', 1985, '', '2525–2529')],
  'main-group-redox/iodine-thiosulfate': [M(8, '8.8 Group 16'), paper('10.1021/ic00052a023', 'W. M. Scheper, D. W. Margerum', 'Inorg. Chem.', 1992, '31', '5466–5473')],
  'main-group-redox/nitrite-ammonia': [
    C(22, 'The SN1 mechanism for nucleophilic aromatic substitution: diazonium compounds'), B(10, '10.6 Gas Mixtures and Partial Pressures'),
    paper('10.1007/bf00972995', 'C. C. Harrison, M. A. Malati, N. B. Smetham', 'J. Solution Chem.', 1996, '25', '505–514'),
  ],
  'main-group-redox/no-oxidation': [B(22, '22.7 Nitrogen'), B(14, '14.6 Reaction Mechanisms'), M(8, '8.7.2 Compounds'), paper('10.1063/1.1749747', 'O. K. Rice', 'J. Chem. Phys.', 1936, '4', '53–59')],
  'main-group-redox/no2-dimer': [
    M(8, '8.7.2 Compounds'), B(15, '15.1 The Concept of Equilibrium'), paper('10.1063/1.1677901', 'B. W. McClelland, G. Gundersen, K. Hedberg', 'J. Chem. Phys.', 1972, '56', '4541–4545'),
    paper('10.1021/j100326a027', 'P. Borrell, C. J. Cobos, K. Luther', 'J. Phys. Chem.', 1988, '92', '4377–4384'),
  ],
  'main-group-redox/no2-water': [
    M(8, '8.7.2 Compounds'), B(22, '22.7 Nitrogen'), paper('10.1039/b208564j', 'B. J. Finlayson-Pitts, L. M. Wingen, A. L. Sumner, D. Syomin, K. A. Ramazan', 'Phys. Chem. Chem. Phys.', 2003, '5', '223–242'),
    paper('10.1021/ja00110a020', 'M. L. McKee', 'J. Am. Chem. Soc.', 1995, '117', '1629–1637'),
  ],
  'main-group-redox/ozone-no': [M(8, '8.8.1 The Elements'), paper('10.1039/tf9676300915', 'P. N. Clough, B. A. Thrush', 'Trans. Faraday Soc.', 1967, '63', '915')],
  'main-group-redox/hydrogen-chlorine': [V(16, '16.13 Chain Reactions and Free-Radical Polymerizations'), V(20, '20.15 Photochemistry'), paper('10.1016/s0009-2614(99)00998-7', 'U. Manthe, W. Bian, H.-J. Werner', 'Chem. Phys. Lett.', 1999, '313', '647–654')],
  'main-group-redox/ozone-chlorine': [
    M(8, '8.8.1 The Elements'), B(18, '18.2 Human Activities and Earth’s Atmosphere'), V(16, '16.16 Catalysis'),
    paper('10.1038/249810a0', 'M. J. Molina, F. S. Rowland', 'Nature', 1974, '249', '810–812'), paper('10.1016/0009-2614(76)80203-5', 'M. S. Zahniser, F. Kaufman, J. G. Anderson', 'Chem. Phys. Lett.', 1976, '37', '226–231'),
  ],
  // condensation
  'condensation/iron-olation': [M(6, '6.3.9 Brønsted–Lowry Acidity of Aqueous Cations')],
  'condensation/chromate-dichromate': [paper('10.1021/ic50012a033', 'J. H. Swinehart, G. W. Castellan', 'Inorg. Chem.', 1964, '3', '278–280')],
  'condensation/silicate-condensation': [
    paper('10.1021/jp063670l', 'T. T. Trinh, A. P. J. Jansen, R. A. van Santen', 'J. Phys. Chem. B', 2006, '110', '23099–23106'), paper('10.1021/cr00099a003', 'L. L. Hench, J. K. West', 'Chem. Rev.', 1990, '90', '33–72'),
  ],
  'condensation/phosphate-condensation': [
    B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi'), L(13, 'Group Transfer Reactions'), paper('10.1021/ja065470t', 'M. Klähn, E. Rosta, A. Warshel', 'J. Am. Chem. Soc.', 2006, '128', '15310–15323'),
  ],
  // substitution in square-planar complexes
  'square-planar-substitution/associative-substitution': [
    M(12, '12.6.1 Kinetics and Stereochemistry of Square-Planar Substitutions'), M(12, '12.6.2 Evidence for Associative Reactions'),
    paper('10.1021/ja01080a019', 'U. Belluco, L. Cattalini, F. Basolo, R. G. Pearson, A. Turco', 'J. Am. Chem. Soc.', 1965, '87', '241–246'),
  ],
  'square-planar-substitution/cisplatin-synthesis': [M(12, '12.7 The trans Effect'), M(12, '12.7.1 Explanations of the trans Effect'), paper('10.1021/cr60156a001', 'J. V. Quagliano, L. Schubert', 'Chem. Rev.', 1952, '50', '201–260')],
  'square-planar-substitution/transplatin-synthesis': [M(12, '12.7 The trans Effect')],
  'square-planar-substitution/cisplatin-aquation': [
    M(12, '12.6.1 Kinetics and Stereochemistry of Square-Planar Substitutions'), paper('10.1021/ja0023938', 'Y. Zhang, Z. Guo, X.-Z. You', 'J. Am. Chem. Soc.', 2001, '123', '9378–9387'),
  ],
  'square-planar-substitution/platinum-cis-trans': [A(16, '16.4 The Square Planar–Tetrahedral ML₄ Interconversion'), M(12, '12.7 The trans Effect')],
  'square-planar-substitution/dissociative-platinum': [paper('10.1021/ic00270a027', 'D. Minniti, G. Alibrandi, M. L. Tobe, R. Romeo', 'Inorg. Chem.', 1987, '26', '3956–3958')],
  // electron transfer
  'electron-transfer/inner-sphere': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions')],
  'electron-transfer/two-electron-platinum': [
    paper('10.1039/df9602900080', 'F. Basolo, M. L. Morris, R. G. Pearson', 'Discuss. Faraday Soc.', 1960, '29', '80'), paper('10.1016/s0010-8545(00)80022-3', 'W. R. Mason', 'Coord. Chem. Rev.', 1972, '7', '241–255'),
  ],
  'electron-transfer/iron-iodide': [B(20, '20.4 Cell Potentials Under Standard Conditions'), paper('10.1039/jr9520000119', 'A. J. Fudge, K. W. Sykes', 'J. Chem. Soc.', 1952, '', '119')],
  'electron-transfer/permanganate-iron': [B(4, '4.6 Solution Stoichiometry and Chemical Analysis'), paper('10.1021/j150648a032', 'J. R. Sutter, K. B. Park', 'J. Phys. Chem.', 1984, '88', '770–772')],
  'electron-transfer/permanganate-oxalate': [
    paper('10.1016/s0003-2670(01)85314-9', 'M. A. Koupparis, M. I. Karayannis', 'Anal. Chim. Acta', 1982, '138', '303–310'), paper('10.1246/bcsj.30.748', 'S. Sakuraba, S. Ikeya', 'Bull. Chem. Soc. Jpn.', 1957, '30', '748–752'),
  ],
  'electron-transfer/fenton': [paper('10.1098/rspa.1934.0221', 'F. Haber, J. Weiss', 'Proc. R. Soc. London, Ser. A', 1934, '147', '332–351')],
  'electron-transfer/pcet': [paper('10.1021/ja00400a083', 'R. A. Binstead, B. A. Moyer, G. J. Samuels, T. J. Meyer', 'J. Am. Chem. Soc.', 1981, '103', '2897–2899')],
  'condensation/vanadate-oligomers': [paper('10.1021/ja00164a009', 'D. C. Crans, C. D. Rithner, L. A. Theisen', 'J. Am. Chem. Soc.', 1990, '112', '2901–2908')],
  'condensation/keggin-assembly': [
    paper('10.1039/d4sc03282a', 'J. Buils, D. Garay-Ruiz, M. Segado-Centellas, E. Petrus, C. Bo', 'Chem. Sci.', 2024, '15', '14218–14227'), paper('10.1038/131908b0', 'J. F. Keggin', 'Nature', 1933, '131', '908–909'),
  ],
  'condensation/carborane-synthesis': [
    M(15, '15.4.2 Heteroboranes'),
    paper('10.1021/ic50010a002', 'T. L. Heying, J. W. Ager, S. L. Clark, D. J. Mangold, H. L. Goldstein, M. Hillman, R. J. Polak, J. W. Szymanski', 'Inorg. Chem.', 1963, '2', '1089–1092'),
    paper('10.1021/ic50148a008', 'W. E. Hill, F. A. Johnson, R. W. Novak', 'Inorg. Chem.', 1975, '14', '1244–1249'),
  ],
  // reactions of coordinated ligands
  'coordinated-ligands/nitrile-hydration': [M(12, '12.9 Reactions of Coordinated Ligands'), paper('10.1021/ja00798a032', 'D. A. Buckingham, F. R. Keene, A. M. Sargeson', 'J. Am. Chem. Soc.', 1973, '95', '5649–5652')],
  'coordinated-ligands/metal-ester-hydrolysis': [
    M(12, '12.9.1 Hydrolysis of Esters, Amides, and Peptides'), paper('10.1021/ja01024a017', 'D. A. Buckingham, D. M. Foster, A. M. Sargeson', 'J. Am. Chem. Soc.', 1968, '90', '6032–6040'),
  ],
  'coordinated-ligands/acac-bromination': [M(12, '12.9.3 Electrophilic Substitution'), paper('10.1021/ic50007a037', 'J. P. Collman, R. P. Blair, R. L. Marshall, L. Slade', 'Inorg. Chem.', 1963, '2', '576–580')],
  // substitution in octahedral complexes
  'octahedral-substitution/water-exchange': [M(12, '12.2.1 Inert and Labile Compounds'), M(12, '12.2.2 Mechanisms of Substitution'), paper('10.1021/ic50214a025', 'Y. Ducommun, K. E. Newman, A. E. Merbach', 'Inorg. Chem.', 1980, '19', '3696–3703')],
  'octahedral-substitution/eigen-wilkins': [M(12, '12.3.4 Preassociation Complexes'), paper('10.1021/ba-1965-0049.ch003', 'M. Eigen, R. G. Wilkins', 'Adv. Chem.', 1965, '49', '55–80')],
  'octahedral-substitution/copper-ammine': [M(10, '10.1.1 Thermodynamic Data'), M(12, '12.2.1 Inert and Labile Compounds'), M(10, '10.5 The Jahn–Teller Effect')],
  'octahedral-substitution/iron-thiocyanate': [
    M(12, '12.2.1 Inert and Labile Compounds'), M(10, '10.1.1 Thermodynamic Data'), B(23, '23.2 Transition-Metal Complexes'), paper('10.1021/ja01545a015', 'J. F. Below, R. E. Connick, C. P. Coppel', 'J. Am. Chem. Soc.', 1958, '80', '2961–2967'),
  ],
  'octahedral-substitution/cobalt-chloride': [B(15, '15.7 Le Châtelier’s Principle'), paper('10.1333/s00897092213a', 'N. Koga, T. Kimizu, M. Sakamoto, Y. Furukawa', 'Chem. Educator', 2009, '14', '225–228')],
  'octahedral-substitution/silver-ammine': [B(17, '17.5 Factors That Affect Solubility (Formation of Complex Ions)')],
  'octahedral-substitution/aquation': [M(12, '12.4.1 Dissociation'), M(12, '12.4.2 Linear Free-Energy Relationships')],
  'octahedral-substitution/associative-chromium': [M(12, '12.4.3 Associative Mechanisms'), paper('10.1021/ja00740a035', 'T. W. Swaddle, D. R. Stranks', 'J. Am. Chem. Soc.', 1971, '93', '2783–2784')],
  'electron-transfer/outer-self-exchange': [
    M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/j150499a007', 'J. Silverman, R. W. Dodson', 'J. Phys. Chem.', 1952, '56', '846–852'),
    paper('10.1039/dc9827400113', 'B. S. Brunschwig, C. Creutz, D. H. Macartney, T.-K. Sham, N. Sutin', 'Faraday Discuss. Chem. Soc.', 1982, '74', '113'),
  ],
  'electron-transfer/outer-cross': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1002/anie.199311113', 'R. A. Marcus', 'Angew. Chem. Int. Ed. Engl.', 1993, '32', '1111–1121')],
  'electron-transfer/cobalt-ammine-exchange': [
    M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/ic00175a036', 'A. Hammershoi, D. Geselowitz, H. Taube', 'Inorg. Chem.', 1984, '23', '979–982'),
    paper('10.1016/s0020-1693(00)90140-3', 'D. A. Geselowitz', 'Inorg. Chim. Acta', 1988, '154', '225–228'),
  ],
  'electron-transfer/bridging-ligand': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions'), paper('10.1021/ja01007a012', 'F. R. Nordmeyer, H. Taube', 'J. Am. Chem. Soc.', 1968, '90', '1162–1173')],
  'octahedral-substitution/conjugate-base': [M(12, '12.4.4 The Conjugate Base Mechanism'), paper('10.1039/c19680000156', 'C. K. Poon, M. L. Tobe', 'Chem. Commun. (London)', 1968, '', '156')],
  'octahedral-substitution/octahedral-stereochemistry': [M(12, '12.5 Stereochemistry of Reactions'), M(12, '12.5.1 Substitution in trans Complexes')],
  'octahedral-substitution/carbonato-acidolysis': [paper('10.1021/ja01025a020', 'T. P. Dasgupta, G. M. Harris', 'J. Am. Chem. Soc.', 1968, '90', '6360–6363')],
  'octahedral-substitution/chelation': [
    M(12, '12.4.5 The Kinetic Chelate Effect'), B(23, 'A Closer Look: Entropy and the Chelate Effect'), paper('10.1021/ic50136a006', 'R. W. Taylor, H. K. Stepien, D. B. Rorabacher', 'Inorg. Chem.', 1974, '13', '1282–1289'),
  ],
  // isomerization and fluxional molecules
  'isomerization/ammonia-inversion': [A(9, '9.3 Shapes of AH₃ Systems'), paper('10.1063/1.1730820', 'R. S. Berry', 'J. Chem. Phys.', 1960, '32', '933–938')],
  'isomerization/berry': [A(14, '14.3 Geometries of Hypervalent Molecules'), K(10, '10.5 Dynamic NMR'), paper('10.1063/1.1730820', 'R. S. Berry', 'J. Chem. Phys.', 1960, '32', '933–938')],
  'isomerization/linkage-isomerization': [
    M(9, '9.3.7 Constitutional Isomers'), B(23, '23.4 Nomenclature and Isomerism in Coordination Chemistry'), paper('10.1021/ja01600a020', 'R. K. Murmann, H. Taube', 'J. Am. Chem. Soc.', 1956, '78', '4886–4890'),
    paper('10.1039/c39820000070', 'W. G. Jackson, G. A. Lawrance, P. A. Lay, A. M. Sargeson', 'J. Chem. Soc., Chem. Commun.', 1982, '', '70'),
  ],
  'isomerization/trigonal-twist': [
    M(12, '12.5.3 Isomerization of Chelate Rings'), paper('10.1021/ja00795a013', 'M. C. Palazzotto, D. J. Duffy, B. L. Edgar, L. Que, L. H. Pignolet', 'J. Am. Chem. Soc.', 1973, '95', '4537–4545'),
  ],
  'isomerization/dissociative-racemization': [
    M(12, '12.5.3 Isomerization of Chelate Rings'), paper('10.1021/ja01116a057', 'F. Basolo, J. C. Hayes, H. M. Neumann', 'J. Am. Chem. Soc.', 1953, '75', '5102–5106'),
    paper('10.1021/ja01643a065', 'F. Basolo, J. C. Hayes, H. M. Neumann', 'J. Am. Chem. Soc.', 1954, '76', '3807–3809'),
  ],
  'isomerization/planar-tetrahedral-isomerization': [M(9, '9.4.2 Coordination Number 4'), paper('10.1021/ja00710a011', 'L. H. Pignolet, W. D. Horrocks, R. H. Holm', 'J. Am. Chem. Soc.', 1970, '92', '1855–1863')],
  'isomerization/carbonyl-scrambling': [K(10, '10.5 Dynamic NMR'), paper('10.1021/ic50047a005', 'F. A. Cotton, G. Yagupsky', 'Inorg. Chem.', 1967, '6', '15–20')],
  'isomerization/ring-whizzing': [M(13, '13.8.2 NMR Spectra'), K(10, '10.5 Dynamic NMR')],
  'isomerization/alkene-rotation': [
    M(13, '13.5.1 Linear Pi Systems'), paper('10.1021/ja01056a022', 'R. Cramer', 'J. Am. Chem. Soc.', 1964, '86', '217–222'), paper('10.1021/ja01038a021', 'R. Cramer, J. B. Kline, J. D. Roberts', 'J. Am. Chem. Soc.', 1969, '91', '2519–2524'),
  ],
  'coordinated-ligands/nitroprusside-hydroxide': [M(13, '13.4.2 Ligands Similar to CO'), paper('10.1021/ic50038a017', 'J. H. Swinehart, P. A. Rock', 'Inorg. Chem.', 1966, '5', '573–576')],
  'coordinated-ligands/thiolate-alkylation': [paper('10.1021/ba-1963-0037.ch008', 'D. H. Busch, J. A. Burke, D. C. Jicha, M. C. Thompson, M. L. Morris', 'Adv. Chem.', 1963, '37', '125–142')],
  'coordinated-ligands/template-macrocycle': [
    M(12, '12.9.2 Template Reactions'), paper('10.1016/s0010-8545(00)80104-6', 'N. F. Curtis', 'Coord. Chem. Rev.', 1968, '3', '3–47'), paper('10.1039/jr9600004409', 'N. F. Curtis', 'J. Chem. Soc.', 1960, '', '4409'),
  ],
  // organometallic elementary steps
  'organometallic-steps/mond': [K(4, '4.1 Metal Carbonyls'), B(22, '22.9 Carbon'), paper('10.1016/0039-6028(83)90567-8', 'K. Lascelles, L. V. Renny', 'Surf. Sci.', 1983, '125', 'L67–L72')],
  'organometallic-steps/carbonyl-substitution': [
    M(14, '14.1.1 Ligand Dissociation and Substitution'), K(4, '4.4 Dissociative Substitution'), paper('10.1021/ja01027a006', 'J. P. Day, F. Basolo, R. G. Pearson', 'J. Am. Chem. Soc.', 1968, '90', '6927–6933'),
  ],
  'organometallic-steps/ferrocene-synthesis': [
    M(13, '13.5.2 Cyclic Pi Systems'), K(5, '5.4 Cyclopentadienyl Complexes'), paper('10.1038/1681039b0', 'T. J. Kealy, P. L. Pauson', 'Nature', 1951, '168', '1039–1040'),
    paper('10.1021/ja01128a527', 'G. Wilkinson, M. Rosenblum, M. C. Whiting, R. B. Woodward', 'J. Am. Chem. Soc.', 1952, '74', '2125–2126'),
  ],
  'organometallic-steps/vaska-hydrogen': [
    K(6, '6.2 Concerted Additions'), M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), A(19, '19.6 Reductive Elimination and Oxidative Addition'),
    paper('10.1021/ja00863a040', 'L. Vaska, J. W. DiLuzio', 'J. Am. Chem. Soc.', 1962, '84', '679–680'), paper('10.1021/ja00967a009', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1966, '88', '3511–3514'),
    paper('10.1021/j100124a019', 'F. Abu-Hasanayn, A. S. Goldman, K. Krogh-Jespersen', 'J. Phys. Chem.', 1993, '97', '5890–5896'),
  ],
  'organometallic-steps/vaska-methyl-iodide': [
    K(6, '6.3 SN2 Pathways'), M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), paper('10.1021/ja00967a009', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1966, '88', '3511–3514'),
  ],
  'organometallic-steps/carbonyl-insertion': [M(14, '14.2.2 Carbonyl Insertion (Alkyl Migration)'), K(7, '7.2 1,1-Insertion'), paper('10.1016/s0022-328x(00)81721-0', 'K. Noack, F. Calderazzo', 'J. Organomet. Chem.', 1967, '10', '101–104')],
  'organometallic-steps/alkene-insertion': [K(7, '7.3 1,2-Insertion'), M(14, '14.2.3 Examples of 1,2 Insertions'), paper('10.1021/ja00833a048', 'D. W. Hart, J. Schwartz', 'J. Am. Chem. Soc.', 1974, '96', '8115–8116')],
  'organometallic-steps/beta-hydride': [
    K(3, '3.1 Alkyls and Aryls'), K(7, '7.5 α-, β-, γ-, and δ-Elimination'), M(14, '14.2.4 Hydride Elimination'), paper('10.1021/ja00770a021', 'G. M. Whitesides, J. F. Gaasch, E. R. Stedronsky', 'J. Am. Chem. Soc.', 1972, '94', '5258–5270'),
  ],
  'organometallic-steps/hieber-base': [
    K(8, '8.2 Nucleophilic Addition to CO'), K(3, '3.3 Metal Hydrides'), paper('10.1002/zaac.19322040115', 'W. Hieber, F. Leutert', 'Z. Anorg. Allg. Chem.', 1932, '204', '145–164'),
    paper('10.1021/ja00366a020', 'R. G. Pearson, H. Mauermann', 'J. Am. Chem. Soc.', 1982, '104', '500–504'),
  ],
  'organometallic-steps/fischer-carbene-synthesis': [M(13, '13.6.2 Carbene Complexes'), K(11, '11.1 Carbenes'), paper('10.1002/anie.196405801', 'E. O. Fischer, A. Maasböl', 'Angew. Chem. Int. Ed. Engl.', 1964, '3', '580–581')],
  'organometallic-steps/ring-slip': [
    K(4, '4.5 Associative Substitution'), paper('10.1021/ja00332a026', 'M. E. Rerek, F. Basolo', 'J. Am. Chem. Soc.', 1984, '106', '5908–5912'),
    paper('10.1039/c39830001208', 'M. E. Rerek, L.-N. Ji, F. Basolo', 'J. Chem. Soc., Chem. Commun.', 1983, '', '1208–1209'),
  ],
  'organometallic-steps/seventeen-electron': [
    K(4, '4.6 Redox Effects and Interchange Substitution'), paper('10.1021/ja00378a055', 'Q. Shi, T. G. Richmond, W. C. Trogler, F. Basolo', 'J. Am. Chem. Soc.', 1982, '104', '4032–4034'),
    paper('10.1021/ja00313a016', 'Q. Z. Shi, T. G. Richmond, W. C. Trogler, F. Basolo', 'J. Am. Chem. Soc.', 1984, '106', '71–76'),
  ],
  'organometallic-steps/radical-oxidative-addition': [
    K(6, '6.4 Radical Mechanisms'), paper('10.1021/ja00951a018', 'J. Halpern, J. P. Maher', 'J. Am. Chem. Soc.', 1965, '87', '5361–5366'), paper('10.1021/ja01031a010', 'P. B. Chock, J. Halpern', 'J. Am. Chem. Soc.', 1969, '91', '582–588'),
  ],
  'organometallic-steps/reductive-elimination': [
    K(6, '6.6 Reductive Elimination'), A(19, '19.6 Reductive Elimination and Oxidative Addition'), M(14, '14.1.3 Reductive Elimination and Pd-Catalyzed Cross-Coupling'),
    paper('10.1021/ja00131a010', 'K. I. Goldberg, J. Yan, E. M. Breitung', 'J. Am. Chem. Soc.', 1995, '117', '6889–6896'),
  ],
  'organometallic-steps/schrock-carbene': [
    K(11, '11.2 Schrock Carbenes'), M(13, '13.6.2 Carbene Complexes'), paper('10.1021/ja00828a061', 'R. R. Schrock', 'J. Am. Chem. Soc.', 1974, '96', '6796–6797'),
    paper('10.1021/ja00479a019', 'R. R. Schrock, J. D. Fellmann', 'J. Am. Chem. Soc.', 1978, '100', '3359–3370'),
  ],
  'organometallic-steps/sigma-metathesis': [M(14, '14.1.4 Sigma Bond Metathesis'), K(6, '6.7 Sigma Bond Metathesis'), paper('10.1021/ja00359a023', 'P. L. Watson', 'J. Am. Chem. Soc.', 1983, '105', '6491–6493')],
  'organometallic-steps/dihydrogen-complex': [
    M(13, '13.4.3 Hydride and Dihydrogen Complexes'), K(3, '3.4 Sigma Complexes'), A(15, '15.3 π-Effects in an Octahedron'),
    paper('10.1021/ja00314a049', 'G. J. Kubas, R. R. Ryan, B. I. Swanson, P. J. Vergamini, H. J. Wasserman', 'J. Am. Chem. Soc.', 1984, '106', '451–452'),
  ],
  'organometallic-steps/ch-activation': [
    M(14, '14.1.2 Oxidative Addition and C–H Bond Activation'), K(12, '12.4 C–H Activation'), A(19, '19.6 Reductive Elimination and Oxidative Addition'),
    paper('10.1021/ja00365a091', 'A. H. Janowicz, R. G. Bergman', 'J. Am. Chem. Soc.', 1982, '104', '352–354'), paper('10.1021/ja00267a025', 'J. M. Buchanan, J. M. Stryker, R. G. Bergman', 'J. Am. Chem. Soc.', 1986, '108', '1537–1550'),
  ],
  'organometallic-steps/arene-nucleophile': [
    K(5, '5.5 Arenes and Other Alicyclic Ligands'), K(8, '8.3 Nucleophilic Addition to Polyenes and Polyenyls'), paper('10.1039/jr9590000551', 'B. Nicholls, M. C. Whiting', 'J. Chem. Soc.', 1959, '', '551'),
    paper('10.1021/ja00829a044', 'M. F. Semmelhack, H. T. Hall', 'J. Am. Chem. Soc.', 1974, '96', '7092–7094'),
  ],
  'organometallic-steps/oxidative-coupling': [K(6, '6.9 Oxidative Coupling'), paper('10.1021/ja00345a039', 'Y. Wakatsuki, O. Nomura, K. Kitaura, K. Morokuma, H. Yamazaki', 'J. Am. Chem. Soc.', 1983, '105', '1907–1912')],
};
