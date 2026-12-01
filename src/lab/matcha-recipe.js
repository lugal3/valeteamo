// Secret recipe: state belongs to each physical vessel, not to a menu.
import {lineBlocked} from './world.js';
export const MATCHA_NOTE_ID='matcha-recipe';
export const MATCHA_NOTE='Tres cucharadas de matcha. Agua hasta las tres cuartas partes y un chorrito de leche. Bebe mirando hacia arriba. Una, dos o tres: solo tres despiertan el poder secreto.';
export const MATCHA_WATER=.72;
export const MAX_SCOOPS=3;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function scoopsOf(p){return clamp(Math.floor(Number(p?.matchaScoops)||0),0,MAX_SCOOPS);}
export function matchaWaterLimit(p){return scoopsOf(p)>0&&!p.matchaMilk?MATCHA_WATER:1;}
export function hasRecipe(s){return !!s?.inventory?.notes?.some(n=>n.id===MATCHA_NOTE_ID);}
export function clearMatcha(p){if(p){p.matchaScoops=0;p.matchaMilk=false;}}
export function matchaReady(p){return !!p&&!p.broken&&scoopsOf(p)===3&&p.matchaMilk===true&&p.waterAmount>=.30;}
export function canMilk(p){return !!p&&!p.broken&&!p.held&&!p.flight&&!p.placementMotion&&!p.concealed&&!p.matchaMilk&&scoopsOf(p)>0&&p.waterAmount>=.20;}
export function addScoop(p){if(!p?.held||p.broken||!['cup','glass'].includes(p.form)||p.matchaMilk||scoopsOf(p)>=MAX_SCOOPS)return false;p.matchaScoops=scoopsOf(p)+1;p.appliedLiquidFill=null;return true;}
export function addMilk(p){if(!canMilk(p))return false;p.matchaMilk=true;p.waterAmount=clamp(p.waterAmount+.23,0,1);p.appliedLiquidFill=null;return true;}
export function matchaColor(p){return scoopsOf(p)?p.matchaMilk?[.69,.80,.40]:[.36,.57,.17]:null;}
function aimScore(world,camera,o){
 if(!o)return Infinity;
 const dx=o.x-camera.x,dy=o.y-camera.y,dz=o.z-camera.z,d=Math.hypot(dx,dy,dz),cp=Math.cos(camera.pitch);
 const along=dx*Math.sin(camera.yaw)*cp+dy*Math.sin(camera.pitch)+dz*Math.cos(camera.yaw)*cp;
 if(d<.22||d>1.75||along/d<.90||lineBlocked(world.boxes,camera,o))return Infinity;
 return d-along*.75;
}
export function matchaAction(world,prop,camera,unlocked){
 if(!unlocked||!prop?.held||prop.broken)return null;
 if(['glass','cup'].includes(prop.form)){
  const tin=world.objects.find(o=>o.id==='matcha-tin');
  if(Number.isFinite(aimScore(world,camera,tin))&&!prop.matchaMilk){
   return scoopsOf(prop)<3?{kind:'matcha-scoop',target:tin,label:'Poner cucharada'}:{kind:'matcha-full',target:tin,label:'Matcha 3/3'};
  }
 }
 if(prop.id==='noise-food-milk'){
  let best=null,score=Infinity;
  for(const cup of world.noiseProps||[]){if(!canMilk(cup))continue;const n=aimScore(world,camera,cup);if(n<score){best=cup;score=n;}}
  if(best)return {kind:'matcha-milk',target:best,label:'Echar leche'};
 }
 return null;
}
