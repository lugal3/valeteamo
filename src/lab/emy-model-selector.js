import {installEmyModel,poseEmy} from './emy-cat.js';
import {registerEmyCoatTransform} from './emy-texture.js';

export const EMY_MODELS=Object.freeze([
 {id:'original',label:'🐱 Original',description:'Modelo clásico del juego'},
 {id:'polish',label:'✨ Emy V4',description:'Versión de Codex · animation-polish'},
 {id:'corrected',label:'🐈 Emy corregida',description:'Versión de correccion-emy'},
 {id:'mega',label:'Mega Emi',description:'Pelaje y animaciones de Mega Emi · predeterminado de la aventura'}
]);
export const ORIGINAL_EMY=Object.freeze({id:'original',model:null,surface:null,url:undefined});
const loaded=new Map([['original',Promise.resolve(ORIGINAL_EMY)]]);
const loaders={
 mega:async()=>{
  const [model,surface,coat]=await Promise.all([
   import('./emy-variants/mega/emy-cat.js'),
   import('./emy-variants/mega/emy-surface.js'),
   import('./emy-variants/mega/emy-coat.js')
  ]);
  await model.prepareMegaMesh();
  const atlas=new URL('./emy-variants/mega/assets/emy/mega-coat.png',import.meta.url);
  // Bundlers may deduplicate identical PNG sources between variants.
  atlas.searchParams.set('variant','mega');
  registerEmyCoatTransform(atlas.href,coat.prepareMegaCoat);
  return {id:'mega',model,surface,url:atlas.href};
 },
 polish:async()=>{const [model,surface,coat]=await Promise.all([import('./emy-variants/polish/emy-cat.js'),import('./emy-variants/polish/emy-surface.js'),import('./emy-variants/polish/emy-coat-refine.js')]);const url=new URL('./emy-variants/polish/assets/emy/neural-coat.png',import.meta.url).href;registerEmyCoatTransform(url,coat.preparePolishCoat);return {id:'polish',model,surface,url};},
 corrected:async()=>{const [model,surface]=await Promise.all([import('./emy-variants/corrected/emy-cat.js'),import('./emy-variants/corrected/emy-surface.js')]);return {id:'corrected',model,surface,url:new URL('./emy-variants/corrected/assets/emy/neural-coat.png',import.meta.url).href};}
};
export function loadEmyVariant(id){
 if(!EMY_MODELS.some(m=>m.id===id))return Promise.reject(Error('Modelo desconocido'));
 if(!loaded.has(id))loaded.set(id,loaders[id]().catch(error=>{loaded.delete(id);throw error;}));
 return loaded.get(id);
}
function restoreActor(cat,snapshot){
 for(const key of Object.keys(cat))if(!Object.hasOwn(snapshot,key))delete cat[key];
 Object.assign(cat,snapshot);
}
// Keep the actor object itself: companion state, checkpoints, AI and key
// attachments continue referring to the same actor. Prepare both sets first.
export function replaceEmyVisuals(world,variant){
 const previousBoxes=world.boxes.slice();
 const pairs=[[world.emy,'emy'],[world.greyCat,'grey-cat']].filter(([cat])=>cat);
 const plans=pairs.map(([cat,prefix])=>{
  const snapshot={...cat},oldParts=cat.parts,hidden=oldParts.every(p=>p.box.hiddenGeometry);
  const boxes=[];
  const add=(id,x,y,z,w,h,d,mat,solid=true,extra={})=>{
   const box={id,x,y,z,w,h,d,mat,solid,...extra};
   if(variant.model)box.emyVariant=variant;
   boxes.push(box);return box;
  };
  const install=variant.model?.installEmyModel||installEmyModel;
  const parts=install(add,{prefix,hidden:prefix==='grey-cat',neural:!!variant.model});
  const trial={...cat,parts,emyVariant:variant,footContacts:null,footTakeoffs:null,lastFootRoot:{x:cat.x,z:cat.z},walkAge:0,gaitStrength:0,emyPoseAge:cat.age};
  const mode=cat.visualMode||cat.phase||'idle';
  // The stock finale cat is installed dormant, with the original low-cost
  // tail allocation. Pre-posing it while hidden adds hundreds of vertices
  // and can overflow the house's 16-bit dynamic buffer on return to original.
  // Keep the original dormant layout exactly as buildHouse does.
  if(variant.model||prefix!=='grey-cat'||cat.active){
   poseEmy(trial,{...cat.emyLastPose,mode,phase:cat.age,walking:cat.emyLastPose?.walking??mode==='walk',dt:null,blend:1});
  }
  for(const {box} of parts)box.hiddenGeometry=hidden;
  return {cat,snapshot,trial,boxes,oldParts};
 });
 const removed=new Set(plans.flatMap(p=>p.oldParts.map(x=>x.box)));
 const next=previousBoxes.filter(b=>!removed.has(b)).concat(plans.flatMap(p=>p.boxes));
 for(const p of plans)Object.assign(p.cat,p.trial);
 world.boxes.splice(0,world.boxes.length,...next);
 return ()=>{for(const p of plans)restoreActor(p.cat,p.snapshot);world.boxes.splice(0,world.boxes.length,...previousBoxes);};
}
