import {createFrameSampler} from '../frame-sampler.js';
export class PostprocessingMetrics{
 constructor(gl,extension){this.gl=gl;this.extension=extension;this.sampler=createFrameSampler(180);this.pending=[];this.free=[];this.active=null;this.gpuMs=null;this.report={};this.reportAt=0;}
 begin(now,enabled){this.started=now;const gl=this.gl,e=this.extension;if(!e)return;
  const first=this.pending[0];if(first&&e.getQueryObjectEXT(first,e.QUERY_RESULT_AVAILABLE_EXT)){this.pending.shift();if(!gl.getParameter(e.GPU_DISJOINT_EXT))this.gpuMs=e.getQueryObjectEXT(first,e.QUERY_RESULT_EXT)/1e6;else this.gpuMs=null;this.free.push(first);}
  if(enabled&&this.pending.length<3){this.active=this.free.pop()||e.createQueryEXT();e.beginQueryEXT(e.TIME_ELAPSED_EXT,this.active);}
 }
 end(){const now=performance.now(),e=this.extension;if(this.active){e.endQueryEXT(e.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}this.cpuMs=now-this.started;this.sampler.record(this.started,this.cpuMs);if(now-this.reportAt>1000){this.reportAt=now;this.report=this.sampler.report();}}
 pause(){this.sampler.pause();}
 dispose(){const e=this.extension;if(!e)return;if(this.active){e.endQueryEXT(e.TIME_ELAPSED_EXT);e.deleteQueryEXT(this.active);this.active=null;}for(const q of [...this.pending,...this.free])e.deleteQueryEXT(q);this.pending.length=this.free.length=0;}
}
