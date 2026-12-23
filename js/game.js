// Игра: связывает сцену, звук, управление и историю. Главы пишутся поверх этих методов.
import { size } from './screen.js';
import { REACH, clamp } from './config.js';
import { activeBoxes } from './core/collide.js';
import { Nav } from './core/nav.js';
import { Flow, Stop } from './core/flow.js';
import { pick } from './core/pick.js';
import { readingTime } from './core/speech.js';
import { reach, withEnding, withMemo } from './core/save.js';
import { Pulses, TINT } from './pulses.js';
import { Eyes } from './eyes.js';
import { Player } from './player.js';
import { Ambience } from './ambience.js';
import { Mom } from './mom.js';
import { Cranes } from './cranes.js';
import { story } from './story/index.js';
const DOORS = { door_lida: { box: { x0: -.45, x1: .45, z0: -4.12, z1: -4 }, open: 1.75, shut: 0 }, door_kid: { box: { x0: -1, x1: -.86, z0: 1.98, z1: 2.86 }, open: 0, shut: -1.476 }, door_kitchen: { box: { x0: -1, x1: -.86, z0: -2.32, z1: -1.43 }, open: 0, shut: 3.2 }, door_bath: { box: { x0: -1, x1: -.86, z0: -.02, z1: .77 }, open: 2.62, shut: 0, leaf: { x0: -.92, x1: -.58, z0: -.6, z1: 0 }, speed: 7 } };
const BATH = { x: -.93, z: .37, near: 1.25, away: 2.1, facing: .55 };   // м: когда дверь ванной открывается сама и когда закрывается
const FLOOR = { kitchen: 'soft', bath: 'tile', living: 'soft', hall: 'wood', kid: 'wood', lida: 'wood', car: 'soft' };
/* чьим голосом звучит реплика; her и her2 = одна и та же Лида, голосом Аси и своим */
const VOICE_OF = { door: 'door', asya: 'asya', mama: 'mama', tv: 'tv', her: 'asya', her2: 'lida', dad: 'tv' }, NAME_OF = { door: 'Лида', tv: 'Телевизор', her: 'Лида голосом Аси', her2: 'Лида своим голосом', dad: 'Папа' }, HERO = { mama: 'Мама' }, IDLE_MOM = { distance: 99, here: false, update() {}, gone() {} };
const NO_BOXES = [], PHONE = [-.69, .9, 1.41];

export class Game {
  constructor({ stage, ui, input, sound, store }) {
    Object.assign(this, { stage, ui, input, sound, store }); this.save = store.read(); this.flow = new Flow(); this.eyes = new Eyes(stage); this.pulses = new Pulses(stage.pulses); this.player = new Player(stage.cam, this.flow); this.ambience = new Ambience(this); this.mom = IDLE_MOM; this.things = new Map(); this.props = {}; this.hiddenTags = new Set(['tree']); this.doorBoxes = new Map(); this.guide = null; this.sight = 0; this.run = 0; this.skips = 0; this.grown = false; this.paused = true; this.live = false; this.onEnd = () => {}; this.onFail = () => {}; this.snowInside = false; this.extra = []; this.speaker = 0; this.callEye = false; this.wantEye = null; this.tickers = []; this.peopleReady = new Promise(ok => { this.peopleOk = ok; });
    this.eyes.onChange = shut => { sound.play(shut ? 'lids_shut' : 'lids_open', { bus: 'music', vol: .5 }); this.ui.setEye(shut, this.eyes.free, this.callEye); if (shut) this.ambience.heart = .7; }; this.player.onStep = () => this.step();
  }
  /* ---------- подготовка ---------- */
  attachHome(home, items) {
    this.home = home; this.items = items; this.stage.use(home); this.marks = home.world.data.marks; this.cols = home.world.data.cols; home.world.addMirror('mirror_bath', 'bath', [-1.52, 1.21, -.5225], .5, .6); this.stage.mirrors.place('mirror_bath', [-1.52, 1.51, -.5225], [0, 0, 1], 512); this.stage.mirrors.place('mirror_hall', [2.184, 1.15, 3.5], [-1, 0, 0]); this.stage.mirrors.place('mirror_lida', [0, 1, -7.58], [0, 0, 1], 900); this.nav = new Nav(this.cols.filter(b => b.tag !== 'tree'));
    const make = (kit, name, tag, at, turn = 0, seen) => { const a = kit.make(tag, { probeAt: .12 }); a.position.set(...at); a.rotation.y = turn; a.visible = false; if (seen) a.seen(seen); this.stage.actors.add(a); this.props[name] = a; return a; }; this.makeProp = make;
    make(items, 'mug', 'mug', this.marks.cup, .6); make(items, 'key', 'key', this.marks.key, .4, { closed: true }); make(items, 'candle', 'candle', this.marks.candle, 0, { closed: true }); make(items, 'candleFlame', 'flame', [this.marks.candle[0], this.marks.candle[1] + .1, this.marks.candle[2]], 0, { closed: true }); make(items, 'gas', 'flame', [this.marks.kettle[0], this.marks.kettle[1] - .02, this.marks.kettle[2]]); make(items, 'box', 'box', [-3.01, 1.503, 1.4], 0); make(items, 'note', 'note', [-3.5, .757, -1.6], .5); make(items, 'photo', 'photo', [0, 0, 0]); make(items, 'carkeys', 'carkeys', [0, 0, 0]); make(items, 'cassette', 'cassette', [3.4, .846, 2.2], .2); this.cranes = new Cranes(this, items);
  }
  /* машина нужна только в четвёртой главе: грузится заранее, но без спешки */
  car() {
    if (!this.carJob) this.carJob = Promise.all([this.stage.load('car'), this.peopleReady]).then(([place]) => {
      this.stage.preheat(place.world.root);
      const M = place.world.data.marks, n = M.mirror_car.map((v, i) => M.mirror_car_n[i] - v), l = Math.hypot(...n), [wx, wy, wz] = M.wheel; this.stage.mirrors.place('mirror_car', M.mirror_car, n.map(v => v / l), 512);
      const asya = this.makeProp(this.people, 'carAsya', 'asya', [.02, -.07, .95], Math.PI, { open: true, mirror: true }); asya.probeAt = .5; const hands = [-1, 1].map(s => { const h = this.makeProp(this.people, s < 0 ? 'wheelL' : 'wheelR', 'sleeve', [wx + s * .18, wy + .02, wz + .085], 0, { open: true }); h.rotation.set(-.35, Math.PI + s * .22, 0, 'YXZ'); h.scale.set(s * .86, .86, .86); return h; });
      return { place, world: place.world, lights: place.lights, road: this.stage.road, people: { asya, wheelL: hands[0], wheelR: hands[1] } };
    });
    return this.while(this.carJob);
  }
  attachPeople(kit) { this.people = kit; const hare = this.makeProp(kit, 'hare', 'hare', this.marks.hare, 2.4); hare.visible = !!this.hareHere; this.mom = new Mom(this, kit); this.makeProp(kit, 'asya', 'asya', [0, 0, 0], 0, { closed: true }); this.makeProp(kit, 'asyaHide', 'asya_hide', [0, 0, 0], 0, { closed: true }); for (const n of ['asya', 'asyaHide']) { this.props[n].uInk.value.set(.42, .7, 1.15); this.props[n].uTruth.value = .1; this.props[n].probeAt = .6; }
    for (const [n, tag] of [['lidaBody', 'lida_body'], ['lidaHead', 'lida_head'], ['eyeL', 'eye'], ['eyeR', 'eye']]) this.makeProp(kit, n, tag, [0, 0, 0], 0, { mirror: true }).probeAt = 1.2;
    for (const [n, tag] of [['sheBody', 'lida_body'], ['sheHead', 'lida_head'], ['sheEyeL', 'eye'], ['sheEyeR', 'eye']]) this.makeProp(kit, n, tag, [0, 0, 0], 0, { open: true, closed: true }).probeAt = 1.2;
    for (const [n, tag] of [['momBody', 'mom_open'], ['momFace', 'mom_face'], ['momEyeL', 'eye'], ['momEyeR', 'eye']]) this.makeProp(kit, n, tag, [0, 0, 0], 0, { open: true }).probeAt = 1.2;
  }
  /* выбор, о котором вспомнят в финале */
  remember(key, value) { this.keep(withMemo(this.save, key, value)); }
  mark(n) { const m = this.marks[n]; if (!m) throw new Error('нет метки ' + n); return m; }
  keep(s) { this.save = s; this.store.write(s); }
  /* ---------- ход истории ---------- */
  async play(chapter, scene = 0) {
    const run = ++this.run; this.flow.cancel(); this.black(1); await this.peopleReady; if (run !== this.run) return; this.live = true; let cold = true;
    while (run === this.run && chapter < story.length) {
      const ch = story[chapter], part = ch.scenes[scene]; this.chapter = chapter; this.scene = scene; this.keep(reach(this.save, chapter, scene));
      try { if (cold) { await this.prepare(ch, scene); if (run !== this.run) return; } cold = false; await part.run(this); } catch (e) { if (!(e instanceof Stop)) { this.onFail(e); return; } if (run !== this.run) return; if (this.wasCaught) { this.wasCaught = false; try { await story.caught(this); } catch (x) { if (run !== this.run) return; if (!(x instanceof Stop)) { this.onFail(x); return; } } cold = true; continue; } return; }
      if (run !== this.run) return; this.clearThings(); if (++scene >= ch.scenes.length) { scene = 0; chapter++; cold = true; }
    }
  }
  async prepare(ch, scene) { this.resetView(); await ch.dress(this, scene); this.cranes.place(this.chapter); if (scene > 0) { this.black(1); if (ch.scenes[scene].cold) await ch.scenes[scene].cold(this); } }
  resetView({ music = false } = {}) { if (!music) this.sound.stopAll(); this.reading = false; this.deaf = false; this.hero = ''; this.sheAt = null; this.clearThings(); this.ui.closeAll(); this.ui.goal(''); this.guide = null; this.sound.hush(); this.mom.gone(); this.pulses.clear(); for (const p of Object.values(this.props)) p.visible = false; this.eyes.free = false; this.eyes.blur = 0; this.extra = []; this.sight = 0; this.callEye = false; this.player.slow = 1; this.player.roll = 0; this.stage.zoom = 1; const u = this.stage.post.u; u.uThrough.value.set(0, 0, 0); u.uFlash.value = 0; u.uDouble.value = 0; }
  stop() { this.run++; this.live = false; this.flow.cancel(); this.resetView(); this.ambience.silence(.4); }
  caught() { if (this.wasCaught) return; this.wasCaught = true; this.flow.cancel(); }
  onHunt(on) { this.ambience.mood({ chase: on ? .55 : 0 }, on ? .8 : 2.5); }
  /* концовка: сохранить, показать экран и остановить историю */
  earn(kind) { this.keep(withEnding(this.save, kind)); }
  async ending(kind) { this.earn(kind); this.run++; this.live = false; this.flow.cancel(); this.ambience.silence(2); this.resetView({ music: true }); this.black(1); this.onEnd(kind); throw new Stop(); }
  /* ---------- помощники сцен ---------- */
  /* поставить игрока и дать ему управление; кадр проявляется из темноты */
  at(x, z, yaw) { this.player.put(x, z, yaw); this.player.stand(); this.fade(0, 1.2).catch(() => {}); }
  /* делать что-то каждые sec секунд до конца сцены (0 = каждый кадр); возвращает «перестать» */
  every(sec, fn, first = sec) { let t = first; const f = dt => { if (!sec) { fn(dt); return; } t -= dt; if (t <= 0) { t += sec; fn(dt); } }; this.tickers = [...this.tickers, f]; return () => { this.tickers = this.tickers.filter(q => q !== f); }; }
  hold(name, [hx, hy, hz] = [.17, -.19, -.42]) { const a = this.props[name], v = this.stage.cam.position.clone(); a.visible = true; this.letGo = this.every(0, () => { const c = this.stage.cam, t = this.flow.t; v.set(hx + Math.sin(t * 1.7) * .003, hy - Math.abs(Math.sin(this.player.way * 4.7)) * .012, hz).applyQuaternion(c.quaternion).add(c.position); a.position.copy(v); a.rotation.set(0, this.player.yaw - .5, 0); }); }
  drop(name, at, sec) { if (this.letGo) this.letGo(); this.letGo = null; const a = this.props[name], [x, y, z] = [a.position.x, a.position.y, a.position.z]; this.flow.tween(sec, k => { a.position.set(x + (at[0] - x) * k, y + (at[1] - y) * k * k, z + (at[2] - z) * k); }).catch(() => {}); }
  /* дождаться внешнего обещания, но оборваться вместе со сценой */
  while(job) { let r = null; job.then(v => { r = { v }; }, e => { r = { e }; }); return this.flow.until(() => r).then(q => { if (q.e) throw q.e; return q.v; }); }
  /* подсказка по управлению: висит, пока игрок не сделает то, о чём она говорит */
  async hint(kind, done, longest = 14) { const touch = matchMedia('(pointer: coarse)').matches, side = this.save.opt.left ? ['Правой', 'левой'] : ['Левой', 'правой'], text = { move: touch ? `${side[0]} половиной экрана идёшь, ${side[1]} смотришь` : 'WASD или стрелки: идти. Мышь с зажатой кнопкой: смотреть', act: touch ? 'Жёлтая кнопка: сделать то, на что смотришь' : 'E или жёлтая кнопка: сделать то, на что смотришь', eye: touch ? 'Кнопка с глазом: закрыть глаза. Если придержать, откроются сами' : 'Пробел: закрыть и открыть глаза' }[kind]; this.ui.hint(text); try { await this.flow.until(t => (t > 1.2 && done()) || t > longest || null); } finally { this.ui.hint(''); } }
  /* ---------- разговоры ---------- */
  name(kind) { if (kind === 'self') return HERO[this.hero] || (this.grown ? 'Лида' : 'Ася'); if (kind === 'asya') return this.asyaName ?? 'Ася'; if (kind === 'mama') return this.knowsMom ? 'Мама' : ''; return NAME_OF[kind] || ''; }
  voiceAt(kind) { return kind === 'door' ? [0, 1.3, -4.2] : kind === 'mama' && this.mom.here ? this.mom.head() : kind === 'asya' && this.asyaAt ? this.asyaAt : kind === 'tv' ? this.mark('tv') : kind === 'dad' ? PHONE : VOICE_OF[kind] && kind.startsWith('her') ? this.sheAt : null; }
  async say(kind, text, { hold = 0, vol = 1, quick = false } = {}) {
    const id = ++this.speaker, from = this.skips; this.ui.caption(kind === 'self' && this.hero ? this.hero : kind, this.name(kind), text); const who = kind === 'self' ? this.hero || (this.grown ? 'lida' : 'asya') : VOICE_OF[kind], at = this.voiceAt(kind), sec = Math.max(readingTime(text) * (quick ? .8 : 1), who ? this.sound.say(who, text, at, vol) + .35 : 0) + hold;
    if (at && who && this.eyes.shut) this.pulses.emit(at[0], at[1], at[2], { color: TINT[kind === 'mama' ? 'mom' : kind === 'asya' ? 'asya' : 'plain'], k: kind === 'asya' ? .45 : .9, reach: 3 });
    await this.flow.until(t => t >= sec || (this.skips !== from && t > .25) || this.speaker !== id); if (this.speaker === id) { this.ui.hush(); this.sound.hush(); }
  }
  async talk(lines) { for (const [kind, text, opt] of lines) { if (kind === 'wait') { await this.wait(text); continue; } await this.say(kind, text, opt); await this.wait(.12); } }
  /* мимолётная мысль: не прерывает разговор и сама никого не ждёт */
  bark(kind, text) { if (this.ui.cap.classList.contains('on')) return; this.say(kind, text).catch(e => { if (!(e instanceof Stop)) this.onFail(e); }); }
  async ask(options) { let picked = -1; this.ui.ask(options, i => { picked = i; }); this.onPick = i => { if (i < options.length) picked = i; }; this.asking = options.length; try { return await this.flow.until(() => picked >= 0 ? { i: picked } : null).then(r => r.i); } finally { this.ui.askEnd(); this.onPick = null; this.asking = 0; } }
  async card(o) { const keep = [this.player.walks, this.player.looks]; this.player.freeze(); this.sound.play('paper', { bus: 'music', vol: .4 }); let shut = false; this.reading = true; this.ui.card(o, () => { shut = true; }); try { await this.flow.until(() => shut || null); } finally { this.ui.show('card', false); this.reading = false; [this.player.walks, this.player.looks] = keep; } }
  wait(sec) { return this.flow.wait(sec); }
  until(f) { return this.flow.until(f); }
  /* ---------- цели и предметы ---------- */
  goal(text, at = null) { this.ui.goal(text); this.goalText = text; this.guide = at; if (text) this.sound.play('paper', { bus: 'music', vol: .16, rate: 1.2 }); }
  offer(id, at, label, run, opt = {}) { const t = { id, at, label, run, on: true, eyes: 'any', ...opt }; this.things.set(id, t); return t; }
  remove(id) { this.things.delete(id); }
  clearThings() { for (const [k, t] of [...this.things]) if (!t.keep) this.things.delete(k); this.target = null; this.tickers = []; this.letGo = null; this.heavy = false; }
  use(id, at, label, opt = {}) { let done = false; this.offer(id, at, label, () => { done = true; this.things.delete(id); }, { main: true, ...opt }); if (opt.guide !== false) this.guide = at; return this.flow.until(() => done || null); }
  act() { const t = this.target; if (!t || !this.player.looks || this.reading) return; Promise.resolve(t.run()).catch(e => { if (!(e instanceof Stop)) this.onFail(e); }); }
  tap() { if (this.ui.cap.classList.contains('on') && !this.asking) { this.skips++; return; } this.act(); }
  /* ---------- глаза ---------- */
  pressEye() { if (this.paused) return false; if (this.heavy) { this.onHeavy(); return true; } if (!this.eyes.free) return false; this.callEye = false; this.presses = (this.presses || 0) + 1; return this.eyes.press(); }
  freeEyes(on = true) { this.eyes.free = on; this.ui.setEye(this.eyes.want > .5, on, this.callEye); }
  /* ждём, пока игрок сам закроет или откроет глаза; кнопка пульсирует */
  async untilEyes(shut, { call = true, free = true } = {}) { this.freeEyes(free); this.callEye = call; this.wantEye = shut; this.ui.setEye(this.eyes.want > .5, free, call); try { await this.flow.until(() => (shut ? this.eyes.full : this.eyes.lid === 0) || null); } finally { this.callEye = false; this.wantEye = null; this.ui.setEye(this.eyes.want > .5, this.eyes.free, false); } }
  async fade(to, sec = 1, color) { const u = this.stage.post.u; if (color) u.uFadeC.value.set(...color); else if (to > 0 && u.uFade.value === 0) u.uFadeC.value.set(0, 0, 0); const a = u.uFade.value; await this.flow.tween(sec, k => { u.uFade.value = a + (to - a) * k; }); }
  black(on = 1) { this.stage.post.u.uFade.value = on; this.stage.post.u.uFadeC.value.set(0, 0, 0); }
  /* ---------- мир ---------- */
  setDoor(tag, open, now = false) { const d = DOORS[tag], w = this.home.world; const q = w.door(tag, open ? d.open : d.shut, tag === 'door_lida' ? 1.6 : d.speed || 5); if (now) { q.a = q.to; w.turn(tag, q.a); } if (open) { if (d.leaf) this.doorBoxes.set(tag, d.leaf); else this.doorBoxes.delete(tag); } else if (d.leaf) this.doorBoxes.delete(tag); else this.doorBoxes.set(tag, { ...d.box, wall: 1 }); this.boxKey = null; if (!now) this.sound.play(open ? 'door_open' : 'door_shut', { at: this.mark(tag), vol: tag === 'door_bath' ? .35 : .9 }); }
  /* дверь ванной открывается сама, когда к ней подходят, и закрывается, когда уходят */
  bathDoor() {
    if (this.stage.world !== this.home.world || this.paused) return; const p = this.player, dx = BATH.x - p.x, dz = BATH.z - p.z, d = Math.hypot(dx, dz), inside = this.stage.world.room === 'bath', facing = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (d || 1);
    const want = this.bathOpen ? inside || d < BATH.away : inside || (p.walks && d < BATH.near && facing > BATH.facing); if (want !== !!this.bathOpen) { this.bathOpen = want; this.setDoor('door_bath', want); }
  }
  boxes() { if (this.stage.world !== this.home.world) return NO_BOXES; const shut = this.eyes.shut, key = shut + '|' + this.extra.length; if (this.boxKey !== key) { this.boxKey = key; this.boxList = activeBoxes(this.cols, shut, this.hiddenTags, [...this.doorBoxes.values(), ...this.extra]); } return this.boxList; }
  walls() { return this.boxes().filter(b => b.wall); }
  step() { const room = this.stage.world.room, kind = this.snowInside && room === 'hall' ? 'snow' : FLOOR[room] || 'wood', p = this.player, shut = this.eyes.shut; this.sound.play(`step_${kind}${1 + Math.floor(Math.random() * 3)}`, { bus: 'music', vol: (kind === 'snow' ? .3 : .24) * (shut ? .8 : 1), rate: .94 + Math.random() * .12 }); if (shut) this.pulses.emit(p.x, .06, p.z, { color: TINT.plain, k: .5, reach: 1.7, speed: 3.2 }); }
  buzz(ms) { if (this.touched && navigator.vibrate) { try { navigator.vibrate(ms); } catch { /* вибрация не обязательна */ } } }
  /* ---------- кадр ---------- */
  update(dt) {
    this.flow.update(dt); this.eyes.update(dt); this.sound.eyes(this.eyes.lid); const shut = this.eyes.shut; this.player.update(dt, this.input, this.boxes(), shut); if (!this.reading) this.mom.update(dt); this.ambience.update(dt); this.pulses.update(dt); for (const f of this.tickers) f(dt); this.bathDoor(); this.findTarget(shut);
    this.sound.listen(this.player.x, this.player.y, this.player.z, this.player.yaw); this.stage.echo.uNear.value = .5 + this.sight * .5; const u = this.stage.post.u; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 1.6);
  }
  findTarget(shut) {
    const p = this.player, c = Math.cos(p.pitch), dir = [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c], busy = !p.looks || this.reading || this.asking; const t = busy ? null : pick(this.things.values(), [p.x, p.y, p.z], dir, shut, REACH); this.target = t; this.ui.setAct(t ? t.label : null); this.ui.setMark(t ? this.project(t.at) : null);
  }
  project([x, y, z]) { const [w, h] = size(), v = (this.tmp || (this.tmp = this.stage.cam.position.clone())).set(x, y, z).project(this.stage.cam); if (v.z > 1) return null; return [clamp((v.x * .5 + .5) * w, 20, w - 20), clamp((-v.y * .5 + .5) * h, 20, h - 20)]; }
}
