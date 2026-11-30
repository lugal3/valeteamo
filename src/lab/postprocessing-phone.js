import {CONTEXT_STATES} from './postprocessing/dynamic.js';
import {PRESETS} from './postprocessing/presets.js';
import {EFFECTS} from './postprocessing/schema.js';
import './postprocessing-phone.css';
export function mountPostprocessingApp(container,controller,options={}){
 const panel=document.createElement('section');panel.className='phone-postprocessing';container.replaceChildren(panel);const controls=[];let sequence=0;
 const node=(tag,text,parent=panel)=>{const el=document.createElement(tag);if(text)el.textContent=text;parent.append(el);return el;};
 const button=(text,action,parent=panel)=>{const el=node('button',text,parent);el.type='button';el.id='pp-button-'+sequence++;el.addEventListener('click',()=>{try{action();status.textContent='';}catch(error){status.textContent=error.message;}});return el;};
 const status=node('output');status.setAttribute('role','status');
 const checkbox=(text,get,set,parent=panel)=>{const label=node('label',text,parent),el=node('input','',label);el.type='checkbox';el.id='pp-check-'+sequence++;el.addEventListener('change',()=>{try{set(el.checked);}catch(e){status.textContent=e.message;sync();}});controls.push(()=>el.checked=get());return el;};
 const select=(label,entries,get,set,parent=panel)=>{const row=node('label',label,parent),el=node('select','',row);el.id='pp-select-'+sequence++;for(const [id,text] of entries){const o=node('option',text,el);o.value=id;}el.addEventListener('change',()=>{try{set(el.value);}catch(e){status.textContent=e.message;sync();}});controls.push(()=>el.value=get());return el;};
 checkbox('Activar laboratorio',()=>controller.settings.enabled,v=>controller.setEnabled(v));
 const profile=select('Perfil',Object.entries(PRESETS).map(([id,p])=>[id,id+' · '+p.name]),()=>controller.settings.presetId,v=>controller.applyPreset(v));
 select('Calidad',[['low','Baja'],['medium','Media'],['high','Alta'],['ultra','Ultra'],['auto','Automática']],()=>controller.settings.quality,v=>{controller.settings.quality=v;controller.changed();});
 const metrics=node('output');metrics.className='pp-metrics';
 const comparison=node('div');comparison.className='pp-actions';button('Original / activo',()=>{controller.setComparison(controller.comparisonMode==='original'?'off':'original');},comparison);
 const hold=button('Mantener: Original',()=>{},comparison);hold.id='pp-hold-original';const release=()=>{controller.temporaryOriginal=false;};hold.addEventListener('pointerdown',e=>{controller.temporaryOriginal=true;hold.setPointerCapture(e.pointerId);});for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])hold.addEventListener(type,release);
 select('Comparación',[['off','Perfil activo'],['original','Original'],['split','Pantalla dividida']],()=>controller.comparisonMode,v=>controller.setComparison(v));
 const dividerLabel=node('label','Separador'),divider=node('input','',dividerLabel);divider.type='range';divider.id='pp-divider';divider.min=0;divider.max=1;divider.step=.01;divider.value=controller.comparisonDivider;divider.addEventListener('input',()=>controller.comparisonDivider=Number(divider.value));
 button('Previsualizar jugando',()=>options.phone?.minimizePostprocessing());
 const capture=button('Capturar mundo sin HUD',()=>{capture.disabled=true;controller.capture().then(url=>{const link=node('a','Descargar captura');link.href=url;link.download='ValeTeAmo-'+controller.settings.presetId+'.png';}).catch(e=>status.textContent=e.message).finally(()=>capture.disabled=false);});
 button('Restablecer todo',()=>controller.resetAll());
 for(const [id,effect] of Object.entries(EFFECTS)){
  const details=node('details'),heading=node('summary',effect.label+' · '+effect.cost,details);heading.tabIndex=0;heading.id='pp-detail-'+id;
  if(id==='ao')node('small',controller.capabilities.depthTexture?'SSAO con profundidad y filtro bilateral':'Alternativa: sombras de contacto geométricas; no es SSAO.',details);
  const toggle=checkbox('Activar',()=>controller.settings.effects[id].enabled,value=>controller.setEffectEnabled(id,value),details);
  if(effect.requires&&!controller.capabilities[effect.requires]){toggle.disabled=true;node('small','No disponible: falta profundidad WebGL compatible.',details);}
  const advanced=node('div','',details);advanced.className='pp-parameters';
  for(const [key,[initial,min,max,step]] of Object.entries(effect.params)){
   const row=node('label',key,advanced),value=node('output','',row),input=node('input','',row);input.type='range';input.id='pp-'+id+'-'+key;input.min=min;input.max=max;input.step=step;if(id==='ao'&&!controller.capabilities.depthTexture&&['samples','resolution'].includes(key)){input.disabled=true;input.title='Solo disponible con SSAO';}
   input.addEventListener('input',()=>controller.setParameter(id,key,Number(input.value)));controls.push(()=>{const n=controller.settings.effects[id].params[key];input.value=n;value.textContent=Number(n.toFixed(3)).toString();});
   button('↺',()=>controller.resetParameter(id,key),row).setAttribute('aria-label','Restablecer '+effect.label+' '+key);
  }button('Restablecer efecto',()=>controller.resetEffect(id),details);
 }
 const dynamic=node('details');node('summary','Efectos contextuales',dynamic).tabIndex=0;
 checkbox('Activar efectos dinámicos',()=>controller.settings.dynamic.enabled,v=>{controller.settings.dynamic.enabled=v;controller.changed();},dynamic);
 for(const key of CONTEXT_STATES){checkbox(key,()=>controller.settings.dynamic[key+'Enabled'],v=>{controller.settings.dynamic[key+'Enabled']=v;controller.changed();},dynamic);const row=node('label','Intensidad',dynamic),slider=node('input','',row);slider.type='range';slider.id='pp-state-'+key;slider.min=0;slider.max=1;slider.step=.05;const value=node('output','',row);slider.addEventListener('input',()=>{controller.settings.dynamic[key+'Intensity']=Number(slider.value);controller.changed();});controls.push(()=>{slider.value=controller.settings.dynamic[key+'Intensity'];value.textContent=slider.value;});}
 const accessibility=node('details');node('summary','Accesibilidad',accessibility).tabIndex=0;
 for(const [key,label] of [['reducedMotion','Movimiento reducido'],['reducedFlashes','Destellos reducidos'],['reducedDistortion','Distorsión reducida']])checkbox(label,()=>controller.settings.accessibility[key],v=>{controller.settings.accessibility[key]=v;controller.changed();},accessibility);
 const custom=node('details');node('summary','Mis perfiles',custom).tabIndex=0;
 const name=node('input','',custom);name.type='text';name.maxLength=48;name.placeholder='Nombre del perfil';name.setAttribute('aria-label','Nombre del perfil');name.id='pp-name';
 const keyboard=node('div','',custom);keyboard.className='pp-keyboard';keyboard.hidden=true;let draft='',oldName='';const keyboardText=node('output','',keyboard);keyboardText.style.gridColumn='1 / -1';
 const openKeyboard=button('Editar nombre con mando',()=>{draft=name.value;oldName=name.value;keyboardText.textContent=draft;keyboard.hidden=false;keyboard.querySelector('button')?.focus();},custom);
 for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 áéíóúñ'){button(char===' '?'Espacio':char,()=>{if(draft.length<48)draft+=char;keyboardText.textContent=draft;},keyboard);}
 button('Borrar',()=>{draft=draft.slice(0,-1);keyboardText.textContent=draft;},keyboard);
 button('Confirmar',()=>{name.value=draft;keyboard.hidden=true;openKeyboard.focus();},keyboard);button('Cancelar',()=>{name.value=oldName;keyboard.hidden=true;openKeyboard.focus();},keyboard);
 const saved=select('Guardado',[],()=>controller.selectedCustom??'',v=>{controller.selectedCustom=v;},custom);
 button('Guardar',()=>controller.saveCustom(name.value),custom);button('Aplicar',()=>controller.applyCustom(saved.value),custom);button('Renombrar',()=>controller.renameCustom(saved.value,name.value),custom);button('Eliminar',()=>controller.deleteCustom(saved.value),custom);
 const json=node('textarea','',custom);json.maxLength=65536;json.setAttribute('aria-label','Configuración JSON');json.id='pp-json';
 button('Pegar JSON del portapapeles',()=>{navigator.clipboard?.readText().then(text=>{if(new TextEncoder().encode(text).length>65536)throw Error('Máximo 64 KiB');json.value=text;}).catch(e=>status.textContent='Pega el JSON en el campo: '+e.message);},custom);
 button('Exportar JSON',()=>{json.value=JSON.stringify(controller.getSettings(),null,2);},custom);button('Importar JSON',()=>controller.importJSON(json.value),custom);button('Copiar JSON',()=>{navigator.clipboard?.writeText(json.value).catch(()=>{status.textContent='Selecciona el texto JSON para copiarlo.';});},custom);
 const file=node('input','',custom);file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Importar archivo JSON');file.addEventListener('change',async()=>{try{const item=file.files?.[0];if(!item)return;if(item.size>65536)throw Error('Máximo 64 KiB');controller.importJSON(await item.text());}catch(e){status.textContent=e.message;}finally{file.value='';}});
 let signature='';const sync=()=>{for(const update of controls)update();const list=controller.settings.customPresets;const stamp=list.map(p=>p.id+':'+p.name).join('|');if(stamp!==signature){signature=stamp;saved.replaceChildren();for(const item of list){const o=node('option',item.name,saved);o.value=item.id;}if(list.length&&!list.some(p=>p.id===controller.selectedCustom))controller.selectedCustom=list[0].id;saved.value=controller.selectedCustom??'';}};
 if(controller.storageNotice)status.textContent=controller.storageNotice;
 for(const summary of panel.querySelectorAll('summary')){summary.id||='pp-summary-'+sequence++;summary.tabIndex=0;}
 const unsubscribe=controller.subscribe(sync);sync();window.addEventListener('blur',release);
 return {panel,profile,node,button,checkbox,select,controls,sync,controller,status,options,update(){const d=controller.getDiagnostics();metrics.textContent=(d.fps?.toFixed(0)??'—')+' FPS · '+(d.frameMs?.toFixed(1)??'—')+' ms · '+d.width+'×'+d.height+' · '+d.passes+' pasadas · '+d.quality+(d.cpuMs!==null?' · CPU 3D '+d.cpuMs.toFixed(1)+' ms':'')+(d.gpuWorldMs!==null?' · GPU 3D '+d.gpuWorldMs.toFixed(1)+' ms':'')+(d.error?' · Original: '+d.error:'');},dispose(){release();controller.setComparison('off');unsubscribe();window.removeEventListener('blur',release);panel.remove();}};
}
