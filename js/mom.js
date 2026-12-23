// Высокая женщина: видна только с закрытыми глазами. Ходит по квартире, слышит, ищет.
import { damp } from './config.js';
import { sees } from './core/collide.js';
import { TINT } from './pulses.js';
const POSES = ['mom_stand', 'mom_search', 'mom_lean', 'mom_cry', 'mom_wait', 'mom_hug'], TALL = 1.22;
const SENSE = 4.2, NOTICE_TIME = 1.15, CATCH = .7, WALK = .62, HUNT = 1.02, FORGET = 2.4, STEP = .56, REPATH = .4;
export const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

export class Mom {
  constructor(g, kit) {
    this.g = g; this.actors = Object.fromEntries(POSES.map(p => [p, kit.make(p, { probeAt: 1 }).seen({ closed: true })])); this.x = this.z = 0; this.turn = 0; this.want = 0; this.tall = TALL; this.fade = 0; this.fadeTo = 0; this.name = 'mom_stand'; this.route = []; this.speed = WALK; this.way = 0; this.sway = 0; this.hunts = false; this.notice = 0; this.state = 'away'; this.loop = null; this.arrive = null; this.hum = null; this.humVol = 0; this.wait = 0; this.beat = 0; this.repath = 0; this.gold = false;
    for (const a of Object.values(this.actors)) { a.visible = false; a.uInk.value.set(1, .55, .35); g.stage.actors.add(a); }
  }
  get here() { return this.state !== 'away'; }
  get distance() { return this.here ? Math.hypot(this.x - this.g.player.x, this.z - this.g.player.z) : 99; }
  pose(name) { this.name = name; return this; }
  still(name, x, z, turn, { fade = .8 } = {}) { this.cut(); Object.assign(this, { name, x, z, turn, want: turn, state: 'still', route: [], fadeTo: 1 }); if (!fade) this.fade = 1; return this; }
  cut() { if (this.arrive) { this.arrive.ok(false); this.arrive = null; } this.route = []; this.loop = null; this.hunts = false; this.notice = 0; }
  leave(sec = .8) { this.cut(); this.state = 'fading'; this.fadeTo = 0; this.fadeSpeed = 3 / sec; this.sing(0); }
  gone() { this.cut(); this.state = 'away'; this.fade = this.fadeTo = 0; this.sing(0); this.gold = false; this.tall = TALL; if (this.visible) this.real(false); this.show(); }
  /* напев идёт от неё самой; 0 = замолчала */
  sing(vol) { this.humVol = vol; if (vol > 0 && (!this.hum || !this.hum.live)) this.hum = this.g.sound.track('hum', { at: this.head(), vol, bus: 'voice', near: 1.3 }); else if (this.hum) { this.hum.to(vol, .6); if (!vol) { this.hum.stop(1.2); this.hum = null; } } return this; }
  head() { return [this.x, 1.5, this.z]; }
  /* дойти до точки: обещание исполнится, когда придёт (false, если её перебили) */
  walkTo(x, z, speed = WALK) { this.cutRoute(); const p = this.g.nav.path(this.x, this.z, x, z); this.route = p ? p.slice(1) : [[x, z]]; this.speed = speed; this.state = 'walk'; this.name = 'mom_stand'; this.fadeTo = 1; return this.g.while(new Promise(ok => { this.arrive = { ok }; })); }
  cutRoute() { if (this.arrive) { this.arrive.ok(false); this.arrive = null; } this.route = []; }
  /* круги по квартире; остановки = секунды в точке */
  patrol(points, { hunts = true, speed = WALK } = {}) { this.cut(); this.loop = { points, i: 0 }; this.hunts = hunts; this.speed = speed; this.state = 'walk'; this.name = 'mom_stand'; this.fadeTo = 1; this.wait = 0; this.nextPoint(); return this; }
  nextPoint() { const q = this.loop.points[this.loop.i % this.loop.points.length], p = this.g.nav.path(this.x, this.z, q[0], q[1]); this.loop.i++; this.route = p ? p.slice(1) : []; this.wait = q[2] || 0; }
  update(dt) {
    this.fade = damp(this.fade, this.fadeTo, this.fadeSpeed || 4, dt); if (this.state === 'fading' && this.fade < .02) { this.gone(); return; } if (!this.here) return;
    this.sense(dt); if (this.state === 'hunt') this.chase(dt); else if (this.state === 'walk') this.stroll(dt);
    this.turn += Math.atan2(Math.sin(this.want - this.turn), Math.cos(this.want - this.turn)) * Math.min(1, dt * 4.5); if (this.hum) this.hum.move(this.head()); this.beat += dt; if (this.beat > 1.15) { this.beat = 0; if (this.g.eyes.shut && this.fade > .3) this.g.pulses.emit(this.x, 1.45, this.z, { color: this.gold ? TINT.gold : TINT.mom, k: (this.state === 'hunt' ? 1.25 : .75) * this.fade, reach: 2.6, speed: 2.6 }); } this.show();
  }
  sense(dt) {
    const p = this.g.player; if (!this.hunts) return; const shut = this.g.eyes.shut, d = this.distance, near = shut && d < SENSE && (d < 1.6 || sees(this.x, this.z, p.x, p.z, this.g.walls()));
    if (this.state === 'hunt') { if (shut && d < CATCH) { this.g.caught(); return; } if (!shut) { this.notice -= dt / FORGET; if (this.notice <= 0) this.calm(); } else this.notice = 1; return; }
    this.notice = Math.max(0, this.notice + (near ? dt / NOTICE_TIME * (1.7 - d / SENSE) : -dt * .5)); if (this.notice >= 1) this.alarm();
  }
  alarm() { this.state = 'hunt'; this.notice = 1; this.name = 'mom_search'; this.repath = 0; this.sing(0); this.g.sound.play('whisper2', { at: this.head(), bus: 'voice', vol: .9 }); this.g.onHunt(true); }
  calm() { this.notice = 0; this.state = 'walk'; this.name = 'mom_stand'; this.g.onHunt(false); if (this.humVol >= 0) this.sing(.5); if (this.loop) this.nextPoint(); }
  chase(dt) { const p = this.g.player; if (!this.g.eyes.shut) return; this.repath -= dt; if (this.repath <= 0) { this.repath = REPATH; const r = this.g.nav.path(this.x, this.z, p.x, p.z); this.route = r ? r.slice(1) : []; this.route.push([p.x, p.z]); } this.advance(dt, HUNT); }
  stroll(dt) { if (!this.route.length) { if (this.arrive) { const a = this.arrive; this.arrive = null; this.state = 'still'; a.ok(true); return; } if (this.loop) { this.wait -= dt; if (this.wait <= 0) this.nextPoint(); } return; } this.advance(dt, this.speed); }
  advance(dt, v) {
    if (!this.route.length) return; const [tx, tz] = this.route[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d < .06) { this.route = this.route.slice(1); return; }
    const k = Math.min(d, v * dt * (.55 + .9 * Math.abs(Math.sin(this.way / STEP * Math.PI)))); this.x += dx / d * k; this.z += dz / d * k; this.want = Math.atan2(dx, dz); const n = Math.floor(this.way / STEP); this.way += k; if (Math.floor(this.way / STEP) !== n) this.step();
  }
  step() { const g = this.g; g.sound.play('step_soft' + (1 + Math.floor(Math.random() * 3)), { at: [this.x, .1, this.z], vol: .8, rate: .82 }); if (g.eyes.shut) g.pulses.emit(this.x, .08, this.z, { color: this.gold ? TINT.gold : TINT.mom, k: .8 * this.fade, reach: 2, speed: 3 }); }
  show() { const bob = Math.abs(Math.sin(this.way / STEP * Math.PI)) * .022, t = this.g.flow.t; for (const [n, a] of Object.entries(this.actors)) { a.visible = this.here && n === this.name; if (!a.visible) continue; a.position.set(this.x, bob + (this.lift || 0), this.z); a.rotation.set(Math.sin(t * .7) * .012, this.turn, Math.sin(t * .9) * .015); a.scale.setScalar(this.tall); a.uFade.value = this.fade; if (this.gold) a.uInk.value.set(1.1, .82, .45); else a.uInk.value.set(1, .55, .35); } }
  /* появиться по-настоящему, для открытых глаз */
  real(open) { this.visible = open; for (const a of Object.values(this.actors)) a.seen({ open, closed: true, mirror: open }); }
}
