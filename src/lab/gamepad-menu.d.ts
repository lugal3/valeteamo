import type {PadSample} from '../adaptive-input.js';
export function menuDirection(pad:PadSample,previous?:{source?:string}|null):string|null;
export function spatialNext(rects:{x:number;y:number}[],index:number,dir:string):number;
export function createMenuRepeat():{reset:()=>void;step:(pad:PadSample,now:number)=>string|null};
export function createHouseMenu():{clear:()=>void;step:(scope:Element|null,pad:PadSample,options?:{page?:string;preferred?:string;now?:number;confirm?:boolean})=>boolean};
