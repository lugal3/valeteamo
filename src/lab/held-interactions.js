import {canFillVessel,scoopsOf} from './matcha-recipe.js';
import {propGrip} from './prop-grip.js';
// Contextual held-object actions shared by HUD, keyboard, touch and controller.
export function resolveHeldAction({prop,target,freePaw=false,allowed=true,tap=null,mount=false,store=false,surface=false,floor=false,board=false}){
 if(!prop)return null;
 if(prop.drinking||prop.drinkLower>0)return {kind:'matcha-busy',label:'Bebiendo…'};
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
export function resetDrinkGesture(prop){if(prop){prop.drinkLook=0;prop.drinkAge=0;prop.drinking=false;prop.drinkLower=0;}}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function advanceDrinkGesture(prop,pitch,dt,allowed=true){
 if(prop?.drinkLower>0&&prop.held&&!prop.broken&&allowed){prop.drinkLower=Math.max(0,prop.drinkLower-Math.max(0,Math.min(.055,dt||0)));return prop.drinkLower>0?{raised:smooth(prop.drinkLower/.42),age:0,consumed:0,lowering:true}:null;}
 if(!isDrinkVessel(prop)||!prop.held||prop.broken||!allowed||!(prop.waterAmount>=.004)){resetDrinkGesture(prop);return null;}
 if(!prop.drinking&&pitch<.83){resetDrinkGesture(prop);return null;}
 const d=Math.max(0,Math.min(.055,dt||0));if(!d)return null;
 prop.drinkLook=(prop.drinkLook||0)+d;
 if(!prop.drinking&&prop.drinkLook<.42)return null;
 const started=!prop.drinking;prop.drinking=true;
 const prior=prop.drinkAge||0;prop.drinkAge=prior+d;
 const raised=smooth(prop.drinkAge/.38),before=prop.waterAmount;
 const wetTime=Math.max(0,prop.drinkAge-.38)-Math.max(0,prior-.38);
 prop.waterAmount=Math.max(0,before-wetTime*.43);
 const sipIndex=Math.floor(Math.max(0,prop.drinkAge-.38)/.38),lastIndex=Math.floor(Math.max(0,prior-.38)/.38);
 const gulp=prior<.38&&prop.drinkAge>=.38||sipIndex>lastIndex;
 const finished=prop.waterAmount<.004;
 if(finished){prop.waterAmount=0;resetDrinkGesture(prop);prop.drinkLower=.42;}
 return {started,finished,consumed:before-prop.waterAmount,raised,age:prior+d,gulp};
}
export function drinkingPose(camera,cue={raised:1,age:0},prop=null,reduced=false){
 const yaw=camera.yaw||0,p=camera.pitch||0,b=Math.max(0,Math.min(1,cue.raised??1));
 const grip=prop?.box?propGrip(prop):{reach:.71,side:.21,drop:.24,pitch:0,roll:0};
 const lerp=(a,z)=>a+(z-a)*b;
 const reach=lerp(grip.reach,.32),down=lerp(grip.drop,.24),side=lerp(grip.side,.035);
 const bob=reduced?0:Math.sin(Math.max(0,(cue.age||0)-.38)*Math.PI*2/.38)*.009*b;
 const normalPitch=Math.max(-1.05,Math.min(.30,grip.pitch+Math.min(0,p+.90)*5));
 const drinkPitch=(prop?.form==='cup'?-1:1)*(1.21+p);
 return {x:camera.x+Math.sin(yaw)*(Math.cos(p)*reach+Math.sin(p)*down)+Math.cos(yaw)*side,y:camera.y+Math.sin(p)*reach-Math.cos(p)*down+bob,z:camera.z+Math.cos(yaw)*(Math.cos(p)*reach+Math.sin(p)*down)-Math.sin(yaw)*side,yaw:prop?.form==='cup'?-yaw:Math.PI-yaw,roll:lerp(grip.roll,reduced?0:.035*Math.sin((cue.age||0)*5)),pitch:lerp(normalPitch,drinkPitch),blend:1};
}
