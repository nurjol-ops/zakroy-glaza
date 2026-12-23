// Запуск: загрузка, цикл кадров, старт глав, настройки, ошибки
import { SAVE_KEY, OLD_SAVE_KEY } from './config.js';
import { Store } from './core/save.js';
import { Trail } from './core/trail.js';
import { Pace, tooSoon, MIN_SCALE } from './core/pace.js';
import { Stage } from './render/stage.js';
import { Ui, $ } from './ui.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { Game } from './game.js';
import { Menu } from './menu.js';
import { story } from './story/index.js';
import { wide } from './screen.js';
const SHRINK = [1, .5, .25];                 // во сколько раз мельче картинки, если телефон закрывал игру сам
const SCALE_KEY = 'close-your-eyes-scale', TRAIL_KEY = 'close-your-eyes-trail', MAX_STEP = .05, LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const storage = () => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw new Error('хранилище закрыто'); } }; } };

function fail(e) { console.error(e); $('failText').textContent = e && e.message ? e.message : 'Неизвестная ошибка'; $('boot').hidden = true; $('menu').hidden = true; $('fail').hidden = false; }
$('failGo').addEventListener('click', () => location.reload());

class App {
  constructor() {
    if (!window.THREE) throw new Error('Не загрузилась графическая библиотека. Проверьте интернет.'); this.state = 'boot'; const ui = new Ui(), canvas = $('view'); this.trail = new Trail(storage(), TRAIL_KEY); this.stage = new Stage(canvas, k => { $('bar').style.transform = `scaleX(${k})`; if (!this.ready && k < 1) this.trail.at(`загрузка ${Math.round(k * 10)}0%`); });
    const input = new Input({ field: $('field'), stick: $('stick'), knob: $('knob'), eye: $('eye'), act: $('act') }, { eye: () => this.touch() && this.game.pressEye(), act: () => this.touch() && this.game.act(), tap: () => this.game.tap(), pause: () => this.menu.pause(), pick: i => { if (this.game.onPick) this.game.onPick(i); } });
    this.game = new Game({ stage: this.stage, ui, input, sound: new Sound(), store: new Store(storage(), { now: SAVE_KEY, old: OLD_SAVE_KEY }) }); this.menu = new Menu(this); this.game.onEnd = k => this.menu.end(k); this.game.onFail = e => { this.state = 'fail'; fail(e); }; this.last = 0; this.tick = 0; if (this.trail.fell) this.lighter();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!document.hidden) this.trail.lost('видеокарта'); this.state = 'fail'; this.game.sound.pause(true); fail(new Error('Телефон отобрал у игры видеокарту. Прогресс сохранён, начните ещё раз.')); });
  }
  /* размер картинки, подобранный в прошлый раз, чтобы не тормозить в начале каждой игры */
  pace() { const area = storage(), seen = Number(area.getItem(SCALE_KEY)); this.stage.pace = new Pace(seen >= MIN_SCALE && seen < 1 ? seen : 1); this.stage.onScale = k => { try { area.setItem(SCALE_KEY, String(k)); } catch { /* не запомнится, подберём заново */ } }; }
  /* в прошлый раз телефон закрыл игру сам: картинки мельче, и видно, на чём это случилось */
  lighter() { const g = this.game, s = g.save; g.keep({ ...s, opt: { ...s.opt, lite: true } }); const where = this.trail.fell === 'игра' ? `глава ${s.chapter}, сцена ${s.scene + 1}` : this.trail.fell; $('bootText').textContent = `Прошлый раз телефон закрыл игру (${where}). Запускаю полегче…`; const note = $('lighter'); note.textContent = `Лёгкий режим ${this.trail.level}: прошлый раз игра закрылась (${where}).`; note.hidden = false; }
  touch() { this.game.touched = true; return true; }
  async boot() {
    const { stage, game, trail } = this; this.applyOptions(); stage.loader.shrink = SHRINK[trail.level]; addEventListener('pagehide', () => trail.rest()); addEventListener('pageshow', () => trail.wake()); document.addEventListener('visibilitychange', () => { if (document.hidden) trail.rest(); else trail.wake(); }); const sounds = game.sound.fetch(stage.loader), [home, items] = await Promise.all([stage.load('home'), stage.kit('items'), sounds]); game.attachHome(home, items); await stage.preheatGently(home.world.root, k => trail.at(`первый показ ${Math.ceil(k * 10)}0%`)); this.pace(); stage.resize(); stage.post.preheat(stage.tiny); addEventListener('resize', () => stage.resize()); addEventListener('pointerup', () => game.sound.wake()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.menu.pause(); else if (this.state === 'menu') game.sound.pause(document.hidden); });
    window.dispatchEvent(new Event('game-ready')); this.menu.open(); game.paused = false; requestAnimationFrame(t => { this.last = t; this.loop(t); }); $('boot').classList.add('gone'); setTimeout(() => { $('boot').hidden = true; }, 800); trail.at('люди'); const people = await stage.kit('people'); game.attachPeople(people); stage.preheat(stage.actors); game.peopleOk(); this.ready = true; trail.at(this.state === 'play' ? 'игра' : 'меню');
  }
  applyOptions() { const g = this.game, o = g.save.opt; if (!o.lite && this.trail.level) this.trail.forget(); if (this.stage.lite !== o.lite) { this.stage.lite = o.lite; if (this.stage.world) this.stage.resize(); } g.sound.setVolume(o.vol); g.sound.voices = o.voices; g.input.sens = o.sens; g.input.left = o.left; g.player.motion = o.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches; document.documentElement.dataset.hand = o.left ? 'left' : 'right'; document.documentElement.style.setProperty('--caption-scale', o.subtitles); }
  start(chapter, scene) {
    const g = this.game; g.sound.start(); if (g.track) { g.track.stop(1); g.track = null; } wide();
    this.menu.close(); $('end').hidden = true; g.stop(); g.black(1); g.paused = false; g.stage.use(g.home); this.state = 'play'; this.trail.at('игра'); g.input.enabled = true; g.input.release(); g.ui.play(true); const n = Math.min(Math.max(chapter, 0), story.length - 1); g.play(n, Math.min(scene, story[n].scenes.length - 1)).catch(e => { this.state = 'fail'; fail(e); });
  }
  loop(now) {
    if (this.state === 'fail') return; requestAnimationFrame(t => this.loop(t)); const ms = now - this.last; if (tooSoon(ms)) return; const dt = Math.min(MAX_STEP, Math.max(.001, ms / 1000)); this.last = now; if (this.state === 'pause' || this.state === 'end') { if (this.tick++ % 12 === 0 && this.state === 'pause') this.stage.frame(0); return; }
    try { for (let i = 0; i < this.game.flow.rate; i++) this.game.update(dt); this.stage.frame(dt, { ms: this.game.flow.rate === 1 ? ms : 0 }); } catch (e) { this.state = 'fail'; fail(e); }
  }
}
let app; try { app = new App(); if (LOCAL) self.dbg = app; app.boot().catch(fail); } catch (e) { fail(e); }
