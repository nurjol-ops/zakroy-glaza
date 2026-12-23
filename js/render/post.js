// Последние проходы: веки, свечение, тональная кривая, резкость, зерно
import { COMMON, FULLSCREEN } from './glsl.js';
const THREE = window.THREE;
const LEVELS = 5;

const LIDS = /* glsl */`
uniform float uLid, uAspect;
/* 0 = видно комнату, 1 = изнанка века */
float lids(vec2 uv){ if(uLid<=0.) return 0.; if(uLid>=1.) return 1.; vec2 p=(uv*2.-1.); float x=p.x*p.x, k=uLid, u=mix(1.5,-.16,k)-x*.34*(1.-k*.75), l=mix(-1.42,-.16,k*k)+x*.26*(1.-k*.75), s=.05+.1*(1.-k); return 1.-smoothstep(l-s,l+s,p.y)*smoothstep(u+s,u-s,p.y); }`;
const BRIGHT = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tA, tB; uniform vec2 uPx; uniform float uKnee; ${COMMON} ${LIDS}
vec3 at(vec2 u){ float k=lids(u); vec3 a=vec3(0.), b=a;
#ifdef OPEN
  a=dec(texture(tA,u).rgb);
#endif
#ifdef SHUT
  b=dec(texture(tB,u).rgb);
#endif
  vec3 c=mix(a,b*1.4,k); float l=lum(c); return c/(1.+l*.35)*smoothstep(uKnee*.2,uKnee*1.6,l+.02); }
void main(){ o=vec4(enc((at(vUv+uPx*vec2(-.5,-.5))+at(vUv+uPx*vec2(.5,-.5))+at(vUv+uPx*vec2(-.5,.5))+at(vUv+uPx*vec2(.5,.5)))*.25),1.); }`;
const DOWN = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uPx; ${COMMON}
vec3 t(float x,float y){ return dec(texture(tA,vUv+uPx*vec2(x,y)).rgb); }
void main(){ o=vec4(enc(t(0.,0.)*.5+(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.125),1.); }`;
const UP = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tA, tB; uniform vec2 uPx; uniform float uMix; ${COMMON}
vec3 t(float x,float y){ return dec(texture(tA,vUv+uPx*vec2(x,y)).rgb); }
void main(){ vec3 c=(t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*.17+(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.08; o=vec4(enc(c*uMix+dec(texture(tB,vUv).rgb)),1.); }`;
const FINAL = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tA, tB, tBloom, tAfter; uniform vec2 uPx;
uniform float uTime, uExposure, uBloom, uBlur, uVig, uGrain, uAfter, uFade, uFlash, uSat, uContrast, uSharp, uPulseK, uDouble; uniform vec3 uShadow, uLight, uThrough, uFadeC; ${COMMON} ${LIDS}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 openEye(vec2 uv){
#ifdef BLUR
  if(uBlur>.002){ vec3 s=vec3(0.); float w=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4+h12(gl_FragCoord.xy)*6.28, r=sqrt((float(i)+.5)/16.)*uBlur; vec2 d=vec2(cos(a)/uAspect,sin(a))*r; vec3 c=dec(texture(tA,uv+d).rgb); float k=1.+lum(c)*2.; s+=c*k; w+=k; } return s/w; }
#endif
  vec2 e=(uv-.5); float ca=dot(e,e)*.0035; vec3 c=vec3(texture(tA,uv-e*ca).r,texture(tA,uv).g,texture(tA,uv+e*ca).b);
  if(uSharp>0.){ vec3 b=(texture(tA,uv+vec2(uPx.x,0.)).rgb+texture(tA,uv-vec2(uPx.x,0.)).rgb+texture(tA,uv+vec2(0.,uPx.y)).rgb+texture(tA,uv-vec2(0.,uPx.y)).rgb)*.25; vec3 d=c-b; c+=clamp(d*uSharp,-.05,.05); }
  return dec(c);
}
void main(){
  vec2 uv=vUv; float k=lids(uv); vec3 col=vec3(0.);
#ifdef OPEN
  if(k<1.){ vec3 a=openEye(uv);
#ifdef BLUR
    if(uDouble>0.) a=mix(a,openEye(uv+vec2(uDouble,uDouble*.3)),.4);
#endif
    col=a; }
#endif
#ifdef SHUT
  if(k>0.){ // изнанка век: красноватая тьма, фосфены, остаточный след последнего увиденного
    vec2 q=(uv-.5)*vec2(uAspect,1.); float n=fbm(q*2.3+vec2(uTime*.05,-uTime*.03)), m=fbm(q*5.1-uTime*.07+n*2.), g=h12(gl_FragCoord.xy+fract(uTime*3.)*97.);
    vec3 dark=vec3(.0105,.0036,.0046)*(.55+n*1.3)+vec3(.006,.002,.008)*m+vec3(.004)*(g-.5); dark+=vec3(.05,.012,.008)*uPulseK*smoothstep(1.1,.2,length(q)); vec3 c=dark+dec(texture(tB,uv).rgb);
    if(uAfter>.004){ vec3 f=dec(texture(tAfter,uv+(vec2(n,m)-.5)*.012).rgb); float l=lum(aces(f*uExposure)); c+=mix(vec3(.03,.10,.085),vec3(.11,.03,.09),l)*(.16+.5*l)*uAfter; }
    c+=uThrough*(.6+.5*n)*(1.-.35*dot(q,q)); col=mix(col,c,k); float rim=k*(1.-k)*4.*step(uLid,.999); col+=vec3(.06,.012,.008)*rim*(.3+uThrough.r);
  }
#endif
  col+=dec(texture(tBloom,uv).rgb)*uBloom; vec2 v=(uv-.5)*vec2(mix(1.,uAspect,.35),1.); col*=1.-uVig*smoothstep(.18,.95,dot(v,v)*1.9); col*=uExposure;
  float L=lum(col); col=mix(vec3(L),col,uSat); col=mix(col*uShadow,col*uLight,smoothstep(0.,.55,L)); col=aces(col); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),uContrast);
  col=mix(col,uFadeC,uFade); col+=uFlash; float gr=h12(gl_FragCoord.xy*.73+fract(uTime*7.)*113.)-.5; col+=gr*uGrain*(1.-.6*L)+(h12(gl_FragCoord.xy+3.)-.5)/255.; o=vec4(col,1.);
}`;

const V3 = (a, b, c) => ({ value: new THREE.Vector3(a, b, c) }), F = v => ({ value: v });
/* отдельные варианты для открытых, закрытых и полуприкрытых глаз: видеокарта не считает лишнего */
const EYES = [{ OPEN: 1 }, { SHUT: 1 }, { OPEN: 1, SHUT: 1 }];
export class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(g, null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.u = { tA: F(null), tB: F(null), tBloom: F(null), tAfter: F(null), uPx: { value: new THREE.Vector2() }, uTime: F(0), uAspect: F(1), uLid: F(0), uExposure: F(2), uBloom: F(.55), uBlur: F(0), uVig: F(.5), uGrain: F(.03), uAfter: F(0), uFade: F(0), uFadeC: V3(0, 0, 0), uFlash: F(0), uSat: F(1.05), uContrast: F(.12), uSharp: F(.55), uPulseK: F(0), uDouble: F(0), uShadow: V3(.92, 1, 1.12), uLight: V3(1.05, 1, .95), uThrough: V3(0, 0, 0) };
    const mat = (f, u, defines = {}) => new THREE.RawShaderMaterial({ defines, glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    const each = (f, u, extra) => EYES.map(e => mat(f, u, { ...e, ...extra })); this.brights = each(BRIGHT, { tA: this.u.tA, tB: this.u.tB, uPx: { value: new THREE.Vector2() }, uKnee: F(.55), uLid: this.u.uLid, uAspect: this.u.uAspect }); this.down = mat(DOWN, { tA: F(null), uPx: { value: new THREE.Vector2() } }); this.up = mat(UP, { tA: F(null), tB: F(null), uPx: { value: new THREE.Vector2() }, uMix: F(1) }); this.copy = mat(DOWN, { tA: F(null), uPx: { value: new THREE.Vector2(.002, .002) } }); this.finals = [each(FINAL, this.u), each(FINAL, this.u, { BLUR: 1 })];
  }
  target(w, h, ms) { const o = { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false, depthBuffer: !!ms }, t = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o); if (ms) t.samples = ms; t.texture.generateMipmaps = false; return t; }
  resize(w, h, samples) {
    for (const t of [this.open, this.closed, this.after, ...(this.dn || []), ...(this.ups || [])]) if (t) t.dispose();
    this.open = this.target(w, h, samples); this.closed = this.target(Math.round(w * .85), Math.round(h * .85), samples); this.after = this.target(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.dn = []; this.ups = []; let a = w, b = h;
    for (let i = 0; i < LEVELS; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.dn.push(this.target(a, b)); if (i < LEVELS - 1) this.ups.push(this.target(a, b)); }
    this.u.tA.value = this.open.texture; this.u.tB.value = this.closed.texture; this.u.tAfter.value = this.after.texture; this.u.uPx.value.set(1 / w, 1 / h); this.u.uAspect.value = w / h;
  }
  pass(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); }
  /* запомнить последний кадр перед тем, как глаза закроются */
  remember() { this.copy.uniforms.tA.value = this.open.texture; this.pass(this.copy, this.after); }
  /* собрать все варианты заранее, чтобы первое моргание не дёргалось */
  preheat(rt) { for (const m of [...this.brights, ...this.finals.flat(), this.down, this.up, this.copy]) this.pass(m, rt); }
  render() {
    const eye = this.u.uLid.value <= 0 ? 0 : this.u.uLid.value >= 1 ? 1 : 2, soft = this.u.uBlur.value > .002 || this.u.uDouble.value > 0 ? 1 : 0, bright = this.brights[eye]; bright.uniforms.uPx.value.copy(this.u.uPx.value); this.pass(bright, this.dn[0]);
    for (let i = 1; i < LEVELS; i++) { const s = this.dn[i - 1]; this.down.uniforms.tA.value = s.texture; this.down.uniforms.uPx.value.set(1 / s.width, 1 / s.height); this.pass(this.down, this.dn[i]); }
    let small = this.dn[LEVELS - 1]; for (let i = LEVELS - 2; i >= 0; i--) { const q = this.up.uniforms; q.tA.value = small.texture; q.tB.value = this.dn[i].texture; q.uPx.value.set(1 / small.width, 1 / small.height); q.uMix.value = .85; this.pass(this.up, this.ups[i]); small = this.ups[i]; }
    this.u.tBloom.value = this.ups[0].texture; this.pass(this.finals[soft][eye], null);
  }
}
