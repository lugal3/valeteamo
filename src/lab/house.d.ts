import type {HouseTrial} from './house-trials';

export type HouseCheckpointStore={checkpoint:unknown;save:(checkpoint:object|null)=>void|boolean};
export type PreparedEmy={id:string};
export function prepareCampaignEmy():Promise<PreparedEmy>;
export type HouseLaunchOptions={defaultEmy?:PreparedEmy;demo?:boolean;onRescue?:(muted?:boolean)=>void;initialMuted?:boolean;campaignHandoff?:boolean;trial?:boolean;fieldTutorials?:boolean;entry?:string;scenario?:HouseTrial;checkpointStore?:HouseCheckpointStore};
export function launchHouse(onExit:()=>void,checkpoint?:string,options?:HouseLaunchOptions):()=>void;
