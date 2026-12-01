// Contextual held-object actions shared by HUD, keyboard, touch and controller.
export function resolveHeldAction({prop,target,freePaw=false,allowed=true,tap=null,mount=false,store=false,surface=false,floor=false}){
 if(!prop)return null;
 if(allowed&&freePaw&&['light-switch','power-switch'].includes(target?.kind))return {kind:'switch',target};
 if(allowed&&tap)return {kind:'tap',target:tap,label:tap.on?'Cerrar grifo':'Abrir grifo'};
 if(mount)return {kind:'place',label:prop.portableFrame?'Colgar cuadro':prop.holidayMount?.kind==='gift'?'Guardar regalo':'Colgar adorno'};
 if(store)return {kind:'place',label:'Guardar objeto'};
 if(surface)return {kind:'place',label:'Colocar '+(prop.form==='cup'?'taza':prop.form==='glass'?'vaso':'objeto')};
 if(floor)return {kind:'place',label:'Dejar vaso con cuidado'};
 if(prop.portableFrame)return {kind:'examine',label:'Examinar cuadro'};
 return {kind:'throw',label:'Lanzar'};
}
