// Зеркала: сцена рисуется ещё раз из-за стекла. Кто виден только в зеркале, лежит в отдельном слое.
import { COMMON, VERTEX } from './glsl.js';
const THREE = window.THREE;
const MIRROR_REACH = 1.6;            // м: половина самого большого зеркала с запасом
const FRAGMENT = /* glsl */`
precision highp float; precision highp int; in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor;
uniform sampler2D tMirror; uniform mat4 uMirrorM; uniform vec3 cameraPosition; uniform float uTime, uDust, uCold, uOn;
${COMMON}
void main(){ vec4 q=uMirrorM*vec4(vP,1.); vec2 uv=q.xy/q.w*.5+.5; uv+=(vec2(vn(vUv*3.),vn(vUv*3.+9.))-.5)*.004; vec3 c=uOn>.5?dec(texture(tMirror,uv).rgb):vec3(0.); vec2 e=min(vUv,1.-vUv); float edge=smoothstep(.06,.0,min(e.x,e.y)+.035*(fbm(vUv*14.)-.5)), spot=smoothstep(.74,.8,fbm(vUv*vec2(9.,17.)+3.))*smoothstep(.35,.0,min(e.x,e.y)); c*=mix(vec3(.86,.9,.88),vec3(.2,.17,.13),clamp(edge*.75+spot*.6,0.,1.)); c+=vec3(.03,.035,.04)*uDust*fbm(vUv*vec2(6.,10.)); float fr=smoothstep(.35*uCold,.0,min(e.x,e.y)*(1.2+fbm(vUv*12.)))*uCold; c=mix(c,vec3(.12,.16,.22)*(.6+fbm(vUv*40.)),fr*.7); outColor=vec4(enc(c),1.); }`;

export class Mirrors {
  constructor(shared) { this.shared = shared; this.list = new Map(); this.camera = new THREE.PerspectiveCamera(); this.camera.matrixAutoUpdate = true; this.v = Array.from({ length: 5 }, () => new THREE.Vector3()); this.plane = new THREE.Plane(); this.q = new THREE.Vector4(); this.cp = new THREE.Vector4(); this.frustum = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.ball = new THREE.Sphere(new THREE.Vector3(), MIRROR_REACH); }
  material(tag) {
    const u = { ...this.shared, tMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uDust: { value: .3 }, uOn: { value: 0 } }, m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u });
    this.list.set(tag, { u, rt: null, point: null, normal: null }); return m;
  }
  place(tag, point, normal, size = 640) { const q = this.list.get(tag); if (!q) return; q.point = new THREE.Vector3(...point); q.normal = new THREE.Vector3(...normal); q.size = size; }
  /* зеркало за спиной не рисуем: это целая вторая картинка */
  inView(cam, point) { this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, this.m.copy(cam.matrixWorld).invert())); this.ball.center.copy(point); return this.frustum.intersectsSphere(this.ball); }
  /* виртуальная камера за стеклом; ближняя плоскость срезает всё, что позади зеркала */
  render(renderer, scene, cam, tag, layers) {
    const q = this.list.get(tag); if (!q || !q.point) return false; const [pos, view, target, look, up] = this.v; pos.setFromMatrixPosition(cam.matrixWorld); view.copy(q.point).sub(pos); if (view.dot(q.normal) > 0 || !this.inView(cam, q.point)) { q.u.uOn.value = 0; return false; }
    if (!q.rt) { q.rt = new THREE.WebGLMultisampleRenderTarget(q.size, q.size, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); q.rt.samples = 4; q.u.tMirror.value = q.rt.texture; }
    view.reflect(q.normal).negate().add(q.point); look.set(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(cam.matrixWorld)).add(pos); target.copy(q.point).sub(look).reflect(q.normal).negate().add(q.point); const c = this.camera; c.position.copy(view); up.set(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(cam.matrixWorld)).reflect(q.normal); c.up.copy(up); c.lookAt(target); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(true); c.projectionMatrix.copy(cam.projectionMatrix); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    q.u.uMirrorM.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse); this.plane.setFromNormalAndCoplanarPoint(q.normal, q.point).applyMatrix4(c.matrixWorldInverse); const p = this.plane, cl = this.cp.set(p.normal.x, p.normal.y, p.normal.z, p.constant), P = c.projectionMatrix, e = P.elements, s = this.q; s.x = (Math.sign(cl.x) + e[8]) / e[0]; s.y = (Math.sign(cl.y) + e[9]) / e[5]; s.z = -1; s.w = (1 + e[10]) / e[14]; cl.multiplyScalar(2 / cl.dot(s)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - .002; e[14] = cl.w; c.projectionMatrixInverse.copy(P).invert();
    c.layers.mask = 0; for (const l of layers) c.layers.enable(l); q.u.uOn.value = 1; renderer.setRenderTarget(q.rt); renderer.clear(); renderer.render(scene, c); return true;
  }
}
