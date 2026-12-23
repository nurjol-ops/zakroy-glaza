// Девять групп света: цвет, включена ли, мерцание. Отсюда же берётся свечение абажуров.
import { damp } from '../config.js';
const THREE = window.THREE;
const V = (r, g, b) => new THREE.Vector3(r, g, b);
/* цвет света и цвет самого абажура для каждой группы */
const BASE = [
  { c: V(1.7, 2.35, 4.1), glow: V(0, 0, 0) },            // сумерки в окнах
  { c: V(1.7, .84, .32), glow: V(0, 0, 0) },          // уличный фонарь
  { c: V(1.0, .58, .27), glow: V(1.7, .86, .34) },    // детская
  { c: V(1.0, .66, .36), glow: V(2.1, 1.35, .7) },    // коридор
  { c: V(1.0, .56, .24), glow: V(1.6, .76, .27) },    // гостиная
  { c: V(1.0, .7, .4), glow: V(5, 3.6, 2.1) },        // кухня
  { c: V(.86, .95, 1.0), glow: V(2.2, 2.4, 2.5) },    // ванная
  { c: V(1.0, .62, .3), glow: V(1.9, 1.0, .42) },     // комната Лиды
  { c: V(.5, .72, 1.0), glow: V(.9, 1.2, 1.6) }       // телевизор
];
export class Lights {
  constructor(scale) {
    this.scale = scale; this.g = BASE.map((b, i) => ({ color: b.c.clone(), glow: b.glow.clone(), k: 1, to: 1, speed: 14, flicker: 0, power: 1, seed: i * 7.3 }));
    this.uG = { value: BASE.map(() => V(0, 0, 0)) }; this.uGlow = { value: Array.from({ length: 12 }, () => V(0, 0, 0)) }; this.uWarm = { value: new Float32Array(12) };
    this.candle = { color: V(1.0, .5, .16), k: 0, to: 0 }; this.uTv = { value: V(0, 0, 0) }; this.uCandle = { value: V(0, 0, 0) }; this.star = 0; this.version = 0;
  }
  /* включить или выключить группу; speed отвечает за плавность */
  set(i, to, { speed = 14, now = false } = {}) { const q = this.g[i]; if (q.to !== to) this.version++; q.to = to; q.speed = speed; if (now) q.k = to; }
  /* вернуть группе её собственный цвет */
  reset(i) { this.g[i].color.copy(BASE[i].c); this.g[i].glow.copy(BASE[i].glow); }
  power(i, p) { if (this.g[i].power !== p) this.version++; this.g[i].power = p; }
  update(dt, t) {
    this.g.forEach((q, i) => {
      q.k = damp(q.k, q.to, q.speed, dt); let f = 1;
      if (q.flicker > 0) { const n = Math.sin(t * 31 + q.seed) * Math.sin(t * 47.3 + q.seed * 2) * Math.sin(t * 13.7); f = 1 - q.flicker * (n > .25 ? .85 : n > .1 ? .3 : 0); }
      if (i === 8 && !this.steady) f *= .62 + .24 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .14 * Math.sin(t * 23) + (Math.sin(t * 1.7) > .55 ? .22 : 0);
      const k = q.k * q.power * f; this.uG.value[i].copy(q.color).multiplyScalar(k * this.scale[i]); this.uGlow.value[i + 1].copy(q.glow).multiplyScalar(k); this.uWarm.value[i + 1] = Math.min(1, k);
    });
    this.candle.k = damp(this.candle.k, this.candle.to, 4, dt); const c = this.candle.k * (.82 + .1 * Math.sin(t * 11) * Math.sin(t * 7.1) + .08 * Math.sin(t * 19.7));
    this.uTv.value.copy(this.uG.value[8]); this.uCandle.value.copy(this.candle.color).multiplyScalar(c * this.scale[8]);
    this.uGlow.value[10].set(.16, .34, .16).multiplyScalar(this.star); this.uGlow.value[11].set(1.1, .8, .42);
  }
}
