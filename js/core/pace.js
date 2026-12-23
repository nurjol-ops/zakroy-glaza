// Плавность: сколько кадров рисовать и насколько мелкой делать картинку, чтобы телефон успевал
const MIN_GAP = 10.5;                   // мс: на экранах 120 и 144 Гц рисуем каждый второй кадр, иначе телефон греется и тормозит
const WINDOW = 1800;                    // мс: за это время решаем, успеваем ли
const AWAY = 1500;                      // дольше этого не тормоза, а свёрнутая игра
const SLOW = 18.6, FAST = 17.6;         // мс на кадр: 60 кадров в секунду это 16.7
const REST = 16000;                     // мс плавной игры до попытки сделать картинку чётче
const HELPED = .9, CLEAR = .8;
export const MIN_SCALE = .5;

export const tooSoon = gap => gap < MIN_GAP;

export class Pace {
  constructor(scale = 1) { this.scale = scale; this.limit = 1; this.good = 0; this.fps = 60; this.before = 0; this.stuck = false; this.clear(); }
  clear() { this.sum = 0; this.n = 0; this.worst = 0; }
  /* новый масштаб картинки или null, если менять нечего */
  add(ms) {
    if (ms > AWAY) { this.clear(); return null; } this.sum += ms; this.n++; this.worst = Math.max(this.worst, ms); if (this.sum < WINDOW || this.n < 3) return null;
    // одна пауза бывает от загрузки; две и больше значат, что видеокарта копит очередь и замирает
    const span = this.sum, typical = (span - this.worst) / (this.n - 1); this.clear(); this.fps = Math.min(60, Math.round(1000 / typical));
    if (typical > SLOW) return this.shrink(typical);
    this.good = typical < FAST ? this.good + span : 0; return this.good >= REST ? this.grow() : null;
  }
  /* чем сильнее отстаём, тем больше шаг; к размеру, на котором не успели, больше не возвращаемся */
  shrink(ms) {
    this.good = 0; if (this.stuck) return null; if (!this.before) this.before = ms;
    if (this.scale <= MIN_SCALE) return ms > this.before * HELPED ? this.giveBack() : null;
    this.limit = Math.min(this.limit, this.scale * .95); this.scale = Math.max(MIN_SCALE, this.scale * Math.min(.9, Math.max(.7, Math.sqrt(16 / ms)))); return this.scale;
  }
  /* мелкая картинка не помогла, значит дело не в видеокарте: пусть хотя бы будет чётко */
  giveBack() { this.stuck = true; this.limit = this.scale = CLEAR; return this.scale; }
  grow() { this.good = 0; const to = Math.min(this.limit, this.scale * 1.1); if (to - this.scale < .03) return null; this.scale = to; return to; }
}
