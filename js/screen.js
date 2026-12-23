// Экран глазами игрока: ширина, высота и касания, даже если страница лежит на боку
import { ON_SIDE, gameSize, gamePoint, gameCorner } from './core/turn.js';
const side = matchMedia(ON_SIDE);
export const size = () => gameSize(innerWidth, innerHeight, side.matches);
export const point = e => gamePoint(e.clientX, e.clientY, innerWidth, side.matches);
export const corner = el => gameCorner(el.getBoundingClientRect(), innerWidth, side.matches);
/* во весь экран и боком; где браузер этого не умеет, страница уже повёрнута сама */
export async function wide() {
  const root = document.documentElement; if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !root.requestFullscreen) return;
  try { await root.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch { /* не дали: играть можно и так */ }
}
