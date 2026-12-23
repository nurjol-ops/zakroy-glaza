// Волны от звуков: только они и освещают мир закрытых глаз
import { smooth } from './config.js';
export const TINT = { heart: [1, .30, .26], plain: [1, .86, .72], gold: [1.5, 1.0, .36], mom: [1.5, .62, .3], asya: [.55, .95, 1.5], cold: [.62, .8, 1.15] };
export class Pulses {
  constructor(slots) { this.slots = slots; this.q = slots.map(() => null); }
  emit(x, y, z, { color = TINT.plain, k = 1, speed = 3.4, reach = 5 } = {}) {
    let i = this.q.indexOf(null); if (i < 0) i = this.q.reduce((b, q, j) => this.left(q) < this.left(this.q[b]) ? j : b, 0);
    this.q[i] = { x, y, z, color, k, speed, reach, r: .05 };
  }
  left(q) { return q.k * (1 - q.r / (q.reach * 1.6)); }
  clear() { this.q = this.q.map(() => null); }
  update(dt) {
    this.q.forEach((q, i) => {
      const s = this.slots[i]; if (!q) { s.c.w = 0; return; } q.r += q.speed * dt; const life = 1 - smooth(q.reach * .7, q.reach * 1.6, q.r);
      if (life <= 0) { this.q[i] = null; s.c.w = 0; return; } s.p.set(q.x, q.y, q.z, q.r); s.c.set(q.color[0], q.color[1], q.color[2], q.k * life);
    });
  }
}
