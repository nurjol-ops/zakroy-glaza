// Мир закрытых глаз: точки и меловые линии, которые освещают звуки
import { COMMON, VERTEX } from './glsl.js';
import { MAX_PULSES } from '../config.js';
const THREE = window.THREE;

const PULSES = /* glsl */`
uniform vec4 uPulse[${MAX_PULSES}]; uniform vec4 uPulseC[${MAX_PULSES}]; uniform float uNear;
/* свет от звуков: яркий фронт волны и тающий след за ним */
vec3 heard(vec3 p, vec3 n, vec3 eye){
  vec3 s=vec3(0.); for(int i=0;i<${MAX_PULSES};i++){ vec4 q=uPulse[i]; if(uPulseC[i].a<=0.) continue; vec3 d=q.xyz-p; float r=length(d), k=q.w-r; float front=exp(-k*k*(k>0.?9.:60.)), tail=step(0.,k)*exp(-k*.95)*.42; float face=.45+.55*max(0.,dot(n,d/max(r,.001))); s+=uPulseC[i].rgb*(front+tail)*uPulseC[i].a*face/(1.+r*r*.035); }
  float e=length(eye-p); return s+vec3(.5,.26,.24)*uNear*exp(-e*e*.55);
}`;
const FRAGMENT = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor; uniform vec3 cameraPosition, uInk, uShift; uniform float uTime, uTruth, uFade, uWarm[12]; uniform sampler2D tAlb; uniform float uHasTex;
${COMMON}
${PULSES}
float dots(vec2 p, float s, float px){ vec2 c=floor(p/s), r=fract(p/s)-.5, h=h22(c); vec2 j=(h-.5)*.62; float rad=.13+.17*h12(c+3.7), d=length(r-j)-rad, w=px/s; return smoothstep(w,-w,d)*(.55+.75*h.x)*min(1.,rad/max(w,.001)*1.2); }
void main(){
  vec3 n=normalize(vN), dv=cameraPosition-vP; float dist=length(dv); if(!gl_FrontFacing) n=-n; vec3 an=abs(n); vec3 b=vP-uShift; vec2 p=an.y>.6?b.xz:(an.x>an.z?b.zy:b.xy); // точки едут вместе с фигурой
  float px=dist*.0016, lod=log2(max(dist,.45)*1.15), l0=floor(lod), f=smoothstep(.15,.85,lod-l0), s=.0125*exp2(l0);
#ifdef FIGURE
  s*=.5; // людей рисуют точки помельче и яркий контур
#endif
  float k=mix(dots(p,s,px),dots(p+3.1,s*2.,px),f);
  vec3 L=heard(vP,n,cameraPosition); L/=1.+.42*lum(L); /* несколько звуков сразу не должны слепить */ float rim=pow(1.-abs(dot(n,dv/dist)),2.5); float tone=uHasTex>.5?.55+.9*sqrt(lum(toLin(texture(tAlb,vUv).rgb))):.6+.6*sqrt(lum(toLin(vTint)));
  vec3 col=uInk*L*(k*tone*1.55+.035+rim*.16);
#ifdef FIGURE
  col+=uInk*(L*(.12+1.5*rim)+.05*rim);
#endif
  if(uTruth>0.) col+=uInk*(L*.28+uTruth*(.05+.22*k+.25*rim))*tone; if(vGlow>0) col+=vec3(.75,.13,.05)*uWarm[vGlow]*(.35+k*.6);
  outColor=vec4(enc(col*uFade),1.);
}`;
const LINE_V = /* glsl */`
precision highp float; in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uTime; out vec3 vP; ${COMMON}
void main(){ vec4 p=modelMatrix*vec4(position*.001,1.); float t=floor(uTime*7.); p.xyz+=(vec3(h12(p.xy*31.+t),h12(p.yz*37.+t),h12(p.zx*41.+t))-.5)*.011; vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; gl_Position.z-=.0012*gl_Position.w; }`;
const LINE_F = /* glsl */`
precision highp float; in vec3 vP; out vec4 outColor; uniform vec3 cameraPosition, uInk; uniform float uFade; ${COMMON} ${PULSES}
void main(){ vec3 L=heard(vP,normalize(cameraPosition-vP),cameraPosition); L/=1.+.42*lum(L); float chalk=.45+.75*vn(vP.xz*70.+vP.y*90.); outColor=vec4(enc(uInk*L*chalk*1.25*uFade),1.); }`;

export const echoMaterial = (uniforms, defines = {}) => new THREE.RawShaderMaterial({ defines, glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: THREE.DoubleSide });
export const chalkMaterial = uniforms => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LINE_V, fragmentShader: LINE_F, uniforms });
export const echoUniforms = shared => ({ ...shared, uInk: { value: new THREE.Vector3(1, .9, .82) }, uTruth: { value: 0 }, tAlb: { value: null }, uHasTex: { value: 0 }, uShift: { value: new THREE.Vector3() } });
