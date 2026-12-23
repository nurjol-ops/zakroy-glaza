// Общие куски шейдеров
export const COMMON = /* glsl */`
vec3 toLin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
/* обратимое сжатие яркости, чтобы свет помещался в обычные 8 бит */
vec3 enc(vec3 c){ c=max(c,0.); return sqrt(c/(1.+c)); }
vec3 dec(vec3 x){ x=min(x*x,vec3(.9965)); return x/(1.-x); }
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08; }
`;
/* вершины квартиры: миллиметры, номер светильника, металл, шероховатость */
export const VERTEX = /* glsl */`
precision highp float; precision highp int;
in vec4 position; in vec4 normal; in vec4 color;
#ifndef FIGURE
in vec2 uv; in vec2 uv1;
#endif
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vP, vN, vTint; out vec2 vUv, vUv1; out vec2 vMat; flat out int vGlow;
void main(){
  vec4 p = modelMatrix*vec4(position.xyz*.001,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal.xyz; vTint=color.rgb; vMat=vec2(color.a,max(0.,normal.w)); 
#ifdef FIGURE
  vUv=vec2(abs(atan(position.x,position.z))*.67,position.y*.000416); vUv1=vUv; // ткань фигуры обёрнута вокруг оси
#else
  vUv=uv; vUv1=uv1;
#endif
  vGlow=int(position.w+.5);
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const FULLSCREEN = /* glsl */`
precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
