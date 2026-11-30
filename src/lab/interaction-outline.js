// Explicit visual identities for interactable anchors whose names differ
// from their rendered geometry. Never use nearest-box guesses: those can
// highlight walls, adjacent furniture or hidden items.
const aliases=Object.freeze({
 'sofa-note':['sofa'],
 'coffee-cup':['cup-saucer','cup-coffee'],
 'television':['tv-remote'],
 'study-books':['study-shelf'],
 'bedside-plush':['plush'],
 'bed':['upper-bed','upper-mattress','upper-blanket','headboard','pillow-1'],
 'underbed':['upper-bed','bed-leg'],
 'understairs':['stair-nook-ceiling','stair-nook-end'],
 'emy-upstairs':['emy'],
 'rescue-louis':['pickup-captive-louis'],
 'house-power':['power-meter'],
 'mirror-safe':['safe-door','safe-keypad','safe-handle','safe-key']
});
export function interactionOutlineMatcher(target){
 const direct=new Set([target.box,...(target.parts||[]).map(p=>p.box),...(target.cover||[]).map(p=>p.box)].filter(Boolean));
 const ids=[target.id,...(aliases[target.id]||[])];
 return box=>!box.hiddenGeometry&&!box.source?.taken&&(direct.has(box)||box.source===target||ids.some(id=>box.id===id||box.id.startsWith(id+'-')));
}
