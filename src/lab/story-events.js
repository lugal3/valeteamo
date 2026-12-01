// Session-only timeline. No writes to story/rescue saves; transitions are idempotent.
export const FRIEND_CONTACT='Amigos :)';
const HINTS=new Map([["Abre el cajón del escritorio para buscar una herramienta",["¿Dónde puedo encontrar una herramienta?","Mira dentro del cajón del escritorio del estudio. Quizás haya algo que te sirva."]],["Recoge el destornillador que aparece dentro del cajón",["¿Qué debería llevarme del cajón?","Recoge el destornillador. Te servirá para retirar los tornillos de la rejilla."]],["Retira la tapa del conducto del estudio",["¿Cómo abro esa rejilla?","Usa el destornillador en los tornillos del conducto del estudio."]],["Envía a Emy a buscar la llave del dormitorio",["¿Cómo alcanzo la llave del conducto?","Emy es pequeñita. Acércate al conducto y pídele que entre por ti."]],["Abre el dormitorio",["¿Para qué sirve la llave que encontré?","Creo que abre el dormitorio de arriba. Ten cuidado cuando entres."]],["Busca refugio y espera a que se duerma",["¿Dónde me puedo esconder?","El armario o debajo de la cama. Quédate quieta hasta que se duerma."]],["Lee la nota invertida del dormitorio",["¿Hay alguna pista en el dormitorio?","Busca una nota escrita de una forma extraña. Puede ser importante."]],["Sal del dormitorio y despista al secuestrador",["¿Cómo salgo sin que me atrape?","Camina despacio, rompe su línea de visión y espera a que se aleje."]],["Acerca la nota al espejo iluminado",["No entiendo lo que dice esta nota…","Prueba acercándola al espejo del baño con la luz encendida."]],["Abre la caja fuerte del dormitorio",["¿Qué hago con el código del espejo?","Vuelve a la caja fuerte del dormitorio e introduce lo que viste reflejado."]],["Recoge la partitura de la caja",["¿Qué hay dentro de la caja fuerte?","Recoge la partitura. Creo que pertenece al piano del descansillo."]],["Toca la partitura en el descansillo",["¿Para qué sirve esta partitura?","Ponla en el piano del descansillo y sigue las notas de las dos hojas."]],["Recoge la llave roja del piano",["¿Qué hago ahora que toqué el piano?","Revisa el compartimento que acaba de abrirse. Allí hay una llave roja."]],["Aparta el tapete rojo de la cocina",["¿Dónde estará la entrada al sótano?","Busca debajo del tapete rojo de la cocina."]],["Abre la escotilla",["¿Cómo abro la escotilla?","Usa la llave roja del piano en su candado."]],["Recoge la llave maestra junto a Louis",["¿Dónde está la llave para salir?","Mira alrededor de Louis en el sótano. Hay una llave maestra cerca."]],["Desata a Louis",["Ya lo encontré, ¿cómo lo libero?","Acércate a Louis y desata las cuerdas con cuidado."]],["Espera a Louis tras la barra",["¿Dónde nos escondemos mientras salimos?","Deja que Louis suba y se refugie detrás de la barra de la cocina."]],["Recoge el auto y la tablet",["¿Cómo podemos distraer al secuestrador?","Busca el autito y su tablet. Su bocina puede atraerlo lejos de ustedes."]],["Prepara la escotilla",["¿Cómo preparo la trampa?","Acércate a la escotilla abierta y prepara el cierre antes de usar el auto."]],["Atrae al secuestrador al túnel y cierra desde la tablet",["¿Cómo lo encierro abajo?","Conduce el auto al sótano y toca la bocina. Cuando esté bien abajo, cierra la escotilla desde la tablet."]],["Sal al jardín con Louis",["¿Por dónde salimos ahora?","Usa la llave maestra en la puerta principal y sal al jardín con Louis."]]]);
export function checkpointChatHint(objective){return HINTS.get(objective)||['¿Qué debería hacer ahora? ',objective||'Revisa las pistas que ya tienes.'];}
export class HouseEvents{
 constructor({pursuit=false,twoActs=false,arrivalLead=0}={}){this.pursuit=pursuit;this.twoActs=twoActs;this.arrivalLead=arrivalLead;this.reset();}
 reset(){this.phase='explore';this.time=0;this.remaining=10;this.messages=[];this.notified=false;this.replied=false;this.replyAt=null;this.hintReply=null;this.cues=new Set();}
 observe(puzzle){
  if(puzzle.key&&!this.notified){this.notified=true;this.messages.push({from:FRIEND_CONTACT,text:'Creo que está a punto de llegar a la casa.'});return 'message';}
  if(puzzle.door&&this.phase==='explore'){this.phase='arrival';this.time=0;return 'arrival';}return null;
 }
 read(){if(this.notified&&!this.replied&&this.replyAt===null)this.replyAt=.9;}
 requestHint(objective){
  if(this.hintReply||['arrival','hide','failed','safe','ending'].includes(this.phase))return false;
  const [question,answer]=checkpointChatHint(objective);
  this.messages.push({from:'Tú',text:question});this.hintReply={remaining:1.15,text:answer};return true;
 }
 // Optional phone data is separate from story phase and cannot unlock puzzles.
 snapshotChat(isRead=()=>false){
  return {version:1,notified:this.notified,replied:this.replied,replyAt:this.replyAt,
   messages:this.messages.slice(-96).map(m=>({from:m.from,text:m.text,id:m.id,read:m.from==='Tú'||!!isRead(m)})),
   hintReply:this.hintReply?{text:this.hintReply.text,remaining:this.hintReply.remaining}:null};
 }
 restoreChat(saved){
  if(saved?.version!==1||!Array.isArray(saved.messages))return null;
  const read=[];
  this.messages=saved.messages.slice(-96).filter(m=>m&&['Tú',FRIEND_CONTACT,'Mi Luis ❤️'].includes(m.from)&&typeof m.text==='string'&&m.text.length<=800).map(m=>{
   const message={from:m.from==='Tú'?'Tú':FRIEND_CONTACT,text:m.text};if(m.id==='wake')message.id='wake';
   if(m.read===true)read.push(message);return message;
  });
  this.notified=this.notified||saved.notified===true;this.replied=this.replied||saved.replied===true;
  this.replyAt=this.notified&&!this.replied&&Number.isFinite(saved.replyAt)?Math.max(0,Math.min(.9,saved.replyAt)):null;
  this.hintReply=saved.hintReply&&typeof saved.hintReply.text==='string'&&saved.hintReply.text.length<=800&&Number.isFinite(saved.hintReply.remaining)?{text:saved.hintReply.text,remaining:Math.max(0,Math.min(1.15,saved.hintReply.remaining))}:null;
  return read;
 }
 get typing(){return this.replyAt!==null||!!this.hintReply;}
 advance(dt,hidden,threat={}){
  const cues=[];if(this.replyAt!==null){this.replyAt-=dt;if(this.replyAt<=0){this.replyAt=null;this.replied=true;this.messages.push({from:'Tú',text:'Estoy a punto de descubrir algo. Veré qué puedo hacer.'});}}
  if(this.hintReply){this.hintReply.remaining-=dt;if(this.hintReply.remaining<=0){this.messages.push({from:FRIEND_CONTACT,text:this.hintReply.text});this.hintReply=null;cues.push('hint-message');}}
  if(this.phase==='arrival'){this.time+=dt;const inside=this.time-this.arrivalLead;for(const [at,name] of [[.45,'keys'],[1.2,'knock'],[2.25,'rattle']])if(inside>=at&&!this.cues.has(name)){this.cues.add(name);cues.push(name);}if(inside>=4){this.phase='hide';this.remaining=10;cues.push('hide');}}
  else if(this.phase==='hide'){this.remaining=Math.max(0,this.remaining-dt);if(this.remaining===0){this.phase=!hidden?'failed':this.pursuit?(this.twoActs?'patrol':'hunt'):'safe';this.remaining=this.pursuit&&!this.twoActs?28:0;cues.push(this.phase);}}
  else if(this.phase==='patrol'){
   if(threat.caught){this.phase='failed';cues.push('failed');}
   else if(threat.clear&&threat.visited>=3){this.phase='resting';cues.push('resting');}
  }else if(this.phase==='resting'&&threat.sleeping){this.phase='sleep';this.time=0;cues.push('sleep');}
  else if(this.phase==='sleep'){
   this.time+=dt;
   if(this.time>.75&&threat.leftBedroom&&!hidden){this.phase='lockdown';this.time=0;this.messages.push({id:'wake',from:FRIEND_CONTACT,text:'Estoy abajo. Ven con cuidado.'});cues.push('wake-message');}
  }else if(this.phase==='lockdown'){
   this.time+=dt;
   if(this.time>=1&&!this.cues.has('wake')){this.cues.add('wake');cues.push('wake');}
   if(threat.entranceLocked&&this.cues.has('wake')){this.phase='hunt';this.remaining=28;cues.push('hunt');}
  }
  else if(this.phase==='hunt'){this.remaining=Math.max(0,this.remaining-dt);if(threat.caught){this.phase='failed';cues.push('failed');}else if(this.remaining===0&&threat.clear&&threat.visited>=2){this.phase='evaded';this.messages.push({from:FRIEND_CONTACT,text:'Se ha alejado. Busca debajo del tapete rojo de la cocina.'});cues.push('evaded');}}
  return cues;
 }
 retry(){this.hintReply=null;this.phase='arrival';this.time=0;this.remaining=10;this.cues.clear();this.messages=this.messages.filter(message=>message.id!=='wake');}
 complete(){if(this.phase!=='evaded')return false;this.phase='safe';return true;}
}
