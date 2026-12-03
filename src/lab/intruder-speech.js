// Presentation only. Events originate from the existing story and pursuit.
const LINES={
 arrival:['Juraría que dejé esto cerrado…',2],
 patrol:['Algo no está en su sitio.',1],
 wake:['¿QUIÉN HA TOCADO MIS COSAS?',5],
 investigate:['Sé que hay alguien aquí.',1],
 rc:['¿Qué demonios es ese ruido?',2],
 spotted:['¡TÚ OTRA VEZ!',4],
 lost:['No puedes esconderte para siempre.',1],
 matcha:['¡¿PERO QUÉ…?!',5],
 trap:['¡ABRE ESTA PUERTA!',5]
};
export function createIntruderSpeech(){
 let current=null,cooldown=0;const seen=new Set();
 return {
  trigger(id){
   const line=LINES[id];if(!line||seen.has(id))return false;
   if((current||cooldown>0)&&line[1]<(current?.priority??4))return false;
   if(current&&line[1]<=current.priority)return false;
   seen.add(id);current={id,text:line[0],priority:line[1],age:0,shown:0};cooldown=9;return true;
  },
  tick(dt,blocked,chirp=()=>{}){
   const delta=Math.max(0,Math.min(.1,Number(dt)||0));
   if(blocked){current=null;return null;}
   cooldown=Math.max(0,cooldown-delta);
   if(!current)return null;
   current.age+=delta;
   const count=Math.min(current.text.length,Math.floor(current.age/.032));
   if(count>current.shown){for(let i=current.shown;i<count;i++)if(i%3===0&&/\p{L}/u.test(current.text[i])){chirp(i);break;}current.shown=count;}
   if(current.age>current.text.length*.032+1.65){current=null;return null;}
   return {...current};
  },
  clear(){current=null;cooldown=0;},
  get active(){return !!current;},
  seen:()=>[...seen]
 };
}
