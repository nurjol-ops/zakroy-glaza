// Круг против прямоугольников: ходьба вдоль стен и проверка прямой видимости
/* mode: 'open' стоит только в открытом мире, 'closed' только в закрытом */
export const activeBoxes = (boxes, closed, hidden = new Set(), extra = []) => [...boxes.filter(b => !(b.tag && hidden.has(b.tag)) && (b.mode === undefined || b.mode === 'both' || b.mode === (closed ? 'closed' : 'open'))), ...extra];
const near = (v, a, b) => v < a ? a : v > b ? b : v;
export const touches = (x, z, r, b) => { const dx = x - near(x, b.x0, b.x1), dz = z - near(z, b.z0, b.z1); return dx * dx + dz * dz < r * r; };
export const blocked = (x, z, r, boxes) => boxes.some(b => touches(x, z, r, b));

function pushOut(p, r, b) {
  const cx = near(p.x, b.x0, b.x1), cz = near(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return p;
  if (d2 > 1e-10) { const d = Math.sqrt(d2), k = r / d; return { x: cx + dx * k, z: cz + dz * k }; }
  const gaps = [[p.x - b.x0, { x: b.x0 - r, z: p.z }], [b.x1 - p.x, { x: b.x1 + r, z: p.z }], [p.z - b.z0, { x: p.x, z: b.z0 - r }], [b.z1 - p.z, { x: p.x, z: b.z1 + r }]];
  return gaps.reduce((a, q) => q[0] < a[0] ? q : a)[1];
}
/* шаг дробится, чтобы на просадке кадров не проскочить стену */
export function walk(p, dx, dz, r, boxes) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .5))); let q = { x: p.x, z: p.z };
  for (let i = 0; i < n; i++) { q = { x: q.x + dx / n, z: q.z + dz / n }; for (let k = 0; k < 3; k++) for (const b of boxes) q = pushOut(q, r, b); }
  return blocked(q.x, q.z, r * .9, boxes) ? { x: p.x, z: p.z } : q;
}
export function crosses(ax, az, bx, bz, b, grow = 0) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [o, d, lo, hi] of [[ax, dx, b.x0 - grow, b.x1 + grow], [az, dz, b.z0 - grow, b.z1 + grow]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; }
    const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 > t1) return false;
  }
  return true;
}
export const sees = (ax, az, bx, bz, boxes, grow = 0) => !boxes.some(b => crosses(ax, az, bx, bz, b, grow));
