// Если какой-то скрипт не докачался (плохая сеть), пробуем ещё раз, а потом честно говорим об этом
(function () {
  'use strict';
  var KEY = 'close-your-eyes-retry', LIMIT = 2, SLOW_MS = 45000;
  function tries() { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch (e) { return LIMIT; } }
  function remember(n) { try { sessionStorage.setItem(KEY, String(n)); } catch (e) { /* хранилище закрыто: второй попытки не будет */ } }
  function show(text) { var f = document.getElementById('fail'), b = document.getElementById('boot'); if (!f) return; document.getElementById('failText').textContent = text; f.hidden = false; if (b) b.hidden = true; document.getElementById('failGo').onclick = function () { remember(0); location.reload(); }; }
  function broken() { var n = tries(); if (n < LIMIT) { remember(n + 1); setTimeout(function () { location.reload(); }, 700 * (n + 1)); return; } show('Игра не докачалась. Проверьте интернет и попробуйте ещё раз.'); }
  window.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') broken(); }, true);
  window.addEventListener('game-ready', function () { remember(0); });
  setTimeout(function () { var t = document.getElementById('bootText'), b = document.getElementById('boot'); if (b && !b.hidden && t) t.textContent = 'Сеть медленная, ещё докачиваем…'; }, SLOW_MS / 3);
})();
