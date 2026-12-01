import {megaEmiPigment} from './emy-variants/mega/material.js';
import {MEGA_LAB_DEFAULT} from './mega-lab.js';
import {geometry} from './renderer.js';
import {installEmyModel,poseEmy} from './emy-cat.js';
import {loadEmyVariant} from './emy-model-selector.js';
import {createEmyCoatTexture} from './emy-texture.js';

// Isolated, demand-rendered inspection scene. Never uses the live house actor.
export function previewMesh(variant){
 const add=(id,x,y,z,w,h,d,mat,solid,extra)=>({id,x,y,z,w,h,d,mat,solid,...extra,...(variant.model?{emyVariant:variant}:{})});
 const install=variant.model?.installEmyModel||installEmyModel;
 const cat={x:0,y:0,z:0,yaw:0,age:1,parts:install(add,{prefix:'preview-emy',neural:!!variant.model}) ,emyVariant:variant};
 poseEmy(cat,{mode:'idle',phase:1,reduced:true,blend:1,dt:null});
 return geometry(cat.parts.map(p=>p.box).filter(b=>!b.hiddenGeometry));
}
const vertex=`attribute vec3 p,c,n;attribute vec2 uv;attribute float art;
uniform vec3 center;uniform vec2 orbit,scale;uniform float fit;
varying vec3 C,N;varying vec2 UV;varying float A;
vec3 rotate(vec3 v){float a=orbit.x,b=orbit.y;v=vec3(cos(a)*v.x+sin(a)*v.z,v.y,-sin(a)*v.x+cos(a)*v.z);return vec3(v.x,cos(b)*v.y-sin(b)*v.z,sin(b)*v.y+cos(b)*v.z);}
void main(){vec3 q=rotate(p-center)*fit;gl_Position=vec4(q.xy*scale,-q.z*.25,1.);C=c;N=rotate(n);UV=uv;A=art;}`;
const fragment=`precision mediump float;varying vec3 C,N;varying vec2 UV;varying float A;uniform sampler2D coat;uniform float megaMode,megaExposure;
${megaEmiPigment}
void main(){vec3 col=C;if(A>19.5&&A<20.1){vec3 t=texture2D(coat,UV).rgb;col*=mix(vec3(dot(t,vec3(.30,.59,.11))),t,.18);}else if(A>20.4&&A<20.5){vec4 t=texture2D(coat,UV);if(megaMode>1.5&&megaMode<2.5){gl_FragColor=vec4(t.rgb,1.);return;}if(megaMode>5.5&&megaMode<6.5){gl_FragColor=vec4(normalize(N)*.5+.5,1.);return;}if(megaMode>7.5){gl_FragColor=vec4(megaApprovedRGB(t,C),1.);return;}if(megaMode>6.5){gl_FragColor=vec4(UV,0.,1.);return;}col=megaMode>2.5&&megaMode<4.5?vec3(.72):megaAlbedo(t,C,megaEye(t,C));}else if(A>20.1&&A<20.5){col=texture2D(coat,UV).rgb;}else if(A>20.5&&A<21.5){float r=length((UV-.5)*2.);col=mix(vec3(.05),C,smoothstep(.12,.25,r));}
float light=.65+.55*max(0.,dot(normalize(N),normalize(vec3(-.4,.8,.7))));if(A>20.4&&A<20.5)light*=megaExposure;gl_FragColor=vec4(clamp(col*light,0.,1.),1.);}`;
export class EmyPreview{
 constructor(canvas,onStatus){
  this.canvas=canvas;this.onStatus=onStatus;this.megaLab={...MEGA_LAB_DEFAULT};this.generation=0;this.yaw=.65;this.pitch=-.12;this.zoom=1;this.points=new Map();
  const gl=this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL no disponible');
  const shader=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=this.program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  this.vbo=gl.createBuffer();this.ibo=gl.createBuffer();this.texture=createEmyCoatTexture(gl);this.abort=new AbortController();const opts={signal:this.abort.signal};
  const stop=e=>{e.stopPropagation();e.preventDefault();};
  canvas.addEventListener('pointerdown',e=>{stop(e);canvas.setPointerCapture(e.pointerId);this.points.set(e.pointerId,[e.clientX,e.clientY]);},opts);
  canvas.addEventListener('pointermove',e=>{if(!this.points.has(e.pointerId))return;stop(e);const old=this.points.get(e.pointerId),other=[...this.points].find(([id])=>id!==e.pointerId)?.[1];if(other){const a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(a>2)this.adjustZoom(b/a);}else{this.yaw+=(e.clientX-old[0])*.012;this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch+(e.clientY-old[1])*.012));}this.points.set(e.pointerId,[e.clientX,e.clientY]);this.request();},opts);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{this.points.delete(e.pointerId);e.stopPropagation();},opts);
  canvas.addEventListener('wheel',e=>{stop(e);this.adjustZoom(Math.exp(-e.deltaY*.001));},{...opts,passive:false});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onStatus('Visor no disponible. Cierra y vuelve a abrir Emy.');},opts);
  this.observer=new ResizeObserver(()=>this.request());this.observer.observe(canvas);
 }
 setMegaLab(settings){const changed=['mode','filter','exposure'].some(k=>this.megaLab[k]!==settings[k]);this.megaLab={...settings};if(changed)this.request();}
 orbitBy(yaw,pitch){this.yaw=(this.yaw+yaw)%(Math.PI*2);this.pitch=Math.max(-1.35,Math.min(1.35,this.pitch+pitch));this.request();}
 adjustZoom(f){this.zoom=Math.max(.65,Math.min(3.5,this.zoom*f));this.request();}
 reset(){this.yaw=.65;this.pitch=-.12;this.zoom=1;this.request();}
 async select(id){
  const ticket=++this.generation;this.count=0;this.request();this.onStatus('Cargando vista previa…');
  try{const variant=await loadEmyVariant(id);await this.texture.prepare(variant.url);if(ticket!==this.generation)return;
   this.variantId=id;const mesh=previewMesh(variant),gl=this.gl;if(mesh.vertices.length/16>65530)throw Error('Modelo demasiado grande');
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<mesh.vertices.length;i+=16)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],mesh.vertices[i+k]);hi[k]=Math.max(hi[k],mesh.vertices[i+k]);}
   this.center=lo.map((v,k)=>(v+hi[k])/2);this.fit=1.65/Math.max(.01,...hi.map((v,k)=>v-lo[k]));this.count=mesh.indices.length;
   gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);this.texture.enable(variant.url);this.onStatus('');this.request();
  }catch(e){if(ticket===this.generation){this.count=0;this.request();this.onStatus('No se pudo cargar la vista previa.');console.warn('Emy preview',e);}}
 }
 request(){if(this.raf||this.disposed)return;this.raf=requestAnimationFrame(()=>{this.raf=0;this.draw();});}
 draw(){const gl=this.gl,c=this.canvas;if(this.disposed||gl.isContextLost())return;const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,1.5,1024/Math.max(w,h));const width=Math.max(1,Math.round(w*d)),height=Math.max(1,Math.round(h*d));if(c.width!==width)c.width=width;if(c.height!==height)c.height=height;gl.viewport(0,0,c.width,c.height);gl.clearColor(.32,.33,.35,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!this.count)return;
  gl.enable(gl.DEPTH_TEST);gl.useProgram(this.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ibo);
  for(const [name,size,offset] of [['p',3,0],['c',3,3],['n',3,6],['uv',2,9],['art',1,11]]){const a=gl.getAttribLocation(this.program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,64,offset*4);}
  const u=name=>gl.getUniformLocation(this.program,name);gl.uniform3fv(u('center'),this.center);gl.uniform2f(u('orbit'),this.yaw,this.pitch);gl.uniform2f(u('scale'),Math.min(1,h/w),Math.min(1,w/h));gl.uniform1f(u('fit'),this.fit*this.zoom);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,this.texture.texture);gl.uniform1i(u('coat'),7);this.texture.setFilter(this.variantId==='mega'?this.megaLab.filter:0);gl.uniform1f(u('megaMode'),this.variantId==='mega'?this.megaLab.mode:0);gl.uniform1f(u('megaExposure'),this.variantId==='mega'?this.megaLab.exposure:1);gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
 }
 destroy(){if(this.disposed)return;this.disposed=true;this.generation++;cancelAnimationFrame(this.raf);this.abort.abort();this.observer.disconnect();this.texture.destroy();this.gl.deleteBuffer(this.vbo);this.gl.deleteBuffer(this.ibo);this.gl.deleteProgram(this.program);this.gl.getExtension('WEBGL_lose_context')?.loseContext();}
}
