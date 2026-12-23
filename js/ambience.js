// Фоновая жизнь квартиры: сердце, часы, капли, холодильник, журавлики, случайные моргания
import { TINT } from './pulses.js';
import { SEEN_FROM } from './config.js';
const LOOPS = { air: ['air', 'air'], storm: ['storm', 'air'], dread: ['dread', 'music'], chase: ['chase', 'music'], engine: ['engine', 'world'], candle: ['candle', 'world'], static: ['static', 'world'] };
const QUIET = { air: 0, storm: 0, dread: 0, chase: 0, engine: 0, candle: 0, static: 0, fridge: 0, inside: .5, clock: 0, drip: 0, blinks: 0 };
export class Ambience {
  constructor(g) { this.g = g; this.level = { ...QUIET }; this.loops = {}; this.tick = 0; this.hi = false; this.heart = 0; this.drop = 2; this.cold = 1; this.guide = 0; this.chime = 1.5; this.nextBlink = 25; this.where = {}; }
  mood(m, fade = 1.5) { this.level = { ...this.level, ...m }; for (const [k, [name, bus]] of Object.entries(LOOPS)) this.loop(k, name, bus, fade, this.where[k]); this.loop('fridge', 'fridge', 'world', fade, this.g.mark('fridge')); this.loop('inside', 'inside', 'head', fade); }
  loop(k, name, bus, fade, at) { const v = this.level[k], h = this.loops[k]; if (v > 0 && (!h || !h.live)) this.loops[k] = this.g.sound.track(name, { vol: v, bus, fade, at, near: .8 }); else if (h && v > 0) h.to(v, fade); else if (h) { h.stop(fade); delete this.loops[k]; } }
  silence(fade = .6) { this.mood(QUIET, fade); }
  near(p, max) { const q = this.g.player; return Math.hypot(p[0] - q.x, p[2] - q.z) < max; }
  update(dt) {
    const g = this.g, shut = g.eyes.shut, L = this.level;
    if (shut) this.beatHeart(dt); if (L.clock) this.tickClock(dt, shut); if (L.drip) this.dripTap(dt, shut); if (shut) { this.guideRing(dt); if (L.fridge) this.hum(dt); this.cranes(dt); }
    if (L.blinks && !shut && g.eyes.free) { this.nextBlink -= dt; if (this.nextBlink < 0) { this.nextBlink = 16 + Math.random() * 26; g.eyes.blink(.09); } }
    const u = g.stage.post.u; u.uPulseK.value = shut ? Math.max(0, 1 - this.heart * 3.5) : 0;
  }
  beatHeart(dt) { const g = this.g; this.heart += dt; const fear = Math.max(0, 1 - g.mom.distance / 4), gap = 1.02 - fear * .5; if (this.heart < gap) return; this.heart = 0; g.sound.play('heart', { bus: 'head', vol: .5 + fear * .5 }); if (!g.deaf) g.pulses.emit(g.player.x, g.player.y - .3, g.player.z, { color: TINT.heart, k: .5 + fear * .4, reach: 2.3 + g.sight, speed: 3.6 }); }
  tickClock(dt, shut) { this.tick += dt; if (this.tick < 1) return; this.tick -= 1; this.hi = !this.hi; const g = this.g, p = g.mark('clock'); g.sound.play(this.hi ? 'tick' : 'tock', { at: p, vol: shut ? .6 : .32 }); if (shut && this.near(p, 6.5)) g.pulses.emit(...p, { color: TINT.cold, k: .5, reach: 2.4, speed: 3 }); }
  dripTap(dt, shut) { this.drop -= dt; if (this.drop > 0) return; this.drop = 2.1 + Math.random() * 2.4; const g = this.g, p = g.mark('bath_tap'); g.sound.play(Math.random() < .6 ? 'drip' : 'drip2', { at: p, vol: shut ? .75 : .35 }); if (shut && this.near(p, 6)) g.pulses.emit(...p, { color: TINT.cold, k: .8, reach: 3, speed: 3 }); }
  hum(dt) { this.cold -= dt; if (this.cold > 0) return; this.cold = 2.3; const p = this.g.mark('fridge'); if (this.near(p, 5)) this.g.pulses.emit(...p, { color: TINT.cold, k: .45, reach: 2.2, speed: 2 }); }
  /* цель тихо светится золотом: закрыть глаза и прислушаться = подсказка */
  guideRing(dt) { const g = this.g; this.guide -= dt; if (this.guide > 0 || !g.guide) return; this.guide = 2.2; const [x, y, z] = g.guide, d = Math.hypot(x - g.player.x, z - g.player.z); g.pulses.emit(x, y, z, { color: TINT.gold, k: .85, reach: 2.8, speed: 2.4 }); g.sound.play('squeak', { at: g.guide, vol: d > 1.5 ? .05 : 0, rate: 1.4 }); }
  cranes(dt) { const g = this.g; this.chime -= dt; if (this.chime > 0) return; const c = g.cranes.nearest(3.4); if (!c || !(SEEN_FROM[g.stage.world.room] || []).includes(c.room)) { this.chime = .4; return; } this.chime = 2.6; g.pulses.emit(...c.at, { color: TINT.gold, k: 1, reach: 1.6, speed: 1.8 }); g.sound.play('crane', { at: c.at, vol: .28 }); }
}
