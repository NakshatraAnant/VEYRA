/** 2D ray optics for the Science of Light studio: Snell refraction and total internal reflection in a brilliant-cut profile. */
import { criticalAngle } from "./gem-science";

export type V = [number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
const norm = (a: V): V => { const l = Math.hypot(a[0], a[1]); return [a[0] / l, a[1] / l]; };

/** Refract d through a surface with normal n (pointing against d). Returns null on total internal reflection. */
export function refract(d: V, n: V, eta: number): V | null {
  const cosi = -dot(n, d);
  const k = 1 - eta * eta * (1 - cosi * cosi);
  if (k < 0) return null;
  return norm(add(mul(d, eta), mul(n, eta * cosi - Math.sqrt(k))));
}
const reflect = (d: V, n: V): V => norm(add(d, mul(n, -2 * dot(d, n))));

/** Cross-section of a round brilliant with diameter 2, girdle at y = 0. */
export function profile(pavilionDepth: number): V[] {
  return [[-1, 0], [-0.56, 0.32], [0.56, 0.32], [1, 0], [0, -pavilionDepth]];
}

type Seg = { from: V; to: V; kind: "in" | "tir" | "out" };

export function traceRay(n: number, entryX: number, angleDeg: number, pavilionDepth: number) {
  const poly = profile(pavilionDepth);
  const a = (angleDeg * Math.PI) / 180;
  const start: V = [entryX - Math.tan(a) * 0.9, 1.22];
  let d: V = norm([Math.sin(a), -Math.cos(a)]);
  const hit: V = [entryX, 0.32];
  const segs: Seg[] = [{ from: start, to: hit, kind: "in" }];
  let p = hit;
  const t0 = refract(d, [0, 1], 1 / n);
  if (!t0) return { segs, events: [] as string[] };
  d = t0;
  let lastEdge = 1;
  const events: string[] = [];
  for (let bounce = 0; bounce < 10; bounce++) {
    let best: { t: number; i: number } | null = null;
    for (let i = 0; i < poly.length; i++) {
      if (i === lastEdge) continue;
      const A = poly[i], B = poly[(i + 1) % poly.length];
      const e: V = [B[0] - A[0], B[1] - A[1]];
      const den = d[0] * -e[1] + d[1] * e[0];
      if (Math.abs(den) < 1e-9) continue;
      const w: V = [A[0] - p[0], A[1] - p[1]];
      const t = (w[0] * -e[1] + w[1] * e[0]) / den;
      const u = (d[0] * w[1] - d[1] * w[0]) / den;
      if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, i };
    }
    if (!best) break;
    const q = add(p, mul(d, best.t));
    const A = poly[best.i], B = poly[(best.i + 1) % poly.length];
    let nOut = norm([B[1] - A[1], -(B[0] - A[0])]);
    if (dot(nOut, [q[0], q[1] + 0.1]) < 0) nOut = mul(nOut, -1);
    const inc = (Math.acos(Math.min(1, Math.abs(dot(d, nOut)))) * 180) / Math.PI;
    const out = refract(d, mul(nOut, -1), n);
    if (!out) {
      segs.push({ from: p, to: q, kind: "tir" });
      events.push(`Total internal reflection at ${inc.toFixed(1)}° (critical angle ${criticalAngle(n).toFixed(1)}°)`);
      d = reflect(d, nOut); p = q; lastEdge = best.i;
      continue;
    }
    segs.push({ from: p, to: q, kind: "tir" });
    segs.push({ from: q, to: add(q, mul(out, 1.4)), kind: "out" });
    events.push(`${q[1] > 0.01 ? "Exits through the crown — returned to the eye" : "Escapes through the pavilion — light lost"} at ${inc.toFixed(1)}°`);
    break;
  }
  return { segs, events };
}

