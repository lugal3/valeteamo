// Treads are visual supports for the rig. Navigation continues to use its ramp.
export function emyStairPose(cat,stair,height){
 if(!stair)return null;
 const {xMin,xMax,zTop,zBottom}=stair;
 const length=zBottom-zTop;
 const ramp=z=>height*clamp((zBottom-z)/length);
 const edge=Math.min(cat.z-zTop,zBottom-cat.z);
 if(cat.x<xMin||cat.x>xMax||edge<-.38||Math.abs(cat.y-ramp(cat.z))>.13)return null;
 const step=height/16,onRun=smoothEmy((edge+.38)/.69);
 const lean=-Math.cos(cat.yaw)*onRun;
 return {
  onRun,lean,grade:lean*height/length,lift:step*.43*onRun,
  support(x,z){
   if(x<xMin||x>xMax)return cat.y;
   if(z<=zTop)return height;
   if(z>=zBottom)return 0;
   // The last tread and both landings already share the house's floor height.
   const tread=step*Math.max(0,Math.ceil((ramp(z)-1e-7)/step));
   return tread+(tread>0&&Math.abs(x-stair.centerX)<.60?.0225:0);
  },
 };
}

const clamp=t=>Math.max(0,Math.min(1,t));
export const smoothEmy=value=>{const t=clamp(value);return t*t*(3-2*t);};

function blinkPulse(time,start,shut,hold,release){
 return smoothEmy((time-start)/shut)*(1-smoothEmy((time-start-shut-hold)/release));
}
export function emyBlink(age,mode,phase,sleep,offset=0,alarm=0){
 if(sleep)return 1;
 const time=(age+offset)%13.7;
 const blink=Math.max(blinkPulse(time,2.16,.085,.035,.14),
  blinkPulse(time,7.02,.07,.035,.13),blinkPulse(time,7.34,.075,.018,.11)*.72,
  blinkPulse(time,11.55,.082,.028,.15));
 const slow=mode==='purr'?blinkPulse((phase+offset)%3.8,.82,.51,.21,.68)*.95:0;
 return Math.max(blink*(1-.14*alarm),slow);
}
