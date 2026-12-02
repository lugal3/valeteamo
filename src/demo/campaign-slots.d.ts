export type CampaignSlot=1|2|3;
export const CAMPAIGN_SLOTS:readonly CampaignSlot[];
export function selectCampaignSlot(slot:CampaignSlot):void;
export function getCampaignSlot():CampaignSlot;
export function campaignStorage(slot?:CampaignSlot,storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>):Storage;
