// Подвижное: люди, игрушки, мелочи. Свет для них берётся из запечённых проб в той точке, где они стоят.
import { surfaceMaterial } from './surface.js';
import { echoMaterial } from './echo.js';
import { LAYER } from './layers.js';
const THREE = window.THREE;

export class Actor extends THREE.Group {
  constructor(name, stage) { super(); this.name = name; this.stage = stage; this.cube = Array.from({ length: 6 }, () => new THREE.Vector3()); this.uShift = { value: new THREE.Vector3() }; this.uInk = { value: new THREE.Vector3(1, .9, .82) }; this.uTruth = { value: 0 }; this.uFade = { value: 1 }; this.lift = 1; this.probeAt = .9; this.age = 0; }
  /* где виден: открытые глаза, закрытые глаза, только зеркало */
  seen({ open = false, closed = false, mirror = false }) { this.traverse(m => { if (!m.isMesh) return; m.layers.mask = 0; if (m.userData.open) { if (open) m.layers.enable(LAYER.open); if (mirror) m.layers.enable(LAYER.mirrorOnly); } else if (closed) m.layers.enable(LAYER.closed); }); return this; }
  put(x, y, z, turn = this.rotation.y) { this.position.set(x, y, z); this.rotation.y = turn; this.age = 0; return this; }
  relight() { const w = this.stage.world, p = this.getWorldPosition(this.uShift.value); if (w && w.light) { w.probe(p.x, p.y + this.probeAt, p.z, this.cube); if (this.lift !== 1) for (const c of this.cube) c.multiplyScalar(this.lift); } }
  update() { if (!this.visible) return; if (this.age++ % 3 === 0) this.relight(); else this.getWorldPosition(this.uShift.value); }
}
/* набор образцов из одного файла: из каждого можно сделать сколько угодно копий */
export class Kit {
  constructor(data, stage) { this.data = data; this.stage = stage; this.unit = data.unit || 1; this.tags = new Set(data.chunks.map(c => c.tag)); }
  geometry(c) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(this.data.attrs)) g.setAttribute(k, a); g.setIndex(this.data.index); g.setDrawRange(c.i, c.n);
    const lo = new THREE.Vector3(...c.lo), hi = new THREE.Vector3(...c.hi), mid = lo.clone().add(hi).multiplyScalar(.5); g.boundingSphere = new THREE.Sphere(mid, mid.distanceTo(hi) + .01); return g;
  }
  make(tag, { probeAt = .1 } = {}) {
    if (!this.tags.has(tag)) throw new Error('нет образца ' + tag); const a = new Actor(tag, this.stage), body = new THREE.Group(), figure = this.unit !== 1; body.scale.setScalar(this.unit); a.add(body); a.body = body; a.probeAt = probeAt; const st = this.stage;
    for (const c of this.data.chunks) {
      if (c.tag !== tag) continue; const has = !!st.tex[c.mat], tx = { tAlb: { value: has ? st.tex[c.mat].c : null }, tNrm: { value: has ? st.tex[c.mat].n : null }, uHasTex: { value: has ? 1 : 0 } }, geo = this.geometry(c), room = st.actorUniforms;
      const open = new THREE.Mesh(geo, surfaceMaterial({ ...st.shared, ...room, uCube: { value: a.cube }, ...tx }, { baked: false, two: !!c.two || figure, figure })); open.userData.open = true;
      const shut = new THREE.Mesh(geo, echoMaterial({ ...st.echo, uWarm: st.warm, uInk: a.uInk, uTruth: a.uTruth, uFade: a.uFade, uShift: a.uShift, tAlb: tx.tAlb, uHasTex: tx.uHasTex }, figure ? { FIGURE: 1 } : {})); body.add(open, shut);
    }
    return a.seen({ open: true, closed: true });
  }
}
