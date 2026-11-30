import {VERTEX_SHADER} from '../material-shaders.js';
import {RenderTarget} from './targets.js';
import {FullscreenPass} from './passes.js';
const EMISSION=`precision mediump float;varying vec3 vColor,vWorld;varying float vStyle,vArt;uniform float uHolidayPower;void main(){float glow=step(31.5,vStyle)*(1.-step(47.5,vStyle))+step(47.5,vStyle)*(1.-step(63.5,vStyle))*uHolidayPower+step(95.5,vStyle)*(1.-step(111.5,vStyle));gl_FragColor=vec4(clamp(vColor*glow,0.,1.),1.);}`;
const BLUR=`precision mediump float;varying vec2 vUV;uniform sampler2D uSource;uniform vec2 uStep;uniform float uExtract,uThreshold,uSoftness;void main(){vec3 c=texture2D(uSource,vUV).rgb*.227027;c+=(texture2D(uSource,vUV+uStep*1.384615).rgb+texture2D(uSource,vUV-uStep*1.384615).rgb)*.316216;c+=(texture2D(uSource,vUV+uStep*3.230769).rgb+texture2D(uSource,vUV-uStep*3.230769).rgb)*.070270;if(uExtract>.5)c*=smoothstep(uThreshold-uSoftness,uThreshold+max(.001,uSoftness),max(c.r,max(c.g,c.b)));gl_FragColor=vec4(c,1.);}`;
export const BLOOM_COMBINE=`precision mediump float;varying vec2 vUV;uniform sampler2D uSource,uBloom;uniform float uIntensity;void main(){gl_FragColor=vec4(clamp(texture2D(uSource,vUV).rgb+texture2D(uBloom,vUV).rgb*uIntensity,0.,1.),1.);}`;
export class EmissiveBloom{
 constructor(gl,caps){this.gl=gl;this.caps=caps;this.blur=new FullscreenPass(gl,BLUR,caps.maxAttributes);const shaders=[];
  try{this.program=gl.createProgram();for(const [kind,source] of [[gl.VERTEX_SHADER,VERTEX_SHADER],[gl.FRAGMENT_SHADER,EMISSION]]){const s=gl.createShader(kind);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(this.program,s);}gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));this.uniforms={};for(const key of ['uEye','uRight','uUp','uForward','uProjection','uNear','uFar','uHolidayPower','uFocusShell'])this.uniforms[key]=gl.getUniformLocation(this.program,key);this.attributes=['aPos','aCol','aStyle'].map(key=>gl.getAttribLocation(this.program,key));}catch(e){this.dispose();throw e;}finally{for(const s of shaders)gl.deleteShader(s);}
 }
 render(renderer,world,camera,basis,projection,near,params,scale=.5){const gl=this.gl,w=world.width,h=world.height;
  const sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
  if(this.mask?.width!==w||this.mask?.height!==h||this.a?.width!==sw||this.a?.height!==sh){this.release();this.mask=new RenderTarget(gl,w,h);this.a=new RenderTarget(gl,sw,sh);this.b=new RenderTarget(gl,sw,sh);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.mask.framebuffer);
  if(world.depthTexture)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,world.depthTexture,0);else gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,world.depth);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.colorMask(true,true,true,true);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(this.program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.enable(gl.CULL_FACE);
  const u=this.uniforms;gl.uniform3f(u.uEye,camera.x,camera.y,camera.z);for(const [key,v] of [['uRight',basis.right],['uUp',basis.up],['uForward',basis.forward]])gl.uniform3fv(u[key],v);gl.uniform2f(u.uProjection,projection*h/w,projection);gl.uniform1f(u.uNear,near);gl.uniform1f(u.uFar,45);gl.uniform4f(u.uFocusShell,0,0,0,0);gl.uniform1f(u.uHolidayPower,renderer.holidayPower&&(!renderer.holidayPower.on||!renderer.holidayPower.supply?.on)?0:1);
  for(let i=0;i<this.caps.maxAttributes;i++)gl.disableVertexAttribArray(i);
  for(const [vbo,ibo,count] of [[renderer.vbo,renderer.ibo,renderer.count],[renderer.dynamicVbo,renderer.dynamicIbo,renderer.dynamicCount]]){gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);for(let i=0;i<3;i++){const at=this.attributes[i];if(at<0)continue;gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,i===2?1:3,gl.FLOAT,false,64,[0,12,48][i]);}gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);}
  this.blur.draw(this.mask.texture,this.a,sw,sh,(gl,p)=>{gl.uniform2f(p.uniform('uStep'),0,0);gl.uniform1f(p.uniform('uExtract'),1);gl.uniform1f(p.uniform('uThreshold'),params.threshold);gl.uniform1f(p.uniform('uSoftness'),params.softness);});
  this.blur.draw(this.a.texture,this.b,sw,sh,(gl,p)=>{gl.uniform1f(p.uniform('uExtract'),0);gl.uniform2f(p.uniform('uStep'),params.radius/sw,0);});
  this.blur.draw(this.b.texture,this.a,sw,sh,(gl,p)=>gl.uniform2f(p.uniform('uStep'),0,params.radius/sh));return this.a.texture;
 }
 release(){for(const key of ['mask','a','b']){this[key]?.dispose();this[key]=null;}}
 dispose(){this.release();this.blur?.dispose();if(this.program)this.gl.deleteProgram(this.program);}
}
