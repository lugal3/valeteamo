import {canFillVessel,scoopsOf} from './matcha-recipe.js';
// Contextual held-object actions shared by HUD, keyboard, touch and controller.
export function resolveHeldAction({prop,target,freePaw=false,allowed=true,tap=null,mount=false,store=false,surface=false,floor=false,board=false}){
 if(!prop)return null;
 if(prop.drinking)return {kind:'matcha-busy',label:'Bebiendo…'};
 if(allowed&&freePaw&&['light-switch','power-switch'].includes(target?.kind))return {kind:'switch',target};
 if(allowed&&tap)return {kind:'tap',target:tap,label:canFillVessel(prop)&&scoopsOf(prop)>0?'Añadir agua':!tap.on?'Abrir grifo':!canFillVessel(prop)?'Cerrar grifo':'Llenar '+(prop.form==='cup'?'taza':'vaso')};
 if(mount)return {kind:'place',label:prop.portableFrame?'Colgar cuadro':prop.holidayMount?.kind==='gift'?'Guardar regalo':'Colgar adorno'};
 if(store)return {kind:'place',label:'Guardar objeto'};
 if(board)return {kind:'place',label:'Dejar taza con cuidado'};
 if(surface)return {kind:'place',label:'Colocar '+(prop.form==='cup'?'taza':prop.form==='glass'?'vaso':'objeto')};
 if(floor)return {kind:'place',label:prop.form==='cup'?'Dejar taza con cuidado':'Dejar vaso con cuidado'};
 if(prop.portableFrame)return {kind:'examine',label:'Examinar cuadro'};
 return {kind:'throw',label:'Lanzar'};
}

export function isDrinkVessel(prop){return !!prop&&['glass','cup'].includes(prop.form);}
export function resetDrinkGesture(prop){if(prop){prop.drinkLook=0;prop.drinkAge=0;prop.drinking=false;}}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function advanceDrinkGesture(prop,pitch,dt,allowed=true){
 if(!isDrinkVessel(prop)||!prop.held||prop.broken||!allowed||!(prop.waterAmount>=.004)){resetDrinkGesture(prop);return null;}
 if(pitch<(prop.drinking ? .60 : .83)){resetDrinkGesture(prop);return null;}
 const d=Math.max(0,Math.min(.055,dt||0));if(!d)return null;
 prop.drinkLook=(prop.drinkLook||0)+d;
 if(!prop.drinking&&prop.drinkLook<.42)return null;
 const started=!prop.drinking;prop.drinking=true;
 const prior=prop.drinkAge||0;prop.drinkAge=prior+d;
 const raised=smooth(prop.drinkAge/.23),before=prop.waterAmount;
 const wetTime=Math.max(0,prop.drinkAge-.23)-Math.max(0,prior-.23);
 prop.waterAmount=Math.max(0,before-wetTime*.55);
 const sipIndex=Math.floor(Math.max(0,prop.drinkAge-.23)/.38),lastIndex=Math.floor(Math.max(0,prior-.23)/.38);
 const gulp=prior<.23&&prop.drinkAge>=.23||sipIndex>lastIndex;
 const finished=prop.waterAmount<.004;
 if(finished){prop.waterAmount=0;resetDrinkGesture(prop);}
 return {started,finished,consumed:before-prop.waterAmount,raised,age:prior+d,gulp};
}
export function drinkingPose(camera,cue={raised:1,age:0},prop=null,reduced=false){
 const yaw=camera.yaw||0,p=camera.pitch||0,b=cue.raised??1,reach=.37,down=.20;
 const bob=reduced?0:Math.sin(Math.max(0,(cue.age||0)-.23)*Math.PI*2/.38)*.009*b;
 return {x:camera.x+Math.sin(yaw)*(Math.cos(p)*reach+Math.sin(p)*down)+Math.cos(yaw)*.035,y:camera.y+Math.sin(p)*reach-Math.cos(p)*down+bob,z:camera.z+Math.cos(yaw)*(Math.cos(p)*reach+Math.sin(p)*down)-Math.sin(yaw)*.035,yaw:prop?.form==='cup'?-yaw:Math.PI-yaw,roll:0,pitch:(prop?.form==='cup'?-1:1)*(.30+.68*b),blend:b};
}
