import {defaults} from './schema.js';
const definitions={
 A00:['Original',{}],
 A01:['Cinemático equilibrado',{grading:{contrast:1.08,coolShadows:.2,warmLights:.2},ao:{intensity:.45},bloom:{intensity:.18},vignette:{intensity:.1},grain:{intensity:.015}}],
 A02:['Terror psicológico',{grading:{saturation:.7,temperature:-.25,contrast:1.16},tone:{black:-.015,highlights:.05},vignette:{intensity:.45,radius:.48},grain:{intensity:.055},aberration:{intensity:.25,danger:.6}}],
 A03:['Terror retro PS2',{grading:{saturation:.82,contrast:1.1,temperature:-.08},grain:{intensity:.065,size:1.4},pixel:{resolution:480},dither:{intensity:.025,size:1},aberration:{intensity:.15},sharpen:{intensity:.12}}],
 A04:['Realista',{grading:{contrast:1.035,saturation:.97,warmLights:.08},ao:{intensity:.7,samples:12},volumetric:{intensity:.22},bloom:{intensity:.14,threshold:.65},fxaa:{sensitivity:.1}}],
 A05:['Onírico',{grading:{contrast:.9,temperature:.17,tint:.35,saturation:1.05,warmLights:.18},bloom:{intensity:.4,radius:2},grain:{intensity:.015},vignette:{intensity:.08,red:.15,blue:.2}}],
 A06:['Terror cinematográfico intenso',{grading:{contrast:1.2,coolShadows:.4,saturation:.8},vignette:{intensity:.3,danger:.7},grain:{intensity:.045},aberration:{intensity:.2,danger:.7},analog:{intensity:.08},volumetric:{intensity:.3}}],
 A07:['Rendimiento móvil',{grading:{contrast:1.04,saturation:.97},vignette:{intensity:.12}}],
 A08:['Personalizado',{}]
};
const freeze=value=>{for(const child of Object.values(value))if(child&&typeof child==='object')freeze(child);return Object.freeze(value);};
export const PRESETS=freeze(Object.fromEntries(Object.entries(definitions).map(([id,[name,effects]])=>{const settings=defaults();settings.presetId=id;settings.enabled=id!=='A00';for(const [effect,params] of Object.entries(effects)){settings.effects[effect].enabled=true;Object.assign(settings.effects[effect].params,params);}if(id==='A07')settings.quality='low';return [id,{name,settings}];})));
export function preset(id){if(!Object.hasOwn(PRESETS,id))throw Error('Perfil desconocido');return JSON.parse(JSON.stringify(PRESETS[id].settings));}
