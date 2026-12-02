import {ContactShadows} from './contact-shadows.js';
import {readSettings,writeSettings} from './persistence.js';
import {PostprocessingQuality} from './quality.js';
import {PostprocessingMetrics} from './metrics.js';
import {DynamicVisuals} from './dynamic.js';
import {preset} from './presets.js';
import {Volumetrics} from './volumetrics.js';
import {DepthEffects,AO_COMBINE,DOF,depthUniforms,focusRay} from './depth-effects.js';
import {EmissiveBloom,BLOOM_COMBINE} from './bloom.js';
import {LENS,SPATIAL,COMPARE} from './lens-shader.js';
import {defaults,EFFECTS,parameter,validateSettings} from './schema.js';
import {detectCapabilities} from './capabilities.js';
import {RenderTarget} from './targets.js';
import {FullscreenPass} from './passes.js';
import {COPY} from './shaders.js';
export class PostprocessingController{
 constructor(gl){this.gl=gl;const saved=readSettings();this.settings=saved.settings;this.storageNotice=saved.notice;this.preference=window.matchMedia('(prefers-reduced-motion: reduce)');this.dynamicVisuals=new DynamicVisuals(this.settings.effects);this.capabilities=detectCapabilities(gl);this.metrics=new PostprocessingMetrics(gl,this.capabilities.timerQuery);this.qualityControl=new PostprocessingQuality();this.width=1;this.height=1;this.comparisonMode='off';this.temporaryOriginal=false;this.comparisonDivider=.5;this.listeners=new Set();this.error=null;this.active=false;this.passes=0;this.onPageHide=()=>this.flushSettings();window.addEventListener('pagehide',this.onPageHide);}
 flushSettings(){clearTimeout(this.saveTimer);if(this.persistEnabled===false)return;const notice=writeSettings(this.settings);if(notice)this.storageNotice=notice;}
 subscribe(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn);}
 changed(){clearTimeout(this.saveTimer);this.saveTimer=setTimeout(()=>this.flushSettings(),180);for(const fn of this.listeners)fn(this.settings);}
 setEnabled(value){this.settings.enabled=!!value;this.changed();}
 setEffectEnabled(id,value){if(!Object.hasOwn(EFFECTS,id))throw Error('Efecto desconocido');if(value&&EFFECTS[id].requires&&!this.capabilities[EFFECTS[id].requires])throw Error('Efecto no disponible: requiere profundidad WebGL');if(value&&this.comparisonMode==='split'&&(id==='volumetric'||id==='ao'&&!this.capabilities.depthTexture))this.comparisonMode='off';this.settings.effects[id].enabled=!!value;this.settings.presetId='A08';this.changed();}
 setParameter(id,key,value){this.settings.effects[id].params[key]=parameter(id,key,value);this.settings.presetId='A08';this.changed();}
 resetParameter(id,key){this.setParameter(id,key,EFFECTS[id].params[key][0]);}
 resetEffect(id){if(!Object.hasOwn(EFFECTS,id))throw Error('Efecto desconocido');this.settings.effects[id]=defaults().effects[id];this.settings.presetId='A08';this.changed();}
 resetAll(){this.settings=defaults();this.error=null;this.changed();}
 applyPreset(id){this.comparisonMode='off';this.temporaryOriginal=false;const saved=this.settings.customPresets,accessibility=this.settings.accessibility;this.settings=preset(id);this.settings.customPresets=saved;this.settings.accessibility=accessibility;this.error=null;this.changed();}
 saveCustom(name){if(this.settings.customPresets.length>=32)throw Error('Máximo 32 perfiles');name=String(name).trim();if(!name||name.length>48)throw Error('Nombre de 1 a 48 caracteres');const settings=this.getSettings();settings.customPresets=[];const id=globalThis.crypto?.randomUUID?.()??'p-'+Date.now();this.settings.customPresets.push({id,name,settings});this.selectedCustom=id;this.changed();}
 applyCustom(id){const p=this.settings.customPresets.find(p=>p.id===id);if(!p)throw Error('Selecciona un perfil');const list=this.settings.customPresets;this.settings=validateSettings({...p.settings,customPresets:[]});this.settings.customPresets=list;this.settings.presetId='A08';this.changed();}
 renameCustom(id,name){const p=this.settings.customPresets.find(p=>p.id===id);if(!p)throw Error('Selecciona un perfil');name=String(name).trim();if(!name||name.length>48)throw Error('Nombre de 1 a 48 caracteres');p.name=name;this.changed();}
 deleteCustom(id){this.settings.customPresets=this.settings.customPresets.filter(p=>p.id!==id);this.changed();}
 importJSON(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>65536)throw Error('Máximo 64 KiB');const settings=validateSettings(JSON.parse(text));for(const [id,effect] of Object.entries(settings.effects))if(EFFECTS[id].requires&&!this.capabilities[EFFECTS[id].requires])effect.enabled=false;this.settings=settings;this.error=null;this.changed();}
 getSettings(){return JSON.parse(JSON.stringify(this.settings));}
 getCapabilities(){const {timerQuery,...rest}=this.capabilities;return {...rest,ambientOcclusion:this.capabilities.depthTexture?'SSAO':'Sombras de contacto geométricas',timerQuery:!!timerQuery};}
 getDiagnostics(){return {storageNotice:this.storageNotice,quality:this.activeQuality?.name??this.settings.quality,cpuMs:this.metrics.cpuMs??null,gpuWorldMs:this.metrics.gpuMs,samples:this.metrics.report.samples??0,fps:this.frameMs?1000/this.frameMs:0,frameMs:this.frameMs??0,error:this.error,active:this.active,passes:this.passes,width:this.width,height:this.height};}
 setContext(context,deltaSeconds){this.context=context;this.deltaSeconds=deltaSeconds;}
 setVisualTime(time,seed=0){if(!import.meta.env.DEV)throw Error('Solo disponible en desarrollo');if(time!==null&&(!Number.isFinite(time)||time<0)||!Number.isFinite(seed))throw Error('Tiempo visual inválido');this.visualTime=time;this.visualSeed=seed;}
 capture(){return new Promise((resolve,reject)=>{if(this.captureRequest){reject(Error('Captura pendiente'));return;}const timer=setTimeout(()=>{this.captureRequest=null;reject(Error('La captura requiere una escena activa'));},5000);this.captureRequest={resolve,reject,timer};});}
 captureFrame(canvas){if(!this.captureRequest)return;const request=this.captureRequest;this.captureRequest=null;clearTimeout(request.timer);try{request.resolve(canvas.toDataURL('image/png'));}catch(e){request.reject(e);}}
 setComparison(mode){if(!['off','original','split'].includes(mode))throw Error('Comparación inválida');if(mode==='split'&&(this.settings.effects.volumetric.enabled||!this.capabilities.depthTexture&&this.settings.effects.ao.enabled))throw Error('La comparación dividida requiere apagar los efectos geométricos; utiliza Original / activo.');this.comparisonMode=mode;}
 resize(width,height){if(width!==this.width||height!==this.height){this.releaseTargets();this.width=width;this.height=height;}}
 shouldProcess(){return !this.error&&this.settings.enabled&&this.settings.presetId!=='A00'&&this.comparisonMode!=='original'&&!this.temporaryOriginal&&(Object.entries(this.effectiveEffects??this.settings.effects).some(([id,e])=>{if(!e.enabled||EFFECTS[id].requires&&!this.capabilities[EFFECTS[id].requires])return false;if('intensity' in e.params&&e.params.intensity===0)return false;if(id==='grading')return Object.entries(e.params).some(([k,v])=>v!==EFFECTS.grading.params[k][0]);return true;}));}
 ensureResources(){
  this.copy??=new FullscreenPass(this.gl,COPY,this.capabilities.maxAttributes);
  if(!this.world){try{this.world=new RenderTarget(this.gl,this.width,this.height,{depth:true,sampleDepth:this.capabilities.depthTexture});}catch(e){if(!this.capabilities.depthTexture)throw e;this.capabilities.depthTexture=false;this.settings.effects.dof.enabled=false;this.world=new RenderTarget(this.gl,this.width,this.height,{depth:true});}}
 }
 beginWorld(){const now=performance.now();if(this.lastFrameTime){const dt=now-this.lastFrameTime;if(dt<500)this.frameMs=this.frameMs?this.frameMs*.9+dt*.1:dt;}this.lastFrameTime=now;this.effectiveEffects=this.dynamicVisuals.update(this.settings,this.context,this.visualTime!=null?0:this.deltaSeconds);
  if(this.preference.matches||this.context?.reducedMotion){this.effectiveEffects.motion.enabled=false;this.effectiveEffects.analog.enabled=false;this.effectiveEffects.grain.params.speed=0;this.effectiveEffects.aberration.params.intensity=Math.min(.15,this.effectiveEffects.aberration.params.intensity);}
  this.activeQuality=this.qualityControl.update(this.settings.quality,now,!document.hidden&&this.context?.qualityActive!==false);
  this.effectiveEffects.ao.params.samples=Math.min(this.activeQuality.samples,this.effectiveEffects.ao.params.samples);this.effectiveEffects.volumetric.params.quality=Math.min(this.activeQuality.scale,this.effectiveEffects.volumetric.params.quality);this.active=false;this.passes=0;this.metrics.begin(now,this.shouldProcess());if(!this.shouldProcess()){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null);return false;}try{this.ensureResources();this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.world.framebuffer);this.active=true;}catch(e){this.fail(e);}return this.active;}
 renderContactShadows(renderer,camera,basis,projection,near){
  if(!this.active||this.capabilities.depthTexture||!(this.effectiveEffects??this.settings.effects).ao.enabled)return;
  try{if(!this.contacts){this.contacts=new ContactShadows(this.gl,this.capabilities.maxAttributes);this.contacts.rebuild(renderer.worldBoxes??[]);}this.contacts.render(camera,basis,projection,near,(this.effectiveEffects??this.settings.effects).ao.params,this.height/this.width);}catch(e){this.fail(e);}
 }
 renderVolumetrics(renderer,camera,basis,projection,near,flash,time){
  if(!this.active||!(this.effectiveEffects??this.settings.effects).volumetric.enabled)return;
  try{this.volumetric??=new Volumetrics(this.gl,this.capabilities.maxAttributes);this.volumetric.render(renderer,camera,basis,projection,near,flash,time,(this.effectiveEffects??this.settings.effects).volumetric.params);}catch(e){this.fail(e);}
 }
 renderEmission(renderer,camera,basis,projection,near){
  this.frameProjection=projection;this.frameNear=near;
  if(this.active&&this.settings.effects.dof.enabled&&this.settings.effects.dof.params.auto&&(!this.focusTime||performance.now()-this.focusTime>250)){this.focusTarget=focusRay(renderer,camera,basis.forward);this.focusTime=performance.now();}
  this.bloomTexture=null;if(!this.active||!(this.effectiveEffects??this.settings.effects).bloom.enabled||(this.effectiveEffects??this.settings.effects).bloom.params.intensity===0)return;
  try{this.bloom??=new EmissiveBloom(this.gl,this.capabilities);this.bloomTexture=this.bloom.render(renderer,this.world,camera,basis,projection,near,(this.effectiveEffects??this.settings.effects).bloom.params,this.activeQuality.scale);this.passes+=4;}catch(e){this.fail(e);}
 }
 processWorld({camera,time,motion}={}){
  if(!this.active)return;
  try{
   const gl=this.gl,effects=this.effectiveEffects??this.settings.effects,w=this.width,h=this.height;
   this.output??=new RenderTarget(gl,w,h);this.scratch??=new RenderTarget(gl,w,h);
   let source=this.world.texture;let target=this.output;
   const draw=(pass,setup)=>{pass.draw(source,target,w,h,setup);source=target.texture;target=target===this.output?this.scratch:this.output;this.passes++;};
   const projection=this.frameProjection??1.3,near=this.frameNear??.07;
   if(effects.ao.enabled&&this.world.depthTexture){
    this.depthEffects??=new DepthEffects(gl,this.capabilities);const ao=this.depthEffects.render(this.world,effects.ao.params,projection,near,this.activeQuality.scale);this.passes++;
    this.aoCombine??=new FullscreenPass(gl,AO_COMBINE,this.capabilities.maxAttributes);
    draw(this.aoCombine,(gl,p)=>{depthUniforms(gl,p,this.world,projection,near);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,ao.texture);gl.uniform1i(p.uniform('uAO'),2);gl.uniform2f(p.uniform('uAOSize'),ao.width,ao.height);});
   }
   if(effects.dof.enabled&&this.world.depthTexture){const e=effects.dof.params;const target=e.auto?(this.focusTarget??e.focus):e.focus;this.focus=(this.focus??target)+(target-(this.focus??target))*(1-Math.exp(-Math.min(.1,this.deltaSeconds??.016)/.25));this.dof??=new FullscreenPass(gl,DOF,this.capabilities.maxAttributes);draw(this.dof,(gl,p)=>{depthUniforms(gl,p,this.world,projection,near);gl.uniform1f(p.uniform('uFocus'),this.focus);gl.uniform1f(p.uniform('uIntensity'),e.intensity);gl.uniform1f(p.uniform('uAperture'),e.aperture);gl.uniform1f(p.uniform('uSamples'),this.activeQuality.samples);gl.uniform1f(p.uniform('uProtect'),Number(!!motion?.interactionOutline));});}
   if(this.bloomTexture){this.bloomCombine??=new FullscreenPass(gl,BLOOM_COMBINE,this.capabilities.maxAttributes);draw(this.bloomCombine,(gl,p)=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.bloomTexture);gl.uniform1i(p.uniform('uBloom'),1);gl.uniform1f(p.uniform('uIntensity'),effects.bloom.params.intensity);});}
   if(['grading','vignette','grain','aberration','dither','pixel','analog','tone'].some(id=>effects[id].enabled)){
    this.lens??=new FullscreenPass(gl,LENS,this.capabilities.maxAttributes);
    draw(this.lens,(gl,p)=>{gl.uniform2f(p.uniform('uSize'),w,h);gl.uniform1f(p.uniform('uTime'),this.visualTime??time??0);gl.uniform1f(p.uniform('uSeed'),this.visualSeed??0);gl.uniform1f(p.uniform('uProtection'),motion?.scanOutline||motion?.interactionOutline? .2:1);
     for(const [id,e] of Object.entries(effects)){gl.uniform1f(p.uniform(id+'_enabled'),Number(e.enabled));for(const [key,value] of Object.entries(e.params))gl.uniform1f(p.uniform(id+'_'+key),value);}
    });
   }
   const reduced=motion?.reduced||this.settings.accessibility.reducedMotion;
   for(const [id,mode] of [['fxaa',1],['sharpen',0],['motion',2]]){
    const e=effects[id];if(!e.enabled||id==='motion'&&(reduced||this.context?.cinematic)){if(id==='motion')this.previousCamera=null;continue;}
    this.spatial??=new FullscreenPass(gl,SPATIAL,this.capabilities.maxAttributes);
    const p=e.params;let dx=0,dy=0;
    if(id==='motion'&&camera&&this.previousCamera){const prev=this.previousCamera;let yaw=camera.yaw-prev.yaw;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));if(Math.hypot(camera.x-prev.x,camera.y-prev.y,camera.z-prev.z)<1&&Math.abs(yaw)<.4&&!motion?.grasp){dx=Math.max(-p.maxDisplacement,Math.min(p.maxDisplacement,yaw*w));dy=Math.max(-p.maxDisplacement,Math.min(p.maxDisplacement,(camera.pitch-prev.pitch)*h));}}
    draw(this.spatial,(gl,pass)=>{gl.uniform2f(pass.uniform('uSize'),w,h);gl.uniform2f(pass.uniform('uMotion'),dx/w,dy/h);gl.uniform1f(pass.uniform('uMode'),mode);gl.uniform1f(pass.uniform('uAmount'),p.intensity??p.sensitivity);gl.uniform1f(pass.uniform('uRadius'),p.radius??1);gl.uniform1f(pass.uniform('uSamples'),p.samples??5);});
   }
   if(camera){this.previousCamera??={};Object.assign(this.previousCamera,camera);}
   if(source!==this.world.texture){
    this.compare??=new FullscreenPass(gl,COMPARE,this.capabilities.maxAttributes);
    // Read original only into a separate target, never from its own attachment.
    this.compare.draw(source,target,w,h,(gl,p)=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.world.texture);gl.uniform1i(p.uniform('uOriginal'),1);gl.uniform1f(p.uniform('uSplit'),Number(this.comparisonMode==='split'));gl.uniform1f(p.uniform('uDivider'),this.comparisonDivider);});
    this.copy.draw(target.texture,this.world,w,h);this.passes+=2;
   }
  }catch(e){this.fail(e);}
 }
 present(){if(!this.active)return;try{this.copy.draw(this.world.texture,null,this.width,this.height);this.passes++;}catch(e){this.fail(e);}}
 bindWorld(){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.active?this.world.framebuffer:null);}
 fail(error){this.comparisonMode='off';this.temporaryOriginal=false;this.error=String(error?.message||error);this.active=false;this.settings.enabled=false;this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null);this.changed();}
 releaseTargets(){this.world?.dispose();this.world=null;this.output?.dispose();this.output=null;this.scratch?.dispose();this.scratch=null;this.previousCamera=null;}
 endFrame(){this.metrics.end();}
 dispose(){this.flushSettings();window.removeEventListener('pagehide',this.onPageHide);this.metrics.dispose();if(this.captureRequest){clearTimeout(this.captureRequest.timer);this.captureRequest.reject(Error('Escena cerrada'));this.captureRequest=null;}this.releaseTargets();this.contacts?.dispose();this.volumetric?.dispose();this.depthEffects?.dispose();this.aoCombine?.dispose();this.dof?.dispose();this.bloom?.dispose();this.bloomCombine?.dispose();this.copy?.dispose();this.lens?.dispose();this.spatial?.dispose();this.compare?.dispose();this.listeners.clear();}
}
