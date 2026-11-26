// Web Worker wrapper around computeOrbital (orbital-mesh.ts).
import { computeOrbital, type OrbitalRequest } from './orbital-mesh.ts';

self.onmessage = (ev: MessageEvent<OrbitalRequest>) => {
  const out = computeOrbital(ev.data);
  (self as unknown as Worker).postMessage(out, [out.plus.positions.buffer, out.plus.normals.buffer, out.minus.positions.buffer, out.minus.normals.buffer]);
};
