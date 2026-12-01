// Phase 05 — sparse, room-specific environmental storytelling.
// Visual-only additions: no colliders, triggers, puzzle ownership or new textures.
// Tiny dynamic accents share the existing WebGL1 batch; no extra draw calls.
export const ENVIRONMENT_DECOR_IDS=Object.freeze([
 'v2-bedroom-letter','v2-bedroom-ribbon',
 'v2-study-binder','v2-kitchen-towel','v2-bath-towel','v2-music-program'
]);
export function installLivingHouseDetails(add,height){
 const visual=(id,x,y,z,w,h,d,mat,extra={})=>add(id,x,y,z,w,h,d,mat,false,{castShadow:false,...extra});
 // The interactive curtains are installed once by house-curtains.js.
 // Still-life details remain on existing furniture or against walls.
 visual('v2-bedroom-letter',4.04,height+.914,1.36,.18,.008,.25,'paper',{yaw:.11});
 visual('v2-bedroom-ribbon',4.12,height+.924,1.39,.07,.012,.03,'bow',{yaw:-.2});
 visual('v2-study-binder',2.65,.9505,4.315,.19,.025,.26,'paper',{yaw:.2});
 visual('v2-kitchen-towel',10.61,.9715,.67,.25,.018,.16,'velvet',{color:[.62,.46,.41]});
 visual('v2-bath-towel-hook',7.635,1.285,7.00,.065,.040,.075,'brass');
 visual('v2-bath-towel',7.66,1.10,7.00,.028,.36,.28,'cream');
 visual('v2-music-program',9.20,height+.914,.46,.17,.008,.26,'paper',{yaw:-.13});
 return ENVIRONMENT_DECOR_IDS;
}
