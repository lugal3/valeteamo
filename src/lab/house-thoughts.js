// Narrative only: no persistence, input ownership or gameplay state mutation.
const rooms={
 'Estudio':'Emy es pequeña, pero siempre encuentra la forma de ayudarme.',
 'Sala de estar':'Parece una casa cualquiera. Eso es lo que más me inquieta.',
 'Cocina y comedor':'Hasta dejaron las cosas sobre la mesa. ¿Cuánto tiempo llevará Louis aquí?',
 'Baño':'Un momento de silencio. Necesito recordar por qué vine.',
 'Dormitorio':'Esta habitación guarda demasiados secretos. Voy a mirar con cuidado.',
 'Sala de lectura':'Entradas de conciertos… ¿desde cuándo lo estaban siguiendo?',
 'Sala de música':'Louis dijo que cantar lo calmaba. Ojalá pueda volver a hacerlo pronto.'
};
export function houseThoughtCandidate({phase,room,emyFollowing=false,louisPhase=null}={},seen=new Set()){
 if(phase==='explore'){
  if(emyFollowing&&!seen.has('emy'))return {id:'emy',text:'Gracias por venir, Emy. No estás sola; yo tampoco.'};
  if(rooms[room])return {id:'room:'+room,text:rooms[room]};
  return {id:'entry',text:'Louis… si estás aquí, aguanta un poquito más. Voy a encontrarte.'};
 }
 if(phase==='sleep')return {id:'sleep',text:'Por fin un poco de silencio. Tengo que aprovecharlo.'};
 if(phase==='evaded'&&room==='Sótano')return {id:'basement',text:'Qué frío hace aquí. Louis, espero no haber llegado demasiado tarde.'};
 if(phase==='evaded')return {id:'evaded',text:'Ya no escucho sus pasos. Todavía podemos salir de esto.'};
 if(phase==='rc-setup'&&louisPhase==='hidden')return {id:'hidden',text:'Louis está a cubierto. Ahora nos toca a Emy y a mí.'};
 if(phase==='escape'&&louisPhase==='follow')return {id:'escape',text:'Estamos juntos otra vez. Solo falta cruzar esa puerta.'};
 return null;
}
export function createHouseThoughts(){
 const seen=new Set();let pending=null,age=0,cooldown=0;
 return {
  step(dt,state){
   const delta=Math.max(0,Math.min(.1,Number(dt)||0));
   // Never queue a line while blocked: require fresh stable context.
   if(state.blocked||state.danger){pending=null;age=0;return null;}
   cooldown=Math.max(0,cooldown-delta);
   const candidate=houseThoughtCandidate(state,seen);
   if(!candidate||seen.has(candidate.id)){pending=null;age=0;return null;}
   if(candidate.id!==pending){pending=candidate.id;age=0;}
   age+=delta;
   if(age<1.25||cooldown>0||state.busy)return null;
   seen.add(candidate.id);pending=null;age=0;cooldown=13;
   return {...candidate,seconds:Math.max(3.8,Math.min(6.5,candidate.text.length*.065))};
  },
  interrupt(){pending=null;age=0;},
  seen:()=>[...seen]
 };
}
