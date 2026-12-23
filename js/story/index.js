// Порядок глав и то, что бывает, если женщина догнала
import ch0 from './ch0.js';
import ch1 from './ch1.js';
import ch2 from './ch2.js';
import ch3 from './ch3.js';
import ch4 from './ch4.js';
import side from './side.js';
import ch5 from './ch5.js';
const AFTER = ['Плед. Чашка на тумбочке. Она опять приходила.', 'Я проснулась. Она меня не тронула. Почему?', 'Опять плед. Подоткнут с обеих сторон.'];
/* поймала = укрыла и отнесла в кровать; глава продолжается с того же места */
async function caught(g) {
  const p = g.player, m = g.mom, k = .82; g.clearThings(); g.ui.askEnd(); g.sound.hush(); p.freeze(); g.freeEyes(false); g.onHunt(false); m.still('mom_lean', p.x - Math.sin(p.yaw) * k, p.z - Math.cos(p.yaw) * k, p.yaw, { fade: 0 }); m.tall = 1.12; g.eyes.jump(1); g.sound.play('boom', { bus: 'music', vol: .8 }); g.buzz([60, 40, 120]); g.pulses.emit(m.x, 1.4, m.z, { color: [1.5, .62, .3], k: 1.8, reach: 3 }); p.shake = 1; p.glide({ pitch: .04 }, .25).catch(() => {}); await g.wait(.5); await g.say('mama', '…вот ты где…'); await g.fade(1, .7); m.gone(); m.tall = 1.22; g.eyes.jump(0); await g.wait(1); g.times = (g.times || 0) + 1; await g.say('think', AFTER[(g.times - 1) % AFTER.length]); await g.wait(.3);
}
export const story = Object.assign([ch0, ch1, ch2, ch3, ch4, side, ch5], { caught });
export const ENDING_TEXT = {
  morning: ['Всегда утро', 'Чай тёплый. Ася дышит. За окном шестнадцать семнадцать, и так будет всегда.'],
  road: ['41-й километр', 'Дорога прямая. Ася говорит без умолку. Пока глаза открыты, домой ещё ехать и ехать.'],
  forty: ['Сорок дней', 'Сорок дней мама искала ту, что спряталась лучше всех.'],
  surprise: ['Сюрприз', 'Всё. Теперь открывай.']
};
