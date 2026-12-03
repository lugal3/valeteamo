import {dialogueGlyphs,dialogueDelay,dialogueVoice} from '../demo/dialogue-feel.js';
import {startLoisReaction} from './lois-ps2-reactions.js';
const line=(speaker,text,tone)=>({speaker,text,tone});
const scripts={
 captive:[[line('Kitty','Louis… soy yo. Respira. No voy a dejarte aquí. Vamos a salir juntos.','whisper'),line('Louis','Pensé que nadie me encontraría. Me acordé del jardín y de ti… gracias por volver. La llave está aquí, junto a mí.','whisper')],[line('Louis','Coge la llave antes de irnos. No quiero que tengas que volver por ella.','whisper')]],
 hidden:[[line('Kitty','Quédate detrás de la barra. Voy a preparar la salida con Emy. No tienes que hacer nada más.','whisper'),line('Louis','Me cuesta estar quieto después de todo esto. Pero si tú dices que aquí estoy a salvo, te creo.','whisper'),line('Kitty','Cuando vuelva, nos vamos. No tienes que ser valiente todo el tiempo.','warm')],[line('Louis','Estoy bien aquí. Iré contando los segundos hasta que vuelvas. Cuídate.','calm')]],
 follow:[[line('Louis','Cuando escuché tus pasos pensé que era él otra vez. Nunca me había alegrado tanto de ver un lazo rosa.','warm'),line('Kitty','Emy también vino a buscarte. Ahora lo único importante es que salgamos los tres.','warm'),line('Louis','Prometo no separarme de ustedes. Cuando esto termine… ¿volvemos al jardín?','warm')],[line('Louis','Estoy contigo. Vamos hacia la salida; ya hablaremos cuando estemos fuera.','calm')]],
 garden:[[line('Louis','Mira el cielo… se me había olvidado lo bonito que era poder respirar sin miedo.','warm'),line('Kitty','Ya no tienes que esconderte. Emy está aquí y yo también.','warm'),line('Louis','Gracias por no rendirte conmigo. Ahora quiero volver a ver a nuestros amigos. Y celebrar que estamos juntos.','warm')]]
};
export function loisDialogueContext(actor,phase,finalePlayable=false){
 if(!actor||actor.taken||['arrival','hide','hunt','lockdown','failed'].includes(phase))return null;
 if(finalePlayable&&actor.phase==='follow')return 'garden';
 if(actor.phase==='hidden'&&phase==='rc-setup'&&actor.age>=1.6)return 'hidden';
 if(actor.phase==='follow'&&phase==='escape'&&!actor.exitRouteActive)return 'follow';
 if(actor.id==='captive-louis'&&actor.phase==='untying'&&['evaded','explore'].includes(phase))return 'captive';
 return null;
}
export function canTalkToLois(actor,player,context,clearRay){
 return !!(actor&&player&&context&&!player.hidden&&!player.lying&&Math.abs(actor.y-player.y)<.75&&Math.hypot(actor.x-player.x,actor.z-player.z)<=1.85&&clearRay({x:actor.x,y:actor.y+(context==='hidden'?.70:context==='captive'?1.24:1.55),z:actor.z}));
}
export function createLoisDialogue(){
 let session=null;const visits={};
 const quiet=()=>{if(session){session.actor.dialogueSpeaking=false;if(session.actor.visualReaction?.type==='speak')session.actor.visualReaction=null;}};
 const load=()=>{const line=session.lines[session.index];Object.assign(session,{line,glyphs:dialogueGlyphs(line.text),shown:0,remaining:0});session.remaining=dialogueDelay(session.glyphs,0,line.tone);session.actor.dialogueSpeaking=line.speaker==='Louis';if(session.actor.dialogueSpeaking)startLoisReaction(session.actor,'speak',Math.min(8,Math.max(.5,session.glyphs.length*.065)));};
 const close=()=>{quiet();if(session)session.actor.dialogueEngaged=false;session=null;};
 return {get active(){return session;},
 open(actor,context){if(!scripts[context]||session)return false;const groups=scripts[context],i=Math.min(visits[context]||0,groups.length-1);visits[context]=(visits[context]||0)+1;session={actor,context,lines:groups[i],index:0};actor.dialogueEngaged=true;load();return true;},
 tick(ms,voice=()=>{}){if(!session||!Number.isFinite(ms)||ms<=0)return;session.remaining-=Math.min(ms,150);let chirps=0;while(session.shown<session.glyphs.length&&session.remaining<=0){const i=session.shown++,v=dialogueVoice(session.glyphs,i,session.line.speaker,session.line.tone);if(v&&chirps++<2)voice(v);session.remaining+=dialogueDelay(session.glyphs,session.shown,session.line.tone);}if(session.shown===session.glyphs.length)quiet();},
 next(){if(!session)return false;if(session.shown<session.glyphs.length){session.shown=session.glyphs.length;quiet();return true;}quiet();if(++session.index>=session.lines.length){close();return false;}load();return true;},close,reset(){close();for(const k of Object.keys(visits))delete visits[k];}};
}
