// Звук: загрузка, шины, объёмные источники, петли, голоса из слогов
import { clamp } from './config.js';
import { syllables } from './core/speech.js';
const PAD = .25;                      // запас по краям петли в файле
const SILENT = { live: false, stop() {}, to() {}, move() {} };
const VOICE = { asya: .5, lida: .42, door: .75, mama: .5, tv: .4 };
const FIRST = ['sprite', 'air', 'inside', 'hum', 'storm', 'dread'];

export class Sound {
  constructor() { this.ctx = null; this.raw = new Map(); this.buffers = new Map(); this.jobs = new Map(); this.volume = .9; this.voices = true; this.lid = 0; this.speaking = []; this.alive = new Set(); }
  async fetch(loader) { this.meta = await loader.json('snd/sounds.json'); await Promise.all([...Object.keys(this.meta.files), 'sprite'].map(async n => { this.raw.set(n, await loader.bytes(`snd/${n}.mp3`)); })); }
  /* вызывается только из нажатия: иначе телефон не даст звук */
  start() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let c; try { c = new AC({ latencyHint: 'interactive' }); } catch (e) { console.warn('звук недоступен', e); return; }
    if (navigator.audioSession) navigator.audioSession.type = 'playback';                        // айфон: играть, даже если рычажок стоит на «без звука»
    this.ctx = c; this.master = c.createGain(); this.master.gain.value = this.volume; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2; this.master.connect(comp); comp.connect(c.destination);
    this.air = c.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 18000; this.air.connect(this.master);
    this.bus = { world: this.gain(1, this.master), air: this.gain(1, this.air), head: this.gain(0, this.master), voice: this.gain(1, this.master), music: this.gain(1, this.master) };
    for (const n of FIRST) this.decode(n);
  }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  decode(name) {
    if (this.jobs.has(name)) return this.jobs.get(name); const raw = this.raw.get(name); if (!raw) return Promise.reject(new Error('нет звука ' + name));
    const job = new Promise((ok, no) => { const p = this.ctx.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); }).then(b => { this.buffers.set(name, b); this.raw.delete(name); return b; }); job.catch(e => console.warn('звук не читается', name, e)); this.jobs.set(name, job); return job;
  }
  setVolume(v) { this.volume = clamp(v, 0, 1); if (this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .05); }
  pause(on) { this.hushed = on; if (!this.ctx) return; (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  /* айфон глушит игру после звонка и будит звук только из касания */
  wake() { if (this.ctx && !this.hushed && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  /* k = насколько закрыты глаза: улица глохнет, слышно собственную кровь */
  eyes(k) { if (!this.ctx || Math.abs(k - this.lid) < .01) return; this.lid = k; const t = this.ctx.currentTime; this.air.frequency.setTargetAtTime(k > .5 ? 620 : 18000, t, .12); this.bus.head.gain.setTargetAtTime(k > .5 ? 1 : 0, t, .15); }
  listen(x, y, z, yaw) {
    if (!this.ctx) return; const L = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(x, y, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  output(bus, at, vol, near = 1.1) {
    const g = this.ctx.createGain(); g.gain.value = vol; if (!at) { g.connect(this.bus[bus]); return { g }; }
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = near; p.rolloffFactor = 1.25; p.maxDistance = 30; this.move(p, at); g.connect(p); p.connect(this.bus[bus]); return { g, p };
  }
  move(p, [x, y, z]) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  /* короткий звук из общего файла */
  play(name, { at = null, vol = 1, rate = 1, bus = 'world', delay = 0, near } = {}) {
    const q = this.meta && this.meta.sprite[name], buf = this.buffers.get('sprite'); if (!q && this.meta) throw new Error('нет звука ' + name); if (!this.ctx || !buf) return SILENT;
    const s = this.ctx.createBufferSource(), o = this.output(bus, at, vol, near); s.buffer = buf; s.playbackRate.value = rate; s.connect(o.g); s.start(this.ctx.currentTime + delay, q[0] + this.shift(buf), q[1]); return this.handle(s, o);
  }
  /* некоторые браузеры оставляют в начале mp3 лишнюю тишину кодировщика */
  shift(buf) { if (this.lag === undefined) { const d = buf.getChannelData(0), from = Math.floor(.08 * buf.sampleRate); let i = from; while (i < d.length && Math.abs(d[i]) < .02) i++; const first = Object.values(this.meta.sprite)[0][0]; this.lag = clamp(i / buf.sampleRate - first, 0, .06); } return this.lag; }
  handle(s, o) {
    const c = this.ctx, h = { live: true, to: (v, sec = .5) => { o.g.gain.cancelScheduledValues(c.currentTime); o.g.gain.setTargetAtTime(v, c.currentTime, Math.max(.01, sec / 3)); }, stop: (sec = .3) => { if (!h.live) return; h.live = false; h.to(0, sec); try { s.stop(c.currentTime + sec + .1); } catch { /* уже остановлен */ } }, move: at => { if (o.p) this.move(o.p, at); } };
    this.alive.add(h); s.onended = () => { h.live = false; this.alive.delete(h); o.g.disconnect(); if (o.p) o.p.disconnect(); }; return h;
  }
  /* длинный файл: петля или музыка; пока он распаковывается, ручка уже работает */
  track(name, { at = null, vol = 1, bus = 'music', fade = 1, loop, rate = 1, near } = {}) {
    if (!this.ctx) return SILENT; const m = this.meta.files[name]; if (!m) throw new Error('нет трека ' + name); let real = null, dead = false, last = vol, where = at;
    const h = { live: true, to: (v, sec) => { last = v; if (real) real.to(v, sec); }, move: p => { where = p; if (real) real.move(p); }, stop: sec => { dead = true; h.live = false; if (real) real.stop(sec); } };
    this.alive.add(h); this.decode(name).then(buf => { if (dead) { this.alive.delete(h); return; } const s = this.ctx.createBufferSource(), o = this.output(bus, where, 0, near), pad = m.loop ? PAD : 0; s.buffer = buf; s.playbackRate.value = rate; if (loop === undefined ? m.loop : loop) { s.loop = true; s.loopStart = pad; s.loopEnd = pad + m.len; } s.connect(o.g); s.start(0, pad); real = this.handle(s, o); this.alive.delete(real); this.alive.add(h); real.to(last, fade); s.addEventListener('ended', () => { h.live = false; this.alive.delete(h); }); }).catch(() => { h.live = false; }); return h;
  }
  /* реплика: слоги под текст; возвращает длительность */
  say(who, text, at = null, vol = 1) {
    const { list, length } = syllables(text); this.hush(); if (this.ctx && this.voices && VOICE[who]) this.speaking = list.map(s => this.play(`${who}_${s.index}`, { at, bus: 'voice', vol: VOICE[who] * vol, rate: s.rate, delay: s.at, near: 1.6 })); return length;
  }
  /* сцена кончилась: всё, что ещё звучит или ждёт своей очереди, уходит вместе с ней */
  stopAll(sec = .4) { for (const h of [...this.alive]) h.stop(sec); this.alive.clear(); this.speaking = []; }
  hush() { for (const h of this.speaking) h.stop(.05); this.speaking = []; }
}
