// След запуска. Айфон закрывает тяжёлую страницу молча, без ошибки, поэтому игра записывает, до чего дошла.
// Если в прошлый раз запись не была снята, значит страницу закрыл телефон: запускаемся легче и знаем, на чём упали.
export const LAST_LEVEL = 2;
const START = 'запуск';

export class Trail {
  constructor(area, key) {
    this.area = area; this.key = key; const was = this.read(); this.fell = was.at; this.level = was.at ? Math.min(LAST_LEVEL, was.level + 1) : was.level; this.away = false; this.at(START);
  }
  read() {
    let raw; try { raw = JSON.parse(this.area.getItem(this.key)); } catch { raw = null; }
    const ok = raw && Number.isInteger(raw.level) && raw.level >= 0 && raw.level <= LAST_LEVEL; return ok ? { level: raw.level, at: typeof raw.at === 'string' ? raw.at : '' } : { level: 0, at: '' };
  }
  write(at) { try { this.area.setItem(this.key, JSON.stringify({ level: this.level, at })); } catch { /* хранилище закрыто: игра просто не узнает о падении */ } }
  at(place) { this.place = place; if (!this.away) this.write(place); }
  /* игру свернули или закрыли сами */
  rest() { if (this.doomed) return; this.away = true; this.write(''); }
  wake() { if (this.doomed) return; this.away = false; this.write(this.place); }
  /* поломка, после которой игру перезапускают кнопкой: это тоже падение */
  lost(place) { this.away = false; this.at(place); this.doomed = true; }
  forget() { this.level = 0; this.write(this.away ? '' : this.place); }
}
