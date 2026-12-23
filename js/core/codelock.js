// Кодовый замок на шкатулке: барабаны с цифрами
export const makeLock = (code, value = '0'.repeat(code.length)) => ({ code, value, tries: 0 });
export const turnDrum = (lock, i, by) => { if (i < 0 || i >= lock.value.length) return lock; const d = (Number(lock.value[i]) + by % 10 + 10) % 10; return { ...lock, value: lock.value.slice(0, i) + d + lock.value.slice(i + 1) }; };
export const isOpen = lock => lock.value === lock.code;
export const attempt = lock => ({ ...lock, tries: lock.tries + 1 });
