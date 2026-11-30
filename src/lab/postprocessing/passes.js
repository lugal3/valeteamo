import {VERTEX} from './shaders.js';
export class FullscreenPass{
 constructor(gl,fragment,maxAttributes){
  if(!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision)fragment=fragment.replace('precision highp float;','precision mediump float;');
  this.gl=gl;this.maxAttributes=maxAttributes;this.uniforms={};const shaders=[];
  try{
   this.program=gl.createProgram();for(const [kind,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,fragment]]){const shader=gl.createShader(kind);shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));gl.attachShader(this.program,shader);}
   gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));
   this.attribute=gl.getAttribLocation(this.program,'aPosition');this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  }catch(e){this.dispose();throw e;}finally{for(const shader of shaders)gl.deleteShader(shader);}
 }
 uniform(name){if(!Object.hasOwn(this.uniforms,name))this.uniforms[name]=this.gl.getUniformLocation(this.program,name);return this.uniforms[name];}
 draw(source,target,width,height,setup){const gl=this.gl;
  gl.bindFramebuffer(gl.FRAMEBUFFER,target?.framebuffer||null);gl.viewport(0,0,width,height);gl.useProgram(this.program);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.STENCIL_TEST);gl.stencilMask(0);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);
  for(let i=0;i<this.maxAttributes;i++)gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.enableVertexAttribArray(this.attribute);gl.vertexAttribPointer(this.attribute,2,gl.FLOAT,false,0,0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,source);gl.uniform1i(this.uniform('uSource'),0);setup?.(gl,this);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 dispose(){if(this.buffer)this.gl.deleteBuffer(this.buffer);if(this.program)this.gl.deleteProgram(this.program);}
}
