export const MEGA_LAB_DEFAULT=Object.freeze({mode:0,filter:0,exposure:1,flash:.65,lamp:.45,sheen:1});
export const MEGA_MODES=['Normal','Sin postprocesado','RGB puro','Mate con luz','Mate sin sombras','Textura sin sombras','Normales RGB','Mapa UV'];
export const MEGA_FILTERS=['Trilineal (original)','Lineal sin mipmaps','Nearest sin mipmaps'];
export const MEGA_ADJUST={exposure:['Exposición',.25,2,.125],flash:['Suavidad linterna',0,1,.1],lamp:['Suavidad lámparas',0,1,.1],sheen:['Reflejo del pelo',0,2,.25]};
export function megaLabInfo(texture){
 const a=texture?.uploaded;
 return (texture?.failed?'ERROR: '+(texture.error||'carga'):texture?.ready?'GPU OK':'Cargando')+' · '+(a?new URL(a.url,location.href).pathname.split('/').pop()+' '+a.width+'×'+a.height:'sin atlas')+' · filtro '+(MEGA_FILTERS[texture?.filter??0]||'original');
}
export function megaLabHTML(){
 const buttons=(items,key)=>items.map((name,i)=>'<button type="button" data-mega-'+key+'="'+i+'" aria-pressed="false">'+name+'</button>').join('');
 return '<section class="mega-lab" style="display:grid;gap:8px;padding:8px;border-radius:12px;background:#efe1d6;color:#392b3d"><strong>Laboratorio Mega Emi</strong><small>Elige un modo. RGB puro ignora iluminación; Mate elimina la textura. Los modos sin sombras sólo afectan a Mega Emi en la casa.</small><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">'+buttons(MEGA_MODES,'mode')+'</div><strong>Muestreo del atlas</strong><div style="display:grid;gap:4px">'+buttons(MEGA_FILTERS,'filter')+'</div>'+Object.entries(MEGA_ADJUST).map(([key,[label]])=>'<div style="display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:5px"><span>'+label+' <output data-mega-value="'+key+'"></output></span><button type="button" data-mega-adjust="'+key+':-1" aria-label="Reducir '+label+'">−</button><button type="button" data-mega-adjust="'+key+':1" aria-label="Aumentar '+label+'">+</button></div>').join('')+'<small>Los ajustes de linterna y lámparas sólo cambian la casa. El visor usa luz de estudio.</small><pre data-mega-info style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:11px monospace"></pre><button type="button" data-mega-action="house">Ver en la casa (conservar ajustes)</button><button type="button" data-mega-action="reset">Restablecer todo</button><button type="button" data-mega-action="back">Volver a modelos</button></section>';
}
