// Secret recipe: state belongs to each physical vessel, not to a menu.
import {lineBlocked} from './world.js';
export const MATCHA_NOTE_ID='matcha-recipe';
export const MATCHA_NOTE='Tres cucharadas de matcha. Agua hasta las tres cuartas partes y un chorrito de leche. Bebe mirando hacia arriba. Una, dos o tres: solo tres despiertan el poder secreto.';
export const MATCHA_WATER=.72;
export const MAX_SCOOPS=3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function scoopsOf(p){return clamp(Math.floor(Number(p?.matchaScoops)||0),0,MAX_SCOOPS);}
export function milkFraction(p){return p?.matchaMilk?1:clamp(Number(p?.matchaMilkFraction)||0,0,1);}
export function matchaWaterLimit(p){return scoopsOf(p)>0?MATCHA_WATER+.23*milkFraction(p):1;}
// Once milk is mixed, do not dilute the drink by accidentally gazing at a tap.
export function canFillVessel(p){return !!p&&!p.broken&&!p.matchaMilk&&milkFraction(p)===0&&(Number(p.waterAmount)||0)<matchaWaterLimit(p)-.005;}
export function hasRecipe(s){return !!s?.inventory?.notes?.some(n=>n.id===MATCHA_NOTE_ID);}
export function clearMatcha(p){if(p){p.matchaScoops=0;p.matchaMilk=false;p.matchaMilkFraction=0;p.matchaSipped=0;p.liquidKey=null;p.appliedLiquidFill=null;}}
export function matchaReady(p){return !!p&&!p.broken&&scoopsOf(p)===3&&p.matchaMilk===true&&p.waterAmount>=.30;}
export function canMilk(p){return !!p&&!p.broken&&!p.held&&!p.flight&&!p.placementMotion&&!p.concealed&&!p.matchaMilk&&scoopsOf(p)>0&&p.waterAmount>=.20;}
export function addScoop(p){if(!p?.held||p.broken||!['cup','glass'].includes(p.form)||milkFraction(p)>0||scoopsOf(p)>=MAX_SCOOPS)return false;p.matchaScoops=scoopsOf(p)+1;p.appliedLiquidFill=null;return true;}
export function pourMilk(p,fraction){
 if(!canMilk(p)||!Number.isFinite(fraction)||fraction<=0)return 0;
 const before=milkFraction(p),next=clamp(before+fraction,0,1),added=next-before;
 p.matchaMilkFraction=next;p.waterAmount=clamp(p.waterAmount+.23*added,0,1);p.matchaMilk=next>=1-1e-6;
 if(p.matchaMilk)p.matchaMilkFraction=1;
 return added;
}
export function addMilk(p){return pourMilk(p,1)>0;}
// Separate render style from geometry/batch classification: water remains
// translucent, mixed tea is opaque, and a held drink gets readable fill.
export function drinkAppearance(p){
 const tint=matchaColor(p),held=!!p?.held,tea=!!tint;
 return {body:tint||[.58,.79,.91],surface:tea?tint.map(v=>Math.min(1,v+.055)):[.76,.91,.98],
  bodyStyle:tea?(held?124:122):(held?120:113),
  surfaceStyle:tea?(held?125:123):(held?121:115)};
}
export function matchaColor(p){const n=scoopsOf(p);if(!n)return null;const f=Math.round(milkFraction(p)*24)/24,water=Math.max(.08,Math.round((Number(p.waterAmount)||0)*20)/20-.23*f),strength=clamp(n*.24/water,0,1);const base=[.61-.34*strength,.76-.25*strength,.33-.22*strength],milk=[.77,.86,.59];return base.map((v,i)=>Math.round((v+(milk[i]-v)*f*.83)*100)/100);}
function aimScore(world,camera,o){
 if(!o)return Infinity;
 const dx=o.x-camera.x,dy=o.y-camera.y,dz=o.z-camera.z,d=Math.hypot(dx,dy,dz),cp=Math.cos(camera.pitch);
 const along=dx*Math.sin(camera.yaw)*cp+dy*Math.sin(camera.pitch)+dz*Math.cos(camera.yaw)*cp;
 if(d<.22||d>1.85||along/d<.85||lineBlocked(world.boxes,camera,{x:o.x,y:o.y+(o.box?.h||0)*.22,z:o.z}))return Infinity;
 return d-along*.75;
}
export function matchaAction(world,prop,camera,unlocked){
 if(!unlocked||!prop?.held||prop.broken)return null;
 if(['glass','cup'].includes(prop.form)){
  const tin=world.objects.find(o=>o.id==='matcha-tin');
  if(Number.isFinite(aimScore(world,camera,tin))&&milkFraction(prop)===0){
   return scoopsOf(prop)<3?{kind:'matcha-scoop',target:tin,label:'Poner cucharada · '+scoopsOf(prop)+'/3'}:{kind:'matcha-full',target:tin,label:'Matcha 3/3'};
  }
 }
 if(prop.id==='noise-food-milk'){
  let best=null,score=Infinity;
  for(const cup of world.noiseProps||[]){if(!canMilk(cup))continue;const n=aimScore(world,camera,cup);if(n<score){best=cup;score=n;}}
  if(best)return {kind:'matcha-milk',target:best,label:'Echar leche'};
 }
 return null;
}

// One stage at a time. No remote sparkles, inaccessible cups or misleading milk cues.
export function matchaGuidance(world,held,room){
 const get=id=>world.objects.find(o=>o.id===id);
 if(room==='Cocina y comedor')room='Cocina';
 const vessels=(world.noiseProps||[]).filter(p=>['cup','glass'].includes(p.form)&&!p.broken&&!p.concealed&&!p.flight&&!p.placementMotion&&!p.spent);
 const staged=vessels.filter(p=>scoopsOf(p)>0).sort((a,b)=>Number(matchaReady(b))-Number(matchaReady(a))||Number(b.matchaMilk===true)-Number(a.matchaMilk===true)||scoopsOf(b)-scoopsOf(a)||(b.waterAmount||0)-(a.waterAmount||0))[0];
 const vessel=['cup','glass'].includes(held?.form)?held:staged;
 if(room!=='Cocina'&&!(room==='Baño'&&vessel===held&&vessel&&scoopsOf(vessel)>0&&!vessel.matchaMilk))return null;
 const hint=(key,text,target=null)=>({key,text,target});
 if(!vessel){
  const cup=vessels.find(p=>p.id==='noise-cup-kitchen')||vessels.find(p=>p.id==='noise-glass-kitchen')||vessels.find(p=>p.form==='cup')||vessels[0];
  if(held)return hint('free-hand','Primero dejaré esto para poder coger una taza.');
  return hint('cup',cup?'Necesito una taza.':'Necesito encontrar otro vaso que no esté roto.',cup);
 }
 if(vessel.matchaMilk)return vessel===held?hint('drink',scoopsOf(vessel)===3?'¡Está listo! Si miro hacia arriba podré beberlo.':'No tiene las tres cucharadas, pero puedo probarlo.'):hint('ready','¡Ya está listo! Voy a recogerlo.',vessel);
 if(held?.id==='noise-food-milk'){
  if(canMilk(vessel))return hint('milk-pour','Un chorrito de leche y estará listo.',vessel);
  return hint('milk-wait','Primero debo terminar de añadir agua a la taza.');
 }
 if(held&&vessel!==held)return hint('free-hand','Dejaré esto para poder seguir con mi taza.');
 if(vessel===held){
  if(scoopsOf(vessel)<3&&room==='Cocina'&&milkFraction(vessel)===0)return hint('scoop-'+scoopsOf(vessel),scoopsOf(vessel)?'Puedo añadir otra cucharada…':'Tengo que ponerle matcha en polvo.',get('matcha-tin'));
  if(canFillVessel(vessel))return hint('water','Ahora necesito agua. Voy a acercarme al grifo.',get(room==='Baño'?'bath-tap':'kitchen-tap'));
  return hint('board','Dejaré la taza con cuidado antes de buscar la leche.',get('matcha-board'));
 }
 if(canMilk(vessel)){
  const milk=get('noise-food-milk');
  return hint('milk','Falta algo que está en el refrigerador…',milk&&!milk.concealed?milk:get('fridge'));
 }
 return hint('retrieve','Necesito seguir preparando mi taza.',vessel);
}
