// Сцена целиком: загрузка, порядок проходов, подстройка разрешения под телефон
import { size } from '../screen.js';
import { Loader, unpackScene, probeBytes } from '../assets.js';
import { MAX_PULSES } from '../config.js';
import { Lights } from './lights.js';
import { Mirrors } from './mirror.js';
import { Post } from './post.js';
import { World } from './world.js';
import { Kit } from './actors.js';
import { LAYER } from './layers.js';
import { chalkMaterial, echoUniforms } from './echo.js';
import { yardUniforms } from './yard.js';
import { roadUniforms } from './road.js';
import { Pace } from '../core/pace.js';
const THREE = window.THREE;
const NO_TEXTURE = new Set(['plain', 'glass', 'mirror', 'tulle']), CRISP = new Set(['parquet', 'carpet', 'runner', 'decal', 'lino', 'tile', 'metlakh', 'wallHall', 'wallKid', 'wallLive']);
const SIGN_RECT = [1408, 1152, 256, 128];       // дорожный знак «41» в атласе наклеек
const BREATH = 60;                                // мс работы подряд при первом показе
const SHARP = 780, SHARP_LITE = 540;                              // точек по короткой стороне: на телефоне больше не заметно, а кадр дорожает вдвое

export class Stage {
  constructor(canvas, onProgress) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!this.r.capabilities.isWebGL2) throw new Error('Нужен WebGL 2: обновите браузер');
    this.r.autoClear = true; this.r.setClearColor(0, 1); this.r.info.autoReset = false; this.loader = new Loader('data/', onProgress); this.loader.upload = t => this.r.initTexture(t); this.scene = new THREE.Scene(); this.scene.autoUpdate = false; this.cam = new THREE.PerspectiveCamera(64, 1, .03, 60); this.cam.rotation.order = 'YXZ'; this.cam.layers.enable(0);
    this.shared = { uTime: { value: 0 }, uHead: { value: new THREE.Vector4(0, 0, 0, 0) }, uHeadCol: { value: new THREE.Vector3(1.5, 1.25, .9) }, uCold: { value: 0 }, uGold: { value: 0 }, uNormK: { value: 1 }, uEnvOn: { value: 0 } };
    this.pulses = Array.from({ length: MAX_PULSES }, () => ({ p: new THREE.Vector4(), c: new THREE.Vector4() })); this.echo = echoUniforms({ uTime: this.shared.uTime, uPulse: { value: this.pulses.map(q => q.p) }, uPulseC: { value: this.pulses.map(q => q.c) }, uNear: { value: .5 }, uFade: { value: 1 } }); this.yard = yardUniforms({ uTime: this.shared.uTime, uHead: this.shared.uHead });
    this.mirrors = new Mirrors({ uTime: this.shared.uTime, uCold: this.shared.uCold }); this.post = new Post(this.r); this.envCam = new THREE.PerspectiveCamera(90, 1, .05, 30); this.envQueue = []; this.lid = 0; this.actorUniforms = Object.fromEntries(['tEnv', 'uEnvPos', 'uEnvLo', 'uEnvHi', 'uWinA', 'uWinB', 'uSnow', 'uG8', 'uG', 'uGlow'].map(k => [k, { value: null }])); this.warm = { value: null }; this.pace = new Pace(); this.onScale = () => {}; this.lite = false; this.actors = new THREE.Group(); this.scene.add(this.actors); this.mirrorLayers = [LAYER.open, LAYER.mirrorOnly];
  }
  async materials(names) {
    const aniso = Math.min(8, this.r.capabilities.getMaxAnisotropy()), flat = new THREE.DataTexture(new Uint8Array([128, 128, 150]), 1, 1, THREE.RGBFormat); flat.needsUpdate = true; this.tex = this.tex || {};
    await Promise.all(names.filter(n => !NO_TEXTURE.has(n) && !this.tex[n]).map(async n => { const [c, nr] = await Promise.all([this.loader.texture(`tex/${n}.jpg`, { aniso: CRISP.has(n) ? aniso : 2 }), n === 'decal' ? flat : this.loader.texture(`tex/${n}_n.jpg`, { aniso: CRISP.has(n) ? Math.min(4, aniso) : 1 })]); this.tex[n] = { c, n: nr }; }));
  }
  async load(name) {
    const [raw, light, ...lm] = await Promise.all([this.loader.json(name + '.json'), this.loader.json(name + '_lm.json'), ...[0, 1, 2, 3, 4].map(i => this.loader.texture(`${name}_lm_${i}.jpg`, { clamp: true, mip: false }))]); const data = await unpackScene(raw); await this.materials([...new Set(data.chunks.map(c => c.mat))]);
    const road = name === 'car' ? this.road = roadUniforms(this.shared, this.tex.decal.c, SIGN_RECT) : null, lights = new Lights(light.scale), world = new World({ data, light: probeBytes(light), lm, tex: this.tex, shared: this.shared, lights, yard: this.yard, road, echo: this.echo, chalk: this.chalk || (this.chalk = chalkMaterial(this.echo)), mirrors: this.mirrors }); return { name, world, lights };
  }
  /* набор подвижных образцов: люди или мелочи */
  async kit(name) { const data = await unpackScene(await this.loader.json(name + '.json')); await this.materials([...new Set(data.chunks.map(c => c.mat))]); return new Kit(data, this); }
  /* общие для всех подвижных предметов значения подменяются при смене комнаты */
  bindActors() { const w = this.world, u = w.roomUniforms(w.room), a = this.actorUniforms; for (const k of ['tEnv', 'uEnvPos', 'uEnvLo', 'uEnvHi', 'uWinA', 'uWinB', 'uSnow', 'uG8']) a[k].value = u[k].value; a.uG.value = this.lights.uG.value; a.uGlow.value = this.lights.uGlow.value; this.warm.value = this.lights.uWarm.value; }
  use(place) { if (this.place) this.scene.remove(this.place.world.root); this.place = place; this.world = place.world; this.lights = place.lights; this.scene.add(place.world.root); this.refreshEnv(); }
  /* отражения комнат переснимаются по одной грани за кадр */
  refreshEnv(rooms) { const w = this.world; for (const [room, u] of w.env) if (!rooms || rooms.includes(room)) { if (!u.rt) { u.rt = new THREE.WebGLCubeRenderTarget(128, { format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); } this.envQueue = this.envQueue.filter(q => q[0] !== room); for (let f = 0; f < 6; f++) this.envQueue.push([room, f, w]); } }
  envFace() {
    const [room, face, w] = this.envQueue.shift(); if (w !== this.world) return; const u = w.env.get(room), D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][face], c = this.envCam; c.up.set(0, face === 2 || face === 3 ? 0 : -1, face === 2 ? 1 : face === 3 ? -1 : 0); c.position.copy(u.uEnvPos.value); c.lookAt(c.position.x + D[0], c.position.y + D[1], c.position.z + D[2]); c.fov = -90; c.updateProjectionMatrix(); c.layers.set(LAYER.open); c.updateMatrixWorld(true);
    const was = this.shared.uEnvOn.value, vis = this.actors.visible, head = this.shared.uHead.value.w; this.shared.uEnvOn.value = 0; this.shared.uHead.value.w = 0; this.actors.visible = false; const held = u.tEnv.value; u.tEnv.value = null; const seen = w.meshes.map(m => m.visible); for (const m of w.meshes) m.visible = m.userData.room === room || m.userData.room === 'hall'; this.r.setRenderTarget(u.rt, face); this.r.clear(); u.rt.texture.generateMipmaps = face === 5; this.r.render(this.scene, c); w.meshes.forEach((m, i) => { m.visible = seen[i]; }); u.tEnv.value = held; this.shared.uEnvOn.value = was; this.shared.uHead.value.w = head; this.actors.visible = vis; if (face === 5) { u.tEnv.value = u.rt.texture; if (![...w.env.values()].some(q => !q.tEnv.value)) this.shared.uEnvOn.value = 1; }
  }
  resize() {
    const [w, h] = size(), dpr = devicePixelRatio || 1, k = Math.min(dpr, (this.lite ? SHARP_LITE : SHARP) / Math.min(w, h)), canvas = this.r.domElement; if (canvas.width !== Math.floor(w * k) || canvas.height !== Math.floor(h * k)) { this.r.setPixelRatio(k); this.r.setSize(w, h, false); } const s = k * this.pace.scale, W = Math.max(64, Math.round(w * s)), H = Math.max(64, Math.round(h * s)); this.post.resize(W, H, this.lite ? 2 : 4); this.cam.aspect = w / h; this.baseFov = w > h ? 62 : 76; this.fov = 0; this.applyZoom(); this.size = [W, H];
  }
  /* медленный наезд: 1 = обычный угол зрения */
  applyZoom() { const f = this.baseFov / (this.zoom || 1); if (f === this.fov) return; this.fov = f; this.cam.fov = f; this.cam.updateProjectionMatrix(); }
  /* если телефон не успевает, картинка становится чуть мельче, а не дёрганой */
  adapt(ms) { const k = this.pace.add(ms); if (k === null) return; this.resize(); this.onScale(k); }
  /* первый показ предмета на телефоне стоит долгой паузы, поэтому всё заранее рисуется в крошечную картинку */
  preheat(root) { for (const part of this.heat(root)) void part; }
  /* то же самое с передышками: телефон не замирает на несколько секунд, пока игра открывается */
  async preheatGently(root, onPart = () => {}) { let last = performance.now(); for (const done of this.heat(root)) { onPart(done); if (performance.now() - last < BREATH) continue; await new Promise(ok => requestAnimationFrame(ok)); last = performance.now(); } }
  /* рисует по одному материалу за шаг и отдаёт, какая доля готова */
  *heat(root) {
    if (this.world) this.bindActors();
    const rt = this.tiny || (this.tiny = new THREE.WebGLRenderTarget(16, 16)), was = [], cam = this.cam.clone(), alone = new THREE.Scene(), home = root.parent; cam.layers.enableAll(); root.traverse(o => { was.push([o, o.visible, o.frustumCulled, o.layers.mask]); o.visible = true; o.frustumCulled = false; if (o.isMesh || o.isLine) o.layers.enable(LAYER.open); });
    const seen = was.filter(([o]) => o.isMesh || o.isLine).map(([o]) => [o, o.layers.mask]), kinds = [...new Set(seen.map(([o]) => o.material))]; alone.autoUpdate = false; root.updateMatrixWorld(true); alone.add(root);
    try { for (const [i, kind] of kinds.entries()) { for (const [o, mask] of seen) o.layers.mask = o.material === kind ? mask : 0; this.r.setRenderTarget(rt); this.r.render(alone, cam); this.r.setRenderTarget(null); yield (i + 1) / kinds.length; } }
    finally { if (home) home.add(root); else alone.remove(root); for (const [o, v, f, m] of was) { o.visible = v; o.frustumCulled = f; o.layers.mask = m; } }
  }
  nearBath(p) { return this.world.room === 'bath' || (this.world.room === 'hall' && p.x < .4 && p.z > -.6 && p.z < 1.4 && this.world.shown('mirror_bath')); }
  frame(dt, { ms = 0 } = {}) {
    this.applyZoom(); const r = this.r, u = this.shared; u.uTime.value = (u.uTime.value + dt) % 3600; this.post.u.uTime.value = u.uTime.value; this.lights.update(dt, u.uTime.value); this.cam.updateMatrixWorld(true); const cp = this.cam.getWorldPosition(this.tmp || (this.tmp = new THREE.Vector3())); this.world.update(dt, cp); this.bindActors(); this.world.settle(); this.actors.updateMatrixWorld(); for (const a of this.actors.children) if (a.update) a.update(dt); if (ms) this.adapt(ms); r.info.reset();
    for (let i = 0; i < (this.shared.uEnvOn.value ? 1 : 6) && this.envQueue.length; i++) this.envFace(); const lid = this.lid; this.post.u.uLid.value = lid;
    if (lid < 1) { if (this.world.room === 'hall' && this.world.shown('mirror_hall')) this.mirrors.render(r, this.scene, this.cam, 'mirror_hall', this.mirrorLayers); if (this.nearBath(cp)) this.mirrors.render(r, this.scene, this.cam, 'mirror_bath', this.mirrorLayers); if (this.world.room === 'car') this.mirrors.render(r, this.scene, this.cam, 'mirror_car', [LAYER.open, LAYER.mirrorOnly]); if ((this.world.room === 'lida' || this.lidaSeen) && this.mirrors.list.has('mirror_lida')) this.mirrors.render(r, this.scene, this.cam, 'mirror_lida', this.mirrorLayers); this.cam.layers.set(LAYER.open); r.setRenderTarget(this.post.open); r.clear(); r.render(this.scene, this.cam); }
    if (lid > 0) { this.cam.layers.set(LAYER.closed); r.setRenderTarget(this.post.closed); r.clear(); r.render(this.scene, this.cam); }
    this.post.render();
  }
}
