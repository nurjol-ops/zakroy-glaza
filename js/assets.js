// Загрузка файлов с общим счётчиком и распаковка геометрии
const THREE = window.THREE;
const RETRY_MS = [400, 1200, 3000];         // паузы между попытками, если сеть моргнула
const TYPES = { Float32Array, Uint32Array, Int16Array, Uint16Array, Int8Array, Uint8Array };

export class Loader {
  constructor(base = 'data/', onProgress = () => {}) { this.base = base; this.onProgress = onProgress; this.done = 0; this.total = 0; this.textures = new Map(); this.shrink = 1; }
  expect(n) { this.total += n; this.report(); }
  report() { this.onProgress(this.total ? Math.min(1, this.done / this.total) : 0); }
  async get(path) {
    for (let i = 0; ; i++) {
      try { const r = await fetch(this.base + path); if (r.ok) return r; throw new Error(`Не загрузился файл ${path} (${r.status})`); } catch (e) { if (i >= RETRY_MS.length) throw e; await new Promise(ok => setTimeout(ok, RETRY_MS[i])); }
    }
  }
  async json(path) { this.expect(1); const j = await (await this.get(path)).json(); this.done++; this.report(); return j; }
  async bytes(path) { this.expect(1); const b = await (await this.get(path)).arrayBuffer(); this.done++; this.report(); return b; }
  /* картинка сразу раскладывается в видеопамять-пригодный вид; строка 0 = v 0 */
  async image(path) {
    this.expect(1); const blob = await (await this.get(path)).blob(); let img;
    try { img = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
    catch { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Картинка не читается: ' + path)); i.src = URL.createObjectURL(blob); }); }
    this.done++; this.report(); return img;
  }
  texture(path, opt = {}) {
    const key = path; if (this.textures.has(key)) return this.textures.get(key);
    const job = this.image(path).then(img => {
      const t = new THREE.Texture(img); t.flipY = false; t.format = THREE.RGBFormat; t.wrapS = t.wrapT = opt.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.minFilter = opt.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = opt.mip !== false; t.anisotropy = opt.aniso || 1; t.unpackAlignment = 1; t.needsUpdate = true; return t;
    });
    this.textures.set(key, job); return job;
  }
}

const fromBase64 = s => { const b = atob(s), n = b.length, out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = b.charCodeAt(i); return out; };
async function gunzip(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Браузер слишком старый: обновите его, чтобы игра запустилась');
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
/* сцена из файла: общие буферы вершин и список кусков */
export async function unpackScene(json) {
  const buf = await gunzip(fromBase64(json.bin)), get = name => { const [type, off, n] = json.parts[name], a = new TYPES[type](buf, off, n), step = json.delta && json.delta[name]; if (step) for (let i = step; i < n; i++) a[i] += a[i - step]; return a; };
  const A = (name, size, norm) => { const a = new THREE.BufferAttribute(get(name), size, !!norm); a.onUpload(function () { this.array = null; }); return a; };
  const attrs = { position: A('pos', 4), normal: A('nor', 4, true), color: A('col', 4, true), ...(json.parts.uv && { uv: A('uv', 2), uv1: A('uv1', 2, true) }) }, index = new THREE.BufferAttribute(get('idx'), 1);
  const linePos = new THREE.BufferAttribute(get('lin'), 3);
  return { ...json, bin: null, attrs, index, linePos };
}
export const probeBytes = json => ({ ...json, probes: fromBase64(json.probes) });
