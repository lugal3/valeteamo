export type PreloadStage='countdown'|'garden'|'house';
export const PRELOAD_AT:number;
export const UNLOCK_AT_MS:number;
export function countdownPreloadAllowed(now:number,unlock?:number):boolean;
export function startStagePreload(stage:PreloadStage,allowed?:()=>boolean):()=>void;
export function promoteStagePreload(stage:PreloadStage):void;
export function preloadReport():{started:number;completed:number;aborted:number;failed:number;bytes:number;peak:number;active:PreloadStage|null;states:{url:string;status:string;attempts:number}[]}|null;
