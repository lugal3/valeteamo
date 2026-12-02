// Slots are scoped only to campaign keys, never to Corazones or preferences.
// Slot 1 retains the historical keys: existing saves require no destructive migration.
export const CAMPAIGN_SLOTS=Object.freeze([1,2,3]);
export const LAST_SLOT_KEY='valeteamo-last-slot-v1';
export function lastCampaignSlot(storage){try{const n=Number((storage??globalThis.localStorage).getItem(LAST_SLOT_KEY));return CAMPAIGN_SLOTS.includes(n)?n:1;}catch{return 1;}}
let activeSlot=lastCampaignSlot();
export function selectCampaignSlot(slot,storage){
 if(!CAMPAIGN_SLOTS.includes(slot))throw new RangeError('Partida inválida');
 activeSlot=slot;
 try{(storage??globalThis.localStorage).setItem(LAST_SLOT_KEY,String(slot));}catch{}
}
export function getCampaignSlot(){return activeSlot;}
export function campaignStorage(slot=activeSlot,storage=globalThis.localStorage){
 if(!CAMPAIGN_SLOTS.includes(slot))throw new RangeError('Partida inválida');
 // Capture the selected slot in each lease, so a later selection cannot
 // redirect a delayed write from an old scene into another slot.
 const key=k=>slot===1?k:'valeteamo-slot-'+slot+':'+k;
 return {getItem:k=>storage.getItem(key(k)),setItem:(k,v)=>storage.setItem(key(k),v),removeItem:k=>storage.removeItem(key(k))};
}
