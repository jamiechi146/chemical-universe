// Web Worker around the dⁿ diagonalization (dn.ts): returns the curves and the symmetry-adapted model, so that the
// page can evaluate single points without building the model again.
import { dnCurves, dnModel } from '../dn.ts';

export interface DnRequest { id: number; n: number; ratio: number; lo: number; hi: number; steps: number; only?: number }
self.onmessage = (ev: MessageEvent<DnRequest>) => {
  const q = ev.data;
  const curves = dnCurves(q.n, q.ratio, q.lo, q.hi, q.steps, q.only);
  (self as unknown as Worker).postMessage({ id: q.id, curves, model: dnModel(q.n) });
};
