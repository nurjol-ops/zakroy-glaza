// Дорога за лобовым стеклом: сумерки, метель, 41-й километр. Один луч на точку, без геометрии.
import { COMMON, VERTEX } from './glsl.js';
const THREE = window.THREE;
const FRAGMENT = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor;
uniform vec3 cameraPosition; uniform float uTime, uRun, uTruck, uSignZ, uSpeed, uFrost, uSwerve; uniform sampler2D tDecal; uniform vec4 uSignRect;
${COMMON}
const float G=-.28;
/* ряд елей: x = плотность, y = снег на лапах */
vec2 forest(vec2 p, float seed, float px){ vec2 r=vec2(0.); for(int k=0;k<2;k++){ float W=2.3+float(k)*.9, X=p.x/W+seed+float(k)*.47, c=floor(X), f=(fract(X)-.5)*W, hh=4.2+4.6*h12(vec2(c,seed+float(k))); f+=(h12(vec2(c,4.))-.5)*.7; float y=p.y/hh, tier=fract(y*9.+h12(vec2(c,9.))), w=hh*.17*(1.-y)*(.62+.42*(1.-tier))+.05; w*=.85+.3*vn(vec2(p.y*7.,c)); float a=smoothstep(px,-px,abs(f)-w)*step(p.y,hh); if(a>r.x) r=vec2(a,smoothstep(.45,.1,tier)*smoothstep(.35,.8,vn(vec2(f*9.+c,p.y*17.)))*a); } r.x=max(r.x,smoothstep(px,-px,p.y-1.1-.6*vn(vec2(p.x*.7,seed)))); return r; }
void main(){
  vec3 rd=normalize(vP-cameraPosition), ro=cameraPosition; rd.x+=uSwerve*rd.z*.08; float ahead=step(rd.z,0.);
  float glowBand=exp(-abs(rd.y-.015)*9.); vec3 sky=mix(vec3(.042,.058,.112),vec3(.008,.014,.038),smoothstep(0.,.5,rd.y)); sky+=vec3(.55,.2,.1)*glowBand*.2*smoothstep(1.3,-.2,abs(rd.x)); sky+=vec3(.03,.035,.05)*fbm(rd.xy*vec2(3.,8.)+4.); vec3 col=sky; float far=1e3;
  if(rd.y<-.0005){ float t=(G-ro.y)/rd.y; vec3 q=ro+rd*t; vec2 g=vec2(q.x+1.7,q.z-uRun); far=t; float px=clamp(t*t*.0009,.004,.6); // дорога шириной 7 м, мы на правой полосе
    float n=fbm(vec2(g.x*1.3,g.y*.35)), drift=smoothstep(.42,.75,n+.18*smoothstep(1.6,3.5,abs(g.x))+.1*vn(vec2(g.x*6.,g.y*1.5+uTime*3.))); vec3 as=vec3(.052,.056,.068)*(.8+.5*vn(g*9.)*exp(-t*.08)); float rut=smoothstep(.5,.0,abs(abs(abs(g.x)-1.75)-.75)); as*=1.-.25*rut; float dash=smoothstep(.075+px*.2,.055,abs(g.x))*step(.5,fract(g.y/9.)); as=mix(as,vec3(.55,.56,.6),dash*.8*exp(-t*.012)); float edge=smoothstep(.07+px*.2,.05,abs(abs(g.x)-3.35)); as=mix(as,vec3(.5,.52,.56),edge*.6); vec3 sn=vec3(.55,.63,.8)*(.75+.4*fbm(g*vec2(1.2,.8)));
    vec3 al=mix(as,sn,clamp(drift*(1.-rut*.6),0.,1.)); al=mix(al,sn,smoothstep(3.4,3.9,abs(g.x)+.35*fbm(g*.7)));
    vec2 lx=vec2(q.x,-q.z); float beam=0.; for(int i=0;i<2;i++){ float sx=float(i)*1.1-.55; vec2 d=lx-vec2(sx,1.9); float ang=abs(d.x)/max(d.y,.1); beam+=smoothstep(.42,.05,ang)*smoothstep(1.,5.,d.y)*exp(-d.y*.055); } vec3 li=vec3(.07,.092,.155)+vec3(.05,.02,.01)+vec3(1.35,1.1,.72)*beam*ahead*.36;
    if(uTruck>0.){ vec2 d=lx-vec2(-3.3,uTruck); float r=length(d); li+=vec3(1.3,1.15,.95)*(26./(r*r+6.))+vec3(1.2,1.05,.85)*exp(-abs(lx.x+3.3)*.5)*smoothstep(uTruck,uTruck*.2,lx.y)*1.4/(1.+uTruck*.05); }
    col=mix(al*li,sky,1.-exp(-t*.017)); }
  for(int i=3;i>=0;i--){ float X=7.5+float(i)*5.5, sd=sign(rd.x), t=(sd*X-ro.x)/rd.x; if(t>0.&&t<140.){ vec3 q=ro+rd*t; float pz=q.z-uRun; float px=t*.004+abs(rd.z/rd.x)*t*.002*(.3+uSpeed); vec2 fo=forest(vec2(pz,q.y-G),float(i)*7.+sd*3.,px); float a=fo.x; if(a>0.&&q.y>G){ vec3 tc=mix(vec3(.012,.016,.03),vec3(.05,.065,.1),float(i)*.25); tc+=vec3(.028,.037,.06)*fo.y*min(1.,.25+float(i)*.4)*(1.-float(i)*.2)+vec3(.5,.4,.26)*.10*fo.y*ahead*exp(-abs(q.z)*.03)*step(q.z,0.); if(uTruck>0.) tc+=vec3(.5,.42,.3)*(1.+4.*fo.y)*1.6/(q.z*q.z*.05+uTruck+20.)*ahead; col=mix(col,mix(tc,sky,1.-exp(-t*.02)),a); } } }
  if(uSignZ>0.&&ahead>.5){ float t=(-uSignZ-ro.z)/rd.z; vec3 q=ro+rd*t; vec2 s=(q.xy-vec2(3.05,1.55))/vec2(.62,.31); float pole=step(abs(q.x-3.05),.035)*step(q.y,1.3)*step(G,q.y); col=mix(col,vec3(.2,.2,.22),pole); if(t>0.&&max(abs(s.x),abs(s.y))<1.){ vec2 uv=s*.5+.5; vec3 tx=toLin(texture(tDecal,(uSignRect.xy+uv*uSignRect.zw)).rgb); col=tx*(.1+.9*exp(-uSignZ*.03)); } }
  if(uTruck>0.&&ahead>.5){ for(int i=0;i<4;i++){ vec3 L=vec3(-3.3+(i<2?-1.:1.)*(i%2==0?.92:.68),i%2==0?.75:.95,-uTruck); vec3 d=L-ro; float al=dot(d,rd), o=length(d-rd*al)/max(al*.02+.05,.05); col+=vec3(1.,.93,.78)*(exp(-o*o*3.)*9.+.6/(1.+o*o)+.055/(1.+o*.25))*(14./(uTruck+8.)); } }
  if(ahead>.5) for(int i=0;i<7;i++){ // снег летит навстречу
    float z=fract(float(i)/7.+uTime*(.18+uSpeed*.55)), dz=mix(16.,.9,z); vec2 u=rd.xy/-rd.z*dz*1.35+vec2(float(i)*3.7+uTime*.12,float(i)*1.9+uTime*.25); vec2 c=floor(u), f=fract(u)-.5, h=h22(c+float(i)*19.); vec2 o=f-(h-.5)*.5; vec2 dir=normalize(rd.xy+1e-4); float al=dot(o,dir), pr=length(o-dir*al), len=.01+uSpeed*.16*z; float d=length(vec2(max(0.,abs(al)-len),pr)); col+=vec3(.75,.8,.9)*smoothstep(.02,.003,d)*step(h.x,.42)*(.03+.17*z)*(1.+(uTruck>0.?30./(uTruck+12.):0.)); }
  vec2 e=min(vUv,1.-vUv); float n1=fbm(vUv*vec2(16.,8.)), fr=smoothstep(uFrost*.3+.02,0.,min(e.x*1.6,e.y)+n1*.14-.02); float fern=pow(1.-abs(fract(vUv.x*24.+n1*6.+vUv.y*13.)-.5)*2.,10.); col=mix(col,vec3(.03,.042,.075)*(.55+fern*.9+n1*.6)+(uTruck>0.?vec3(1.,.9,.7)*5./(uTruck+10.):vec3(0.)),clamp(fr*(.7+.3*fern),0.,.93));
  vec2 cell=floor(vUv*vec2(70.,40.)), dq=fract(vUv*vec2(70.,40.))-.5; vec2 hh=h22(cell); float drop=smoothstep(.03+.14*hh.x,.02,length(dq-(hh-.5)*.5))*step(.86,hh.y); col+=drop*(.03+(uTruck>0.?6./(uTruck+12.):0.)); outColor=vec4(enc(col),1.);
}`;
export const roadUniforms = (shared, decal, rect) => ({ ...shared, uRun: { value: 0 }, uTruck: { value: 0 }, uSignZ: { value: 0 }, uSpeed: { value: 1 }, uFrost: { value: .5 }, uSwerve: { value: 0 }, tDecal: { value: decal }, uSignRect: { value: new THREE.Vector4(rect[0] / 2048, 1 - (rect[1] + rect[3]) / 2048, rect[2] / 2048, rect[3] / 2048) } });
export const roadMaterial = uniforms => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: THREE.DoubleSide });
