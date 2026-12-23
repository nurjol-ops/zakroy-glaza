// Общие константы игры
export const SAVE_KEY = 'close-your-eyes-v2';
export const OLD_SAVE_KEY = 'close-your-eyes-v1';
export const GROUPS = { sky: 0, street: 1, kid: 2, hall: 3, living: 4, kitchen: 5, bath: 6, lida: 7, flame: 8 };
export const EYE_HEIGHT = 1.5;
export const PLAYER_RADIUS = .2;
export const REACH = 1.35;            // насколько далеко дотягивается рука
export const MAX_PULSES = 8;          // сколько звуков одновременно освещают закрытый мир
/* какие комнаты могут быть видны из комнаты, где стоит игрок */
export const SEEN_FROM = {
  kid: ['kid', 'hall'], hall: ['hall', 'kid', 'kitchen', 'bath', 'living', 'lida'], kitchen: ['kitchen', 'hall', 'living'],
  living: ['living', 'hall', 'kitchen', 'bath'], bath: ['bath', 'hall', 'living'], lida: ['lida', 'hall']
};
export const WINDOWS = { // плоскость окна: x, z0, z1, y0, y1
  kid: [-4.95, 1.87, 3.33, .87, 2.18], kitchen: [-4.65, -2.68, -1.32, .87, 2.18], living: [5.5, -1.5, .06, .82, 2.23], lida: [-2.05, -5.58, -4.42, .87, 2.18]
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* плавное приближение к цели, не зависящее от частоты кадров */
export const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));
