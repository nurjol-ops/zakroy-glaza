// Пролог: чёрный экран, голос, игрок сам закрывает глаза
import { dressHome, lamps } from './common.js';
export default {
  title: 'Пролог',
  async dress(g) { dressHome(g, 1); lamps(g, { sky: 0, street: 0, kid: 0, hall: 0, living: 0, kitchen: 0, bath: 0, lida: 0 }, { now: true }); g.stage.lights.star = 0; g.deaf = true; g.black(1); g.player.put(-4.28, 3.96, 0, { y: .76 }); g.player.freeze(); g.eyes.jump(0); g.knowsMom = false; g.grown = false; g.ui.era(false); g.asyaName = ''; },
  scenes: [{
    async run(g) {
      const u = g.stage.post.u; g.sight = -1; g.cranes.hide(); g.ambience.mood({ engine: .3, storm: .4, inside: 0 }, 3); await g.wait(2.2); await g.say('asya', 'Закрой глаза.'); await g.untilEyes(true); g.freeEyes(false); g.eyes.after = 0; g.black(0); g.sound.play('tape', { bus: 'music', vol: .5 }); const tune = g.sound.track('tune', { vol: .3, bus: 'music', fade: .1 }); await g.wait(.7);
      await g.say('asya', 'Честно закрыла? Не подглядываешь?'); g.sound.play('horn', { bus: 'music', vol: .75, delay: 1.2 }); const glow = g.flow.tween(5.2, k => { const a = k * k; u.uThrough.value.set(.02 + 3.2 * a, .003 + 1.1 * a * a, .002 + .45 * a * a * a); });
      await g.say('asya', 'Раз…', { hold: .3 }); await g.say('asya', 'Два…', { hold: .2 }); g.say('asya', 'Три…').catch(() => {}); await glow; tune.stop(.02); g.sound.play('crash', { bus: 'music', vol: 1 }); g.buzz(120); u.uThrough.value.set(6, 5, 4); await g.wait(.09); g.black(1); u.uThrough.value.set(0, 0, 0); g.ui.hush(); g.ambience.mood({ engine: 0, storm: 0 }, .05); await g.wait(3.6); g.sight = 0; g.deaf = false;
      await g.say('door', 'Ась. Вставай, соня. Утро.'); await g.wait(.6);
    }
  }]
};
