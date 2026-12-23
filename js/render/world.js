// Собранная квартира: куски геометрии, метки, двери, видимость комнат, пробы света для подвижных предметов
import { SEEN_FROM, WINDOWS, clamp, damp } from '../config.js';
import { surfaceMaterial, tulleMaterial, glassMaterial } from './surface.js';
import { echoMaterial, chalkMaterial } from './echo.js';
import { yardMaterial } from './yard.js';
import { roadMaterial } from './road.js';
import { LAYER } from './layers.js';
const THREE = window.THREE;
const TRUTH = new Set(['boxes', 'altar', 'sheet', 'tree', 'banner']);   // с открытыми глазами этого не видно до самого конца
const MM = 1000;                         // вершины квартиры хранятся в миллиметрах
const REHUNG = { door_bath: .015 };       // z новой петли: полотно отражается и вешается на другой косяк, открывается в коридор
const SPECIAL = { glass: 'yard', tulle: 'tulle', mirror: 'mirror' };

export class World {
  constructor({ data, light, lm, tex, shared, lights, yard, road, echo, chalk, mirrors }) {
    Object.assign(this, { data, light, lm, tex, shared, lights, yard, road, echo, chalk, mirrors }); this.root = new THREE.Group(); this.tags = new Map(); this.meshes = []; this.cache = new Map(); this.doors = new Map(); this.home = Object.keys(data.rooms)[0]; this.room = this.home; this.env = new Map();
    for (const c of data.chunks) this.addChunk(c); for (const l of data.lines) this.addLines(l);
    this.still = [...this.tags.values()]; for (const g of this.still) { g.open.matrixAutoUpdate = g.closed.matrixAutoUpdate = false; } this.root.matrixAutoUpdate = false; this.root.updateMatrixWorld(true); this.places = new Map();
  }
  /* у каждой метки две половины: для открытых и для закрытых глаз, их можно прятать по отдельности */
  group(tag) { if (!this.tags.has(tag)) { const g = new THREE.Group(); g.name = tag; g.open = new THREE.Group(); g.closed = new THREE.Group(); g.add(g.open, g.closed); this.root.add(g); this.tags.set(tag, g); } return this.tags.get(tag); }
  geometry(attrs, index, start, count, lo, hi) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a); if (index) g.setIndex(index); g.setDrawRange(start, count);
    if (lo) { const c = new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(.5); g.boundingSphere = new THREE.Sphere(c, c.distanceTo(new THREE.Vector3(...hi)) + .01); } else g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); return g;
  }
  roomUniforms(room) {
    if (this.env.has(room)) return this.env.get(room); const q = this.data.rooms[room] || this.data.rooms[this.home], w = WINDOWS[room] || [99, 0, 0, 0, 0], hall = room === 'hall';
    const u = { tEnv: { value: null }, uEnvPos: { value: new THREE.Vector3((q.x0 + q.x1) / 2, room === 'car' ? 1.05 : 1.45, (q.z0 + q.z1) / 2) }, uEnvLo: { value: new THREE.Vector3(q.x0, 0, q.z0) }, uEnvHi: { value: new THREE.Vector3(hall ? 1.2 : q.x1, room === 'car' ? 1.4 : 2.6, q.z1) }, uG8: room === 'kitchen' ? this.lights.uCandle : this.lights.uTv, uWinA: { value: new THREE.Vector4(w[0], 0, w[3], w[4]) }, uWinB: { value: new THREE.Vector2(w[1], w[2]) }, uSnow: { value: 0 }, dirty: true };
    this.env.set(room, u); return u;
  }
  baseUniforms(room, mat) {
    const r = this.roomUniforms(room), has = !!this.tex[mat]; return { ...this.shared, uG: this.lights.uG, uGlow: this.lights.uGlow, tEnv: r.tEnv, uEnvPos: r.uEnvPos, uEnvLo: r.uEnvLo, uEnvHi: r.uEnvHi, uG8: r.uG8, uWinA: r.uWinA, uWinB: r.uWinB, uSnow: r.uSnow, tAlb: { value: has ? this.tex[mat].c : null }, tNrm: { value: has ? this.tex[mat].n : null }, uHasTex: { value: has ? 1 : 0 } };
  }
  material(c) {
    const key = [c.room, c.mat, c.two, SPECIAL[c.mat] ? c.tag : ''].join('|'); if (this.cache.has(key)) return this.cache.get(key); let m; const lm = { tL0: { value: this.lm[0] }, tL1: { value: this.lm[1] }, tL2: { value: this.lm[2] }, tDir: { value: this.lm[3] }, tTint: { value: this.lm[4] } };
    if (c.mat === 'glass' && c.tag === 'cabinet_glass') m = glassMaterial(this.baseUniforms(c.room, 'plain')); else if (c.mat === 'glass' && this.road) m = roadMaterial({ ...this.road, uFrost: { value: c.tag === 'windshield' ? .32 : .75 } }); else if (c.mat === 'glass') m = yardMaterial({ ...this.yard, tEnv: this.roomUniforms(c.room).tEnv }); else if (c.mat === 'tulle') m = tulleMaterial({ ...this.baseUniforms(c.room, 'plain'), ...lm });
    else if (c.mat === 'mirror') m = this.mirrors.material(c.tag, this.roomUniforms(c.room)); else m = surfaceMaterial({ ...this.baseUniforms(c.room, c.mat), ...lm }, { baked: true, two: !!c.two });
    this.cache.set(key, m); return m;
  }
  echoFor(mat, truth) { const key = 'echo|' + mat + '|' + truth; if (!this.cache.has(key)) { const has = !!this.tex[mat]; this.cache.set(key, echoMaterial({ ...this.echo, uWarm: this.lights.uWarm, uTruth: { value: truth ? 1 : 0 }, uInk: { value: truth ? new THREE.Vector3(1, .98, .95) : this.echo.uInk.value }, tAlb: { value: has ? this.tex[mat].c : null }, uHasTex: { value: has ? 1 : 0 } })); } return this.cache.get(key); }
  addMesh(parent, geo, mat, layer, c, order = 0) { const m = new THREE.Mesh(geo, mat); m.layers.set(layer); m.matrixAutoUpdate = false; m.renderOrder = order; m.userData.room = c.room; parent.add(m); this.meshes.push(m); return m; }
  addChunk(c) {
    const geo = this.geometry(this.data.attrs, this.data.index, c.i, c.n, c.lo, c.hi), g = this.group(c.tag || '');
    if (c.mode !== 'closed') this.addMesh(g.open, geo, this.material(c), LAYER.open, c, c.mat === 'glass' ? (this.road ? -1 : 1) : c.mat === 'tulle' ? 2 : 0);
    if (c.mode !== 'open' && c.mat !== 'glass') this.addMesh(g.closed, geo, this.echoFor(c.mat, c.mode === 'closed' || TRUTH.has(c.tag)), LAYER.closed, c);
  }
  addLines(l) { const geo = this.geometry({ position: this.data.linePos }, null, l.i, l.n), m = new THREE.LineSegments(geo, this.chalk); m.layers.set(LAYER.closed); m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData.room = l.room; if (l.mode !== 'open') { this.group(l.tag || '').closed.add(m); this.meshes.push(m); } }
  show(tag, open, closed = open) { const g = this.tags.get(tag); if (!g) throw new Error('нет предмета ' + tag); g.open.visible = open; g.closed.visible = closed; }
  shown(tag) { const g = this.tags.get(tag); return !!g && g.open.visible; }
  /* дверь вращается вокруг петли, заданной меткой с тем же именем */
  door(tag, angle, speed = 5) { let d = this.doors.get(tag); if (!d) { d = { a: 0, to: 0, speed }; this.doors.set(tag, d); } d.to = angle; d.speed = speed; return d; }
  turn(tag, a) { const g = this.tags.get(tag), p = this.data.marks[tag]; if (!g || !p) return; const q = REHUNG[tag]; g.matrixAutoUpdate = false; g.matrix.makeTranslation(p[0], p[1], q ?? p[2]).multiply(new THREE.Matrix4().makeRotationY(a)); if (q !== undefined) g.matrix.multiply(new THREE.Matrix4().makeScale(1, 1, -1)); g.matrix.multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); g.matrixWorldNeedsUpdate = true; }
  /* зеркало, которого нет в файле квартиры: прямоугольник лицом к южной стене */
  addMirror(tag, room, [x, y, z], w, h) {
    const g = new THREE.BufferGeometry(), at = (name, list, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n)), X = [-w / 2, w / 2], P = [[X[0], 0, 0, 0], [X[1], 0, 1, 0], [X[1], h, 1, 1], [X[0], h, 0, 1]];
    at('position', P.flatMap(([a, b]) => [(x + a) * MM, (y + b) * MM, z * MM, 0]), 4); at('normal', P.flatMap(() => [0, 0, 1, 0]), 4); at('color', P.flatMap(() => [1, 1, 1, .1]), 4); at('uv', P.flatMap(q => q.slice(2)), 2); at('uv1', P.flatMap(() => [0, 0]), 2); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere(); g.boundingSphere.center.set(x, y + h / 2, z); g.boundingSphere.radius = Math.hypot(w, h);
    const group = this.group(tag); this.addMesh(group.open, g, this.mirrors.material(tag, this.roomUniforms(room)), LAYER.open, { room }); this.settleNow(group);
  }
  settleNow(g) { if (!this.still.includes(g)) { g.open.matrixAutoUpdate = g.closed.matrixAutoUpdate = false; this.still = [...this.still, g]; } g.updateMatrixWorld(true); }
  /* квартира стоит на месте: пересчитываем только то, что сдвинулось (двери, плед) */
  settle() { for (const g of this.still) { const y = g.position.y; if (g.matrixWorldNeedsUpdate || this.places.get(g) !== y) { this.places.set(g, y); g.updateMatrixWorld(true); } } }
  roomAt(x, z) { for (const [name, q] of Object.entries(this.data.rooms)) if (x >= q.x0 - .08 && x <= q.x1 + .08 && z >= q.z0 - .08 && z <= q.z1 + .08) return name === 'niche' ? 'hall' : name; return null; }
  update(dt, cam) {
    const r = this.roomAt(cam.x, cam.z); if (r) this.room = r; const seen = SEEN_FROM[this.room] || [this.room]; for (const m of this.meshes) m.visible = seen.includes(m.userData.room);
    for (const [tag, d] of this.doors) if (Math.abs(d.a - d.to) > .0005) { d.a = damp(d.a, d.to, d.speed, dt); this.turn(tag, d.a); }
  }
  /* свет в точке для подвижных предметов: 6 направлений */
  probe(x, y, z, out) {
    let name = null; for (const [n, q] of Object.entries(this.data.rooms)) if (x >= q.x0 - .1 && x <= q.x1 + .1 && z >= q.z0 - .1 && z <= q.z1 + .1) { name = n; break; } const g = this.data.probes[name || this.home], P = this.light.probes, G = this.lights.uG.value, tv = name === 'kitchen' ? this.lights.uCandle.value : this.lights.uTv.value;
    const fx = clamp((x - g.x0) / (g.x1 - g.x0), 0, 1) * (g.nx - 1), fz = clamp((z - g.z0) / (g.z1 - g.z0), 0, 1) * (g.nz - 1), fy = clamp((y - g.ys[0]) / (g.ys[1] - g.ys[0]), 0, 1), i = Math.min(g.nx - 2, Math.floor(fx)), j = Math.min(g.nz - 2, Math.floor(fz)), u = fx - i, v = fz - j;
    for (const o of out) o.set(0, 0, 0);
    for (let k = 0; k < 8; k++) { const w = (k & 1 ? u : 1 - u) * (k & 2 ? v : 1 - v) * (k & 4 ? fy : 1 - fy); if (w < 1e-3) continue; const p = (g.at + (k & 4 ? g.nx * g.nz : 0) + (j + (k & 2 ? 1 : 0)) * g.nx + i + (k & 1)) * 54; for (let a = 0; a < 6; a++) for (let q = 0; q < 9; q++) { const b = P[p + a * 9 + q] / 255, e = b * b * b * w, c = q === 8 ? tv : G[q]; out[a].x += c.x * e; out[a].y += c.y * e; out[a].z += c.z * e; } }
    return out;
  }
}
