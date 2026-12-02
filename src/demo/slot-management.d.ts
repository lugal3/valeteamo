export type ReplayChapter='garden'|'village'|'trail'|'house'|'picnic';
export type SlotSummary={chapter:ReplayChapter;progress:number;updated:number|null;replay:ReplayChapter[];empty:boolean};
export const META_KEY:string;
export function slotSummary(storage:Storage):SlotSummary;
export function exportSlot(storage:Storage):string;
export function validateBackup(text:string):Record<string,string|null>;
export function importSlot(storage:Storage,text:string):boolean;
export function deleteSlot(storage:Storage):boolean;
