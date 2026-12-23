// Общие приёмы для глав: пробуждение, кровать, темнота, следы девочки
import { lamps, dressHome } from '../dress.js';
import { TINT } from '../pulses.js';
export const PI = Math.PI;
export const DOOR = [0, 1.25, -4], BED = [-3.4, .62, 3.7], SWITCH = [.85, 1.38, 1.32];
export const PILLOW = { x: -4.28, y: .76, z: 3.96, yaw: -PI / 2, pitch: 1.12 };
const TAPES = { 1: ['Плёнка 1', 'Утро'], 2: ['Плёнка 2', 'Прятки'], 3: ['Плёнка 3', 'Вещи'], 4: ['Плёнка 4', 'Дверь'], side: ['Плёнка 4, сторона Б', 'Мама'], 5: ['Плёнка 5', 'Сорок дней'] };

export async function tapeCard(g, n) { g.black(1); await g.wait(.5); g.sound.play('tape', { bus: 'music', vol: .7 }); g.ui.tapeCard(...TAPES[n]); await g.wait(2.7); g.ui.tapeOff(); await g.wait(.85); }
/* веки разлипаются со второго раза, сначала всё мутно */
export async function wake(g, { slow = 1 } = {}) {
  const p = g.player; p.put(PILLOW.x, PILLOW.z, PILLOW.yaw, { y: PILLOW.y, pitch: PILLOW.pitch }); p.seat(PILLOW.yaw, .72, 1.1, .75); g.eyes.free = false; g.eyes.jump(1); g.eyes.after = 0; g.eyes.blur = .03; g.black(0); await g.wait(.8 * slow); g.sound.play('wake', { bus: 'voice', vol: .4 });
  g.eyes.want = .55; g.eyes.time = 1.6; await g.wait(1.1 * slow); g.eyes.want = 1; g.eyes.time = .5; await g.wait(.7); g.eyes.want = 0; g.eyes.time = 2.2; await g.flow.tween(2.6, k => { g.eyes.blur = .03 * (1 - k); }); g.eyes.blur = 0;
}
export async function getUp(g) { await g.use('up', [-3.1, 1.0, 3.5], 'Встать', { r: 99, cone: -2, guide: false }); g.sound.play('bed', { bus: 'music', vol: .5 }); await g.player.glide({ x: -3.55, y: 1.02, z: 3.7, yaw: -PI / 2 + .3, pitch: -.35 }, 1.1); await g.player.glide({ x: -2.62, y: 1.5, z: 3.1, yaw: -PI / 2 + .35, pitch: 0 }, 1.2); g.player.stand(); }
export async function lieDown(g, label = 'Лечь в кровать') { await g.use('bed', BED, label, { r: 1.5, cone: .55 }); g.sound.play('bed', { bus: 'music', vol: .5 }); await g.player.glide({ x: -3.6, y: 1.0, z: 3.75, yaw: -PI / 2, pitch: -.2 }, 1.1); await g.player.glide({ ...PILLOW, pitch: .55 }, 1.4); g.player.seat(-PI / 2 + .25, .35, .9, .7); }
/* мама выключила свет на ночь */
export function lightsOut(g, { strip = 1 } = {}) { g.sound.play('click', { at: SWITCH, vol: 1 }); lamps(g, { sky: .045, street: .12, kid: 0, hall: 0, living: 0, kitchen: 0, bath: 0, lida: strip }, { speed: 26 }); }
export function lightsOn(g, set = {}) { g.sound.play('click', { at: SWITCH, vol: 1 }); lamps(g, { sky: 1, street: 1, kid: 1, hall: 1, living: 1, kitchen: 1, bath: 1, lida: 1, ...set }, { speed: 20 }); }
/* постучать и отступить на шаг: дверь видна целиком, с запиской и полоской света */
export async function knock(g) { g.goal(''); g.guide = null; g.sound.play('knock', { at: DOOR, vol: 1 }); g.buzz(18); await g.wait(.35); await atDoor(g); g.player.stand(); }
export async function atDoor(g) { await g.player.glide({ x: .12, z: -2.72, yaw: .05, pitch: -.13 }, 1.1); g.player.stand(); }

/* невидимые быстрые шаги: синие следы от точки к точке */
export async function runAway(g, from, to, { speed = 3.1, start = 0 } = {}) {
  const p = g.nav.path(from[0], from[1], to[0], to[1]) || [from, to]; let i = 1, x = p[0][0], z = p[0][1], way = 0; if (start) await g.wait(start);
  await g.until((t, dt) => { let left = speed * dt; while (left > 0 && i < p.length) { const dx = p[i][0] - x, dz = p[i][1] - z, d = Math.hypot(dx, dz); if (d <= left) { x = p[i][0]; z = p[i][1]; left -= d; i++; way += d; } else { x += dx / d * left; z += dz / d * left; way += left; left = 0; } } if (way > .42) { way = 0; g.sound.play('step_soft' + (1 + Math.floor(Math.random() * 3)), { at: [x, .1, z], vol: .75, rate: 1.5 }); if (g.eyes.shut) g.pulses.emit(x, .07, z, { color: TINT.asya, k: 1, reach: 1.6, speed: 3 }); } g.asyaAt = [x, .8, z]; return i >= p.length; });
}
/* девочка сидит в укрытии и хихикает, пока её не найдут */
export function hideAsya(g, x, z, turn, { y = 0, vol = .8, stand = false } = {}) {
  const a = stand ? g.props.asya : g.props.asyaHide; g.props.asya.visible = g.props.asyaHide.visible = false; a.visible = true; a.position.set(x, y, z); a.rotation.y = turn; a.uFade.value = 1; g.asyaAt = [x, y + (stand ? 1.1 : .65), z]; g.guide = g.asyaAt; let n = 0;
  return g.every(4.2, () => { n++; g.sound.play('giggle' + (1 + n % 3), { at: g.asyaAt, vol, bus: 'voice' }); if (g.eyes.shut) g.pulses.emit(...g.asyaAt, { color: TINT.asya, k: .8, reach: 3.2 }); }, 1);
}
export async function vanish(g, prop, sec = .9) { await g.flow.tween(sec, k => { prop.uFade.value = 1 - k; }); prop.visible = false; prop.uFade.value = 1; }
/* счёт вслух с закрытыми глазами; подглядывать нельзя */
export async function countToFive(g, peek) {
  const words = ['Раз…', 'Два…', 'Три…', 'Четыре…', 'Пять.'];
  for (;;) {
    await g.untilEyes(true); let ok = true; for (const w of words) { g.say('self', w, { quick: true }).catch(() => {}); await g.until(t => t > 1.05 || (!g.eyes.shut ? 1 : null)); if (!g.eyes.shut) { ok = false; break; } } if (ok) return; await g.say('asya', peek);
  }
}
export { lamps, dressHome, TINT };
