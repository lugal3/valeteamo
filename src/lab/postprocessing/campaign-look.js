// Apply chapter defaults once; manual controls remain effective within each act.
export const campaignPresetForPhase=phase=>phase==='explore'?'A05':'A02';
export function createCampaignLook(){
 let previous=null;
 return {reset(){previous=null;},sync(phase,controller){
  const next=campaignPresetForPhase(phase);
  if(previous===next)return false;
  controller.applyPreset(next);previous=next;return true;
 }};
}
