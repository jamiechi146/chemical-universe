// Knowledge items (knowledge pages). Each item names one visualization type; the type is a reusable,
// lazily loaded renderer (src/knowledge/viz/<type>.ts) that defines its own parameters. Item data files
// live at src/data/<subject>/<module>/<item>.ts like reactions and default-export a Knowledge object.

export type VizType = 'atomic-orbital';

export interface Knowledge {
  kind: 'knowledge';
  id: string;
  title: string;
  /** the visualization type this item uses */
  viz: VizType;
  /** starting values of the type's parameters (ids defined by the visualization type) */
  defaults?: Record<string, number | boolean>;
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
  /** the picture is a qualitative sketch rather than a computed result */
  qualitative?: boolean;
}

/** one control of a visualization type */
export interface ParamSpec {
  id: string;
  label: string;
  type: 'int' | 'range' | 'toggle';
  min?: number;
  max?: number;
  step?: number;
}

export type ParamValues = Record<string, number | boolean>;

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
  /** numbers for tests */
  debug(): Record<string, unknown>;
  destroy(): void;
}

export interface VizModule {
  mount(host: HTMLElement, side: HTMLElement): VizInstance;
}

export const VIZ: Record<VizType, () => Promise<VizModule>> = {
  'atomic-orbital': () => import('./viz/atomic-orbital.ts'),
};
