// Поиск пути по клеткам: им пользуются мама и автотест
import { blocked, sees } from './collide.js';
const CELL = .1, SQRT2 = Math.SQRT2;
export class Nav {
  constructor(boxes, { x0 = -5, x1 = 5.6, z0 = -7.7, z1 = 4.6, r = .22, seed = [0, 0] } = {}) {
    Object.assign(this, { boxes, x0, z0, r }); this.w = Math.round((x1 - x0) / CELL); this.h = Math.round((z1 - z0) / CELL); this.free = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.free[j * this.w + i] = blocked(this.px(i), this.pz(j), r, boxes) ? 0 : 1;
    this.keepReachable(...seed);
  }
  /* пустоты за стенами не считаются: оставляем только то, куда можно дойти */
  keepReachable(x, z) {
    const s = this.cell(x, z), ok = new Uint8Array(this.free.length), q = s < 0 ? [] : [s]; if (s >= 0) ok[s] = 1;
    while (q.length) { const c = q.pop(), i = c % this.w; for (const n of [i ? c - 1 : -1, i < this.w - 1 ? c + 1 : -1, c - this.w, c + this.w]) if (n >= 0 && n < ok.length && this.free[n] && !ok[n]) { ok[n] = 1; q.push(n); } }
    this.free = ok;
  }
  px(i) { return this.x0 + (i + .5) * CELL; }
  pz(j) { return this.z0 + (j + .5) * CELL; }
  /* ближайшая свободная клетка: цель часто стоит внутри мебели */
  cell(x, z) {
    const ci = Math.floor((x - this.x0) / CELL), cj = Math.floor((z - this.z0) / CELL); let best = -1, bd = Infinity;
    for (let R = 0; R < 16; R++) {
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== R || i < 0 || j < 0 || i >= this.w || j >= this.h || !this.free[j * this.w + i]) continue; const d = (this.px(i) - x) ** 2 + (this.pz(j) - z) ** 2; if (d < bd) { bd = d; best = j * this.w + i; } }
      if (best >= 0 && R * CELL > Math.sqrt(bd)) break;
    }
    return best;
  }
  path(ax, az, bx, bz) {
    const s = this.cell(ax, az), e = this.cell(bx, bz); if (s < 0 || e < 0) return null; const { w, h } = this, g = new Float32Array(w * h).fill(Infinity), from = new Int32Array(w * h).fill(-1), ei = e % w, ej = (e / w) | 0, open = [[0, s]]; g[s] = 0;
    const push = q => { open.push(q); let i = open.length - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return top; };
    while (open.length) {
      const [, c] = pop(); if (c === e) break; const i = c % w, j = (c / w) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ni = i + di, nj = j + dj, n = nj * w + ni; if ((!di && !dj) || ni < 0 || nj < 0 || ni >= w || nj >= h || !this.free[n]) continue; if (di && dj && !(this.free[j * w + ni] && this.free[nj * w + i])) continue;
        const cost = g[c] + (di && dj ? SQRT2 : 1); if (cost < g[n] - 1e-4) { g[n] = cost; from[n] = c; push([cost + Math.hypot(ni - ei, nj - ej), n]); }
      }
    }
    if (from[e] < 0 && e !== s) return null; const pts = []; for (let c = e; c >= 0; c = from[c]) pts.push([this.px(c % w), this.pz((c / w) | 0)]); return this.straighten(pts.reverse());
  }
  /* лишние повороты убираются, если между точками можно пройти прямо */
  straighten(p) { const out = [p[0]]; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !sees(p[i][0], p[i][1], p[j][0], p[j][1], this.boxes, this.r - .02)) j--; out.push(p[j]); i = j; } return out; }
}
