// Independent of save slots: resetting a slot must not lock the making-of again.
export const ADVENTURE_OPEN_KEY='valeteamo-adventure-open-v1';
export function hasOpenedAdventure(storage){
 try{return (storage??globalThis.localStorage)?.getItem(ADVENTURE_OPEN_KEY)==='1';}catch{return false;}
}
export function rememberAdventureOpened(storage){
 try{(storage??globalThis.localStorage).setItem(ADVENTURE_OPEN_KEY,'1');return true;}catch{return false;}
}
