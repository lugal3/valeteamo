import {dynamicDefaults} from './dynamic.js';
export const EFFECTS={
 volumetric:{label:'Haces volumétricos geométricos',cost:'Alto',params:{intensity:[.4,0,1,.01],density:[.5,0,2,.05],reach:[6,1,12,.25],scatter:[.5,0,1,.01],quality:[.5,.17,1,.01],dust:[0,0,1,1],dustDensity:[.3,0,1,.01]}},
 ao:{label:'SSAO',cost:'Alto',requires:'depthTexture',params:{intensity:[.7,0,2,.05],radius:[.4,.05,2,.05],distance:[15,2,45,1],samples:[8,4,16,1],resolution:[1,.25,1,.25]}},
 dof:{label:'Profundidad de campo',cost:'Alto',requires:'depthTexture',params:{focus:[4,.3,45,.1],intensity:[.4,0,1,.01],aperture:[6,0,12,.1],auto:[1,0,1,1]}},
 bloom:{label:'Bloom emisivo',cost:'Medio',params:{intensity:[.3,0,1,.01],threshold:[.55,0,1,.01],radius:[1,.25,4,.05],softness:[.15,.01,.5,.01]}},
 vignette:{label:'Viñeta',cost:'Bajo',params:{intensity:[.2,0,.8,.01],radius:[.65,.1,1.5,.01],softness:[.4,.01,1,.01],red:[0,0,1,.01],green:[0,0,1,.01],blue:[0,0,1,.01],danger:[0,0,1,.01]}},
 grain:{label:'Grano',cost:'Bajo',params:{intensity:[.035,0,.15,.005],size:[1,1,6,.1],speed:[12,0,30,1],chromatic:[0,0,1,1]}},
 aberration:{label:'Aberración',cost:'Bajo',params:{intensity:[.3,0,1,.01],separation:[2,0,4,.1],edges:[2,1,6,.1],danger:[0,0,1,.01]}},
 sharpen:{label:'Nitidez',cost:'Medio',params:{intensity:[.2,0,1,.01],radius:[1,.5,3,.1]}},
 fxaa:{label:'FXAA',cost:'Medio',params:{sensitivity:[.12,.02,.3,.01]}},
 motion:{label:'Desenfoque de cámara',cost:'Medio',params:{intensity:[.2,0,1,.01],samples:[5,2,12,1],maxDisplacement:[8,0,16,.5]}},
 dither:{label:'Dithering',cost:'Bajo',params:{intensity:[.02,0,.1,.001],size:[1,1,6,1]}},
 pixel:{label:'Pixelación',cost:'Bajo',params:{resolution:[320,80,1920,8],intensity:[1,0,1,.01],size:[1,1,8,1]}},
 analog:{label:'Distorsión analógica',cost:'Bajo',params:{intensity:[.2,0,1,.01],frequency:[30,1,100,1],wave:[.2,0,1,.01],speed:[1,0,5,.1]}},
 tone:{label:'Negros y altas luces',cost:'Bajo',params:{black:[0,-.15,.15,.005],highlights:[.1,0,1,.01],intensity:[1,0,1,.01]}},
 grading:{label:'Color',cost:'Bajo',params:{exposure:[0,-2,2,.05],brightness:[0,-.25,.25,.01],contrast:[1,.5,1.5,.01],saturation:[1,0,2,.01],temperature:[0,-1,1,.01],tint:[0,-1,1,.01],coolShadows:[0,0,1,.01],warmLights:[0,0,1,.01],gamma:[1,.6,1.6,.01]}}
};
export function defaults(){return {version:1,enabled:false,presetId:'A00',quality:'medium',effects:Object.fromEntries(Object.entries(EFFECTS).map(([id,e])=>[id,{enabled:false,params:Object.fromEntries(Object.entries(e.params).map(([k,p])=>[k,p[0]]))}])),dynamic:dynamicDefaults(),accessibility:{reducedMotion:false,reducedFlashes:false,reducedDistortion:false},customPresets:[]};}
export function parameter(id,key,value){const p=Object.hasOwn(EFFECTS,id)&&Object.hasOwn(EFFECTS[id].params,key)?EFFECTS[id].params[key]:null;if(!p||typeof value!=='number'||!Number.isFinite(value))throw Error('Parámetro gráfico inválido');return Math.max(p[1],Math.min(p[2],value));}

export function validateSettings(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||data.version!==1)throw Error('Versión gráfica incompatible');
 const output=defaults();const allowed=Object.keys(output);for(const key of Object.keys(data))if(!allowed.includes(key))throw Error('Propiedad desconocida: '+key);
 if(typeof data.enabled!=='boolean'||typeof data.presetId!=='string'||!/^A0[0-8]$/.test(data.presetId)||!['low','medium','high','ultra','auto'].includes(data.quality))throw Error('Configuración gráfica inválida');
 Object.assign(output,{enabled:data.enabled,presetId:data.presetId,quality:data.quality});
 if(!data.effects||typeof data.effects!=='object'||Array.isArray(data.effects))throw Error('Efectos inválidos');
 for(const [id,e] of Object.entries(data.effects)){if(!Object.hasOwn(EFFECTS,id)||!e||typeof e.enabled!=='boolean'||!e.params||typeof e.params!=='object'||Array.isArray(e.params)||Object.keys(e).some(k=>!['enabled','params'].includes(k)))throw Error('Efecto inválido');output.effects[id].enabled=e.enabled;for(const [k,v] of Object.entries(e.params))output.effects[id].params[k]=parameter(id,k,v);}
 for(const key of ['dynamic','accessibility']){if(!data[key]||typeof data[key]!=='object'||Array.isArray(data[key]))throw Error('Opciones inválidas');for(const [k,v] of Object.entries(data[key])){if(!Object.hasOwn(output[key],k)||typeof v!==typeof output[key][k]||typeof v==='number'&&(!Number.isFinite(v)||v<(k==='transitionSeconds'?.05:0)||v>(k==='transitionSeconds'?5:1)))throw Error('Opción desconocida');output[key][k]=v;}}
 if(!Array.isArray(data.customPresets)||data.customPresets.length>32)throw Error('Máximo 32 perfiles');
 const seen=new Set();output.customPresets=data.customPresets.map(p=>{if(!p||Object.keys(p).some(k=>!['id','name','settings'].includes(k))||typeof p.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(p.id)||seen.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>48||!p.settings||p.settings.customPresets?.length)throw Error('Perfil inválido');seen.add(p.id);return {id:p.id,name:p.name,settings:validateSettings({...p.settings,customPresets:[]})};});return output;
}
