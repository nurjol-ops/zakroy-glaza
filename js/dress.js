// Как выглядит квартира в каждой главе: что стоит на местах, что пропало, какой свет
import { GROUPS } from './config.js';
const CUPS = ['cup1', 'cup2', 'cup3', 'cup4', 'cup5', 'cup6'], TOYS = ['toyA', 'toyB', 'toyC'], HERS = ['hat_asya', 'boots_asya', 'sled', 'bag'];
const ALL_ON = { sky: 1, street: 1, kid: 1, hall: 1, living: 1, kitchen: 1, bath: 1, lida: 1, flame: 0 };
const LOOK = { // настроение кадра: холодные тени, тёплый свет, насыщенность, виньетка
  1: { shadow: [.92, 1, 1.12], light: [1.05, 1, .95], sat: 1.05, vig: .5, expo: 2 },
  2: { shadow: [.92, 1.02, 1.1], light: [1.04, 1, .94], sat: 1, vig: .55, expo: 1.9 },
  3: { shadow: [.86, 1, 1.18], light: [1, 1, 1], sat: .82, vig: .6, expo: 1.9 },
  4: { shadow: [.8, .98, 1.25], light: [1.02, 1, .98], sat: .8, vig: .7, expo: 2 },
  5: { shadow: [1.06, 1, .86], light: [1.1, 1.02, .84], sat: 1.2, vig: .4, expo: 2 },
  6: { shadow: [.95, 1, 1.08], light: [1.06, 1, .93], sat: 1.05, vig: .45, expo: 2.4 },
  7: { shadow: [.93, 1, 1.1], light: [1.05, 1, .94], sat: .92, vig: .55, expo: 2.2 }
};
const STATE = { // cold = иней и холод, frost = узоры на стекле, snow = метель за окном
  1: { lights: ALL_ON, toys: 3, cups: 0, plaid: false, hers: true, cold: 0, frost: .45, snowfall: .45 },
  2: { lights: { ...ALL_ON, living: .4 }, toys: 3, cups: 1, plaid: true, hers: true, cold: .08, frost: .6, snowfall: .6 },
  3: { lights: { ...ALL_ON, living: .22, bath: 1, kitchen: .5 }, toys: 1, cups: 3, plaid: true, hers: false, cold: .75, frost: .95, snowfall: .8 },
  4: { lights: { sky: .35, street: .8, kid: 0, hall: 0, living: 0, kitchen: 0, bath: 0, lida: 1, flame: 0 }, toys: 0, cups: 6, plaid: true, hers: false, cold: 1, frost: 1, snowfall: 1, inside: true },
  5: { lights: ALL_ON, toys: 3, cups: 0, plaid: true, hers: true, cold: 0, frost: .2, snowfall: .35, gold: 1 }
};
const STRIP = 4;                                   // пока дверь Лиды закрыта, видна только щель под ней: свет в ней ярче
export const lamps = (g, set, opt) => { for (const [k, v] of Object.entries(set)) g.stage.lights.set(GROUPS[k], v, opt); };
export function look(g, n) { const q = LOOK[n], u = g.stage.post.u; u.uShadow.value.set(...q.shadow); u.uLight.value.set(...q.light); u.uSat.value = q.sat; u.uVig.value = q.vig; u.uExposure.value = q.expo; }

const FLAT = [0, 0, 0], OVER_HER = [.15, .115, -.03];      // плед на пустой кровати и поверх Лиды
/* плед лежит вместо одеяла: вдвоём они протыкают друг друга */
export function cover(w, on, someone = false) { w.show('plaid', on); w.show('blanket', !on); w.tags.get('plaid').position.set(...(someone ? OVER_HER : FLAT)); }
const HARE_PROBE = .12;                                        // Заяц низкий: свет берётся у самых лап
export function dressHome(g, chapter) {
  const s = STATE[chapter] || STATE[1], st = g.stage, w = st.world, L = st.lights; look(g, chapter); lamps(g, s.lights, { now: true }); for (const q of L.g) { q.flicker = 0; q.power = 1; } L.power(7, STRIP); L.reset(8); L.candle.to = L.candle.k = 0; L.star = chapter < 5 ? .55 : 0;
  TOYS.forEach((t, i) => w.show(t, i < s.toys, i < s.toys)); CUPS.forEach((t, i) => w.show(t, i < s.cups)); for (const t of HERS) w.show(t, s.hers); cover(w, s.plaid); w.show('brush_asya', s.hers); w.show('metallophone', true); w.show('mobile', chapter !== 4);
  for (const t of ['boxes', 'altar', 'sheet']) w.show(t, false, true); w.show('tree', false); w.show('banner', false); w.show('cups_door', chapter === 4); w.show('door_strip', chapter < 5); w.show('fog', false); w.show('tv_screen', false); w.show('coat_mom', true); w.show('jacket_red', chapter < 4); w.show('jacket_blue', true); w.show('fridge_draw', true); w.show('clock_hands', false, true); w.show('matches', true); w.show('curtain_hide', true); for (const t of ['ward_l', 'ward_r']) { const d = w.door(t, 0); d.a = 0; w.turn(t, 0); } w.show('mirror_hall', true, true);
  st.shared.uCold.value = s.cold; st.shared.uGold.value = s.gold || 0; st.yard.uFrost.value = s.frost; st.yard.uSnowfall.value = s.snowfall; st.yard.uSun.value = 0; st.yard.uBoom.value = 0; w.roomUniforms('hall').uSnow.value = s.inside ? 1 : 0; st.shared.uHead.value.set(0, 0, 0, 0); g.snowInside = !!s.inside;
  g.setDoor('door_lida', false, true); g.setDoor('door_kid', true, true); g.setDoor('door_kitchen', true, true); g.setDoor('door_bath', false, true); g.bathOpen = false; g.hareHere = chapter === 1 || chapter === 5; if (g.props.hare) Object.assign(g.props.hare, { visible: g.hareHere, lift: 1, probeAt: HARE_PROBE }); st.lidaSeen = false; st.refreshEnv();
}
/* настоящая квартира в новогоднюю ночь: всё, что было видно только с закрытыми глазами, теперь видно всегда */
export function dressTruth(g) {
  const st = g.stage, w = st.world; dressHome(g, 3); look(g, 6); lamps(g, { sky: .55, street: 1, kid: 0, hall: .5, living: 1, kitchen: 0, bath: 0, lida: .6, flame: 1.6 }, { now: true });
  const tv = st.lights.g[8]; tv.color.set(1.0, .78, .5); tv.glow.set(1.6, 1.1, .6); for (const t of ['boxes', 'altar', 'sheet', 'tree', 'banner']) w.show(t, true); for (const t of TOYS) w.show(t, false); CUPS.forEach(t => w.show(t, false)); w.show('mirror_hall', false, false); w.show('clock_hands', true); w.show('jacket_blue', true); w.show('jacket_red', false); w.show('door_strip', false); g.setDoor('door_lida', true, true); st.lights.power(7, 1);
  st.shared.uCold.value = 0; st.yard.uFrost.value = .35; st.yard.uSnowfall.value = .55; st.refreshEnv();
}
/* глазами мамы: настоящая квартира, но праздника ещё нет, а Асины вещи уже в коробках */
export function dressMother(g) {
  const w = g.stage.world; dressTruth(g); look(g, 7); lamps(g, { sky: .8, street: 1, kid: .8, hall: 1, living: .6, kitchen: .9, bath: .7, lida: 0, flame: .5 }, { now: true });
  for (const t of ['tree', 'banner']) w.show(t, false); w.show('jacket_red', false); cover(w, false); g.setDoor('door_lida', false, true); g.stage.refreshEnv();
}
