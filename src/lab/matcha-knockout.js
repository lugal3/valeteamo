// Lightweight articulated fall: collision-limited root, independent damped limb offsets.
export const MATCHA_PUNCH_SECONDS=1.05;
export const MATCHA_FLIGHT_DISTANCE=4.8;
export function matchaImpactYaw(actor,player){
 const x=actor.x-player.x,z=actor.z-player.z;
 return Math.hypot(x,z)>.001?Math.atan2(x,z):Number.isFinite(player.yaw)?player.yaw:(Number.isFinite(actor.facing)?actor.facing:0)+Math.PI;
}
export const MATCHA_HIT=.54,MATCHA_CONTACT=MATCHA_HIT+.42,MATCHA_LAND=1.56,MATCHA_WAKE=MATCHA_LAND+15,MATCHA_STAND=MATCHA_WAKE+1.55;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function sampleMatchaFall(age,clearance=1,reduced=false,wall=true,travel=1){
 const rise=smooth((age-MATCHA_WAKE)/(MATCHA_STAND-MATCHA_WAKE));
 const crash=clamp((age-MATCHA_CONTACT)/(MATCHA_LAND-MATCHA_CONTACT)),fall=smooth(crash)*(1-rise),compact=1-clamp(clearance);
 const elapsed=Math.max(0,age-MATCHA_HIT);
 const oscillate=(delay,rate,damping)=>{const e=Math.max(0,elapsed-delay);return reduced?0:Math.sin(e*rate)*Math.exp(-e*damping)*Math.min(1,e*12);};
 const impulse=oscillate(0,20,5.5),armLag=oscillate(.055,17,4.9),legLag=oscillate(.12,14,5.8),headLag=oscillate(.035,24,6.5);
 const air=clamp((age-MATCHA_HIT)/(MATCHA_CONTACT-MATCHA_HIT)),strength=clamp(travel/.9),flightLift=Math.sin(Math.PI*air)*.36*strength;
 const splat=wall?smooth((age-MATCHA_CONTACT)/.065)*(1-smooth((age-MATCHA_CONTACT-.065)/.19)):0;
 const wallLift=wall?.10*Math.sin(Math.PI*clamp((age-MATCHA_CONTACT)/.35)):0;
 const faceTurn=smooth((age-MATCHA_HIT)/.32);
 const bounce=reduced?0:Math.sin(Math.PI*clamp((age-MATCHA_LAND)/.23))*.075;
 const brace=smooth((age-MATCHA_WAKE)/.40)*(1-smooth((age-MATCHA_WAKE-.56)/.62));
 const push=smooth((age-MATCHA_WAKE-.40)/.48)*(1-smooth((age-MATCHA_WAKE-1.0)/.55));
 return {fall,compact,splat,faceTurn,rise,brace,push,angle:fall*(Math.PI*.5-compact*1.18)+Math.sin(Math.PI*air)*.14*strength,drop:fall*.14+flightLift+wallLift+bounce,
  impulse,flail:impulse*(1-rise),armLag:armLag*2.0*(1-rise),legLag:legLag*1.8*(1-rise),headLag:headLag*1.6*(1-rise),reach:age<MATCHA_HIT?smooth(age/.25):0,
  recovering:age>=MATCHA_WAKE&&age<MATCHA_STAND?Math.sin(Math.PI*rise):0,
  asleep:age>=MATCHA_LAND&&age<MATCHA_WAKE};
}
export function matchaPunchRemaining(actor){return actor?.mode==='matcha-ko'?Math.max(0,MATCHA_PUNCH_SECONDS-(Number(actor.matchaAge)||0)):0;}
export function matchaPunchMotion(remaining){
 const t=clamp(MATCHA_PUNCH_SECONDS-remaining,0,MATCHA_PUNCH_SECONDS);
 // Visible wind-up, a quick forward strike and a held contact silhouette.
 return {wind:smooth(t/.22)*(1-smooth((t-.34)/.20)),hit:1.25*smooth((t-.36)/(MATCHA_HIT-.36))*(1-smooth((t-MATCHA_HIT-.075)/.32))};
}
