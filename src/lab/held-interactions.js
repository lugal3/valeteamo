import {matchaWaterLimit,scoopsOf} from './matcha-recipe.js';
// Contextual held-object actions shared by HUD, keyboard, touch and controller.
export function resolveHeldAction({prop,target,freePaw=false,allowed=true,tap=null,mount=false,store=false,surface=false,floor=false,board=false}){
 if(!prop)return null;
 if(allowed&&freePaw&&['light-switch','power-switch'].includes(target?.kind))return {kind:'switch',target};
 if(allowed&&tap)return {kind:'tap',target:tap,label:scoopsOf(prop)>0&&!prop.matchaMilk&&prop.waterAmount<matchaWaterLimit(prop)-.005?'Añadir agua':!tap.on?'Abrir grifo':prop.waterAmount>=matchaWaterLimit(prop)-.005?'Cerrar grifo':'Llenar '+(prop.form==='cup'?'taza':'vaso')};
 if(mount)return {kind:'place',label:prop.portableFrame?'Colgar cuadro':prop.holidayMount?.kind==='gift'?'Guardar regalo':'Colgar adorno'};
 if(store)return {kind:'place',label:'Guardar objeto'};
 if(board)return {kind:'place',label:'Dejar taza con cuidado'};
 if(surface)return {kind:'place',label:'Colocar '+(prop.form==='cup'?'taza':prop.form==='glass'?'vaso':'objeto')};
 if(floor)return {kind:'place',label:prop.form==='cup'?'Dejar taza con cuidado':'Dejar vaso con cuidado'};
 if(prop.portableFrame)return {kind:'examine',label:'Examinar cuadro'};
 return {kind:'throw',label:'Lanzar'};
}

export function isDrinkVessel(prop){return !!prop&&['glass','cup'].includes(prop.form);}
export function resetDrinkGesture(prop){if(prop){prop.drinkLook=0;prop.drinking=false;}}
export function advanceDrinkGesture(prop,pitch,dt,allowed=true){
 if(!isDrinkVessel(prop)||!prop.held||prop.broken||!allowed||!(prop.waterAmount>=.004)){resetDrinkGesture(prop);return null;}
 if(pitch<(prop.drinking ? .60 : .83)){resetDrinkGesture(prop);return null;}
 const d=Math.max(0,Math.min(.055,dt||0));if(!d)return null;
 prop.drinkLook=(prop.drinkLook||0)+d;
 if(!prop.drinking&&prop.drinkLook<.42)return null;
 const started=!prop.drinking;prop.drinking=true;
 const before=prop.waterAmount;prop.waterAmount=Math.max(0,before-d*.55);
 const finished=prop.waterAmount<.004;
 if(finished){prop.waterAmount=0;resetDrinkGesture(prop);}
 return {started,finished,consumed:before-prop.waterAmount};
}
export function drinkingPose(camera){
 const yaw=camera.yaw||0,p=camera.pitch||0,reach=.37,down=.13;
 return {x:camera.x+Math.sin(yaw)*(Math.cos(p)*reach+Math.sin(p)*down),y:camera.y+Math.sin(p)*reach-Math.cos(p)*down,z:camera.z+Math.cos(yaw)*(Math.cos(p)*reach+Math.sin(p)*down),yaw:Math.PI-yaw,roll:0,pitch:.66};
}
