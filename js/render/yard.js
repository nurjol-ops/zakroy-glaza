// Вид из окна: двор, панельные дома, фонарь, снегопад и иней на стекле. Всё считается лучом сквозь стекло.
import { COMMON, VERTEX } from './glsl.js';
const THREE = window.THREE;
const FRAGMENT = /* glsl */`
precision highp float; precision highp int;
in vec3 vP, vN, vTint; in vec2 vUv, vUv1; in vec2 vMat; flat in int vGlow; out vec4 outColor;
uniform vec3 cameraPosition, uSky0, uSky1, uLamp; uniform float uTime, uFrost, uSnowfall, uLit, uSun, uBoom; uniform samplerCube tEnv; uniform vec4 uHead;
${COMMON}
const float GROUND=-8.6;
/* фасад панельного дома: окна 3 м, этажи 2.8 м */
vec4 facade(vec2 p, float seed, float floors, float px){
  float H=floors*2.8+.8; vec2 q=vec2(p.x/3.,(p.y-GROUND-.8)/2.8), c=floor(q), f=fract(q); if(p.y>GROUND+H||p.y<GROUND) return vec4(0.);
  vec3 wall=mix(vec3(.17,.19,.25),vec3(.21,.22,.27),h12(c+seed)); float seam=smoothstep(.02+px,.0,min(f.x,min(1.-f.x,min(f.y,1.-f.y)))); wall*=1.-.35*seam; wall*=.75+.35*vn(p*vec2(.7,.25)+seed);
  float w=smoothstep(.0,.02+px,min(f.x-.24,.76-f.x))*smoothstep(0.,.02+px,min(f.y-.3,.82-f.y)); float r=h12(c*1.7+seed*3.1), on=step(r,uLit)*step(0.,q.y); vec3 lit=mix(vec3(1.,.62,.26),vec3(1.,.8,.5),h12(c+9.)); if(h12(c+17.)>.86) lit=vec3(.35,.55,1.)*(.7+.3*sin(uTime*(3.+r*5.)+r*40.)*sin(uTime*7.3+r*9.));
  float bar=smoothstep(.02+px,.0,abs(f.x-.55)-.01), cur=.55+.45*smoothstep(.0,.35,abs(f.x-.5)*2.)*vn(vec2(f.x*40.,c.y+c.x)); vec3 win=mix(vec3(.03,.045,.075),lit*(.9+.9*h12(c+5.))*cur,on)*(1.-.6*bar); vec3 col=mix(wall*(.22+uSun*.9),win,w); float sill=smoothstep(.02+px,0.,abs(f.y-.28)-.012)*step(.2,f.x)*step(f.x,.8); col=mix(col,vec3(.42,.5,.66)*(.35+uSun),sill); return vec4(col,1.);
}
float tree(vec2 p, float s){ // голое дерево: ветвление отражениями
  p.x+=.05*sin(p.y*2.+s); float d=1e3, w=.055; for(int i=0;i<8;i++){ d=min(d,max(abs(p.x)-w*(1.-p.y*.35),abs(p.y-.5)-.52)); p.y-=.72+.06*sin(s+float(i)); p.x=abs(p.x); float a=.5+.12*sin(s*1.7+float(i)*2.); p=mat2(cos(a),sin(a),-sin(a),cos(a))*p*1.42; w*=.92; } return d; }
void main(){
  vec3 rd=normalize(vP-cameraPosition), ro=vP; float side=sign(rd.x); vec3 sky=mix(uSky0,uSky1,smoothstep(-.02,.42,rd.y)); sky+=uSky0*.25*fbm(rd.zy*vec2(3.,9.)/abs(rd.x)); vec3 col=sky; float far=1e3; vec3 lampP=vec3(side*12.5,-1.2,1.3);
  if(rd.y<-.001){ float t=(GROUND-ro.y)/rd.y; vec2 g=ro.xz+rd.xz*t; float road=smoothstep(2.6,2.2,abs(g.x-side*19.+sin(g.y*.07))), path=smoothstep(.7,.5,abs(g.y-1.5-sin(g.x*.3)*1.2)); vec3 sn=mix(vec3(.45,.53,.7),vec3(.6,.68,.84),fbm(g*.35)); sn*=1.-.45*path*(.6+.4*vn(g*3.)); sn=mix(sn,vec3(.2,.22,.28),road*(.55+.3*fbm(g*vec2(3.,.4)))); float dl=length(vec3(g.x,GROUND,g.y)-lampP); vec3 li=mix(uSky0,uSky1,.4)*1.15+uLamp*22./(dl*dl)+uSun*vec3(1.2,.95,.7); col=mix(sn*li,sky,1.-exp(-t*.011)); far=t; }
  float px=fwidth(rd.y/abs(rd.x))*14.; float t1=(side*44.-ro.x)/rd.x; vec3 q=ro+rd*t1; vec4 f=facade(vec2(q.z+7.,q.y),1.+side,9.,px); if(f.a>0.&&t1<far&&fract((q.z+30.)/46.)<.78){ col=mix(f.rgb,sky,.3); far=t1; }
  float t2=(side*74.-ro.x)/rd.x; q=ro+rd*t2; f=facade(vec2(q.z*1.02+31.,q.y),5.+side,16.,px*1.6); if(f.a>0.&&t2<far&&fract((q.z+90.)/60.)<.42){ col=mix(f.rgb,sky,.55); far=t2; }
  for(int i=0;i<3;i++){ float X=side*(15.+float(i)*6.5), t=(X-ro.x)/rd.x; q=ro+rd*t; float cell=8.5+float(i)*2., id=floor(q.z/cell), hh=5.2+3.*h12(vec2(id,float(i)+side)); vec2 u=vec2(q.z-(id+.5+.5*(h12(vec2(id,float(i)*7.+side))-.5))*cell,q.y-GROUND)/hh*2.1; if(abs(u.x)<1.9&&u.y>0.&&u.y<3.2){ float d=tree(u,id*3.+float(i)); float w=px*.32; float a=smoothstep(w,-w,d-.006); vec3 tc=vec3(.045,.05,.07)+uLamp*.10/(1.+dot(q-lampP,q-lampP)*.06)+uSun*.12+vec3(.35,.42,.55)*.16*step(.5,vn(u*30.)); col=mix(col,tc,a*.92); } }
  vec3 ld=lampP-ro; float along=dot(ld,rd), off=length(ld-rd*along); float tp=(lampP.x-ro.x)/rd.x; q=ro+rd*tp; float pole=smoothstep(.05+px*.4,.02,abs(q.z-lampP.z-.35))*step(q.y,lampP.y+.1); col=mix(col,vec3(.05,.05,.06),pole*.9); col+=uLamp*(exp(-off*off*18.)*7.+.55/(1.+off*off*3.5)+.09/(1.+off*.7));
  if(uHead.w>0.){ vec3 h=uHead.xyz-ro; for(int i=0;i<2;i++){ vec3 e=h+vec3(0.,0.,float(i)*1.3-.65); float o=length(e-rd*dot(e,rd)); col+=vec3(1.,.9,.7)*uHead.w*(exp(-o*o*9.)*5.+.5/(1.+o*o*4.)); } }
  for(int i=0;i<5;i++){ float z=2.5+float(i)*float(i)*1.7, t=(side*z)/rd.x; q=ro+rd*t; vec2 u=vec2(q.z,q.y)/(.35+.13*float(i)); u.y+=uTime*(1.5-.16*float(i)); u.x+=uTime*.35+sin(uTime*.5+u.y*.35+float(i))*.6; vec2 c=floor(u), g=fract(u)-.5, h=h22(c+float(i)*17.); float d=length(g-(h-.5)*.7); vec3 near=q-lampP; float br=.32+2.2/(1.+dot(near,near)*.12); col+=mix(uSky1,uLamp*.5+.12,.45)*br*smoothstep(.075,.01,d)*step(h.x,uSnowfall)*1.6; }
  vec2 e=min(vUv,1.-vUv); float edge=min(e.x,e.y), n1=fbm(vUv*9.), n2=fbm(vUv*vec2(23.,31.)+n1*4.); float fr=smoothstep(uFrost*.42+.02,uFrost*.1-.02,edge*.9+n1*.16-uFrost*.06+(1.-vUv.y)*-.05); vec2 fv=vUv*vec2(7.,9.); float fern=0.; for(int i=0;i<4;i++){ vec2 a=fv+vec2(fbm(fv*.8+float(i)),fbm(fv*.8+4.))*1.6; fern+=pow(1.-abs(fract(a.x*.9+a.y*(.6+float(i)*.37))-.5)*2.,14.)*.55; fv=mat2(.8,.6,-.6,.8)*fv*1.55; } vec3 ice=mix(uSky1*1.1+.02,uLamp*.35+uSky1*.5,.35)*(.55+fern*.9+n2*.5); col=mix(col,ice+uSun*vec3(.5,.42,.36)*(.4+fern),clamp(fr*(.62+fern*.4),0.,.96));
  vec3 R=reflect(rd,normalize(vN)); float fz=.04+.9*pow(1.-abs(dot(rd,vN)),5.); col+=dec(textureLod(tEnv,R,1.).rgb)*fz*.8; outColor=vec4(enc(col),1.);
}`;
export const yardUniforms = shared => ({ ...shared, uSky0: { value: new THREE.Vector3(.055, .078, .15) }, uSky1: { value: new THREE.Vector3(.012, .023, .062) }, uLamp: { value: new THREE.Vector3(1.5, .72, .26) }, uFrost: { value: .55 }, uSnowfall: { value: .5 }, uLit: { value: .3 }, uSun: { value: 0 }, uBoom: { value: 0 } });
export const yardMaterial = uniforms => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
