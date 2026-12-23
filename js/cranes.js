// Семь бумажных журавликов: видны и слышны только с закрытыми глазами
import { withCrane } from './core/save.js';
import { TINT } from './pulses.js';
const PLACES = [
  { n: 1, from: 1, room: 'kid', at: [-4.5, .76, 1.62], wish: 'Хочу собаку.' },
  { n: 2, from: 1, room: 'kitchen', at: [-4.52, .87, -2.0], wish: 'Хочу, чтобы мама не работала ночью.' },
  { n: 3, from: 2, room: 'hall', at: [-.7, .765, 1.2], wish: 'Хочу, чтобы папа позвонил. Не обязательно.' },
  { n: 4, from: 2, room: 'living', at: [2.95, .475, -.45], wish: 'Хочу, чтобы Лида научила меня водить.' },
  { n: 5, from: 3, room: 'kid', at: [-2.2, .012, 2.35], wish: 'Хочу сыграть без ошибки.' },
  { n: 6, from: 3, room: 'living', at: [5.33, .82, -.7], wish: 'Хочу снег на Новый год.' },
  { n: 7, from: 3, room: 'hall', at: [1.55, .012, 3.92], wish: '' }
];
const MOTHERS = 5;                               // в главе за маму журавликов не видно
export class Cranes {
  constructor(g, kit) { this.g = g; this.list = PLACES.map(p => { const a = kit.make('crane', { probeAt: .1 }).seen({ closed: true }); a.uInk.value.set(1.25, .95, .45); a.uTruth.value = .7; a.visible = false; a.position.set(...p.at); a.rotation.y = p.n * 1.7; g.stage.actors.add(a); return { ...p, a, live: false }; }); }
  place(chapter) { for (const c of this.list) { c.live = chapter >= c.from && chapter !== MOTHERS && !this.g.save.cranes.includes(c.n); c.a.visible = c.live; this.g.remove('crane' + c.n); if (c.live) this.g.offer('crane' + c.n, [c.at[0], c.at[1] + .07, c.at[2]], 'Взять журавлика', () => this.take(c), { eyes: 'shut', cone: .7, keep: true }); } }
  hide() { for (const c of this.list) { c.live = false; c.a.visible = false; this.g.remove('crane' + c.n); } }
  nearest(max) { const p = this.g.player; let best = null, d = max; for (const c of this.list) { if (!c.live) continue; const q = Math.hypot(c.at[0] - p.x, c.at[2] - p.z); if (q < d) { d = q; best = c; } } return best; }
  async take(c) {
    const g = this.g; if (!c.live) return; c.live = false; c.a.visible = false; g.remove('crane' + c.n); g.sound.play('crane', { bus: 'head', vol: .8 }); g.sound.play('paper', { bus: 'head', vol: .5, delay: .3 }); g.pulses.emit(...c.at, { color: TINT.gold, k: 1.6, reach: 4 }); g.keep(withCrane(g.save, c.n));
    const left = 7 - g.save.cranes.length, first = g.save.cranes.length === 1; await g.card({ img: first ? 'draw3' : null, text: c.wish || '…', hand: true, name: 'Бумажный журавлик' });
    g.bark('think', c.wish ? (first ? 'Семь журавликов, семь желаний. На каждом что-то написано внутри.' : left ? `Журавликов: ${g.save.cranes.length} из 7.` : 'Все семь.') : 'Пустой. Она не успела придумать.');
  }
}
