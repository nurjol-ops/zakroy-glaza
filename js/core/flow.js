// Время истории: все ожидания идут от игрового цикла, поэтому пауза и смена главы обрывают их честно
export class Stop extends Error { constructor() { super('сцена прервана'); this.name = 'Stop'; } }
export class Flow {
  constructor() { this.t = 0; this.jobs = []; this.rate = 1; }
  /* ждёт, пока test(секунды с начала ожидания, dt) не вернёт что-то кроме false/undefined/null */
  until(test) { return new Promise((ok, no) => { this.jobs = [...this.jobs, { t: 0, test, ok, no }]; }); }
  wait(sec) { return this.until(t => t >= sec); }
  tween(sec, fn) { return this.until(t => { const k = Math.min(1, sec > 0 ? t / sec : 1); fn(k); return k >= 1; }); }
  cancel() { const old = this.jobs; this.jobs = []; for (const j of old) j.no(new Stop()); }
  update(dt) {
    this.t += dt;
    for (const j of this.jobs) {
      if (!this.jobs.includes(j)) continue; j.t += dt; let r; try { r = j.test(j.t, dt); } catch (e) { this.drop(j); j.no(e); continue; }
      if (r !== false && r !== undefined && r !== null) { this.drop(j); j.ok(r); }
    }
  }
  drop(j) { this.jobs = this.jobs.filter(q => q !== j); }
}
export const ease = t => t * t * (3 - 2 * t);
