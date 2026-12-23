// Тело игрока: ходьба, взгляд, покачивание, режиссёрские перемещения камеры
import { EYE_HEIGHT, PLAYER_RADIUS, clamp, damp } from './config.js';
import { walk } from './core/collide.js';
import { ease } from './core/flow.js';
const SPEED = 1.95, BLIND_SPEED = 1.3, STEP = .66, PITCH_MAX = 1.35;
export const turnTo = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const aim = (x, y, z, tx, ty, tz) => ({ yaw: Math.atan2(x - tx, z - tz), pitch: Math.atan2(ty - y, Math.hypot(tx - x, tz - z)) });
export class Player {
  constructor(cam, flow) { this.cam = cam; this.flow = flow; this.x = 0; this.z = 0; this.y = EYE_HEIGHT; this.yaw = 0; this.pitch = 0; this.roll = 0; this.vx = 0; this.vz = 0; this.way = 0; this.sway = 0; this.shake = 0; this.walks = false; this.looks = false; this.limit = null; this.slow = 1; this.motion = true; this.onStep = () => {}; }
  put(x, z, yaw = this.yaw, { y = EYE_HEIGHT, pitch = 0 } = {}) { Object.assign(this, { x, z, y, yaw, pitch, vx: 0, vz: 0, limit: null }); return this; }
  /* seat = сидим или лежим: смотреть можно только в пределах */
  seat(yaw, pitch, dyaw = .9, dpitch = .6) { this.limit = { yaw, pitch, dyaw, dpitch }; this.walks = false; this.looks = true; }
  stand() { this.limit = null; this.walks = this.looks = true; }
  freeze(on = true) { this.walks = this.looks = !on; }
  update(dt, input, boxes, shut) {
    if (this.looks) { const [lx, ly] = input.look(); this.yaw += lx; this.pitch = clamp(this.pitch + ly, -PITCH_MAX, PITCH_MAX); if (this.limit) { const q = this.limit; this.yaw = clamp(this.yaw, q.yaw - q.dyaw, q.yaw + q.dyaw); this.pitch = clamp(this.pitch, q.pitch - q.dpitch, q.pitch + q.dpitch); } } else input.look();
    const [ax, ay] = this.walks ? input.axis() : [0, 0], v = (shut ? BLIND_SPEED : SPEED) * this.slow, s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.vx = damp(this.vx, (ax * c + ay * s) * v, 11, dt); this.vz = damp(this.vz, (-ax * s + ay * c) * v, 11, dt);
    if (this.walks) { const q = walk(this, this.vx * dt, this.vz * dt, PLAYER_RADIUS, boxes), d = Math.hypot(q.x - this.x, q.z - this.z); this.x = q.x; this.z = q.z; this.way += d; if (this.way > STEP) { this.way -= STEP; this.onStep(); } }
    this.apply(dt);
  }
  apply(dt) {
    const go = this.walks ? Math.min(1, Math.hypot(this.vx, this.vz) / SPEED) : 0, m = this.motion ? 1 : 0; this.sway = damp(this.sway, go, 6, dt); const ph = this.way / STEP * Math.PI, t = this.flow.t; this.shake = damp(this.shake, 0, 3, dt); const k = this.shake * m;
    this.cam.position.set(this.x, this.y + (Math.abs(Math.sin(ph)) * .026 - .013) * this.sway * m + Math.sin(t * 1.3) * .004 * m + Math.sin(t * 57) * .012 * k, this.z);
    this.cam.rotation.set(this.pitch + Math.sin(t * 1.3 + .6) * .002 * m + Math.sin(t * 43) * .012 * k, this.yaw + Math.sin(t * 61) * .010 * k, this.roll + Math.sin(ph) * .0045 * this.sway * m);
  }
  /* плавно перевести камеру; игрок в это время не управляет */
  async glide(to, sec) {
    const a = { x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, roll: this.roll }, b = { ...a, ...to }; b.yaw = turnTo(a.yaw, b.yaw); this.freeze(); this.limit = null; this.vx = this.vz = 0;
    await this.flow.tween(sec, k => { const e = ease(k); for (const n of Object.keys(a)) this[n] = a[n] + (b[n] - a[n]) * e; }); this.yaw = Math.atan2(Math.sin(b.yaw), Math.cos(b.yaw));
  }
  async lookAt(x, y, z, sec = .7) { const q = aim(this.x, this.y, this.z, x, y, z); await this.glide(q, sec); }
}
