// 22 ноября, 16:17. Игрок сам закрывает глаза
import { PI } from './common.js';
const EYE = { x: -.36, z: .12, y: 1.17 }, RUN = 11, SIGN_FROM = 95, PASS = 15.5;
const BEG = [['asya', 'Ли-ид. Ну на секундочку.'], ['asya', 'Ну пожалуйста. Я его два месяца готовила.'], ['asya', 'Лид, мы этот знак уже проезжали.']];

async function setCar(g) {
  const car = await g.car(), st = g.stage, r = car.road, L = car.lights, p = g.player; st.use(car.place); L.steady = true; L.g[8].glow.set(.75, .62, .42); L.g[8].color.set(.5, .36, .18); L.set(1, 0, { now: true }); L.set(8, 1, { now: true }); L.set(0, 1, { now: true }); const u = st.post.u; u.uExposure.value = 1.7; u.uShadow.value.set(.9, 1, 1.14); u.uLight.value.set(1.06, 1, .93); u.uSat.value = 1.08; u.uVig.value = .55; st.shared.uCold.value = 0; st.shared.uGold.value = 0; st.shared.uHead.value.set(0, 0, 0, 0); r.uTruck.value = 0; r.uSignZ.value = 0; r.uSpeed.value = 1; r.uSwerve.value = 0;
  for (const n of ['asya', 'wheelL', 'wheelR']) car.people[n].visible = true; p.put(EYE.x, EYE.z, 0, { y: EYE.y, pitch: -.06 }); p.seat(-.12, -.04, .75, .3); return { car, r, L, u };
}
/* дорога бежит, журавлик качается, знак «41» возвращается снова и снова */
function motion(g, { car, r }) {
  let t = 0; const s = { sign: 0, passes: 0, on: false }; g.every(0, dt => { t += dt; r.uRun.value -= RUN * dt; const k = Math.sin(t * 2.1) * .10 + Math.sin(t * 5.3) * .03; const c = car.place.world.tags.get('charm'), m = car.place.world.data.marks.crane; c.position.set(0, 0, 0); c.matrixAutoUpdate = false; c.matrix.makeTranslation(...m).multiply(new window.THREE.Matrix4().makeRotationZ(k)).multiply(new window.THREE.Matrix4().makeRotationY(t * .6 + k)).multiply(new window.THREE.Matrix4().makeTranslation(-m[0], -m[1], -m[2])); c.matrixWorldNeedsUpdate = true;
    if (!g.eyes.shut) { g.player.y = EYE.y + Math.sin(t * 9.3) * .0016 + Math.sin(t * 3.1) * .002; car.people.asya.rotation.z = Math.sin(t * .9) * .03; } if (!s.on) return; s.sign -= RUN * dt; if (s.sign <= 1.2) { s.passes++; s.sign = RUN * PASS; } r.uSignZ.value = s.sign < SIGN_FROM ? s.sign : 0; }); return s;
}
/* память не даёт сказать иначе: что бы игрок ни выбрал, тогда она соврала */
async function promise(g) {
  const told = await g.ask(['Я никуда не уеду', 'Сказать про билет']); if (told) await g.talk([['self', 'Ась, я купила би…'], ['wait', 1], ['think', 'Нет. Тогда я сказала не так.'], ['wait', .5]]); await g.say('self', 'Я никуда не уеду.');
}
export async function drive(g) {
  g.grown = true; g.ui.era(true); g.asyaName = 'Ася'; g.asyaAt = null; g.eyes.jump(0); g.freeEyes(false); g.black(1); g.stage.post.u.uFadeC.value.set(1, .98, .94); g.ambience.silence(.3); const q = await setCar(g), s = motion(g, q), { r, L, u } = q; g.ambience.mood({ engine: .42, storm: .22, inside: .4 }, 2); await g.fade(0, 1.8); await g.wait(1.6);
  await g.talk([['asya', 'Лид, а тебе двадцать, это уже на пенсию?'], ['self', 'Почти.'], ['wait', .5], ['asya', 'А торт с вишней?'], ['self', 'С вишней.'], ['wait', .9], ['asya', 'Лид. А ты когда уедешь?']]); await promise(g);
  await g.talk([['asya', 'Честно?'], ['self', 'Честно.'], ['wait', .7], ['asya', 'Тогда у меня сюрприз! Закрой глаза.'], ['self', 'Ась, я за рулём.'], ['asya', 'На секундочку. Дорога же прямая.']]);
  s.on = true; s.sign = RUN * 7; g.freeEyes(true); g.callEye = true; g.ui.setEye(false, true, true); g.wantEye = true; let begged = 0; const closed = g.until(() => g.eyes.want > .5 || null).then(() => 'shut'); let end = null; closed.then(v => { end = v; }).catch(() => {});
  while (!end) { await g.until(() => end || (s.passes > begged ? 1 : null)); if (end) break; if (begged < BEG.length) { await g.say(...BEG[begged]); begged++; continue; } await g.talk([['wait', .6], ['self', 'Можно и так ехать.'], ['asya', 'Мы так уже сорок дней едем.']]); if (end) break; g.freeEyes(false); await g.wait(2); await g.fade(1, 4, [.86, .9, .96]); g.wantEye = null; await g.ending('road'); }
  g.wantEye = null; g.freeEyes(false); g.callEye = false; g.eyes.go(1); g.ui.hush(); g.eyes.after = 1; g.sight = -1; await g.until(() => g.eyes.full || null); await g.say('asya', 'Честно закрыла? Не подглядываешь?'); g.sound.play('tape', { bus: 'music', vol: .6 }); const tune = g.sound.track('tune', { vol: .4, bus: 'music', fade: .05 }); await g.wait(1.4); L.set(1, 1, { speed: 1 }); g.sound.play('horn', { bus: 'music', vol: .9 }); g.buzz([30, 60, 30, 60, 200]); await g.flow.tween(2.9, k => { const a = k * k; r.uTruck.value = 60 * (1 - k) + 2; u.uThrough.value.set(.03 + 4 * a, .004 + 1.7 * a * a, .002 + .8 * a * a * a); g.player.shake = k * .4; }); tune.stop(.02); g.sound.play('crash', { bus: 'music', vol: 1 }); g.buzz(200); u.uThrough.value.set(8, 7, 6); await g.wait(.1);
  g.black(1); u.uThrough.value.set(0, 0, 0); g.ambience.mood({ engine: 0, storm: 0, inside: 0 }, .05); await g.wait(4); g.ui.tapeCard('22 ноября', '16:17'); await g.wait(3.2); g.ui.tapeOff(); await g.wait(1.4); for (const a of Object.values(q.car.people)) a.visible = false; g.stage.use(g.home); g.sight = 0;
}
export { PI };
