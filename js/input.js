// Управление: пальцы, мышь, клавиатура
import { clamp } from './config.js';
import { size, point } from './screen.js';
const STICK_R = 52, TAP_MS = 220, TAP_PX = 10, HOLD_MS = 450, TOUCH_LOOK = .0052, MOUSE_LOOK = .0034;
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export class Input {
  constructor({ field, stick, knob, eye, act }, on) {
    Object.assign(this, { field, stick, knob, eyeBtn: eye, actBtn: act, on }); this.x = 0; this.y = 0; this.lookX = 0; this.lookY = 0; this.fingers = new Map(); this.keys = new Set(); this.sens = 1; this.left = false; this.on = on; this.enabled = false;
    field.addEventListener('pointerdown', e => this.down(e)); field.addEventListener('pointermove', e => this.moved(e)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(t, e => this.up(e)); field.addEventListener('contextmenu', e => e.preventDefault());
    this.hold(eye, on.eye); act.addEventListener('pointerdown', e => { e.preventDefault(); on.act(); });
    for (const [b, fn] of [[eye, on.eye], [act, on.act]]) b.addEventListener('click', e => { if (e.detail === 0) fn(); });    // нажатие с клавиатуры или из экранного чтеца
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false)); addEventListener('blur', () => this.release());
  }
  /* короткое нажатие переключает глаза, долгое действует, пока держишь */
  hold(btn, fn) { let t = 0; btn.addEventListener('pointerdown', e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* палец уже отпущен */ } t = fn() ? performance.now() : 0; }); const end = () => { if (t && performance.now() - t > HOLD_MS) fn(); t = 0; }; btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end); }
  release() { this.fingers.clear(); this.keys.clear(); this.x = this.y = 0; this.stick.classList.remove('on'); }
  isStick(e) { const k = point(e)[0] / size()[0]; return e.pointerType !== 'mouse' && (this.left ? k > .55 : k < .45); }
  down(e) {
    if (!this.enabled) return; e.preventDefault(); try { this.field.setPointerCapture(e.pointerId); } catch { /* палец уже отпущен */ } const stick = this.isStick(e) && ![...this.fingers.values()].some(f => f.stick);
    const [x, y] = point(e); this.fingers.set(e.pointerId, { stick, x0: x, y0: y, x, y, t: performance.now(), far: 0, mouse: e.pointerType === 'mouse' }); if (stick) { this.stick.style.transform = `translate(${x}px,${y}px)`; this.knob.style.transform = ''; this.stick.classList.add('on'); }
  }
  moved(e) {
    const f = this.fingers.get(e.pointerId); if (!f) return; const [x, y] = point(e), dx = x - f.x, dy = y - f.y; f.x = x; f.y = y; f.far = Math.max(f.far, Math.hypot(f.x - f.x0, f.y - f.y0));
    if (!f.stick) { const k = (f.mouse ? MOUSE_LOOK : TOUCH_LOOK) * this.sens; this.lookX -= dx * k; this.lookY -= dy * k; return; }
    let vx = f.x - f.x0, vy = f.y - f.y0; const d = Math.hypot(vx, vy); if (d > STICK_R * 1.5) { const k = 1 - STICK_R * 1.5 / d; f.x0 += vx * k; f.y0 += vy * k; vx = f.x - f.x0; vy = f.y - f.y0; this.stick.style.transform = `translate(${f.x0}px,${f.y0}px)`; }
    const m = Math.min(1, Math.hypot(vx, vy) / STICK_R), a = Math.atan2(vy, vx), v = m < .12 ? 0 : (m - .12) / .88; this.x = Math.cos(a) * v; this.y = Math.sin(a) * v; this.knob.style.transform = `translate(${Math.cos(a) * m * STICK_R}px,${Math.sin(a) * m * STICK_R}px)`;
  }
  up(e) { const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); if (f.stick) { this.x = this.y = 0; this.stick.classList.remove('on'); } else if (e.type === 'pointerup' && f.far < TAP_PX && performance.now() - f.t < TAP_MS) this.on.tap(); }
  key(e, down) {
    if (e.target instanceof HTMLInputElement) return; if (KEYS[e.code]) { if (this.enabled && down) this.keys.add(e.code); else this.keys.delete(e.code); if (this.enabled) e.preventDefault(); return; } if (!down || e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { this.on.pause(); return; } if (!this.enabled || (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter'))) return; if (e.code === 'Space') { e.preventDefault(); this.on.eye(); } else if (e.code === 'KeyE' || e.code === 'KeyF') this.on.act(); else if (e.code === 'Enter') this.on.tap(); else if (e.code === 'Digit1' || e.code === 'Digit2') this.on.pick(Number(e.code.slice(-1)) - 1);
  }
  /* направление движения: стик или клавиши */
  axis() { let x = this.x, y = this.y; for (const k of this.keys) { x += KEYS[k][0]; y += KEYS[k][1]; } const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : [x, y]; }
  look() { const r = [this.lookX, this.lookY]; this.lookX = this.lookY = 0; return r.map(v => clamp(v, -.6, .6)); }
}
