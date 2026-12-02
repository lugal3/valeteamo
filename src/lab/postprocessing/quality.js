import {createHouseBudget} from '../frame-budget.js';
export const QUALITY=Object.freeze({low:{scale:.25,samples:4},medium:{scale:.5,samples:8},high:{scale:.75,samples:12},ultra:{scale:1,samples:16}});
export class PostprocessingQuality{
 constructor(){this.budget=createHouseBudget({recoverSeconds:16});this.index=2;this.selection=null;}
 update(selection,now,active){if(this.selection!==selection){this.selection=selection;this.index=2;this.budget.select('auto');}if(selection!=='auto')return {name:selection,...QUALITY[selection]};const sample=this.budget.record(now,active);if(sample?.changed)this.index=sample.quality==='low'||sample.scale<=.70?0:sample.scale<1?1:2;const name=['low','medium','high'][this.index];return {name,...QUALITY[name]};}
 pause(){this.budget.pause();}
}
