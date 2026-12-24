// Knowledge items (knowledge pages). Each item names one visualization type; the type is a reusable,
// lazily loaded renderer (src/knowledge/viz/<type>.ts) that defines its own parameters. Item data files
// live at src/data/<subject>/<module>/<item>.ts like reactions and default-export a Knowledge object.

export type VizType = 'atomic-orbital' | 'huckel' | 'molecule-3d' | 'hybrid-orbital' | 'mo-diagram' | 'pka-ladder' | 'conformer-energy' | 'energy-surface' | 'lfer-plot' | 'nmr-spectrum' | 'ir-spectrum' | 'ms-fragmentation' | 'electron-count' | 'electron-filling' | 'property-plot' | 'symmetry-3d' | 'crystal-cell' | 'correlation-diagram' | 'd-splitting' | 'uv-vis-spectrum' | 'redox-diagram' | 'magnetism' | 'microstate-table' | 'speciation' | 'energy-cycle' | 'cluster-count' | 'photoelectron-spectrum' | 'character-table' | 'band-structure' | 'lattice-sum';

export interface Knowledge {
  kind: 'knowledge';
  id: string;
  title: string;
  /** the visualization type this item uses */
  viz: VizType;
  /** starting values of the type's parameters (ids defined by the visualization type) */
  defaults?: ParamValues;
  /** type-specific data for the visualization (checked by the type's own check function) */
  data?: unknown;
  /** key formulas (TeX) with their conditions of validity / conventions */
  formulas: { tex: string; note: string }[];
  /** conventions the formulas depend on (sign conventions, units, real or complex functions, ...) */
  conventions: string[];
  /** stages or observations, one or two sentences each */
  steps: { title: string; text: string }[];
  /** related items: "<subject>/<module>/<item>" */
  crossLinks: string[];
  /** items to understand first (learning paths) */
  prerequisites: string[];
  /** textbooks (title, edition, chapter) or reviews; empty = "source to be added" */
  sources: string[];
  /** the picture shows values taken from the cited sources rather than results of a formula */
  sourced?: boolean;
  /** the picture is a qualitative sketch rather than a computed result */
  qualitative?: boolean;
}

/** one control of a visualization type */
export interface ParamSpec {
  id: string;
  label: string;
  /** int / range: slider; toggle: checkbox; select: one of `options`; action: a button handled by VizInstance.action */
  type: 'int' | 'range' | 'toggle' | 'select' | 'action';
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  /** action buttons that do not apply in the current state */
  disabled?: boolean;
}

export type ParamValues = Record<string, number | boolean | string>;

/** a mounted visualization */
export interface VizInstance {
  /** controls, given the current values (bounds may depend on other parameters, e.g. l < n) */
  params(values: ParamValues): ParamSpec[];
  /** clamp a set of values to the allowed region */
  constrain(values: ParamValues): ParamValues;
  /** redraw for new values; resolves when the picture is up to date */
  set(values: ParamValues): Promise<void>;
  /** conclusion text for the current values (interface language) */
  conclusion(): string;
  /** canvas for PNG export */
  canvas(): HTMLCanvasElement;
  /** perform an action button; returns the new parameter values */
  action?(id: string, values: ParamValues): ParamValues;
  /** interaction hint for the overlay ('' hides it; default: rotate / zoom / reset for 3D views) */
  hint?(): string;
  /** legend HTML for the overlay (default: orbital phases, nodes, axes) */
  legend?(): string;
  /** numbers for tests */
  debug(): Record<string, unknown>;
  destroy(): void;
}

export interface VizModule {
  mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance;
}

export const VIZ: Record<VizType, () => Promise<VizModule>> = {
  'atomic-orbital': () => import('./viz/atomic-orbital.ts'),
  huckel: () => import('./viz/huckel.ts'),
  'molecule-3d': () => import('./viz/molecule-3d.ts'),
  'hybrid-orbital': () => import('./viz/hybrid-orbital.ts'),
  'mo-diagram': () => import('./viz/mo-diagram.ts'),
  'pka-ladder': () => import('./viz/pka-ladder.ts'),
  'conformer-energy': () => import('./viz/conformer-energy.ts'),
  'energy-surface': () => import('./viz/energy-surface.ts'),
  'lfer-plot': () => import('./viz/lfer-plot.ts'),
  'nmr-spectrum': () => import('./viz/nmr-spectrum.ts'),
  'ir-spectrum': () => import('./viz/ir-spectrum.ts'),
  'ms-fragmentation': () => import('./viz/ms-fragmentation.ts'),
  'electron-count': () => import('./viz/electron-count.ts'),
  'electron-filling': () => import('./viz/electron-filling.ts'),
  'property-plot': () => import('./viz/property-plot.ts'),
  'symmetry-3d': () => import('./viz/symmetry-3d.ts'),
  'crystal-cell': () => import('./viz/crystal-cell.ts'),
  'correlation-diagram': () => import('./viz/correlation-diagram.ts'),
  'd-splitting': () => import('./viz/d-splitting.ts'),
  'uv-vis-spectrum': () => import('./viz/uv-vis-spectrum.ts'),
  'redox-diagram': () => import('./viz/redox-diagram.ts'),
  'magnetism': () => import('./viz/magnetism.ts'),
  'microstate-table': () => import('./viz/microstate-table.ts'),
  'speciation': () => import('./viz/speciation.ts'),
  'energy-cycle': () => import('./viz/energy-cycle.ts'),
  'cluster-count': () => import('./viz/cluster-count.ts'),
  'photoelectron-spectrum': () => import('./viz/photoelectron-spectrum.ts'),
  'character-table': () => import('./viz/character-table.ts'),
  'band-structure': () => import('./viz/band-structure.ts'),
  'lattice-sum': () => import('./viz/lattice-sum.ts'),
};
