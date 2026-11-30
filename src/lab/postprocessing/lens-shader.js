import {EFFECTS} from './schema.js';
const ids=['grading','vignette','grain','aberration','dither','pixel','analog','tone'];
export const LENS=`precision mediump float;
varying vec2 vUV;uniform sampler2D uSource;uniform vec2 uSize;uniform float uTime,uProtection,uSeed;
${ids.map(id=>`uniform float ${id}_enabled;`+Object.keys(EFFECTS[id].params).map(k=>`uniform float ${id}_${k};`).join('')).join('\n')}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
float bayer(vec2 p){vec2 a=mod(floor(p),2.);vec2 b=mod(floor(p*.5),2.);return (4.*(2.*a.x+3.*a.y-4.*a.x*a.y)+(2.*b.x+3.*b.y-4.*b.x*b.y)+.5)/16.-.5;}
void main(){
 vec2 uv=vUV;
 if(pixel_enabled>.5){float h=pixel_resolution*uSize.y/uSize.x;vec2 r=vec2(pixel_resolution,h)/pixel_size;uv=mix(uv,(floor(uv*r)+.5)/r,pixel_intensity);}
 if(analog_enabled>.5){uv.x+=sin(uv.y*analog_frequency+uTime*analog_speed)*.003*analog_intensity*analog_wave*uProtection;}
 uv=clamp(uv,vec2(.001),vec2(.999));vec3 c=texture2D(uSource,uv).rgb;
 if(aberration_enabled>.5){vec2 d=(uv-.5)*2.;float r=pow(min(1.,length(d)),aberration_edges);vec2 shift=d*r*aberration_intensity*aberration_separation/uSize*uProtection;c.r=texture2D(uSource,clamp(uv+shift,0.,1.)).r;c.b=texture2D(uSource,clamp(uv-shift,0.,1.)).b;}
 if(grading_enabled>.5){
  c*=exp2(grading_exposure);c+=grading_brightness;c=(c-.5)*grading_contrast+.5;
  float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,grading_saturation);
  c+=vec3(.10,0.,-.10)*grading_temperature+vec3(.06,-.06,.06)*grading_tint;
  c+=vec3(-.025,.005,.055)*(1.-smoothstep(.1,.6,l))*grading_coolShadows;
  c+=vec3(.055,.018,-.025)*smoothstep(.35,.85,l)*grading_warmLights;
  c=pow(max(c,0.),vec3(1./grading_gamma));
 }
 if(tone_enabled>.5){vec3 t=max(vec3(0.),c+tone_black);t=t/(1.+tone_highlights*t);c=mix(c,t,tone_intensity);}
 if(vignette_enabled>.5){float d=length((vUV-.5)*vec2(1.414,1.414));float v=smoothstep(vignette_radius,vignette_radius+vignette_softness,d);c=mix(c,vec3(vignette_red,vignette_green,vignette_blue),v*vignette_intensity);}
 if(grain_enabled>.5){vec2 p=floor(vUV*uSize/grain_size);float t=floor(uTime*grain_speed)+uSeed;float n=noise(p+vec2(t,t*.17))-.5;vec3 rgb=vec3(n);if(grain_chromatic>.5)rgb=vec3(n,noise(p+vec2(t+7.,t))-.5,noise(p+vec2(t,t+19.))-.5);c+=rgb*grain_intensity;}
 if(dither_enabled>.5)c+=bayer(gl_FragCoord.xy/dither_size)*dither_intensity;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
export const SPATIAL=`precision mediump float;varying vec2 vUV;uniform sampler2D uSource;uniform vec2 uSize,uMotion;uniform float uMode,uAmount,uRadius,uSamples;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec2 t=1./uSize;vec3 c=texture2D(uSource,vUV).rgb;
 if(uMode<.5){vec3 n=texture2D(uSource,vUV+vec2(t.x*uRadius,0.)).rgb;vec3 s=texture2D(uSource,vUV-vec2(t.x*uRadius,0.)).rgb;vec3 e=texture2D(uSource,vUV+vec2(0.,t.y*uRadius)).rgb;vec3 w=texture2D(uSource,vUV-vec2(0.,t.y*uRadius)).rgb;vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c-(n+s+e+w)*.25)*uAmount,lo,hi);}
 else if(uMode<1.5){
  vec3 nw=texture2D(uSource,vUV+vec2(-1.,-1.)*t).rgb,ne=texture2D(uSource,vUV+vec2(1.,-1.)*t).rgb,sw=texture2D(uSource,vUV+vec2(-1.,1.)*t).rgb,se=texture2D(uSource,vUV+t).rgb;
  float a=luma(nw),b=luma(ne),d=luma(sw),e=luma(se),m=luma(c);float lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
  if(hi-lo>max(.025,hi*uAmount)){vec2 dir=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float reduce=max((a+b+d+e)*.03125,.0078125);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),-8.,8.)*t;vec3 A=.5*(texture2D(uSource,vUV+dir*(-1./6.)).rgb+texture2D(uSource,vUV+dir*(1./6.)).rgb);vec3 B=A*.5+.25*(texture2D(uSource,vUV-dir*.5).rgb+texture2D(uSource,vUV+dir*.5).rgb);float lb=luma(B);c=lb<lo||lb>hi?A:B;}
 }else{vec3 sum=vec3(0.);float count=0.;for(int i=0;i<12;i++){if(float(i)>=uSamples)break;float f=float(i)/max(1.,uSamples-1.)-.5;sum+=texture2D(uSource,clamp(vUV+uMotion*f*uAmount,0.,1.)).rgb;count+=1.;}c=sum/max(1.,count);}
 gl_FragColor=vec4(c,1.);}`;
export const COMPARE=`precision mediump float;varying vec2 vUV;uniform sampler2D uSource,uOriginal;uniform float uSplit,uDivider;void main(){gl_FragColor=texture2D(uSource,vUV);if(uSplit>.5&&vUV.x<uDivider)gl_FragColor=texture2D(uOriginal,vUV);}`;
