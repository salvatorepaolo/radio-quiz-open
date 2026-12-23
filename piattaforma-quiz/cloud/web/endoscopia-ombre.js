// SPDX-License-Identifier: EUPL-1.2
// Disegno dell'interno di un lume pieno d'aria (WebGL 2), usato da endoscopia-via.js e da endoscopia-naso/naso.js (23/12/2026).
// Volume V: rosso = densità, verde = distanza dalla parete / (12,75 mm × K). Q: caduta della luce. La tinta è verde di proposito:
// i colori non sono comunque quelli veri, e il color carne in miniatura poteva essere frainteso.
export const FOV = Math.tan(46 * Math.PI / 180);
export const VS=`#version 300 es
in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}`;
export const FS=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 q;out vec4 o;uniform sampler3D V;uniform vec3 P,F,R,U;uniform float iso;
uniform vec3 B;uniform float K,Q;
vec2 s(vec3 p){return texture(V,p/B).rg;}
vec3 n(vec3 p,float e){vec2 h=vec2(e,0.);return -vec3(s(p+h.xyy).r-s(p-h.xyy).r,s(p+h.yxy).r-s(p-h.yxy).r,s(p+h.yyx).r-s(p-h.yyx).r);}
float ru(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define H(c) fract(sin(dot(i+c,vec3(12.99,78.23,37.72)))*43758.5)
return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float r=length(q);if(r>1.){o=vec4(0.);return;}
 vec3 d=normalize(F+(R*q.x+U*q.y)*${FOV.toFixed(4)}*(1.+.12*r*r)),p;float t=.05,a=.05;bool c=false;
 for(int k=0;k<170;k++){p=P+d*t;if(any(lessThan(p,vec3(0)))||any(greaterThan(p,B)))break;vec2 v=s(p);if(v.r>iso){c=true;break;}a=t;t+=max(.12*K,v.g*12.75*K*.85-.35);if(t>95.*K)break;}
 if(!c){o=vec4(.015,.008,.008,1.);return;}
 for(int k=0;k<6;k++){float m=(a+t)*.5;if(s(P+d*m).r>iso)t=m;else a=m;}
 p=P+d*t;vec3 g=normalize(n(p,.55)+n(p,1.1)*.8);float l=max(dot(g,-d),0.),ao=clamp(s(p+g*1.6).g*12.75*K/1.5,0.,1.)*.55+clamp(s(p+g*4.).g*12.75*K/3.5,0.,1.)*.45;
 float at=1./(1.+t*t/Q),m=ru(p*1.3)*.6+ru(p*4.)*.4;
 vec3 b=mix(vec3(.80,.36,.33),vec3(.93,.58,.52),m*.55+.45*ao);b=mix(b*vec3(.8,.5,.5),b,.35+.65*ao);
 vec3 k=b*(.10+.95*pow(l,.8))*at*(.45+.55*ao)*1.45;vec3 g2=normalize(g+(vec3(ru(p*3.),ru(p*3.+7.),ru(p*3.+13.))-.5)*.1);
 k+=vec3(1.,.95,.9)*pow(max(dot(g2,-d),0.),60.)*.45*at;k*=smoothstep(1.,.86,r);float y=pow(dot(k,vec3(.5,.35,.15)),.8);o=vec4(min(vec3(1.),y*1.12*vec3(.5,.93,.82)+pow(y,6.)*vec3(.35,.1,.12)),1.);}`;
