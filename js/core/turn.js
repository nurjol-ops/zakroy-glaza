// Игра всегда лежит на боку. Телефон держат стоймя: css кладёт страницу на бок (см. tokens.css), а здесь под это пересчитываются касания.
// Страница повёрнута по часовой: верх игры у правого края экрана, левый край игры у верхнего.
export const ON_SIDE = '(orientation: portrait) and (pointer: coarse)';
export const gameSize = (w, h, side) => side ? [h, w] : [w, h];
export const gamePoint = (x, y, w, side) => side ? [y, w - x] : [x, y];
/* левый верхний угол куска страницы, как его видит игрок */
export const gameCorner = (rect, w, side) => side ? [rect.top, w - rect.right] : [rect.left, rect.top];
