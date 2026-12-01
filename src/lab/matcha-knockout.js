// Lightweight articulated fall: collision-limited root, independent damped limb offsets.
export const MATCHA_HIT=.54,MATCHA_LAND=1.24,MATCHA_WAKE=MATCHA_LAND+15,MATCHA_STAND=MATCHA_WAKE+1.55;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function sampleMatchaFall(age,clearance=1,reduced=false){
 const q=clamp((age-MATCHA_HIT)/(MATCHA_LAND-MATCHA_HIT)),rise=smooth((age-MATCHA_WAKE)/(MATCHA_STAND-MATCHA_WAKE));
 const fall=smooth(q)*(1-rise),compact=1-clamp(clearance);
 const elapsed=Math.max(0,age-MATCHA_HIT);
 const impulse=reduced?0:Math.sin(elapsed*20)*Math.exp(-elapsed*5.5)*Math.min(1,elapsed*9);
 const bounce=reduced?0:Math.sin(Math.PI*clamp((age-MATCHA_LAND)/.19))*.035;
 return {fall,compact,angle:fall*(Math.PI*.5-compact*.74),drop:fall*(.24-compact*.60)+bounce,
  impulse,flail:impulse*(1-rise),reach:age<MATCHA_HIT?smooth(age/.25):0,
  recovering:age>=MATCHA_WAKE&&age<MATCHA_STAND?Math.sin(Math.PI*rise):0,
  asleep:age>=MATCHA_LAND&&age<MATCHA_WAKE};
}
export function matchaPunchMotion(remaining){const t=1.05-remaining;return {wind:Math.max(0,1-Math.abs(t-.30)/.28),hit:Math.max(0,1-Math.abs(t-MATCHA_HIT)/.20)};}
