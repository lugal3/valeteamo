// Laboratory-only deterministic start; never bypass collision checks.
export function chooseTrialContact(player,clear){
 for(const distance of [.70,.52,.40])for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI,3*Math.PI/4,-3*Math.PI/4]){
  const yaw=(player.yaw||0)+offset,dx=Math.sin(yaw),dz=Math.cos(yaw);
  const actor={x:player.x+dx*distance,y:player.y,z:player.z+dz*distance};
  if(clear(actor)&&clear({x:actor.x+dx*.12,y:actor.y,z:actor.z+dz*.12}))return {...actor,yaw:yaw+Math.PI};
 }
 return null;
}
