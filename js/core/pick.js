// Что под рукой: ближайшее к взгляду из того, до чего можно дотянуться
export function pick(things, eye, dir, shut, reach) {
  let best = null, score = Infinity;
  for (const t of things) {
    if (!t.on || (t.eyes === 'open' && shut) || (t.eyes === 'shut' && !shut)) continue; const dx = t.at[0] - eye[0], dy = t.at[1] - eye[1], dz = t.at[2] - eye[2], flat = Math.hypot(dx, dz), d = Math.hypot(dx, dy, dz); if (flat > (t.r || reach)) continue;
    const cos = d < .05 ? 1 : (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d; if (cos < (t.cone ?? .80)) continue; const s = (1 - cos) * 3 + flat * .25 - (t.main ? .25 : 0); if (s < score) { score = s; best = t; }
  }
  return best;
}
