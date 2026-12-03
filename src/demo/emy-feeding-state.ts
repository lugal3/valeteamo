// Coordinates are relative to the fixed cat stage, independent of viewport size.
export const EMY_MOUTH={x:.485,y:.46};
export const EMY_FEED_SECONDS=7.5;
export function churuInReach(x:number,y:number){
 return Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot((x-EMY_MOUTH.x)*1.15,y-EMY_MOUTH.y)<.075;
}
export function advanceEmyFeeding(progress:number,seconds:number,holding:boolean,x:number,y:number){
 const safe=Number.isFinite(progress)?Math.max(0,Math.min(100,progress)):0;
 return Math.min(100,safe+(holding&&churuInReach(x,y)&&Number.isFinite(seconds)?
  Math.max(0,Math.min(.1,seconds))*100/EMY_FEED_SECONDS:0));
}

// Animation follows consumed progress, not wall time. Releasing the treat
// freezes progress and resets the visible expression without jumping the mouth.
export function emyFeedingExpression(progress:number,eating:boolean,blink:boolean,reduced:boolean){
 if(progress>=100)return 'love';
 if(eating)return reduced||Math.floor(Math.max(0,progress)*EMY_FEED_SECONDS*10/100)%3!==2?'lick':'idle';
 return blink&&!reduced?'blink':'idle';
}
export function emyFeedingBlink(elapsedMs:number){
 const phase=Math.max(0,elapsedMs)%7100;
 return (phase>=2800&&phase<2930)||(phase>=5680&&phase<5800)||(phase>=5940&&phase<6040);
}
