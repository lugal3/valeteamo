import {PROLOGUE_SAVE_KEY,STAGES,parsePrologue} from './prologue-story.js';
import {RESCUE_SAVE_KEY,parseRescue} from './progression.js';
import {parseEpilogue,EPILOGUE_STAGES} from './epilogue-progress.js';
import {ALBUM_KEY,parseAlbum} from './campaign-album.js';
export const META_KEY='valeteamo-slot-meta-v1';
const KEYS=[PROLOGUE_SAVE_KEY,RESCUE_SAVE_KEY,ALBUM_KEY,META_KEY],houseStages=['explore','encounter','rest','basement','rc-setup','escape'];
export function slotSummary(storage){
 try{const raw=storage.getItem(RESCUE_SAVE_KEY),r=parseRescue(raw),p=parsePrologue(storage.getItem(PROLOGUE_SAVE_KEY)),ep=parseEpilogue(raw),house=JSON.parse(raw||'null')?.houseCheckpoint,i=STAGES.indexOf(p.stage);
 const chapter=ep?'picnic':r.house?'house':i>=8?'trail':i>=3?'village':'garden';
 const progress=ep?80+5*EPILOGUE_STAGES.indexOf(ep.stage):r.house?40+6*Math.max(0,houseStages.indexOf(house?.stage)):Math.round(Math.max(0,i)*40/(STAGES.length-1));
 const date=JSON.parse(storage.getItem(META_KEY)||'null')?.updated;
 const replay=[...(i>=3||r.house?['garden']:[]),...(r.house?['trail']:[]),...(r.rescued?['house']:[]),...(ep?.stage==='complete'?['picnic']:[])];
 return {chapter,progress,updated:Number.isFinite(date)&&date>0&&date<=Date.now()+86400000?date:null,replay,empty:!raw&&i===0&&!storage.getItem(ALBUM_KEY)};
 }catch{return {chapter:'garden',progress:0,updated:null,replay:[],empty:true};}
}
export function exportSlot(storage){return JSON.stringify({format:'valeteamo-backup',version:1,records:Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]))},null,2);}
function bounded(v,d=0){if(d>14)return false;if(v===null||typeof v==='boolean')return true;if(typeof v==='number')return Number.isFinite(v)&&Math.abs(v)<1e16;if(typeof v==='string')return v.length<=100000;if(Array.isArray(v))return v.length<=2048&&v.every(x=>bounded(x,d+1));return typeof v==='object'&&Object.keys(v).length<=256&&Object.entries(v).every(([k,x])=>!['__proto__','constructor','prototype'].includes(k)&&bounded(x,d+1));}
export function validateBackup(text){
 if(typeof text!=='string'||text.length>2000000)throw Error('Respaldo demasiado grande.');
 const b=JSON.parse(text);if(b?.format!=='valeteamo-backup'||b.version!==1||!b.records||Object.keys(b.records).some(k=>!KEYS.includes(k)))throw Error('Formato de respaldo no reconocido.');
 const result={};
 for(const k of KEYS){const raw=b.records[k]??null;if(raw===null){result[k]=null;continue;}if(typeof raw!=='string')throw Error('Registro inválido.');const v=JSON.parse(raw);if(!v||!bounded(v))throw Error('Registro dañado.');
 if(k===PROLOGUE_SAVE_KEY){if(![1,2].includes(v.version)||!STAGES.includes(v.stage))throw Error('Prólogo incompatible.');result[k]=JSON.stringify(parsePrologue(raw));}
 else if(k===RESCUE_SAVE_KEY){if(v.version!==2||!['garden','heart','abduction','trail','house','end'].includes(v.phase)||parseRescue(raw).phase!==v.phase)throw Error('Progreso incompatible.');
 if(v.houseCheckpoint&&(![1,2].includes(v.houseCheckpoint.version)||!houseStages.includes(v.houseCheckpoint.stage)||!Array.isArray(v.houseCheckpoint.picked)||v.houseCheckpoint.picked.some(x=>typeof x!=='string')))throw Error('Checkpoint incompatible.');
 if(v.epilogue&&(!v.rescued||v.epilogue.version!==1||!EPILOGUE_STAGES.includes(v.epilogue.stage)))throw Error('Epílogo incompatible.');result[k]=raw;}
 else if(k===ALBUM_KEY){if(v.version!==1)throw Error('Álbum incompatible.');result[k]=JSON.stringify(parseAlbum(raw));}
 else result[k]=JSON.stringify({updated:Number.isFinite(v.updated)?v.updated:Date.now()});
 }return result;
}
function replace(storage,records){const before=Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]));try{for(const k of KEYS){if(records[k]===null)storage.removeItem(k);else storage.setItem(k,records[k]);}return true;}catch{for(const k of KEYS)try{if(before[k]===null)storage.removeItem(k);else storage.setItem(k,before[k]);}catch{}return false;}}
export function importSlot(storage,text){return replace(storage,validateBackup(text));}
export function deleteSlot(storage){return replace(storage,Object.fromEntries(KEYS.map(k=>[k,null])));}
