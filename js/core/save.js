// Сохранение: проверка всего прочитанного, перенос настроек из первой версии
export const CHAPTERS = 7;                       // пролог, четыре плёнки, сторона Б и последняя плёнка
const OLD_LAST = 5;                              // «Сорок дней», пока не было «Стороны Б»
export const CRANES = 7;
export const ENDINGS = ['morning', 'road', 'forty', 'surprise'];
const OPTIONS = { sens: 1, vol: .9, voices: true, left: false, subtitles: 1, motion: true, lite: false };
/* выборы, которые вспомнят в финале: позвала маму из шкафа, позвала папу, оставила Зайца */
const MEMO = { called: false, papa: false, hare: false };
const RANGE = { sens: [.3, 2.5], vol: [0, 1], subtitles: [.85, 1.5] };

export const fresh = () => ({ v: 2, chapter: 0, scene: 0, opened: 0, begun: false, cranes: [], endings: [], memo: { ...MEMO }, opt: { ...OPTIONS } });
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
const uniq = a => [...new Set(a)];

export function cleanOptions(raw) {
  const o = raw && typeof raw === 'object' ? raw : {}, out = { ...OPTIONS };
  for (const [k, d] of Object.entries(OPTIONS)) {
    if (typeof o[k] !== typeof d) continue;
    if (typeof d === 'number') { if (Number.isFinite(o[k])) out[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], o[k])); } else out[k] = o[k];
  }
  return out;
}
const cleanMemo = raw => Object.fromEntries(Object.entries(MEMO).map(([k, d]) => [k, raw && typeof raw[k] === 'boolean' ? raw[k] : d]));
/* испорченное или чужое сохранение превращается в чистое, а не роняет игру */
export function parseSave(text) {
  let raw; try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== 'object' || raw.v !== 2) return null;
  const place = n => whole(raw.memo === undefined && n === OLD_LAST ? CHAPTERS - 1 : n, CHAPTERS - 1), chapter = place(raw.chapter), list = a => Array.isArray(a) ? a : [];
  return { v: 2, chapter, scene: whole(raw.scene, 40), opened: Math.max(chapter, place(raw.opened)), begun: raw.begun === true, cranes: uniq(list(raw.cranes).filter(n => Number.isInteger(n) && n >= 1 && n <= CRANES)), endings: uniq(list(raw.endings).filter(e => ENDINGS.includes(e))), memo: cleanMemo(raw.memo), opt: cleanOptions(raw.opt) };
}
/* сюжет у первой версии другой, поэтому переносим только настройки */
export function fromFirstVersion(text) {
  let raw; try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== 'object') return null; const part = v => typeof v === 'number' ? v / 100 : undefined; return { ...fresh(), opt: cleanOptions({ sens: part(raw.sens), vol: part(raw.vol) }) };   // там были проценты
}
export const reach = (s, chapter, scene) => ({ ...s, begun: true, chapter, scene, opened: Math.max(s.opened, chapter) });
export const withCrane = (s, n) => s.cranes.includes(n) ? s : { ...s, cranes: [...s.cranes, n] };
export const withEnding = (s, e) => s.endings.includes(e) ? s : { ...s, endings: [...s.endings, e] };
export const withMemo = (s, key, value) => key in MEMO ? { ...s, memo: { ...s.memo, [key]: !!value } } : s;
export const allCranes = s => s.cranes.length >= CRANES;

export class Store {
  constructor(area, keys) { this.area = area; this.keys = keys; this.broken = false; }
  read() { try { return parseSave(this.area.getItem(this.keys.now)) || fromFirstVersion(this.area.getItem(this.keys.old)) || fresh(); } catch { this.broken = true; return fresh(); } }
  write(s) { try { this.area.setItem(this.keys.now, JSON.stringify(s)); this.broken = false; } catch { this.broken = true; } return !this.broken; }
}
