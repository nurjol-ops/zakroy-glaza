// Поверхности мира с открытыми глазами: запечённый свет, рельеф, блики и отражения комнаты
import { COMMON, VERTEX } from './glsl.js';
const THREE = window.THREE;

const FRAGMENT = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor;
uniform sampler2D tAlb, tNrm; uniform vec3 cameraPosition; uniform float uTime;
uniform vec3 uG[9], uG8, uGlow[12]; uniform samplerCube tEnv; uniform vec3 uEnvPos, uEnvLo, uEnvHi; uniform float uEnvOn, uSnow, uCold, uNormK, uHasTex, uGold;
uniform vec4 uHead, uWinA; uniform vec2 uWinB; uniform vec3 uHeadCol;
#ifdef BAKED
uniform sampler2D tL0, tL1, tL2, tDir, tTint;
#else
uniform vec3 uCube[6];
#endif
${COMMON}
vec3 bump(vec3 n, vec2 t){ // касательный базис из производных: отдельные касательные хранить не нужно
  vec3 dx=dFdx(vP), dy=dFdy(vP); vec2 ux=dFdx(vUv), uy=dFdy(vUv); vec3 a=cross(dy,n), b=cross(n,dx); vec3 T=a*ux.x+b*uy.x, B=a*ux.y+b*uy.y; float m=max(dot(T,T),dot(B,B)); if(m<1e-20) return n; m=inversesqrt(m); return normalize(n+(T*t.x+B*t.y)*m*uNormK);
}
void main(){
  vec3 n=normalize(vN);
#ifdef TWO
  if(!gl_FrontFacing) n=-n;
#endif
  vec3 tint=toLin(vTint), alb=tint; float rough=vMat.x, metal=vMat.y; vec3 N=n;
  if(uHasTex>.5){ alb*=toLin(texture(tAlb,vUv).rgb); vec3 t=texture(tNrm,vUv).rgb; N=bump(n,t.xy*2.-1.); rough=clamp(t.z+(vMat.x-.5)*.8,.05,1.); }
  float sat=lum(alb); alb=mix(alb,vec3(sat)*vec3(.86,.97,1.12),uCold*.35);
#ifdef BAKED
  vec3 a=texture(tL0,vUv1).rgb, b=texture(tL1,vUv1).rgb, c=texture(tL2,vUv1).rgb; a*=a*a; b*=b*b; c*=c*c;
  a.rg/=1.+a.rg*vec2(9.,4.); // рамы у самого окна не должны слепить
  vec3 E=uG[0]*a.r+uG[1]*a.g+uG[2]*a.b+uG[3]*b.r+uG[4]*b.g+uG[5]*b.b+uG[6]*c.r+uG[7]*c.g+uG8*c.b;
  vec3 q=texture(tTint,vUv1).rgb; float ao=q.g; vec3 bt=vec3(q.r*2.,1.,q.b*2.); E*=bt/max(.05,lum(bt));
  vec3 D=texture(tDir,vUv1).rgb*2.-1.; float dl=length(D); E*=clamp((1.+1.5*dot(N,D))/max(.35,1.+1.5*dot(n,D)),.3,1.9);
#else
  vec3 w=N*N; vec3 E=w.x*(N.x>0.?uCube[0]:uCube[1])+w.y*(N.y>0.?uCube[2]:uCube[3])+w.z*(N.z>0.?uCube[4]:uCube[5]); float ao=1.; vec3 up=vec3(lum(uCube[0])-lum(uCube[1]),lum(uCube[2])-lum(uCube[3]),lum(uCube[4])-lum(uCube[5])); float dl=min(.8,length(up)/(lum(uCube[0]+uCube[1]+uCube[2]+uCube[3]+uCube[4]+uCube[5])*.3+1e-4)); vec3 D=normalize(up+1e-5)*dl;
#endif
  float el=lum(E); E/=1.+el*.3+max(0.,el-1.2)*.3; // скатерть под лампой и двери у плафона не выгорают добела
  if(uHead.w>0.){ // свет фар проходит сквозь окно и ползёт по комнате
    vec3 d=uHead.xyz-vP; float t=(uWinA.x-vP.x)/(abs(d.x)<1e-4?1e-4:d.x); vec3 z=vP+d*t; vec2 lo=vec2(uWinB.x,uWinA.z), hi=vec2(uWinB.y,uWinA.w), g=(z.zy-lo)/(hi-lo); if(t>0.&&t<1.){ vec2 e=smoothstep(vec2(0.),vec2(.03),g)*smoothstep(vec2(0.),vec2(.03),1.-g); float bar=smoothstep(.012,.03,abs(g.x-.36))*mix(1.,smoothstep(.01,.03,abs(g.y-.7)),step(g.x,.36)); E+=uHeadCol*(e.x*e.y*bar*uHead.w*(.25+.75*max(0.,dot(N,normalize(d))))); } }
  if(uSnow>0.){ float s=fbm(vP.xz*2.3)+.35*fbm(vP.xz*11.)-.18, k=smoothstep(.45,.85,n.y)*smoothstep(1.02-uSnow,1.2-uSnow,s+.35*uSnow); alb=mix(alb,vec3(.74,.82,.95)*(.9+.1*vn(vP.xz*160.)),k); rough=mix(rough,.8,k); metal*=1.-k; N=normalize(mix(N,n+vec3(vn(vP.xz*24.)-.5,0.,vn(vP.zx*24.+9.)-.5)*.5,k)); }
  vec3 V=normalize(cameraPosition-vP); float nv=max(dot(N,V),0.); vec3 F0=mix(vec3(.04),alb,metal); vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
  float r2=max(.0025,rough*rough), a2=r2*r2; vec3 Hh=normalize(normalize(D+1e-5)+V); float nh=max(dot(N,Hh),0.), dd=nh*nh*(a2-1.)+1.; float spec=min(a2/(dd*dd)*.16,3.)*dl*dl;
  vec3 col=alb*(1.-metal)*E+E*F*spec*ao;
  if(uEnvOn>.5){ vec3 R=reflect(-V,N); vec3 t1=(uEnvHi-vP)/R, t2=(uEnvLo-vP)/R, tm=max(t1,t2); float t=min(min(tm.x,tm.y),tm.z); vec3 env=dec(textureLod(tEnv,vP+R*max(t,0.)-uEnvPos,rough*6.5).rgb); float occ=clamp(ao*1.25,0.,1.)*mix(1.,smoothstep(0.,.05,lum(E)),.75); col+=env*F*occ; }
  if(vGlow>0){ vec3 g=uGlow[vGlow]; float rim=vGlow<9?mix(1.15,.75,nv*nv):1.; col+=vGlow==9&&uHasTex>.5?g*alb*3.2:g*tint*tint*rim*(vGlow<9?.7+.6*lum(alb/max(tint,vec3(.02))):1.); }
  col=mix(col,vec3(lum(col))*vec3(1.35,1.,.6),uGold*.28);
  outColor=vec4(enc(col)+(h12(gl_FragCoord.xy+fract(uTime)*61.)-.5)/255.,1.);
}`;

/* тюль: полупрозрачное кружево, подсвеченное окном */
const TULLE = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor;
uniform vec3 uG[9], uG8; uniform sampler2D tL0, tL1, tL2; uniform vec3 cameraPosition; uniform float uTime; uniform vec4 uHead; uniform vec3 uHeadCol;
${COMMON}
void main(){
  vec3 a=texture(tL0,vUv1).rgb, b=texture(tL1,vUv1).rgb, c=texture(tL2,vUv1).rgb; a*=a*a; b*=b*b; c*=c*c; a.rg/=1.+a.rg*vec2(9.,4.); vec3 E=uG[0]*a.r*.16+uG[1]*a.g*.5+uG[2]*a.b+uG[3]*b.r+uG[4]*b.g+uG[5]*b.b+uG[6]*c.r+uG[7]*c.g+uG8*c.b+uHeadCol*uHead.w*.25;
  vec2 p=vUv*3.2, i=floor(p), f=fract(p)-.5; f.x*=mod(i.y,2.)<.5?1.:-1.; float r=length(f), an=atan(f.y,f.x); float fl=smoothstep(.02,-.02,r-.19*(1.+.35*cos(an*6.)))+smoothstep(.02,0.,abs(r-.36)-.012)*.8; vec2 m=abs(fract(vUv*90.)-.5); float mesh=smoothstep(.28,.5,max(m.x,m.y)); float fw=fwidth(vUv.x)*90.; mesh=mix(mesh,.35,clamp(fw*1.4,0.,1.));
  float nv=abs(dot(normalize(vN),normalize(cameraPosition-vP))), al=clamp(.1+.32*mesh+fl*.5,0.,.95); al=1.-pow(1.-al,1./max(.25,nv)); outColor=vec4(enc(vec3(.86,.9,.95)*E*1.15),clamp(al,0.,.96));
}`;
/* стекло серванта: одно отражение поверх посуды */
const GLASS = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor; uniform samplerCube tEnv; uniform vec3 uEnvPos, uEnvLo, uEnvHi, cameraPosition;
${COMMON}
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vP), R=reflect(-V,N); vec3 t1=(uEnvHi-vP)/R,t2=(uEnvLo-vP)/R,tm=max(t1,t2); float t=min(min(tm.x,tm.y),tm.z), f=.05+.95*pow(1.-max(dot(N,V),0.),5.); vec3 env=dec(textureLod(tEnv,vP+R*t-uEnvPos,.5).rgb); outColor=vec4(enc(env*1.1),clamp(f*1.6,0.,.9)); }`;

const raw = (fragmentShader, uniforms, defines = {}, opt = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, defines, ...opt });
export const surfaceMaterial = (uniforms, { baked = true, two = false, figure = false } = {}) => raw(FRAGMENT, uniforms, { ...(baked && { BAKED: 1 }), ...(two && { TWO: 1 }), ...(figure && { FIGURE: 1 }) }, { side: two ? THREE.DoubleSide : THREE.FrontSide });
export const tulleMaterial = uniforms => raw(TULLE, uniforms, {}, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
export const glassMaterial = uniforms => raw(GLASS, uniforms, {}, { transparent: true, depthWrite: false });
