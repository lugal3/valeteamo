// Demo-only progress, independent of the original birthday chapter save.
import {campaignStorage} from './campaign-slots.js';
export const RESCUE_SAVE_KEY='valeteamo-rescue-v2';
export const RESCUE_VERSION=2;
export const START={version:RESCUE_VERSION,phase:'garden',heart:false,abducted:false,trail:false,house:false,rescued:false};
export function parseRescue(raw){
 try {const v=JSON.parse(raw);if(v?.version!==RESCUE_VERSION)return {...START};
 const heart=v.heart===true,abducted=heart&&v.abducted===true,trail=abducted&&v.trail===true,house=trail&&v.house===true,rescued=house&&v.rescued===true;
 return {version:RESCUE_VERSION,phase:rescued?'end':house?'house':trail?'trail':abducted?'abduction':heart?'heart':'garden',heart,abducted,trail,house,rescued};
 }catch{return {...START};}
}
export function advanceRescue(state,event){
 const s={...state};
 if(event==='heart'&&s.phase==='garden'){s.heart=true;s.phase='heart';}
 if(event==='abduction'&&s.heart&&s.phase==='heart'){s.abducted=true;s.phase='abduction';}
 if(event==='trail'&&s.abducted&&s.phase==='abduction'){s.trail=true;s.phase='trail';}
 if(event==='house'&&s.trail&&s.phase==='trail'){s.house=true;s.phase='house';}
 if(event==='rescue'&&s.house&&s.phase==='house'){s.rescued=true;s.phase='end';}
 return s;
}
export function loadRescue(){try{return parseRescue(campaignStorage().getItem(RESCUE_SAVE_KEY));}catch{return {...START};}}
export function saveRescue(s){try{campaignStorage().setItem(RESCUE_SAVE_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function resetRescue(){try{campaignStorage().removeItem(RESCUE_SAVE_KEY);}catch{}}

// Snapshot the public route before the prologue starts. A delayed handoff
// must never erase another tab's house checkpoint or completed ending.
export function openRescueEntrySave(storage){
 try{
  storage??=campaignStorage();
  let raw=storage.getItem(RESCUE_SAVE_KEY);
  return {
   get state(){return parseRescue(raw);},
   enter(){
    try{
     if(storage.getItem(RESCUE_SAVE_KEY)!==raw)return false;
     const current=parseRescue(raw);
     if(current.rescued)return false;
     if(current.house)return true;
     const next=JSON.stringify(['heart','abduction','trail','house'].reduce(advanceRescue,current));
     storage.setItem(RESCUE_SAVE_KEY,next);raw=next;return true;
    }catch{return false;}
   },
   openHouse(){return openRescueHouseSave(storage,raw);}
  };
 }catch{return undefined;}
}
export function openRescueHouseSave(storage,expectedRaw){
 try{
  storage??=campaignStorage();
  let raw=storage.getItem(RESCUE_SAVE_KEY);
  if(expectedRaw!==undefined&&raw!==expectedRaw)return;
  if(parseRescue(raw).phase!=='house')return;
  function write(record){
   try{
    // A newer checkpoint, a reset or the ending in another tab takes precedence.
    if(storage.getItem(RESCUE_SAVE_KEY)!==raw)return 'conflict';
    const next=JSON.stringify(record);
    if(next===raw)return 'unchanged';
    storage.setItem(RESCUE_SAVE_KEY,next);
    raw=next;return 'written';
   }catch{return 'unavailable';}
  }
  function saveResult(checkpoint){
   const record=JSON.parse(raw);
   if(record.rescued===true)return 'finished';
   if(checkpoint===null)delete record.houseCheckpoint;
   else record.houseCheckpoint=checkpoint;
   return write(record);
  }
  return {
   checkpoint:JSON.parse(raw).houseCheckpoint,
   checkpointStatus(){
    try{
     if(storage.getItem(RESCUE_SAVE_KEY)!==raw)return 'conflict';
     return JSON.parse(raw).houseCheckpoint?'saved':'none';
    }catch{return 'unavailable';}
   },
   saveResult,
   save(checkpoint){return saveResult(checkpoint)==='written';},
   finish(){const record=JSON.parse(raw),next=advanceRescue(parseRescue(raw),'rescue');
    // Optional collectibles survive the canonical finish, without retaining the house checkpoint.
    if(record.houseCheckpoint?.altarSecret?.unlocked)next.altarSecret=record.houseCheckpoint.altarSecret;
    return write(next)==='written';
   }
  };
 }catch{}
}
