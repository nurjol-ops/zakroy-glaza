// Меню, пауза, настройки, список плёнок и найденного
import { $, el } from './ui.js';
import { story, ENDING_TEXT } from './story/index.js';
import { allCranes, CRANES, ENDINGS } from './core/save.js';
import { dressHome, lamps } from './dress.js';
const SVG = 'http://www.w3.org/2000/svg';
const NEARER = [-3.3, -2.3, -1.3, -.35, .45], LOOK = { x: .12, z: 2.35, yaw: .24, y: 1.42 };

/* буква «о» в названии моргает вместе со сценой */
function eyeLetter() {
  const s = document.createElementNS(SVG, 'svg'); s.setAttribute('viewBox', '0 0 64 52'); const add = (tag, cls, a) => { const e = document.createElementNS(SVG, tag); if (cls) e.setAttribute('class', cls); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); s.append(e); };
  add('path', 'up', { d: 'M4 34C14 18 22 12 32 12s18 6 28 22' }); add('path', '', { d: 'M4 34c10 11 18 15 28 15s18-4 28-15' }); add('circle', 'ball', { cx: 32, cy: 31, r: 9 }); add('path', 'lashes', { d: 'M12 44l-5 8M24 49l-2 9M40 49l2 9M52 44l5 8' }); const o = el('span', 'o'); o.append(s); return o;
}
export class Menu {
  constructor(app) { this.app = app; this.g = app.game; this.list = $('menuList'); this.title = $('title'); $('panelBack').addEventListener('click', () => this.back()); $('pause').addEventListener('click', () => this.pause()); $('endGo').addEventListener('click', () => { $('end').hidden = true; this.open(); }); this.step = 0; }
  /* ---------- заставка ---------- */
  drawTitle() { const t = allCranes(this.g.save) && this.g.save.endings.includes('surprise') ? ['Откр', 'й'] : ['Закр', 'й'], a = el('span'); a.append(t[0], eyeLetter(), t[1]); this.title.replaceChildren(a, el('span', '', 'глаза')); this.title.setAttribute('aria-label', t[0] + 'ой глаза'); }
  open() {
    const g = this.g, s = g.save; this.app.state = 'menu'; g.stop(); g.ui.play(false); g.input.enabled = false; this.drawTitle(); const items = [];
    if (s.begun) items.push(this.item('Продолжить', () => this.app.start(s.chapter, s.scene), s.chapter ? `${story[s.chapter].title}` : 'Пролог')); items.push(this.item(s.begun ? 'Начать сначала' : 'Начать', () => this.app.start(0, 0))); if (s.opened > 0) items.push(this.item('Плёнки', () => this.tapes())); if (s.begun) items.push(this.item('Журавлики и концовки', () => this.album())); items.push(this.item('Настройки', () => this.settings()));
    this.list.replaceChildren(...items); $('menu').hidden = false; this.scene();
  }
  close() { $('menu').hidden = true; $('panel').hidden = true; }
  item(text, fn, small) { const b = el('button', '', text); b.type = 'button'; if (small) b.append(el('small', '', small)); b.addEventListener('click', fn); return b; }
  /* коридор живёт сам: веки опускаются, и каждый раз кто-то стоит ближе */
  async scene() {
    const g = this.g; g.stage.use(g.home); dressHome(g, 1); lamps(g, { hall: .1, sky: .5, kitchen: 0, bath: 0, living: .75, kid: .9 }, { now: true }); g.setDoor('door_lida', false, true); g.stage.post.u.uFade.value = 0; g.eyes.jump(0); g.eyes.free = false; g.player.put(LOOK.x, LOOK.z, LOOK.yaw, { y: LOOK.y, pitch: -.03 }); g.player.freeze(); g.stage.lidaSeen = false; g.grown = false; if (g.sound.ctx) { g.ambience.mood({ air: .35, inside: .3 }, 2); g.track = g.sound.track('menu', { vol: .5, fade: 3 }); }
    g.every(0, () => { const t = g.flow.t; g.player.yaw = LOOK.yaw + Math.sin(t * .11) * .05; g.player.pitch = -.03 + Math.sin(t * .17) * .012; });
    try { for (;;) { await g.wait(5 + Math.random() * 4); this.title.classList.add('shut'); g.eyes.go(1, .16); if (g.mom.still) { const z = NEARER[this.step % NEARER.length]; this.step++; g.mom.still('mom_stand', Math.sin(this.step * 2.1) * .18, z, 0, { fade: 0 }); g.pulses.emit(g.mom.x, 1.3, z, { color: [1.5, .62, .3], k: 1.4, reach: 4 }); g.pulses.emit(LOOK.x, 1.1, LOOK.z, { color: [1, .3, .26], k: .8, reach: 4, speed: 7 }); } await g.wait(.75); g.eyes.go(0, .3); this.title.classList.remove('shut'); g.mom.gone(); } } catch (e) { if (e.name !== 'Stop') throw e; this.title.classList.remove('shut'); }
  }
  /* ---------- страницы ---------- */
  page(title, nodes, back) { $('panelTitle').textContent = title; $('panelBody').replaceChildren(...nodes); this.onBack = back; $('panel').hidden = false; $('panelBack').textContent = this.app.state === 'menu' ? 'Назад' : 'Играть'; $('panelBack').focus({ preventScroll: true }); }
  back() { const f = this.onBack; this.onBack = null; if (f) f(); else $('panel').hidden = true; }
  row(text, small, right, fn) { const b = el(fn ? 'button' : 'div', 'line'), a = el('span', '', text); if (fn) { b.type = 'button'; b.addEventListener('click', fn); } if (small) a.append(el('small', '', small)); b.append(a); if (right) b.append(typeof right === 'string' ? el('b', '', right) : right); return b; }
  tapes() { const s = this.g.save; this.page('Плёнки', story.map((c, i) => { const b = this.row(c.tape ? `${c.tape}. ${c.title}` : c.title, i <= s.opened ? '' : 'ещё не дошли', i <= s.opened ? 'Играть' : '', () => this.app.start(i, 0)); b.disabled = i > s.opened; return b; })); }
  album() {
    const s = this.g.save, WISH = this.g.cranes.list, crane = WISH.map(c => { const has = s.cranes.includes(c.n), r = this.row('', '', has ? '' : 'не найден'); r.firstChild.append(has ? el('span', 'wish', c.wish || '…') : `Журавлик ${c.n}`); return r; });
    this.page('Найденное', [el('p', 'note', `Журавлики: ${s.cranes.length} из ${CRANES}. Их видно и слышно только с закрытыми глазами. Можно вернуться за ними в любую плёнку.`), ...crane, ...ENDINGS.map(e => this.row(s.endings.includes(e) ? ENDING_TEXT[e][0] : 'Другой конец', s.endings.includes(e) ? ENDING_TEXT[e][1] : '', s.endings.includes(e) ? '' : 'не найден'))]);
  }
  set(k, v) { const g = this.g; g.keep({ ...g.save, opt: { ...g.save.opt, [k]: v } }); this.app.applyOptions(); }
  range(text, k, min, max) { const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = .05; i.value = this.g.save.opt[k]; i.setAttribute('aria-label', text); i.addEventListener('input', () => this.set(k, Number(i.value))); return this.row(text, '', i); }
  check(text, small, k) { const i = el('input'), r = el('label', 'line'), a = el('span', '', text); i.type = 'checkbox'; i.checked = this.g.save.opt[k]; if (small) a.append(el('small', '', small)); i.addEventListener('change', () => this.set(k, i.checked)); r.append(a, i); return r; }
  settings(back) { this.page('Настройки', [this.range('Громкость', 'vol', 0, 1), this.range('Чувствительность взгляда', 'sens', .3, 2.5), this.range('Размер подписей', 'subtitles', .85, 1.5), this.check('Голоса', 'слоги под реплики', 'voices'), this.check('Покачивание камеры', 'выключи, если укачивает', 'motion'), this.check('Лёгкая графика', `если телефон греется или тормозит. Сейчас ${this.app.stage.pace.fps} кадров в секунду`, 'lite'), this.check('Для левши', 'глаз слева, ходьба справа', 'left')], back); }
  /* ---------- пауза ---------- */
  pause() {
    const app = this.app, g = this.g; if (app.state !== 'play') { if (app.state === 'pause' && $('panel').hidden === false) this.resume(); return; } app.state = 'pause'; g.paused = true; g.input.enabled = false; g.input.release(); g.sound.pause(true); this.pausePage();
  }
  pausePage() { const g = this.g, app = this.app; this.page('Пауза', [this.row('Продолжить', '', '', () => this.resume()), this.row('Начать эту сцену заново', '', '', () => { g.sound.pause(false); app.start(g.chapter ?? g.save.chapter, g.scene ?? g.save.scene); }), this.row('Настройки', '', '', () => this.settings(() => this.pausePage())), this.row('Выйти в меню', 'игра сохранена', '', () => { g.sound.pause(false); g.paused = false; $('panel').hidden = true; this.open(); })], () => this.resume()); }
  resume() { $('panel').hidden = true; this.app.state = 'play'; this.g.paused = false; this.g.input.enabled = true; this.g.sound.pause(false); }
  /* ---------- конец ---------- */
  end(kind) {
    const g = this.g, s = g.save, left = CRANES - s.cranes.length, n = s.endings.length; this.app.state = 'end'; g.ui.play(false); g.input.enabled = false; $('endTitle').textContent = ENDING_TEXT[kind][0]; $('endText').textContent = ENDING_TEXT[kind][1];
    $('endSmall').textContent = `Концовок найдено: ${n} из ${ENDINGS.length}\n` + (kind === 'forty' && left ? `Не найдено журавликов: ${left}. Когда соберёшь все, доиграй «Сорок дней» ещё раз.` : kind === 'surprise' ? 'Спасибо, что доиграли.' : 'В «Плёнках» можно вернуться и сделать иначе.'); $('end').hidden = false; $('endGo').focus({ preventScroll: true });
  }
}

