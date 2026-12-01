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
  lean,grade:lean*height/length,lift:step*.43*onRun,
  support(x,z){
   if(x<xMin||x>xMax)return cat.y;
   // The last tread and both landings already share the house's floor height.
   const tread=step*Math.max(0,Math.ceil((ramp(z)-1e-7)/step));
   return tread+(tread>0&&tread<height&&Math.abs(x-stair.centerX)<.60?.02:0);
  },
 };
}

const clamp=t=>Math.max(0,Math.min(1,t));
export const smoothEmy=value=>{const t=clamp(value);return t*t*(3-2*t);};

export function emyBlink(age,mode,phase,sleep){
 if(sleep)return 1;
 const time=age%4.6;
 const blink=smoothEmy((time-4.40)/.075)*(1-smoothEmy((time-4.53)/.07));
 const purr=mode==='purr'?.34+.66*smoothEmy((Math.sin(phase*2.8)-.02)/.48):0;
 return Math.max(blink,purr);
}
