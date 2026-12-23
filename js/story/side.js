// Плёнка 4, сторона Б. Та же квартира глазами мамы: кто на самом деле говорит за дверью
import { PI, DOOR, SWITCH, tapeCard, lightsOut, lamps, hideAsya, vanish, countToFive } from './common.js';
import { dressMother, cover } from '../dress.js';
import { She } from './she.js';
import { reflectMother } from './mirror.js';

const TALL = 1.6;                                                    // мама выше: смотрим с её роста
const DAY = { air: .3, fridge: .25, clock: 1, drip: .6, storm: .25, dread: 0, inside: .4, blinks: 0 }, NIGHT = { ...DAY, fridge: 0, drip: 0, storm: .45 };
const MUG = [.13, .1, -3.78], SINK = [-3.55, .92, -3.62], PHONE = [-.69, .84, 1.41], BOXES = [1.45, .5, 1.25], SOFA = [2.42, .5, -2.0], KEY = [-3.33, .8, -1.42], BED = [-3.5, .7, 3.8], COATS = [1.05, 1.4, 4.2];
const IN_ARMS = [.24, -.42, -.66];                                  // Заяц большой, держим его дальше и ниже
const AT_DOOR = [0, -3.3, PI];

const her = g => { if (!g.she) g.she = new She(g); return g.she; };
function stand(g, x, z, yaw) { g.at(x, z, yaw); g.player.y = TALL; }
/* сменить место и время через короткую темноту */
async function cut(g, change) { g.goal(''); g.guide = null; await g.fade(1, .7); g.player.freeze(); change(); await g.wait(.5); }
const near = (g, far) => g.until(() => Math.hypot(g.player.x - her(g).at[0], g.player.z - her(g).at[2]) < far || null);
const toward = (g, l) => Math.atan2(g.player.x - l.at[0], g.player.z - l.at[2]);

/* ---------- утро: чашка под дверью и разговор на два голоса ---------- */
async function cup(g) {
  const mug = g.props.mug; await tapeCard(g, 'side'); reflectMother(g); her(g).hide(); g.ambience.mood(DAY, 3); mug.visible = true; mug.position.set(MUG[0], .003, MUG[2]); stand(g, -1.9, -1.9, -PI / 2); await g.wait(1.4);
  await g.talk([['think', 'Тридцать девятый день.'], ['think', 'Сейчас она проснётся и пойдёт к своей двери. Как вчера.']]);
  g.goal('Забрать чашку из-под Лидиной двери', MUG); await g.use('cup', MUG, 'Забрать чашку', { r: 1.5, cone: .5 }); g.hold('mug'); g.sound.play('clink', { bus: 'music', vol: .35 });
  await g.talk([['think', 'Холодный. Три ложки сахара.'], ['think', 'Лида пьёт без сахара. Три ложки клала Ася.']]);
  g.goal('Отнести чашку на кухню', SINK); await g.use('sink', SINK, 'Поставить в раковину', { r: 1.4, cone: .5 }); g.drop('mug', [-3.45, .73, -3.72], .4); g.sound.play('clink', { at: SINK, vol: .7 });
  her(g).stand(...AT_DOOR); await g.wait(.5); g.sound.play('knock', { at: DOOR, vol: 1 }); await g.wait(1); g.goal('Посмотреть, с кем она говорит', DOOR);
  await g.talk([['her', 'Лид! Ты вставала?'], ['her2', 'Неа. Голова как чугунная.']]); await g.until(() => (g.stage.world.room === 'hall') || null); await near(g, 2.4); g.goal(''); g.guide = null; await g.player.glide({ x: .12, z: -1.5, yaw: .05, pitch: -.02 }, 1.1); g.player.stand();
  await g.talk([['her', 'Можно к тебе?'], ['her2', 'Нельзя. Я заразная.'], ['wait', .6], ['think', 'За дверью темно. Там никого.'], ['her', 'А мама где?'], ['wait', 1.1], ['her2', 'На дежурстве.'], ['wait', .5], ['think', 'Я стою в двух шагах.']]);
  await (await g.ask(['Позвать её', 'Промолчать']) ? silent(g) : called(g)); await mothersEyes(g);
}
async function called(g) {
  const l = her(g); await g.say('self', 'Лида.'); await g.wait(.6); l.look = COATS; await l.turnTo(toward(g, l), 1.8); await g.wait(1);
  await g.talk([['think', 'Смотрит. Не на меня. Сквозь, на вешалку.'], ['her', 'Лид, тут кто-то дышит.'], ['her2', 'Не закрывай глаза.']]); l.look = null; await l.turnTo(PI, 1.6);
}
const silent = g => g.talk([['think', 'Врач сказал: не спорьте с ней. Захочет, сама откроет.'], ['wait', .4], ['think', 'Он не сказал, что мне делать, пока она не хочет.']]);
/* мама тоже закрывает глаза; у неё там Ася */
async function mothersEyes(g) {
  const p = g.player; await g.wait(.6); await g.say('think', 'Я ведь тоже закрываю. Каждое утро, вот на этом месте.'); g.goal('Закрыть глаза'); g.sight = .5; await g.untilEyes(true); g.freeEyes(false); g.goal(''); p.freeze(); await g.wait(.6);
  const x = Math.max(-.45, Math.min(.45, p.x - Math.sin(p.yaw) * 1.3)), z = p.z - Math.cos(p.yaw) * 1.3, stop = hideAsya(g, x, z, Math.atan2(p.x - x, p.z - z), { stand: true, vol: .6 }); g.guide = null; await p.lookAt(x, 1.1, z, .8); stop();
  await g.talk([['asya', 'Мам, можно без шапки? Тут два шага.'], ['self', 'Надень.'], ['asya', 'Ну ма-ам.'], ['self', 'Надень, я сказала.'], ['wait', 1.6]]); g.goal('Открыть глаза'); await g.untilEyes(false); g.goal(''); g.sight = 0; vanish(g, g.props.asya, .2).catch(() => {}); await g.wait(.9);
  await g.say('think', 'Разница между нами одна. Я потом открываю.', { hold: .6 }); await cut(g, () => her(g).hide());
}

/* ---------- звонок ---------- */
async function phone(g) {
  reflectMother(g); her(g).hide(); g.props.mug.visible = false; stand(g, .1, -.9, PI); const ring = g.every(3.4, () => g.sound.play('ring', { at: PHONE, vol: .8 }), .3); await g.wait(1); g.goal('Снять трубку', PHONE); await g.use('answer', PHONE, 'Снять трубку', { cone: .6 }); ring(); g.goal(''); g.guide = null; g.sound.play('click', { at: PHONE, vol: .5 });
  await g.talk([['dad', 'Таня. Это я.'], ['wait', .5], ['self', 'Я узнала.'], ['dad', 'Как она?'], ['self', 'Ест. Спит. Разговаривает.'], ['dad', 'С тобой?'], ['wait', 1.2], ['self', 'Нет.'], ['wait', .8]]);
  await g.talk([['dad', 'Это я отдал ей машину. Думал, девчонка, пусть катается.'], ['self', 'А я сказала: езжайте, успеете до темноты.'], ['wait', .7], ['self', 'Ася спросила, не скользко ли. Я даже к окну не подошла.'], ['wait', 1.2], ['dad', 'Завтра сорок дней. Можно, я приеду?']]);
  const no = await g.ask(['Приезжай', 'Не надо']); g.remember('papa', !no);
  await g.talk(no ? [['self', 'Не надо. Ещё и тебя я не вытяну.'], ['wait', 1.2], ['dad', 'Понял.'], ['dad', 'Тогда позвоню. В полночь. Можно?'], ['self', 'Звони.']] : [['self', 'Приезжай. Только не спорь с ней.'], ['wait', 1], ['dad', 'Дорогу замело. Я выезжаю сейчас.']]);
  g.sound.play('tone', { at: PHONE, vol: .35 }); await g.wait(1); await g.say('think', no ? 'Он плакал. Я слышала, как он закрыл трубку ладонью.' : 'Он положил трубку первым. Чтобы я не передумала.'); await g.wait(.4);
}

/* ---------- коробки: «сначала вещи» с другой стороны ---------- */
async function pack(g) {
  const hare = g.props.hare, l = her(g), bed = g.marks.hare; reflectMother(g); l.stand(4.75, -.6, PI / 2); hare.visible = true; hare.position.set(...bed); g.goal('Забрать Зайца из детской', bed); await g.use('hare', bed, 'Взять Зайца', { r: 1.6, cone: .5 }); g.hold('hare', IN_ARMS); g.sound.play('cloth', { bus: 'music', vol: .4 });
  await g.talk([['think', 'Ухо пришито дважды. Оба раза мной.'], ['think', 'Лида обнимает его во сне. А утром ищет.']]); g.goal('Отнести к коробкам', BOXES); await g.use('box', BOXES, 'Подойти к коробкам', { r: 1.4, cone: .5 }); g.goal(''); g.guide = null;
  await g.talk([['think', '«Ася. Игрушки». «Отдать».'], ['think', 'Сначала вещи. Так легче: взяла, сложила, подписала.'], ['wait', .5]]); const keep = await g.ask(['Убрать в коробку', 'Оставить']); g.remember('hare', !!keep);
  if (keep) { g.goal('Посадить Зайца на диван', SOFA); await g.use('sofa', SOFA, 'Посадить на диван', { r: 1.5, cone: .5 }); g.drop('hare', [2.05, .45, -2.05], .4); hare.rotation.y = .3; g.goal(''); g.guide = null; await g.say('think', 'Сиди. Ты тут свой.'); } else { g.drop('hare', [1.45, .35, 1.0], .5); g.sound.play('paper', { at: BOXES, vol: .6 }); await g.wait(.5); hare.visible = false; await g.say('think', 'Кому-нибудь маленькому. Кто ещё не устал обнимать.'); }
  await g.wait(.6); await g.player.lookAt(...l.at, 1.2); g.player.stand(); await g.talk([['her', 'Лид, Зайца опять нет.'], ['her2', 'Это она. Она приходит и забирает.'], ['wait', 1.4], ['think', '«Она». Это я.', { hold: .8 }]]); await cut(g, () => { hare.visible = false; });
}

/* ---------- вечер: «я умерла?» ---------- */
async function evening(g) {
  const l = her(g); reflectMother(g); g.ambience.mood(NIGHT, 2); lamps(g, EVENING, { now: true }); l.stand(...AT_DOOR); stand(g, 0, -.6, 0); await g.wait(1.6);
  await g.talk([['her', 'Лид.'], ['wait', 1.2], ['her', 'Я умерла?'], ['wait', 2.4], ['her2', 'Поэтому и нельзя закрывать.'], ['her2', 'Там ты в рамке. А тут ты пьёшь чай, ругаешься и не чистишь зубы.'], ['wait', .8], ['her2', 'Оставайся со мной.'], ['wait', 1]]);
  g.goal('Подойти к ней', l.at); await near(g, 1.15); g.goal(''); g.guide = null; await g.say('think', 'Плечи не дрожат. А лицо мокрое.'); await (await g.ask(['Обнять', 'Спеть ей']) ? sing(g, l) : hug(g, l));
  await g.say('think', 'Меня она слышит, только когда закроет глаза. И каждый раз пугается.', { hold: .4 }); await cut(g, () => { l.lie(); cover(g.stage.world, false); }); await putToBed(g, l);
}
async function hug(g, l) { g.sound.play('cloth', { bus: 'music', vol: .8 }); g.buzz(30); g.player.freeze(); await g.talk([['self', 'Живая. Ты живая, Лида. Живая.'], ['wait', 1.2], ['her', 'Лид, мне холодно.'], ['wait', .6], ['think', 'Я её держу. А ей холодно.']]); g.player.stand(); }
async function sing(g, l) {
  const song = g.sound.track('hum', { vol: .5, bus: 'voice' }); g.player.freeze(); l.look = [g.player.x + .5, 1.5, g.player.z + 3]; await l.turnTo(toward(g, l), 2.2); await g.wait(1.6); l.eyes = false; await g.wait(2); await g.say('self', '…тише, тише… я тут…'); l.eyes = true; g.sound.play('wake', { bus: 'voice', vol: .5 }); song.stop(.6); await g.wait(.5);
  await g.talk([['her', 'Она здесь!'], ['wait', .5], ['think', 'Закрыла глаза. И сразу распахнула.']]); g.player.stand();
}
/* то, что в первой главе было страшно: погас свет, кто-то подошёл к кровати */
async function putToBed(g, l) {
  stand(g, .15, .5, PI - .5); await g.wait(1); g.goal('Выключить свет на ночь', SWITCH); await g.use('off', SWITCH, 'Выключить свет', { r: 1.3, cone: .5 }); lightsOut(g, { strip: 0 }); lamps(g, { kid: .3, street: .7, sky: .4, hall: .06 }, { speed: 18 }); g.goal(''); g.guide = null; await g.wait(.9);
  await g.talk([['her', 'Лид… Свет погас.'], ['wait', .5], ['think', 'Темноты боялась Ася. Лида никогда не боялась.']]); g.goal('Укрыть её', BED); await g.use('plaid', BED, 'Подоткнуть плед', { r: 1.45, cone: .5 }); g.goal(''); g.guide = null; g.sound.play('cloth', { bus: 'music', vol: .8 }); cover(g.stage.world, true, true);
  l.shine(2.6); await g.player.glide({ x: -4.12, z: 3.42, yaw: 2.72, pitch: -.8, y: 1.18 }, 2); await g.talk([['self', 'Вот так. Чтоб не замёрзла.'], ['wait', .8], ['self', 'Закрывай глазки. Я посижу.']]); await g.wait(.8); l.eyes = false; await g.wait(2.4);
  await g.say('her2', '…мам…', { vol: .6 }); await g.wait(2); await g.say('think', 'Послышалось.', { hold: .8 }); await g.fade(1, 2); await g.wait(.4);
}

/* ---------- тридцать первое: ключ ---------- */
async function key(g) {
  const l = her(g), k = g.props.key, p = g.player; reflectMother(g); night(g); l.hide(); p.put(-4.24, -1.62, -PI / 2, { y: 1.24, pitch: -.2 }); p.seat(-PI / 2, -.2, 1.1, .5); g.fade(0, 1.6).catch(() => {}); await g.wait(2);
  await g.talk([['think', 'Тридцать первое. Сорок дней.'], ['think', 'Ключ от её комнаты всё это время у меня в кармане.'], ['think', 'Там зеркало. Единственное, которое я не смогла завесить.'], ['wait', .5]]);
  await g.use('putkey', KEY, 'Положить ключ на стол', { r: 99, cone: .3 }); k.seen({ open: true, closed: true }); k.visible = true; g.sound.play('keys', { at: KEY, vol: .9 }); g.guide = null; await g.wait(.8); await g.say('think', 'Пусть возьмёт сама.'); await g.wait(.8);
  l.stand(-1.0, -1.9, -PI / 2, { look: [-5, 1.5, -2], lift: 4.5 }); await l.walkTo(-2.45, -1.85, 3); await g.wait(.6); await g.talk([['self', 'Чай остыл.'], ['wait', .8], ['self', 'Поговори со мной, Лидочка. Хоть слово.'], ['wait', 1.6], ['think', 'Губы шевельнулись. Или это свеча.'], ['wait', .5]]);
  await l.walkTo(-2.66, -1.5, .9); k.visible = false; k.seen({ closed: true }); g.sound.play('keys', { at: KEY, vol: 1 }); g.buzz(30); await g.say('self', 'Доченька?..', { quick: true }); await l.turnTo(PI / 2, .5); await l.walkTo(-1.0, -1.9, 1.5); l.hide(); await p.glide({ x: -4.2, z: -2.3, y: TALL, yaw: -PI / 2, pitch: 0 }, 1); p.stand(); await follow(g, l);
}
async function follow(g, l) {
  const p = g.player; l.stand(0, -6.5, PI); g.sound.play('lock', { at: DOOR, vol: 1 }); g.setDoor('door_lida', true); lamps(g, { lida: .8 }, { speed: 2 }); g.goal('Пойти за ней', DOOR); await g.until(() => (p.z < -2.7 && Math.abs(p.x) < .9) || null); g.goal(''); g.guide = null; await p.glide({ x: .34, z: -3.75, yaw: .1, pitch: 0 }, 1.6);
  await g.talk([['wait', .6], ['her2', 'Меня зовут Лида.', { hold: .4 }], ['her2', 'Мне двадцать лет.', { hold: .4 }], ['her2', 'И я закрыла глаза.', { hold: .8 }], ['wait', 1], ['self', 'Лида!'], ['wait', 1.8], ['her2', '…Ась, я за рулём…'], ['wait', 1], ['think', 'Она там. На сорок первом километре. Она каждый день туда возвращается.'], ['think', 'И никто её оттуда не забирает.'], ['wait', .8]]);
  g.goal('Закрыть глаза и досчитать до пяти'); g.sight = .3; await countToFive(g, 'Мам, чур не подглядывать!'); g.goal(''); g.freeEyes(false); await g.talk([['wait', .4], ['self', 'Я иду искать.'], ['wait', .8], ['self', 'Кто не спрятался…'], ['wait', 1.6], ['self', '…всё равно найду.', { hold: 1 }]]); await g.fade(1, 2.4); g.eyes.jump(0); g.sight = 0; await g.wait(.6);
}
const EVENING = { sky: .3, street: 1, kid: .5, hall: 1, living: .3, kitchen: .5, bath: .5, lida: 0, flame: 0 };
function night(g) { const w = g.stage.world; g.ambience.mood(NIGHT, 2); lamps(g, { sky: .3, street: .9, kid: 0, hall: .35, living: .4, kitchen: .1, bath: 0, lida: 0, flame: 3 }, { now: true }); w.show('tree', true); for (const n of ['candle', 'candleFlame']) { g.props[n].seen({ open: true, closed: true }); g.props[n].visible = true; } }

export default {
  tape: 'Плёнка 4, сторона Б', title: 'Мама',
  async dress(g, scene) { dressMother(g); g.hero = 'mama'; g.eyes.jump(0); g.knowsMom = true; g.grown = true; g.ui.era(true); g.asyaName = 'Ася'; g.cranes.hide(); if (scene) g.ambience.mood(DAY, 1); },
  scenes: [{ run: cup }, { run: phone, cold: () => {} }, { run: pack, cold: g => stand(g, -.1, 1.4, PI / 2) }, { run: evening, cold: () => {} }, { run: key, cold: () => {} }]
};
