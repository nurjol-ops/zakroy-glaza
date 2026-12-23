// Сколько длится реплика и как её «проговорить» слогами
const VOWEL = /[аеёиоуыэюя]/gi, SYLLABLE = .135, READ_CHAR = .05, READ_BASE = 1.05;
export const readingTime = text => READ_BASE + text.length * READ_CHAR;
/* слоги с паузами на знаках препинания: [{ at, index, rate }] */
export function syllables(text, seed = 1, count = 12) {
  const out = []; let at = 0, n = seed * 7 + text.length; const rand = () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; }, asks = text.trim().endsWith('?');
  for (const word of text.split(/\s+/)) {
    const v = (word.match(VOWEL) || []).length; for (let i = 0; i < v; i++) { out.push({ at, index: Math.floor(rand() * count) % count, rate: .94 + rand() * .12 }); at += SYLLABLE * (.85 + rand() * .3); }
    at += /[.!?…]$/.test(word) ? .32 : /[,:;»]$/.test(word) ? .16 : .035;
  }
  if (asks) out.slice(-2).forEach((s, i) => { s.rate *= 1.08 + i * .08; }); return { list: out, length: at };
}
