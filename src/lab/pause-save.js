// Save only at stable campaign boundaries. A paused game can safely keep
// its previous checkpoint instead of serializing a half-completed action.
export function canSaveOnPause({ready,phase,cinematic,emyShot,poseTransition,captureShot,finalCutscene,matchaPrep,matchaPunch,loisShotDirector,remote,held,threat,caught}){
 return !!ready&&!['arrival','hide','failed','safe','ending','car-preview'].includes(phase)&&
 ![cinematic,emyShot,poseTransition,captureShot,finalCutscene,matchaPrep,matchaPunch,loisShotDirector,remote,held,threat,caught].some(Boolean);
}
