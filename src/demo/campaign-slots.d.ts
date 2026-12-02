export type CampaignSlot=1|2|3;
export const CAMPAIGN_SLOTS:readonly CampaignSlot[];
export const LAST_SLOT_KEY:string;
export function lastCampaignSlot(storage?:Pick<Storage,'getItem'>):CampaignSlot;
export function selectCampaignSlot(slot:CampaignSlot,storage?:Pick<Storage,'setItem'>):void;
export function getCampaignSlot():CampaignSlot;
export function campaignStorage(slot?:CampaignSlot,storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>):Storage;
