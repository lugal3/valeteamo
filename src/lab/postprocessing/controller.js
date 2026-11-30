import {defaults,EFFECTS,parameter} from './schema.js';
import {detectCapabilities} from './capabilities.js';
import {RenderTarget} from './targets.js';
import {FullscreenPass} from './passes.js';
import {COPY} from './shaders.js';
export class PostprocessingController{
 constructor(gl){this.gl=gl;this.settings=defaults();this.capabilities=detectCapabilities(gl);this.width=1;this.height=1;this.comparisonMode='off';this.temporaryOriginal=false;this.comparisonDivider=.5;this.listeners=new Set();this.error=null;this.active=false;this.passes=0;}
 subscribe(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn);}
 changed(){for(const fn of this.listeners)fn(this.settings);}
 setEnabled(value){this.settings.enabled=!!value;this.changed();}
 setEffectEnabled(id,value){if(!EFFECTS[id])throw Error('Efecto desconocido');this.settings.effects[id].enabled=!!value;this.settings.presetId='A08';this.changed();}
 setParameter(id,key,value){this.settings.effects[id].params[key]=parameter(id,key,value);this.settings.presetId='A08';this.changed();}
 resetParameter(id,key){this.setParameter(id,key,EFFECTS[id].params[key][0]);}
 resetEffect(id){this.settings.effects[id]=defaults().effects[id];this.changed();}
 resetAll(){this.settings=defaults();this.error=null;this.changed();}
 applyPreset(id){if(id==='A00')this.resetAll();else throw Error('Perfil no disponible');}
 getSettings(){return JSON.parse(JSON.stringify(this.settings));}
 getCapabilities(){const {timerQuery,...rest}=this.capabilities;return {...rest,timerQuery:!!timerQuery};}
 getDiagnostics(){return {error:this.error,active:this.active,passes:this.passes,width:this.width,height:this.height};}
 setContext(context,deltaSeconds){this.context=context;this.deltaSeconds=deltaSeconds;}
 setComparison(mode){if(!['off','original','split'].includes(mode))throw Error('Comparación inválida');this.comparisonMode=mode;}
 resize(width,height){if(width!==this.width||height!==this.height){this.releaseTargets();this.width=width;this.height=height;}}
 shouldProcess(){return !this.error&&this.settings.enabled&&this.settings.presetId!=='A00'&&this.comparisonMode!=='original'&&!this.temporaryOriginal&&Object.values(this.settings.effects).some(e=>e.enabled);}
 ensureResources(){
  this.copy??=new FullscreenPass(this.gl,COPY,this.capabilities.maxAttributes);
  if(!this.world){try{this.world=new RenderTarget(this.gl,this.width,this.height,{depth:true,sampleDepth:this.capabilities.depthTexture});}catch(e){if(!this.capabilities.depthTexture)throw e;this.capabilities.depthTexture=false;this.world=new RenderTarget(this.gl,this.width,this.height,{depth:true});}}
 }
 beginWorld(){this.active=false;this.passes=0;if(!this.shouldProcess())return false;try{this.ensureResources();this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.world.framebuffer);this.active=true;}catch(e){this.fail(e);}return this.active;}
 processWorld(){if(!this.active)return;try{this.copy.draw(this.world.texture,null,this.width,this.height);this.passes++;}catch(e){this.fail(e);}}
 present(){if(!this.active)return;try{this.copy.draw(this.world.texture,null,this.width,this.height);this.passes++;}catch(e){this.fail(e);}}
 bindWorld(){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.active?this.world.framebuffer:null);}
 fail(error){this.error=String(error?.message||error);this.active=false;this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null);this.changed();}
 releaseTargets(){this.world?.dispose();this.world=null;this.output?.dispose();this.output=null;}
 dispose(){this.releaseTargets();this.copy?.dispose();this.listeners.clear();}
}
