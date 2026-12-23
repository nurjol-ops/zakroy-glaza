// Веки: кнопка, моргание, остаточный след, привыкание к свету
import { damp, clamp } from './config.js';
const SHUT_TIME = .2, OPEN_TIME = .34, AFTER_TIME = 7;
export class Eyes {
  constructor(stage) { this.stage = stage; this.lid = 0; this.want = 0; this.time = 0; this.free = false; this.dark = 0; this.after = 0; this.glare = 0; this.focus = 0; this.nod = null; this.onChange = () => {}; this.blur = 0; }
  get shut() { return this.lid > .5; }
  get full() { return this.lid >= .999; }
  /* нажатие игрока; false = сейчас нельзя */
  press() { if (!this.free) return false; this.go(this.want > .5 ? 0 : 1); return true; }
  go(want, time) { if (want === this.want && !this.nod) return; this.want = want; this.nod = null; this.time = time ?? (want > this.lid ? SHUT_TIME : OPEN_TIME); if (want > .5) this.remember(); this.onChange(want > .5); }
  jump(lid) { this.lid = this.want = lid; this.nod = null; if (lid > .5) this.after = 0; }
  remember() { if (this.lid < .3) { this.stage.post.remember(); this.after = 1; } }
  /* моргание само по себе: на миг видно другой мир */
  blink(hold = .1) { if (this.nod || this.want > .5 || this.lid > .02) return false; this.remember(); this.after = .25; this.nod = { t: 0, hold }; return true; }
  update(dt) {
    const was = this.lid; if (this.nod) this.stepNod(dt); else if (this.lid !== this.want) { const d = dt / Math.max(.01, this.time); this.lid = this.want > this.lid ? Math.min(this.want, this.lid + d) : Math.max(this.want, this.lid - d); }
    if (this.lid > .9) { this.dark = Math.min(1, this.dark + dt / 6); this.after = Math.max(0, this.after - dt / AFTER_TIME); } else if (was > .9 && !this.nod) { this.glare = .35 + this.dark * 1.1; this.focus = 1; this.dark = 0; }
    this.glare = damp(this.glare, 0, 2.2, dt); this.focus = damp(this.focus, 0, 3.4, dt); const u = this.stage.post.u; u.uAfter.value = this.lid > .3 ? this.after * this.after : 0; u.uBlur.value = clamp(this.focus * .012 + this.blur, 0, .05); this.stage.lid = this.lid;
  }
  stepNod(dt) { const q = this.nod; q.t += dt; const a = .07; this.lid = q.t < a ? q.t / a : q.t < a + q.hold ? 1 : Math.max(0, 1 - (q.t - a - q.hold) / .13); if (q.t > a + q.hold + .13) { this.nod = null; this.lid = 0; } }
}
