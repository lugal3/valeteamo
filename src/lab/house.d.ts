import type {HouseTrial} from './house-trials';

export type HouseCheckpointStore={checkpoint:unknown;save:(checkpoint:object|null)=>void|boolean};
export type PreparedEmy={id:string};
export function prepareCampaignEmy():Promise<PreparedEmy>;
export type HouseLaunchOptions={onTests?:()=>void;defaultEmy?:PreparedEmy;demo?:boolean;onRescue?:(muted?:boolean)=>void;onEnding?:(id:'captured')=>'new'|'known'|'unsaved'|'preview';onAlbumPhoto?:(id:string,title:string,source:HTMLCanvasElement)=>void;initialMuted?:boolean;campaignHandoff?:boolean;trial?:boolean;fieldTutorials?:boolean;entry?:string;scenario?:HouseTrial;checkpointStore?:HouseCheckpointStore};
export function launchHouse(onExit:()=>void,checkpoint?:string,options?:HouseLaunchOptions):()=>void;
