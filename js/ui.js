// Всё, что рисуется поверх сцены: подписи, цели, записки, замок, запотевшее зеркало
import { size } from './screen.js';
import { DEC, ATLAS } from './atlas.js';
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const WHO = { self: 'self', door: 'door', asya: 'asya', mama: 'mama', tv: 'tv', her: 'asya', her2: 'self', dad: 'tv', think: 'think' };

export class Ui {
  constructor() {
    this.goalEl = $('goal'); this.cap = $('caption'); this.who = $('who'); this.line = $('line'); this.act = $('act'); this.actText = $('actText'); this.eye = $('eye'); this.mark = $('mark'); this.choice = $('choice'); this.hud = $('hud'); this.shade = $('shade'); this.tape = $('tape'); this.actLabel = null; this.goalTimer = 0; this.back = null;
  }
  show(id, on) { $(id).hidden = !on; }
  /* эпоха: до зеркала почерк детский, после взрослый */
  era(grown) { document.documentElement.dataset.era = grown ? 'grown' : 'child'; }
  hint(text) { const h = $('hint'); h.classList.toggle('on', !!text); if (text) h.textContent = text; }
  play(on) { this.hud.classList.toggle('on', on); }
  goal(text) { this.goalEl.classList.remove('fresh'); this.goalEl.textContent = text || ''; if (text) { void this.goalEl.offsetWidth; this.goalEl.classList.add('fresh'); } }
  caption(kind, name, text) { this.cap.dataset.who = WHO[kind] || 'think'; this.who.textContent = name || ''; this.who.hidden = !name; this.line.textContent = text; this.cap.classList.add('on'); }
  hush() { this.cap.classList.remove('on'); }
  setAct(label) { if (label === this.actLabel) return; this.actLabel = label; this.act.classList.toggle('on', !!label); this.act.disabled = !label; if (label) this.actText.textContent = label; }
  setMark(p) { this.mark.classList.toggle('on', !!p); if (p) this.mark.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; }
  setEye(shut, free, call) { this.eye.classList.toggle('shut', shut); this.eye.classList.toggle('on', free); this.eye.classList.toggle('call', !!call && free); this.eye.setAttribute('aria-pressed', String(shut)); this.eye.setAttribute('aria-label', shut ? 'Открыть глаза' : 'Закрыть глаза'); this.eye.disabled = !free; }
  ask(options, done) { this.choice.replaceChildren(...options.map((t, i) => { const b = el('button', 'pick', t); b.type = 'button'; b.addEventListener('click', () => done(i)); return b; })); this.choice.classList.add('on'); }
  askEnd() { this.choice.classList.remove('on'); this.choice.replaceChildren(); }
  tapeCard(n, title, sub) { this.tape.replaceChildren(el('p', 'tape-n', n), el('p', 'tape-t', title), ...(sub ? [el('p', 'tape-s', sub)] : [])); this.tape.classList.add('on'); }
  tapeOff() { this.tape.classList.remove('on'); }
  /* кусок атласа наклеек как картинка; в файле он хранится вверх ногами */
  cut(name, width) { const [x, y, w, h] = DEC[name], k = width / w, box = el('div', 'cut'); box.style.cssText = `width:${width}px;height:${h * k}px;background-size:${ATLAS * k}px;background-position:${-x * k}px ${-(ATLAS - y - h) * k}px`; return box; }
  card({ img, text, hand, wide = 320, name = 'Записка' }, done) {
    const c = $('card'), body = $('cardBody'), [sw, sh] = size(), w = Math.min(wide, sw * .78, (sh * .56) * (img ? DEC[img][2] / DEC[img][3] : 1)); body.replaceChildren(); if (img) { const i = this.cut(img, w); i.setAttribute('role', 'img'); i.setAttribute('aria-label', name); body.append(i); } if (text) body.append(el('p', hand ? 'hand' : 'plain', text)); this.open(c, done);
  }
  open(node, done) { this.back = document.activeElement; node.hidden = false; const x = node.querySelector('[data-close]'); const end = () => { if (node.hidden) return; node.hidden = true; x.onclick = node.onclick = null; if (this.back && this.back.focus) this.back.focus({ preventScroll: true }); this.back = null; done(); }; x.onclick = end; node.onclick = e => { if (e.target === node) end(); }; x.focus({ preventScroll: true }); return end; }
  closeAll() { for (const id of ['card', 'lock', 'fogged']) $(id).hidden = true; this.askEnd(); this.hush(); this.tapeOff(); this.setAct(null); this.setMark(null); this.hint(''); }
}
export { $, el };
