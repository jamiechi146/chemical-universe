// Data types for reaction mechanisms. Every file in src/data/organic/<module>/<id>.ts
// default-exports a `Reaction`. The engine interpolates between keyframes; data never
// needs engine changes to add a reaction.

export type Vec3 = [number, number, number];

export interface AtomDef {
  id: string;
  /** element symbol; 'e' = place of a solvated electron (a cavity in the solvent), drawn as a translucent sphere while occupied */
  el: string;
  /** Optional label override for the 3D atom label (e.g. "Hg*", "¹⁴C"). Empty string hides it. */
  lab?: string;
}

export interface BondDef {
  a: string;
  b: string;
  /** Bond order in the first keyframe (0 = not yet formed). */
  o: number;
  /** Atom id or "@center" towards which the 2nd/3rd line of a multiple bond is drawn (rings). */
  ref?: string;
  /**
   * Dative (donor -> metal) bond: id of the donor atom. For formal-charge bookkeeping the
   * donor keeps the pair as a lone pair; the bond still renders as a stick.
   */
  dative?: string;
}

/** Ways to define a lone-pair (or single-electron) direction from the current geometry. */
export type LpMode =
  | { toward: string }
  | { away: string; ang?: number; az?: number; ref?: string; hint?: Vec3 }
  | { tet: [string, string]; k: 0 | 1 }
  | { opp: string[] }
  | { perp: [string, string] }
  | { dir: Vec3 };

export type LpDef = LpMode & {
  id: string;
  atom: string;
  /** 2 = lone pair (default), 1 = unpaired electron (radical). */
  e?: 1 | 2;
  /** Visibility in the first keyframe (default 1). */
  on?: number;
};

export interface Lobe {
  at?: string;
  dir?: Vec3;
  toward?: string;
  away?: string;
  /** direction parallel to the vector from par[0] to par[1] */
  par?: [string, string];
  /** normal of plane (at, perp[0], perp[1]) */
  perp?: [string, string];
  /** ellipsoid spanning a bond (sigma bond orbital) */
  between?: [string, string];
  len?: number;
  w: number;
  /** phase: +1 / -1 (two colours, site-wide) */
  ph: 1 | -1;
  /** 'ring': torus around the direction (the collar of d(z²)); len = radius, w = thickness; 's': sphere of diameter w around the atom (s orbital) */
  shape?: 'ring' | 's';
}

export interface NodePlane {
  between?: [string, string];
  f?: number;
  at?: string;
  normal?: Vec3;
  r?: number;
}

export interface OrbitalDef {
  id: string;
  lobes: Lobe[];
  nodes?: NodePlane[];
}

export interface ArrowFrom {
  lp?: string;
  bond?: [string, string];
  t?: number;
  off?: Vec3;
}
export interface ArrowTo {
  atom?: string;
  bond?: [string, string];
  t?: number;
  off?: Vec3;
}

export interface ArrowDef {
  id: string;
  /** must start from a lone pair (lp) or a bond */
  from: ArrowFrom;
  /** must end at an atom or a bond */
  to: ArrowTo;
  side?: Vec3;
  bend?: number;
  /** single-electron (fish-hook) arrow */
  half?: boolean;
}

export interface NoteDef {
  id: string;
  at: string;
  off?: Vec3;
  text: string;
}

/** Atoms allowed to break the octet rule in a stable frame; must be stated explicitly. */
export type OctetException = 'carbocation' | 'radical' | 'carbene' | 'electron-deficient' | 'metal';

/**
 * State of a metal centre in a keyframe (ionic counting). `npm run validate` recomputes oxidation state, d count
 * and valence electrons from the drawn bonds and the charge of the metal, and compares.
 */
export interface MetalState {
  /** oxidation state */
  ox: number;
  /** number of d electrons */
  d: number;
  /** valence electrons */
  ve: number;
  /** unpaired electrons */
  unpaired: number;
  /** shown for d4–d7 where both occur */
  spin?: 'high' | 'low';
  /** why the count is not 18 (required then) */
  why?: string;
  /** excited frames only: electrons in the five d levels of the diagram (`fields`), lowest first, e.g. [2, 2, 1, 1, 0]; without it the diagram shows no electrons in that frame */
  occ?: number[];
}

/**
 * Bonding that two-centre bookkeeping cannot describe; atoms = [end, centre, end].
 * '3c2e' (B–H–B): both bonds have order 0.5 while the bridge exists; the three atoms share one pair.
 * '3c4e' (F–Xe–F, axial bonds of a trigonal bipyramid): both bonds are drawn with order 1; the three atoms share two pairs.
 */
export interface SpecialBond {
  kind: '3c2e' | '3c4e';
  atoms: [string, string, string];
}

/**
 * Bonding between a metal and something that is not one donor atom; drawn by the engine, counted by the validator.
 * The ligand keeps its own bonds, lone pairs and charges as in the free ligand, so octets need no exception.
 */
export interface LinkDef {
  id: string;
  /** 'eta': a π system bound face-on; 'mm': metal–metal bond; 'sigma': an intact H–X bond bound side-on */
  kind: 'eta' | 'mm' | 'sigma';
  metal: string;
  /** eta: the bound atoms (C=C, allyl, ring); mm: [other metal]; sigma: [H, X] of an intact H–X bond (H2, C–H agostic, Si–H, B–H) */
  atoms: string[];
  /** electron pairs given to the metal (C=C 1, allyl⁻ 2, Cp⁻ 3, benzene 3, H–X 1); for mm: the bond order, one electron per order to each metal */
  pairs: number;
  /** presence in the first keyframe, 0–1 (default 1) */
  on?: number;
}

/** ligands that split the d orbitals of one metal centre; levels are computed from the positions (angular overlap) */
export interface FieldDef {
  metal: string;
  /** atoms that define the local z axis and (optionally) the x axis used to name the orbitals */
  z: string;
  x?: string;
  /** donor atoms with e_σ, e_π (relative values) at the reference distance r0 */
  ligands: { a: string; s: number; p?: number; r0: number }[];
}

export interface Keyframe {
  title: string;
  text: string;
  /** one sentence explaining why the shown orbital overlap is favourable */
  orb?: string;
  /** transition-state frame (excluded from stable-structure checks) */
  ts?: boolean;
  pos?: Record<string, Vec3>;
  bonds?: Record<string, number>;
  lp?: Record<string, number>;
  lpSpec?: Record<string, LpMode>;
  /** presence of the links (link id → 0…1); sticky like `bonds`, 0 or 1 in stable frames */
  link?: Record<string, number>;
  q?: Record<string, string>;
  arrows?: string[];
  orbs?: string[];
  notes?: NoteDef[];
  /** position on the energy-profile x axis (0..1), monotonic over keyframes */
  ep: number;
  dur?: number;
  exceptions?: Record<string, OctetException>;
  /** atoms carrying an unpaired electron in this frame (must match single-electron lone pairs) */
  radicals?: string[];
  /** metal centres (metal atom id → state); required in every stable frame when the reaction defines `fields` */
  metals?: Record<string, MetalState>;
  /** photoexcitation badge for this frame, e.g. "hν：HOMO → LUMO" */
  photo?: string;
  /**
   * this stable frame is an electronically excited state; its `ep` is the x of an 'X' point of the profile.
   * `mult` = spin multiplicity; `text` says what the state is, e.g. '³MLCT：Ru(III)–bpy•⁻'.
   * `metals.unpaired` counts the singly occupied orbitals of the metal in this state (2 for an open-shell singlet t₂g⁵e_g¹).
   * `atoms` = the excited centre (metals and radicals) where the frame also holds other open-shell centres: `mult` then counts
   * only these atoms, and metals outside the list are treated as in their ground state.
   */
  excited?: { term: string; mult: 1 | 2 | 3 | 4 | 5 | 6; text?: string; atoms?: string[] };
}

export interface ProfilePoint {
  id: string;
  x: number;
  E: number;
  /** 'X' = electronically excited state: a stable point of its own, without ‡ */
  type: 'R' | 'TS' | 'I' | 'P' | 'X';
  label: string;
  /**
   * how this point is reached from the previous one without a thermal barrier: absorption of light ('hv'), intersystem crossing
   * ('isc') or internal conversion ('ic'). Set on the point that is reached; no TS lies between the two points then.
   */
  via?: 'hv' | 'isc' | 'ic';
  /** term label of the state, e.g. '⁴A₂', '³MLCT', '¹A₁' */
  term?: string;
}

export interface FactorOption {
  label: string;
  dE?: Record<string, number>;
  text?: string;
  /** reaction to jump to when the mechanism changes: its id, or "<subject>/<id>" for another subject */
  jump?: string;
  /** key into Reaction.variants (switches the animation branch) */
  variant?: string;
}

export interface Factor {
  id: string;
  label: string;
  def?: number;
  options: FactorOption[];
}

export interface CycleNode {
  id: string;
  label: string;
  /** e.g. "Pd(0)" */
  ox: string;
  /** valence electron count (omit where it is not meaningful, e.g. a metal surface) */
  e?: number;
  /** energy-profile x position at which the cycle sits in this node */
  ep: number;
}

export interface CycleDef {
  title: string;
  nodes: CycleNode[];
  /** label of the step leaving each node, same order as nodes */
  steps: string[];
}

export interface View {
  target: Vec3;
  dir: Vec3;
  dist: number;
}

export interface FactorResult {
  dE: Record<string, number>;
  lines: { f: string; t: string }[];
  jumps: string[];
}

/** Fields a variant (branch path) may override. */
export interface ReactionBody {
  equation: string;
  netCharge: number;
  view: View;
  atoms: AtomDef[];
  bonds: BondDef[];
  centers?: Record<string, string[]>;
  lps: LpDef[];
  orbitals: OrbitalDef[];
  arrows: ArrowDef[];
  keyframes: Keyframe[];
  profile: { points: ProfilePoint[] };
  caveats: string[];
  cycle?: CycleDef;
  /** metal centres whose d levels are drawn beside the energy profile */
  fields?: FieldDef[];
  /** three-centre bonds, drawn in their own colour and checked by their own electron count */
  special?: SpecialBond[];
  /** η-bound π systems, metal–metal bonds and σ complexes (H2, agostic C–H) */
  links?: LinkDef[];
  /** atoms that take no part (spectator ligands): drawn thin and pale, can be hidden */
  spectators?: string[];
  /** main-group atoms counted ionically like the metals: a dative bond leaves both electrons on its donor (Al³⁺ aqua ions) */
  ionic?: string[];
  /** what the drawing leaves out or replaces; shown as a "simplified" badge */
  simplified?: string;
  /** atoms at which a larger group was cut off, with what was there */
  truncated?: Record<string, string>;
}

export interface Reaction extends ReactionBody {
  id: string;
  module: string;
  factors: Factor[];
  evalFactors?: (sel: Record<string, number>) => FactorResult;
  /** factor whose options carry `variant` keys */
  variantFactor?: string;
  variants?: Record<string, Keyframe[] | Partial<ReactionBody>>;
}
