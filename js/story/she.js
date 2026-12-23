// Лида со стороны: какой её видит мама. Тело, голова и глаза, которые смотрят мимо
const PARTS = ['sheBody', 'sheHead', 'sheEyeL', 'sheEyeR'], EYES = PARTS.slice(2);
const EYE = { side: .0325, up: 1.5335, out: .0895 };       // где глаз относительно ступней, м
const LYING = { x: -2.86, y: .5, z: 3.93, turn: Math.PI / 2 };   // ступни у спинки кровати, голова на подушке
const ASIDE = .46;                                         // в коридоре её не обойти, м
const STEP = .5;                                           // длина шага, м
const smooth = k => k * k * (3 - 2 * k);
const between = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class She {
  constructor(g) { this.g = g; this.pivot = new window.THREE.Object3D(); this.spot = new window.THREE.Vector3(); this.pivot.rotation.order = 'YXZ'; this.look = null; this.stopped = null; this.eyes = true; }
  parts(names = PARTS) { return names.map(n => this.g.props[n]); }
  get at() { return [this.pivot.position.x, this.lying ? .85 : 1.5, this.pivot.position.z]; }
  /* turn: 0 = лицом к входной двери, PI = к своей комнате; look = точка, куда смотрят глаза */
  stand(x, z, turn, { look = null, lift = 1.6 } = {}) { this.lying = false; this.eyes = true; this.look = look; this.pivot.position.set(x, 0, z); this.pivot.rotation.set(0, turn, 0); this.shine(lift); this.block(x, z); return this.follow(); }
  /* сквозь неё не пройти */
  block(x, z) { this.g.extra = x === undefined ? [] : [{ x0: x - ASIDE, x1: x + ASIDE, z0: z - .17, z1: z + .17 }]; this.g.boxKey = null; }
  lie({ lift = 1.4 } = {}) { this.lying = true; this.eyes = true; this.look = null; this.pivot.position.set(LYING.x, LYING.y, LYING.z); this.pivot.rotation.set(-Math.PI / 2, LYING.turn, 0); this.shine(lift); this.block(); return this.follow(); }
  shine(k) { for (const a of this.parts()) a.lift = k; }
  /* рисуется каждый кадр до конца сцены */
  follow() { if (this.stopped) this.stopped(); this.draw(); this.stopped = this.g.every(0, () => this.draw()); return this; }
  hide() { if (this.stopped) this.stopped(); this.stopped = null; this.block(); for (const a of this.parts()) a.visible = false; this.g.sheAt = null; return this; }
  draw() {
    const p = this.pivot, breath = Math.sin(this.g.flow.t * 1.4) * .003; this.g.sheAt = this.at;
    for (const a of this.parts(PARTS.slice(0, 2))) { a.visible = true; a.position.copy(p.position); a.position.y += breath; a.rotation.order = 'YXZ'; a.rotation.copy(p.rotation); }
    p.updateMatrixWorld(true); this.parts(EYES).forEach((a, i) => this.drawEye(a, i ? 1 : -1, breath));
  }
  drawEye(a, side, breath) {
    const q = this.spot.set(EYE.side * side, EYE.up, EYE.out).applyMatrix4(this.pivot.matrixWorld); a.visible = this.eyes; a.position.copy(q); a.position.y += breath; a.rotation.order = 'YXZ';
    if (!this.look) { a.rotation.copy(this.pivot.rotation); return; }
    const [x, y, z] = this.look; a.rotation.set(-Math.atan2(y - q.y, Math.hypot(x - q.x, z - q.z)), Math.atan2(x - q.x, z - q.z), 0);
  }
  /* идёт сама: чуть покачиваясь, со слышными шагами */
  async walkTo(x, z, sec) {
    const p = this.pivot.position, from = { x: p.x, z: p.z }, steps = Math.max(1, Math.round(Math.hypot(x - from.x, z - from.z) / STEP)); let n = 0;
    await this.g.flow.tween(sec, k => { const e = smooth(k); p.set(from.x + (x - from.x) * e, Math.abs(Math.sin(e * steps * Math.PI)) * .022, from.z + (z - from.z) * e); if (Math.floor(e * steps) > n) { n++; this.g.sound.play('step_soft' + (1 + n % 3), { at: [p.x, .1, p.z], vol: .7 }); } }); this.block(p.x, p.z);
  }
  async turnTo(turn, sec) { const r = this.pivot.rotation, from = r.y, d = between(from, turn); await this.g.flow.tween(sec, k => { r.y = from + d * smooth(k); }); }
}
