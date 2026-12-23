// Только для версии, которую ставят на айфон: хранит игру в телефоне и подсказывает, как её установить
(function () {
  'use strict';
  var note = document.getElementById('install'), ios = 'standalone' in navigator, installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  function say(text) { note.textContent = text; note.hidden = !text; }
  var how = ios ? 'Чтобы установить: кнопка «Поделиться», затем «На экран „Домой“».' : 'Чтобы установить: меню браузера, затем «Установить приложение».';
  if (!installed) say(how);
  if (!('serviceWorker' in navigator)) return;
  function warn(e) { console.warn('без интернета игра не откроется', e); }
  navigator.serviceWorker.addEventListener('message', function (e) {
    if (e.data !== 'сохранено') { warn(e.data); return; }
    if (installed) { say('Игра скачана целиком, интернет больше не нужен.'); setTimeout(function () { say(''); }, 6000); }
  });
  navigator.serviceWorker.register('sw.js').catch(warn);
  // сначала игра открывается, и только потом сохраняется в телефон: вместе это слишком много для айфона
  addEventListener('game-ready', function () { setTimeout(function () { navigator.serviceWorker.ready.then(function (reg) { reg.active.postMessage('сохрани'); }).catch(warn); }, 4000); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* решает телефон */ });
})();
