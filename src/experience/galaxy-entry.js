// Only an actually opened public gift unlocks the direct galaxy entry.
export const GALAXY_OPEN_KEY='valeteamo-galaxy-open-v1';
export const GIFT_OPENS_AT=Date.parse('2026-12-05T00:00:00-03:00');
export function canReturnToGalaxy(storage,now=Date.now()){
 try{return now>=GIFT_OPENS_AT&&storage?.getItem(GALAXY_OPEN_KEY)==='1';}catch{return false;}
}
export function rememberGalaxyOpened(storage,now=Date.now()){
 if(now<GIFT_OPENS_AT)return false;
 try{storage.setItem(GALAXY_OPEN_KEY,'1');return true;}catch{return false;}
}
