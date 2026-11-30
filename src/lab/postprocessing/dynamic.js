export const CONTEXT_STATES=['threatProximity','chasing','hiding','lifeLossPulse','flashlightLow','basement','cinematic','emyScan','escaping','memory','romanticScene'];
export function dynamicDefaults(){const config={enabled:false,transitionSeconds:.6};for(const key of CONTEXT_STATES){config[key+'Enabled']=true;config[key+'Intensity']=.5;}return config;}
export class DynamicVisuals{
 constructor(effects){this.effects=JSON.parse(JSON.stringify(effects));this.weights=Object.fromEntries(CONTEXT_STATES.map(k=>[k,0]));}
 update(settings,context={},dt=.016){
  for(const [id,base] of Object.entries(settings.effects)){const effect=this.effects[id];effect.enabled=base.enabled;Object.assign(effect.params,base.params);}
  const config=settings.dynamic,active=config.enabled&&settings.presetId!=='A00';const alpha=1-Math.exp(-Math.max(0,Math.min(.1,dt))/Math.max(.05,config.transitionSeconds));
  for(const key of CONTEXT_STATES){const target=active&&config[key+'Enabled']?Math.max(0,Math.min(1,Number(context[key])||0))*config[key+'Intensity']:0;this.weights[key]+=(target-this.weights[key])*alpha;}
  const w=this.weights,tension=Math.min(1,w.threatProximity+w.chasing),soft=Math.min(1,w.memory+w.romanticScene+w.escaping),loss=w.lifeLossPulse;
  const enable=(id)=>{this.effects[id].enabled=true;return this.effects[id].params;};
  if(tension+w.hiding>.001){const p=enable('vignette');p.intensity=Math.min(.7,p.intensity+tension*.25+w.hiding*.15);}
  if(w.chasing>.001){const p=enable('aberration');p.intensity=Math.min(.6,p.intensity+w.chasing*.2);if(!settings.accessibility.reducedDistortion){const a=enable('analog');a.intensity=Math.min(.25,w.chasing*.15+a.intensity);}}
  if(tension+soft+loss+w.basement+w.flashlightLow>.001){const p=enable('grading');p.saturation=Math.max(.4,p.saturation-loss*.35);p.temperature=Math.max(-1,Math.min(1,p.temperature-w.basement*.2-w.flashlightLow*.08+soft*.3));p.coolShadows=Math.min(1,p.coolShadows+tension*.15+w.basement*.15);p.contrast=Math.max(.5,p.contrast-soft*.1);}
  if(w.cinematic>.001&&context.focusDistance){const p=enable('dof');p.focus=context.focusDistance;p.intensity=Math.min(.25,p.intensity*w.cinematic);}
  if(w.emyScan>.001){const p=enable('bloom');p.intensity=Math.min(.6,p.intensity+w.emyScan*.12);}
  if(settings.accessibility.reducedMotion){this.effects.motion.enabled=false;this.effects.grain.params.speed=0;}
  if(settings.accessibility.reducedDistortion){this.effects.analog.enabled=false;this.effects.aberration.params.intensity=Math.min(.15,this.effects.aberration.params.intensity);}
  if(settings.accessibility.reducedFlashes){this.effects.grading.params.exposure=Math.max(-.5,Math.min(.5,this.effects.grading.params.exposure));this.effects.bloom.params.intensity=Math.min(.2,this.effects.bloom.params.intensity);}
  return this.effects;
 }
}
