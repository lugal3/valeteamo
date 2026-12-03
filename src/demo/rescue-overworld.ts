import Phaser from 'phaser';
import {VAN_NIGHT_POSITION,VAN_PLATE,vanTexture} from './abduction-van';
import {createLivingEcology,type LivingWorld} from './rescue-ecology-render';
import type {AmbientCue} from './rescue-ecology';
import {ISO,toScreen,type IsoPoint} from '../isometric';
import {HOUSE_3D_REFERENCE,NIGHT_HOUSE,nightRouteCenter,nightRouteLimits,nightHouseBlocks,
 nightWalkable,NIGHT_NEIGHBORS,FRONT_FACADE_WIDTH,frontFacadeOffset,NIGHT_STREET,NIGHT_LAMPS,nightStreetSurface,NIGHT_ROAD_HALF,NIGHT_PAVEMENT_HALF} from './night-house-layout';

// Cuatro mapas cargados POR SEPARADO dentro de IsoAdventure. Ningún mapa crea
// Phaser.Game, cámara, controles ni sprites: todo sigue siendo 2D Corazones.
export type RescueMapId='morning_garden'|'afternoon_meeting'|'dusk_search'|'night_neighborhood';
// The prologue transitions inside one Phaser instance: keep its complete
// art set warm. Each epilogue chapter creates its own scene, so only load
// what that chapter actually draws. Optional duplicate UV/interior atlases
// never enter the runtime preload.
export function worldArtPreload(epilogue?:{map:RescueMapId;next:string}):string[]{
 const common=['flora-plants','flora-reactive','wildlife-flying','wildlife-ground','flora-trees','neighborhood-props','garden-props'];
 const all=[...common,'terrain-iso82x40','water-iso82x40','water-life','atmosphere','weather-particles','neighborhood-facades','neighborhood-light'];
 if(!epilogue)return all;
 const map=epilogue.map,keys=[...common];
 if(map!=='night_neighborhood')keys.push('weather-particles');
 if(map==='morning_garden')keys.push('terrain-iso82x40','water-iso82x40','water-life');
 else if(map==='afternoon_meeting')keys.push('neighborhood-facades','neighborhood-light');
 else if(map==='night_neighborhood')keys.push('neighborhood-facades','neighborhood-light','atmosphere');
 // Dawn forest keeps original creek and trees; mist/fireflies and forest
 // lamps are used only in the non-epilogue dark forest.
 if(epilogue.next==='complete')keys.push('birthday-props','birthday-fx','interaction-fx','birthday-animals');
 return keys;
}
export type RouteArea='sendero'|'puente'|'jardin'|'bosque'|'vecindario'|'casa';
type Portal={u:number;v:number;to:RescueMapId;unlock:string};
type MapDefinition={id:RescueMapId;label:string;time:string;minU:number;maxU:number;
 spawn:IsoPoint;exit?:Portal};
export const RESCUE_SCENES:Record<RescueMapId,MapDefinition>={
 morning_garden:{id:'morning_garden',label:'Río de los pétalos',time:'Mañana luminosa',
  minU:0,maxU:22,spawn:{u:1.3,v:4.5},
  exit:{u:20.7,v:4.5,to:'afternoon_meeting',unlock:'cat-fed'}},
 afternoon_meeting:{id:'afternoon_meeting',label:'Jardín de cerezos',time:'Tarde dorada',
  minU:23,maxU:45,spawn:{u:23.75,v:4.45},
  exit:{u:43.9,v:4.5,to:'dusk_search',unlock:'ribbon'}},
 dusk_search:{id:'dusk_search',label:'Bosque de las pistas',time:'Atardecer violeta',
  minU:46,maxU:64,spawn:{u:46.8,v:4.65},
  exit:{u:62.65,v:4.5,to:'night_neighborhood',unlock:'door'}},
 night_neighborhood:{id:'night_neighborhood',label:'Villa de los faroles',time:'Noche cerrada',
  minU:65,maxU:82,spawn:{u:65.7,v:4.45}}
};
export const RESCUE_ROUTE={maxU:82,bridgeStart:10,bridgeEnd:16,
 gardenStart:23,forestStart:46,neighborhoodStart:65,houseStart:72} as const;
export const RESCUE_MAP_ORDER:RescueMapId[]=['morning_garden','afternoon_meeting','dusk_search','night_neighborhood'];
export const STORY_POSITIONS={
 intro:{u:5.4,v:4.65},'feed-cat':{u:17.6,v:5.05},'cat-fed':{u:20.7,v:4.5},
 'meet-couple':{u:28,v:4.45},defend:{u:33.15,v:4.85},
 'talk-louis':{u:34.45,v:4.1},'talk-luis':{u:35.75,v:4.4},
 'walk-together':{u:38.4,v:4.5},disappearance:{u:40.8,v:4.5},
 ribbon:{u:48,v:4.9},petals:{u:53,v:3.8},wheel:{u:59.5,v:4.9},
 door:NIGHT_HOUSE.door,window:NIGHT_HOUSE.window,house:NIGHT_HOUSE.window
} satisfies Record<string,IsoPoint>;
export function mapForStage(stage:string):RescueMapId{
 if(['meet-couple','defend','talk-louis','talk-luis','walk-together','disappearance'].includes(stage))return 'afternoon_meeting';
 if(['ribbon','petals','wheel'].includes(stage))return 'dusk_search';
 if(['door','window','house'].includes(stage))return 'night_neighborhood';
 return 'morning_garden';
}
export function sceneForPosition(u:number):RescueMapId{
 return u<23?'morning_garden':u<46?'afternoon_meeting':u<65?'dusk_search':'night_neighborhood';
}
export function exitReady(map:RescueMapId,stage:string):boolean{
 const goal=RESCUE_SCENES[map].exit;
 if(!goal)return false;
 return map==='morning_garden'?stage===goal.unlock:
  map==='afternoon_meeting'?['ribbon','petals','wheel','door','window','house'].includes(stage):
  ['door','window','house'].includes(stage);
}
export function storyArrivalPoint(stage:keyof typeof STORY_POSITIONS):IsoPoint{
 if(stage==='feed-cat')return {u:15.8,v:4.55};
 if(stage==='cat-fed')return {u:18.2,v:4.55};
 return {...RESCUE_SCENES[mapForStage(stage)].spawn};
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function rescueArea(u:number):RouteArea{
 if(u<10)return 'sendero';
 if(u<16)return 'puente';
 if(u<46)return 'jardin';
 if(u<65)return 'bosque';
 if(u<72)return 'vecindario';
 return 'casa';
}
export function routeCenter(u:number){
 const map=sceneForPosition(u);
 if(map==='morning_garden'){
  if(u>=10&&u<16)return 4.45;
  return 4.5+Math.sin(u*.31)*.56;
 }
 if(map==='afternoon_meeting')return 4.4+Math.sin((u-23)*.33)*1.02+Math.cos((u-23)*.67)*.20;
 if(map==='dusk_search')return 4.6+Math.sin((u-46)*.50)*.82;
 return nightRouteCenter(u);
}
// V3.7: each side trail reconnects to the main route. The same layout drives
// terrain, path paint, landmark placement and collision, not a second map engine.
type SideTrail={id:string;map:RescueMapId;start:number;end:number;offset:number;title:string;
 landmark:'rock'|'picnic'|'planter'|'lantern';radius:number};
export const SIDE_TRAILS:readonly SideTrail[]=[
 {id:'flower-nook',map:'morning_garden',start:2,end:9,offset:3.7,title:'Rincón floral',landmark:'planter',radius:.48},
 {id:'river-lookout',map:'morning_garden',start:16.3,end:20.3,offset:-3.6,title:'Mirador del río',landmark:'picnic',radius:.58},
 {id:'cherry-court',map:'afternoon_meeting',start:25,end:33,offset:-4.5,title:'Plaza de cerezos',landmark:'planter',radius:.50},
 {id:'quiet-grove',map:'afternoon_meeting',start:36.5,end:43,offset:4.1,title:'Claro tranquilo',landmark:'picnic',radius:.58},
 {id:'woodland-loop',map:'dusk_search',start:47,end:54,offset:-3.8,title:'Sendero del bosque',landmark:'rock',radius:.48},
 {id:'lantern-clearing',map:'dusk_search',start:55,end:62,offset:3.8,title:'Claro del farol',landmark:'lantern',radius:.37}
];
const trailWeight=(trail:SideTrail,u:number)=>u<=trail.start||u>=trail.end?0:
 Math.sin(Math.PI*(u-trail.start)/(trail.end-trail.start))**2;
export function sideTrailPoint(trail:SideTrail,u:number):IsoPoint{
 return {u,v:routeCenter(u)+trail.offset*trailWeight(trail,u)};
}
export function sideTrailLandmark(trail:SideTrail):IsoPoint{
 const u=(trail.start+trail.end)/2;
 // Set furniture to the outside of the path, with a clear walking lane.
 return {u,v:sideTrailPoint(trail,u).v+Math.sign(trail.offset)*1.0};
}
const landmarkCache=new Map<RescueMapId,ReturnType<typeof buildLandmarks>>();
function buildLandmarks(map:RescueMapId){
 return SIDE_TRAILS.filter(trail=>trail.map===map).map(trail=>({...trail,point:sideTrailLandmark(trail)}));
}
const LANDMARK_NOTES:Record<string,{action:string;message:string}>={
 'flower-nook':{action:'Oler las flores',message:'¡Huelen a primavera! ♡'},
 'river-lookout':{action:'Mirar el río',message:'El agua brilla como los recuerdos.'},
 'cherry-court':{action:'Mirar los cerezos',message:'Una lluvia de pétalos rosas…'},
 'quiet-grove':{action:'Descansar un momento',message:'Qué bonito lugar para estar juntos.'},
 'woodland-loop':{action:'Observar el sendero',message:'El bosque está demasiado silencioso.'},
 'lantern-clearing':{action:'Examinar el farol',message:'La luz apunta hacia el camino del barrio.'}
};
export function nearbyRescueLandmark(map:RescueMapId,p:IsoPoint){
 let nearest:ReturnType<typeof buildLandmarks>[number]|undefined,dist=1.35;
 for(const landmark of rescueLandmarks(map)){
  const delta=Math.hypot(p.u-landmark.point.u,p.v-landmark.point.v);
  if(delta<dist){dist=delta;nearest=landmark;}
 }
 return nearest?{...nearest,...LANDMARK_NOTES[nearest.id]}:undefined;
}
export function rescueLandmarks(map:RescueMapId){
 let found=landmarkCache.get(map);
 if(!found){found=buildLandmarks(map);landmarkCache.set(map,found);}
 return found;
}
type SceneryKind='tree'|'bench'|'planter'|'rock'|'picnic'|'lantern';
type SceneryProp={point:IsoPoint;kind:SceneryKind;radius:number};
const prop=(u:number,v:number,kind:SceneryKind):SceneryProp=>({
 point:{u,v},kind,radius:{tree:.29,bench:.42,planter:.44,rock:.38,picnic:.58,lantern:.23}[kind]
});
// Former decorative objects now have explicit footprints. Two old props on
// the river lookout path were relocated rather than blocking the new trail.
export const RESCUE_SCENERY:Record<RescueMapId,readonly SceneryProp[]>={
 morning_garden:[prop(18,8.5,'bench'),prop(3.1,1.1,'tree'),prop(7.6,8.2,'tree'),
  prop(18.4,9.4,'tree'),prop(21.3,1,'tree'),prop(3.7,8.7,'planter'),
  prop(7.4,1.5,'rock'),prop(19,7.3,'rock')],
 afternoon_meeting:[prop(28,9.8,'bench'),prop(36,.2,'bench'),prop(26.1,-.1,'tree'),
  prop(29,10.1,'tree'),prop(35.2,-.4,'tree'),prop(39.1,9.7,'tree'),prop(42.3,0,'tree'),
  prop(27.7,-.1,'planter'),prop(31.8,10.7,'planter'),prop(35.8,9.8,'planter'),
  prop(42.6,8.4,'planter'),prop(32.5,11.1,'picnic'),prop(24.9,1.8,'rock')],
 dusk_search:[prop(56,8.7,'bench'),prop(47,9.3,'tree'),prop(51,-.5,'tree'),
  prop(56,9.9,'tree'),prop(61,.3,'tree'),prop(50.1,-.1,'rock'),prop(54,.5,'rock'),
  prop(59,.6,'rock'),prop(63,9.3,'rock'),prop(60,9.2,'lantern')],
 night_neighborhood:[]
};
const obstacleCache=new Map<RescueMapId,readonly {point:IsoPoint;radius:number}[]>();
export function rescueObstacleList(map:RescueMapId){
 let found=obstacleCache.get(map);
 if(!found){found=[...rescueLandmarks(map),...RESCUE_SCENERY[map]];obstacleCache.set(map,found);}
 return found;
}
export function rescueLandmarkBlocks(p:IsoPoint,map:RescueMapId):boolean{
 return rescueObstacleList(map).some(o=>Math.hypot(p.u-o.point.u,p.v-o.point.v)<o.radius+.17);
}
// A bounded breadcrumb queue follows the actual player path around obstacles.
// No path planner runs every frame. Both actors use the same collision rules.
export function stepRescueFollower(current:IsoPoint,player:IsoPoint,previous:readonly IsoPoint[],dtMs:number,map:RescueMapId,speed=2.7){
 const distance=(a:IsoPoint,b:IsoPoint)=>Math.hypot(a.u-b.u,a.v-b.v);
 let trail=previous.slice();
 const last=trail[trail.length-1];
 if(!last||distance(last,player)>.28)trail.push({...player});
 if(trail.length>100)trail=trail.slice(-100);
 // Skip already reached samples, but retain the final personal-space target.
 while(trail.length>1&&distance(current,trail[0])<.22)trail.shift();
 const target=trail[0]??player,gap=distance(current,target);
 const stop=trail.length===1?.82:.10;
 const amount=Math.min(Math.max(0,gap-stop),Math.max(0,Math.min(65,dtMs))/1000*Math.max(0,Math.min(4,Number.isFinite(speed)?speed:2.7)));
 const candidate=gap>1e-6?{u:current.u+(target.u-current.u)*amount/gap,v:current.v+(target.v-current.v)*amount/gap}:current;
 const position=constrainRescue(candidate,map,current);
 // If an early breadcrumb is blocked, try the next nearby sample rather than
 // pushing through the obstacle. Do not teleport or discard distant paths.
 if(amount>0&&distance(current,position)<.001&&trail.length>1&&distance(current,trail[1])<1.4)trail.shift();
 return {position,trail,walking:distance(current,position)>.001};
}
function baseRouteLimits(u:number):{min:number;max:number}{
 const center=routeCenter(u),map=sceneForPosition(u);
 if(map==='morning_garden'){
  if(u>=10&&u<16)return {min:3.05,max:5.85};
  return {min:center-(u>16?3.8:2.9),max:center+(u>16?3.8:2.9)};
 }
 if(map==='afternoon_meeting'){
  // Prado amplio para el combate, dos sendas curvadas y claro de la aparición.
  const broad=u>=27&&u<=37?5.0:3.55;
  return {min:center-broad,max:center+broad};
 }
 if(map==='dusk_search'){
  const width=u>=51&&u<=57?4.2:3.1;
  return {min:center-width,max:center+width};
 }
 return nightRouteLimits(u);
}
export function routeLimits(u:number):{min:number;max:number}{
 const bounds=baseRouteLimits(u);
 for(const trail of SIDE_TRAILS){
  if(sceneForPosition(u)!==trail.map||u<=trail.start||u>=trail.end)continue;
  const p=sideTrailPoint(trail,u),extra=trailWeight(trail,u)*2.05;
  bounds.min=Math.min(bounds.min,p.v-extra);
  bounds.max=Math.max(bounds.max,p.v+extra);
 }
 return bounds;
}
export function constrainRescue(
 p:IsoPoint,map:RescueMapId=sceneForPosition(p.u),previous?:IsoPoint
):IsoPoint{
 const def=RESCUE_SCENES[map],u=clamp(p.u,def.minU+.35,def.maxU-.5),limit=routeLimits(u);
 const next={u,v:clamp(p.v,limit.min+.20,limit.max-.20)};
 if(map!=='night_neighborhood'){
  if(!rescueLandmarkBlocks(next,map))return next;
  if(previous&&!rescueLandmarkBlocks(previous,map)){
   const alongU={u:next.u,v:previous.v},alongV={u:previous.u,v:next.v};
   const valid=(p:IsoPoint)=>{const b=routeLimits(p.u);return p.v>=b.min+.20&&p.v<=b.max-.20&&!rescueLandmarkBlocks(p,map);};
   if(valid(alongU))return alongU;
   if(valid(alongV))return alongV;
   return {...previous};
  }
  // Loaded checkpoints / test positions inside a new prop are moved to
  // its inner side, never through the map edge or onto the bridge water.
  const valid=(q:IsoPoint)=>{const b=routeLimits(q.u);return q.u>=def.minU+.35&&q.u<=def.maxU-.5&&q.v>=b.min+.20&&q.v<=b.max-.20&&!rescueLandmarkBlocks(q,map);};
  // Nearest free sample; prefer the side toward the main path. Multiple
  // overlapping props and terrain edges are checked before accepting it.
  const angle=routeCenter(next.u)>next.v?Math.PI/2:-Math.PI/2;
  for(let radius=.2;radius<=2.4;radius+=.2)for(let j=0;j<16;j++){
   const a=angle+j*Math.PI/8,q={u:next.u+Math.cos(a)*radius,v:next.v+Math.sin(a)*radius};
   if(valid(q))return q;
  }
  return {u:next.u,v:routeCenter(next.u)};
 }
 if(!nightHouseBlocks(next))return next;
 // Slide against the house wall instead of teleporting Kitty or trapping her.
 if(previous){
  const alongU={u:next.u,v:previous.v},alongV={u:previous.u,v:next.v};
  if(nightWalkable(alongU))return alongU;
  if(nightWalkable(alongV))return alongV;
  return {...previous};
 }
 // For neighbor houses recover locally toward the road rather than jumping
 // to the main house porch. Preserve the existing main-house fallback.
 for(let radius=.2;radius<=2.4;radius+=.2){
  const q={u:next.u,v:next.v+radius};
  if(nightWalkable(q))return q;
 }
 return {u:next.u,v:clamp(Math.max(next.v,9.20),limit.min+.20,limit.max-.20)};
}
export function darknessAt(u:number,stage:string,map:RescueMapId=sceneForPosition(u)):number{
 if(map==='morning_garden')return 0;
 if(map==='afternoon_meeting'){
  const daylight=.06+clamp((u-23)/22,0,1)*.15;
  // Keep the garden genuinely cheerful until the interruption. The forest
  // starts at a matching darkness, so post-abduction travel is not a reset.
  if(stage==='disappearance')return Math.max(.30,daylight);
  if(['ribbon','petals','wheel','door','window','house'].includes(stage))return .38;
  return daylight;
 }
 if(map==='dusk_search')return .38+clamp((u-46)/18,0,1)*.15;
 return .68+clamp((u-65)/17,0,1)*.05;
}
export type RescueOverworld={map:RescueMapId;area:(u:number)=>RouteArea;
 update:(elapsed:number,night:number,player?:IsoPoint)=>AmbientCue|null;
 destroy:()=>void;ecology:LivingWorld;
 water:Phaser.GameObjects.Graphics;tiles:number;
 artStats:()=>{particlesTotal:number;particlesDrawn:number;waterTiles:number;meadowTiles:number;waterFrameWrites:number;visualUpdates:number};
 parkedVan?:Phaser.GameObjects.Image};

function poly(g:Phaser.GameObjects.Graphics,c:number,pts:Array<[number,number]>,a=1){
 g.fillStyle(c,a);
 g.fillPoints(pts.map(([x,y])=>new Phaser.Geom.Point(x,y)),true);
}
// Four nested ellipses approximate a soft falloff without a WebGL shader,
// render target, texture upload or per-frame allocation.
function lightPool(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,color:number,strength:number){
 for(let i=0;i<4;i++){
  const f=1-i*.18;
  g.fillStyle(color,strength*[.15,.20,.28,.37][i]).fillEllipse(x,y,w*f,h*f);
 }
}
function blendTerrain(a:number,b:number,amount:number):number{
 const channel=(shift:number)=>Math.round(((a>>shift)&255)*(1-amount)+((b>>shift)&255)*amount);
 return (channel(16)<<16)|(channel(8)<<8)|channel(0);
}
function diamond(g:Phaser.GameObjects.Graphics,u:number,v:number,c:number,a=1){
 const p=toScreen({u,v}),w=ISO.tileW/2,h=ISO.tileH/2;
 poly(g,c,[[p.x,p.y-h],[p.x+w,p.y],[p.x,p.y+h],[p.x-w,p.y]],a);
}
// Deterministic hand-drawn terrain details: no random jitter between reloads,
// no image fetches or new textures, and no per-frame allocations.
function hashCell(u:number,v:number,salt=0):number{
 let n=Math.imul(u+173,374761393)^Math.imul(v+911,668265263)^Math.imul(salt+47,1274126177);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
}
const TERRAIN_PALETTES:Record<RescueMapId,readonly number[]>={
 morning_garden:[0x57894d,0x659b54,0x73a45b,0x4f814c,0x6a9851],
 afternoon_meeting:[0x9b9777,0xaaa283,0xb2a287,0x958a77,0xc0ab88],
 dusk_search:[0x233b52,0x294457,0x32495f,0x354b65,0x243f4e],
 night_neighborhood:[0x73848b,0x687e87,0x7e878f,0x6c7684,0x7d8288]
};
// Visual-only continuous ribbons; physical route bounds stay authoritative.
export function mainPathBands(map:RescueMapId){
 const cfg=RESCUE_SCENES[map];
 if(map==='night_neighborhood')return [];
 return map==='morning_garden'?[[cfg.minU-.5,9.5],[15.5,cfg.maxU+.5]]:[[cfg.minU-.5,cfg.maxU+.5]];
}
export function mainPathCenter(map:RescueMapId,u:number){
 const cfg=RESCUE_SCENES[map],sample=clamp(u,cfg.minU,cfg.maxU);
 if(map==='morning_garden'){
  const t=clamp(Math.min(Math.abs(u-9.5),Math.abs(u-15.5))/.95,0,1),weight=t*t*(3-2*t);
  // routeCenter switches abruptly to the bridge's collision centre; the
  // painted bank continues the same garden sinusoid on either side.
  return 4.45+(4.5+Math.sin(sample*.31)*.56-4.45)*weight;
 }
 return routeCenter(sample);
}
export function pathRibbon(start:number,end:number,center:(u:number)=>number,width:(u:number)=>number){
 const n=Math.max(1,Math.ceil((end-start)/.16));
 return Array.from({length:n+1},(_,i)=>{const u=start+(end-start)*i/n,v=center(u),w=width(u);return {u,v,min:v-w,max:v+w};});
}
function paintPathRibbon(g:Phaser.GameObjects.Graphics,rows:ReturnType<typeof pathRibbon>,color:number,alpha=1){
 const edge=rows.map(r=>{const p=toScreen({u:r.u,v:r.min});return [p.x,p.y] as [number,number];});
 const other=rows.map(r=>{const p=toScreen({u:r.u,v:r.max});return [p.x,p.y] as [number,number];});
 poly(g,color,[...edge,...other.reverse()],alpha);
}
function paintGroundTexture(g:Phaser.GameObjects.Graphics,u:number,v:number,
 p:{x:number;y:number},map:RescueMapId,onPath:boolean){
 const seed=hashCell(u,v,7),shade=hashCell(u,v,19);
 if(onPath){
  // Sand grain / cobbles are details ON the original isometric diamonds.
  if(seed>.18){
   g.fillStyle(map==='night_neighborhood'?0xe7d1c0:0xfff6df,.25+shade*.20);
   g.fillRect(p.x-13+seed*9,p.y-3,6+(u%3)*2,2);
  }
  if(seed>.65){
   g.fillStyle(map==='dusk_search'?0x665d79:0xb7a09d,.24);
   g.fillRect(p.x+7,p.y+5,4,2);
  }
  if(map==='night_neighborhood'&&seed>.32){
   // Uneven masonry seams hint at old, polished paving stones.
   g.lineStyle(1,0x736b81,.20);
   g.lineBetween(p.x-9,p.y-1,p.x+7,p.y+2);
  }
  return;
 }
 if(seed>.17){
  const grass=map==='night_neighborhood'?0xaeb6a4:
   map==='dusk_search'?0xc4baa0:map==='afternoon_meeting'?0x718d69:0x64956d;
  g.lineStyle(1,grass,map==='night_neighborhood'?.28:.40);
  g.lineBetween(p.x-10,p.y+3,p.x-11,p.y-3);
  g.lineBetween(p.x-10,p.y+3,p.x-6,p.y-1);
 }
 if(seed>.53){
  const fleck=map==='dusk_search'?0xc6a4c1:
   map==='night_neighborhood'?0xcbb1be:0xeeb1c6;
  g.fillStyle(fleck,.58);
  g.fillRect(p.x+10,p.y-1,3,2);
  g.fillRect(p.x+12,p.y-4,2,2);
 }
 if(shade>.80){
  g.fillStyle(map==='night_neighborhood'?0xbbb6ac:0xeee2bb,.42);
  g.fillEllipse(p.x-2,p.y+6,12,4);
 }
}
// Static terrain accents: clustered silhouettes and restrained palette.
// No additional colliders, game objects, textures or per-frame allocation.
function premiumGroundAccent(g:Phaser.GameObjects.Graphics,u:number,v:number,p:{x:number;y:number},map:RescueMapId,onPath:boolean){
 const n=hashCell(u,v,67),t=hashCell(u,v,68);
 if(onPath){
  if(n>.42){
   g.fillStyle(map==='dusk_search'?0x666475:0xae977c,.24);
   g.fillRect(p.x-12+t*14,p.y-2,3,1);g.fillRect(p.x+8,p.y+4,2,1);
   g.fillStyle(map==='dusk_search'?0xd2c5ba:0xfff0cb,.34);
   g.fillRect(p.x-11+t*14,p.y-3,3,1);
  }
  return;
 }
 if(map==='night_neighborhood')return;
 const palette=map==='morning_garden'?[0x769b70,0xa8bd82,0xf2c9a9,0xf6d4da]:map==='afternoon_meeting'?[0x7e946c,0xa8af78,0xe5b391,0xeab2c6]:[0x506e67,0x94a18a,0xbb9e86,0xbd9eae];
 if(n>.36)for(let i=0;i<3;i++){
  const x=p.x-13+Math.floor(hashCell(u,v,71+i)*26),y=p.y-4+Math.floor(hashCell(u,v,80+i)*10);
  const h=3+Math.floor(hashCell(u,v,91+i)*5);
  g.fillStyle(palette[0],.50).fillRect(x,y-h,1,h).fillRect(x-2,y-h+2,2,1).fillRect(x+1,y-h+1,2,1);
  g.fillStyle(palette[1],.55).fillRect(x+1,y-h+1,1,h-1);
  if(n>.73&&i===1){
   g.fillStyle(palette[3],.85).fillRect(x-2,y-h-2,5,3).fillRect(x-1,y-h-3,3,5);
   g.fillStyle(palette[2],.90).fillRect(x,y-h-1,1,1);
  }
 }
}
// Scenery deliberately sits on the shoulders, rather than blocking Kitty.
// All objects belong to the map's disposable scene collection.
function picketFence(scene:Phaser.Scene,u:number,v:number,planks=6){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 g.fillStyle(0x5d5361,.13).fillEllipse(p.x,p.y,planks*13+8,12);
 for(let j=0;j<planks;j++){
  const x=p.x+(j-(planks-1)/2)*12;
  g.fillStyle(0xba9291).fillRect(x-2,p.y-21,5,20);
  g.fillStyle(0xeedac8).fillRect(x-2,p.y-23,5,4);
 }
 g.fillStyle(0xd1aea4).fillRect(p.x-planks*6,p.y-15,planks*12,4);
 g.fillStyle(0xb8908f).fillRect(p.x-planks*6,p.y-7,planks*12,3);
}
type ReactiveTree={point:IsoPoint;screen:{x:number;y:number};crown:Phaser.GameObjects.Graphics|Phaser.GameObjects.Image;alpha:number;phase:number;atlasFamily?:string};
export function canopyOccludes(foot:{x:number;y:number},player:{x:number;y:number}){
 // The head/body overlap the crown only if the tree is actually in front.
 return foot.y>=player.y&&Math.abs(foot.x-player.x)<65&&player.y>=foot.y-114&&player.y<=foot.y-15;
}
export function canopyAlpha(current:number,occluded:boolean,dt:number,reduced=false){
 const target=occluded?.28:1;
 return reduced?target:target+(current-target)*Math.exp(-clamp(dt,0,70)/(occluded?85:190));
}
function cherryTree(scene:Phaser.Scene,u:number,v:number,dusk=false,green=false,lush=false):ReactiveTree{
 const p=toScreen({u,v}),trunk=scene.add.graphics().setDepth(p.y);
 const x=p.x,y=p.y;
 const phase=hashCell(Math.round(u*10),Math.round(v*10),94)*Math.PI*2;
 const family=green?'oak':hashCell(Math.round(u*10),Math.round(v*10),95)>.72?'white-cherry':'cherry';
 const treeKey='world2d:flora-trees';
 if(scene.textures?.exists(treeKey)&&Array.from({length:8},(_,i)=>family+'-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(treeKey).has(frame))){
  trunk.fillStyle(0x473d52,.15).fillEllipse(x+9,y+3,82,18);
  trunk.fillStyle(0x473d52,.16).fillEllipse(x,y,43,10);
  const crown=scene.add.image(x,y,treeKey,family+'-00').setOrigin(.5,.94).setScale(lush?1.04:.95).setDepth(y+.01).setTint(dusk?0xb7b8c7:0xffffff);
  return {point:{u,v},screen:p,crown,alpha:1,phase,atlasFamily:family};
 }
 const g=trunk;
 g.fillStyle(0x473d52,.12).fillEllipse(x+13,y+3,99,21);
 g.fillStyle(0x473d52,.19).fillEllipse(x+5,y,68,15);
 g.fillStyle(0x473d52,.28).fillEllipse(x,y,34,9);
 poly(g,0x634b52,[[x-9,y],[x-6,y-51],[x-12,y-65],[x-6,y-69],[x+3,y-53],[x+9,y-70],[x+14,y-68],[x+6,y-48],[x+8,y],[x+17,y+3],[x-17,y+3]]);
 poly(g,0xa37971,[[x-5,y-3],[x-2,y-48],[x+2,y-44],[x+3,y-5]]);
 g.fillStyle(0x805a60).fillRect(x-5,y-23,2,12).fillRect(x+4,y-38,2,9);
 const palette=lush?(green?[0x254f3a,0x376b41,0x548b45,0x82ae54,0xb5cf76]:[0x794268,0xb75b91,0xe37ab3,0xf5afd1,0xffdced]):dusk?[0x46565c,0x536c68,0x6e8079,0x8c9990,0xb5b7a0]:green?[0x597e66,0x72966c,0x94b37b,0xb7c991,0xe2dfad]:[0xa56a86,0xc58aa3,0xe2a9bb,0xf0c1cc,0xffe2d7];
 // Local coordinates allow the crown to sway around the trunk, without
 // rebuilding geometry or altering the tree's physical footprint.
 const crown=scene.add.graphics().setPosition(x,y).setDepth(y+.01);
 // Layer the canopy from shadow up to lit crowns; no uniform ellipse grid.
 crown.fillStyle(palette[0],.98).fillEllipse(0,-67,94,46);
 for(let k=0;k<18;k++){
  const angle=k*2.4,r=19+((k*7)%22);
  const cx=Math.round(Math.cos(angle)*r),cy=Math.round(-78+Math.sin(angle)*r*.52);
  const w=23+(k%4)*5,h=13+(k%3)*5;
  crown.fillStyle(palette[cy> -76?1:2]).fillEllipse(cx,cy,w,h);
  crown.fillStyle(palette[cy> -76?2:3],.91).fillEllipse(cx-3,cy-4,w*.73,h*.66);
  if(k%3!==1)crown.fillStyle(palette[4],.83).fillRect(cx-7,cy-7,6,2).fillRect(cx-6,cy-8,3,4);
 }
 for(let k=0;k<13;k++){
  const cx=((k*37)%77)-38,cy=-92+((k*19)%35);
  if(Math.pow(cx/45,2)+Math.pow((cy+79)/24,2)>1)continue;
  crown.fillStyle(palette[4],.76).fillRect(cx,cy,3,2).fillRect(cx+1,cy-1,1,4);
 }
 if(lush)for(let k=0;k<125;k++){const cx=Math.round((hashCell(Math.round(u*10),k,511)-.5)*88),cy=Math.round(-76+(hashCell(Math.round(v*10),k,513)-.5)*48);if((cx/46)**2+((cy+76)/24)**2>1)continue;const c=palette[1+Math.floor(hashCell(k,Math.round(u*10),519)*4)];crown.fillStyle(c,.84).fillRect(cx,cy,3+k%4,2+k%3);}
 return {point:{u,v},screen:p,crown,alpha:1,phase:hashCell(Math.round(u*10),Math.round(v*10),94)*Math.PI*2};
}
// Static replacement at the original foot coordinate. The art is optional;
 // no new body, collision volume or interaction target is constructed.
function worldProp(scene:Phaser.Scene,atlas:string,frame:string,p:{x:number;y:number},scale:number,depth:number,tint=0xffffff){
 const key='world2d:'+atlas;
 if(!scene.textures?.exists(key)||!scene.textures.get(key).has(frame))return undefined;
 return scene.add.image(p.x,p.y,key,frame).setOrigin(.5,.93).setScale(scale).setDepth(depth).setTint(tint);
}
function gardenFeature(scene:Phaser.Scene,u:number,v:number,kind:'planter'|'rock'|'lantern'|'picnic'){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 g.fillStyle(0x3d4452,.20).fillEllipse(p.x,p.y,50,12);
 if(kind==='rock'&&worldProp(scene,'garden-props','rock-medium-00',p,.44,p.y+.01))return;
 if(kind==='planter'&&worldProp(scene,'neighborhood-props','flower-planter-00',p,.56,p.y+.01))return;
 if(kind==='lantern'&&worldProp(scene,'garden-props','lamp-wood-00',p,.46,p.y+.01))return;
 if(kind==='rock'){
  g.fillStyle(0x9ba59b).fillEllipse(p.x-9,p.y-5,25,15);
  g.fillStyle(0xc9cfc0).fillEllipse(p.x-11,p.y-9,15,7);
  g.fillStyle(0x83988c).fillEllipse(p.x+11,p.y-4,16,10);
 }else if(kind==='planter'){
  g.fillStyle(0x996c70).fillRect(p.x-16,p.y-14,31,12);
  g.fillStyle(0xcd9892).fillRect(p.x-19,p.y-17,37,5);
  for(const dx of [-10,-1,8]){
   g.fillStyle(0x66986d).fillRect(p.x+dx,p.y-33,3,18);
   g.fillStyle(dx<0?0xfac9c9:0xf2b3d3).fillEllipse(p.x+dx,p.y-34,14,9);
   g.fillStyle(0xffe5a3).fillCircle(p.x+dx,p.y-34,2);
  }
 }else if(kind==='lantern'){
  g.fillStyle(0x877279).fillRect(p.x-3,p.y-38,6,38);
  g.fillStyle(0xf7d6ae).fillRect(p.x-10,p.y-53,20,17);
  g.fillStyle(0xfff4c6,.95).fillRect(p.x-7,p.y-50,14,10);
  g.fillStyle(0x736377).fillRect(p.x-13,p.y-56,26,4);
 }else{
  g.fillStyle(0x715563).fillRect(p.x-20,p.y-21,5,24);
  g.fillStyle(0x715563).fillRect(p.x+15,p.y-21,5,24);
  g.fillStyle(0xe7bbac).fillEllipse(p.x,p.y-23,58,23);
  g.fillStyle(0xffd9c9).fillEllipse(p.x,p.y-26,44,14);
  g.fillStyle(0xb57c91).fillRect(p.x-2,p.y-33,6,5);
  g.fillStyle(0xf8e7ca).fillCircle(p.x+13,p.y-27,4);
 }
}
function reeds(scene:Phaser.Scene,u:number,v:number){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 for(let j=0;j<7;j++){
  const x=p.x+(j-3)*5,h=9+(j*7)%14;
  g.lineStyle(2,j%2?0x6f9b79:0x8db78f,.8);
  g.lineBetween(x,p.y,x-2+(j%3)*2,p.y-h);
  if(j%3===0)g.fillStyle(0xd2b7ae,.85).fillRect(x-4,p.y-h-4,4,7);
 }
}
function lamp(scene:Phaser.Scene,u:number,v:number){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 // Ground shadow falls away from the same upper-left light direction.
 g.fillStyle(0x383647,.25).fillEllipse(p.x+16,p.y+2,52,10);
 const art=worldProp(scene,'neighborhood-props','street-lamp-00',p,1.15,p.y+.01);
 if(art){
  const key='world2d:neighborhood-light';
  const ready=scene.textures?.exists(key)&&Array.from({length:12},(_,i)=>'lamp-glow-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(key).has(frame));
  const halo=ready?scene.add.image(p.x,p.y-104,key,'lamp-glow-00').setScale(.55).setAlpha(.20).setDepth(p.y-1):scene.add.ellipse(p.x,p.y-104,64,60,0xffd9a3,.09).setDepth(p.y-1);
  return {g,halo};
 }
 g.fillStyle(0x4b4559).fillRect(p.x-4,p.y-89,8,89);
 g.fillStyle(0x99828e).fillRect(p.x-2,p.y-87,2,83);
 g.fillStyle(0x51475c).fillRect(p.x-7,p.y-5,14,5);
 g.fillStyle(0x484152).fillRect(p.x-10,p.y-96,20,6);
 g.fillStyle(0xf7dbac,.9).fillRect(p.x-8,p.y-115,16,21);
 g.fillStyle(0xfff3c8).fillRect(p.x-6,p.y-113,12,16);
 g.lineStyle(2,0xb4949d).strokeRect(p.x-8,p.y-115,16,21);
 const halo=scene.add.ellipse(p.x,p.y-104,64,60,0xffd9a3,.09).setDepth(p.y-1);
 return {g,halo};
}
function bench(scene:Phaser.Scene,u:number,v:number){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 g.fillStyle(0x5b5060,.22).fillEllipse(p.x,p.y,38,9);
 if(worldProp(scene,'neighborhood-props','street-bench-00',p,.46,p.y+.01))return;
 g.fillStyle(0x826667).fillRect(p.x-19,p.y-14,38,6);
 g.fillStyle(0xbe9b8c).fillRect(p.x-19,p.y-23,38,6);
 g.fillStyle(0x775d6d).fillRect(p.x-14,p.y-9,4,9).fillRect(p.x+11,p.y-9,4,9);
}
function sign(scene:Phaser.Scene,u:number,v:number,title:string){
 const p=toScreen({u,v}),g=scene.add.graphics().setDepth(p.y);
 g.fillStyle(0x8c6b5e).fillRect(p.x-2,p.y-45,4,45);
 g.fillStyle(0xffe6d3).fillRect(p.x-30,p.y-54,60,26);
 g.lineStyle(2,0xc097a6).strokeRect(p.x-30,p.y-54,60,26);
 scene.add.text(p.x,p.y-41,title,{fontFamily:'monospace',fontSize:'10px',
  fontStyle:'bold',color:'#735c6f'}).setOrigin(.5).setDepth(p.y+1);
}
// The real 3D entrance is on the SOUTH/front wall (z=12), with a ground
// window at x=2.2 and a door at x=5.9. Draw the playable house FRONT-ON,
// not as an angled box whose roof and side walls cover the interaction pads.
// All proportions and the two-storey rhythm derive from HOUSE_3D_REFERENCE.
// Crucially the door/window centers share the same projected ground baseline.
function frontalRescueHouse(scene:Phaser.Scene,dawn=false){
 const ground=toScreen(NIGHT_HOUSE.door),width=FRONT_FACADE_WIDTH;
 const left=ground.x+frontFacadeOffset(HOUSE_3D_REFERENCE.width);
 const top=ground.y-203,right=left+width,base=ground.y-8;
 const g=scene.add.graphics().setDepth(ground.y-8);
 const px=(realX:number)=>ground.x+frontFacadeOffset(realX);
 // Dark foundation, sturdy level outlines, readable two-storey windows.
 g.fillStyle(0x5c5065,.9).fillRect(left-8,base-1,width+16,9);
 g.fillStyle(0xc6b6c9).fillRect(left,top,width,base-top);
 g.fillStyle(0xe9cdd2).fillRect(left+7,top+10,width-14,base-top-16);
 g.fillStyle(0x9c869d).fillRect(left,base-90,width,7);
 g.fillStyle(0xb6a0b2).fillRect(left-6,top-4,width+12,8);
 // Simple low-poly gable roof, not a rotated 3D box hiding the front window.
 poly(g,0x58435e,[[left-19,top+2],[left+width*.5,top-62],
  [right+19,top+2],[right+12,top+26],[left-12,top+26]]);
 poly(g,0x826682,[[left+width*.5,top-62],[right+19,top+2],
  [left+width*.5,top-6]]);
 g.lineStyle(4,0xefc5d5).lineBetween(left-19,top+3,left+width*.5,top-61);
 g.lineBetween(left+width*.5,top-61,right+19,top+3);
 // Roof tile bands follow the triangular roof, not the bounding rectangle.
 for(let row=0;row<6;row++){
  const y=top-53+row*9,half=width*.5*(row+1)/6;
  for(let col=-half+8;col<half-4;col+=19){
   const x=left+width*.5+col+(row%2)*5;
   g.lineStyle(1,0x3c3048,.42).lineBetween(x,y,x+12,y+1);
   g.lineStyle(1,0xc49cab,.32).lineBetween(x,y+2,x+9,y+2);
  }
 }
 g.fillStyle(0x5a4a60).fillRect(left-12,top+25,width+24,5);
 g.fillStyle(0x9a778a).fillRect(left-12,top+24,width+24,2);
 // Soft brickwork: low contrast so the actual entrances are the focal point.
 for(let row=0;row<7;row++)for(let col=0;col<8;col++){
  const x=left+12+col*40+(row%2)*15,y=top+34+row*19;
  if(x>right-12||y>base-5)continue;
  g.lineStyle(1,0xffffff,.12).lineBetween(x,y,x+18,y);
 }
 const pane=(cx:number,cy:number,open=false)=>{
  g.fillStyle(0x756375).fillRect(cx-19,cy-27,38,56);
  g.fillStyle(open?0x332b49:0xbfc7bc).fillRect(cx-14,cy-22,28,45);
  if(open){
   // The hinge at smaller world X appears on the viewer's right.
   g.fillStyle(0xf3c8d7).fillRect(cx+13,cy-22,5,46);
   g.fillStyle(0xffe9a9,.18).fillRect(cx-11,cy-19,20,39);
  }else{
   g.fillStyle(0xe2e7da).fillRect(cx-1,cy-22,3,46);
   g.fillRect(cx-14,cy-1,29,3);
  }
  g.fillStyle(0xb68e9e).fillRect(cx-23,cy+30,46,3);
  g.fillStyle(0xf1d5df).fillRect(cx-23,cy+28,46,3);
  if(!open){
   g.fillStyle(0x8c8fa6,.5).fillRect(cx-12,cy-20,10,18);g.fillStyle(0xe6d9cb,.26).fillRect(cx+3,cy+3,8,17);
   // Two rough boards match the actual 3D exterior barricades, not intact glass.
   for(const [i,y] of [cy-12,cy+6].entries()){
    g.fillStyle(i?0x76513e:0x634638).fillRect(cx-22,y,44,8);
    g.lineStyle(1,0xb48b6b,.72).lineBetween(cx-20,y+2,cx+20,y+2);
    for(const x of [cx-16,cx+16])g.fillStyle(0x383238).fillCircle(x,y+4,1.5);
   }
  }
 };
 // Match the upstairs bedroom / landing / music windows in house-layout.js.
 for(const x of [2.2,6.1,12.1])pane(px(x),top+62,false);
 const windowX=px(HOUSE_3D_REFERENCE.openWindowX);
 pane(windowX,base-54,true);
 // A gentle cyan doorway hint marks a WINDOW rather than a hidden side wall.
 if(!dawn)g.lineStyle(3,0xa9f9db,.92).strokeRect(windowX-21,base-83,42,59);
 const doorX=px(HOUSE_3D_REFERENCE.frontDoorX);
 g.fillStyle(0x765367).fillRect(doorX-27,base-84,54,81);
 g.fillStyle(dawn?0x211b28:0x624334).fillRect(doorX-21,base-78,42,74);
 if(dawn){poly(g,0x694938,[[doorX-21,base-78],[doorX-4,base-65],[doorX-4,base-8],[doorX-21,base-4]]);}
 else g.fillStyle(0xdfb79b).fillRect(doorX-17,base-40,5,5);
 g.fillStyle(0x594757).fillRect(doorX-19,base-70,38,2).fillRect(doorX-19,base-20,38,2);
 g.lineStyle(1,0x745b6f,.75).strokeRect(doorX-15,base-64,29,30);
 g.fillStyle(0xc3adbd).fillRect(doorX-31,base-3,64,7);
 for(const lampX of [doorX-43,doorX+43]){
  g.fillStyle(0xfce5bb,.52).fillCircle(lampX,base-76,12);
  g.fillStyle(0xf5d4a0).fillRect(lampX-5,base-82,10,13);
 }
 // Exterior visual hint only; selected interaction and blocking remain
 // controlled by existing, tested Phaser pathfinding in night-house-layout.
 scene.add.text(left+width*.77,top+22,'CASA 14 ♡',{
  fontFamily:'monospace',fontSize:'13px',fontStyle:'bold',
  color:'#fff6e9',stroke:'#4b3a53',strokeThickness:4
 }).setOrigin(.5).setDepth(ground.y-7);
}
function house(scene:Phaser.Scene,u:number,v:number,main:boolean,style:'sage'|'rose'|'blue'='rose'){
 if(main){frontalRescueHouse(scene);return;}
 const p=toScreen({u,v}),x=p.x,y=p.y;
 const frame=style==='sage'?'cottage-brown-00':style==='blue'?'cottage-blue-00':'cottage-pink-00';
 if(worldProp(scene,'neighborhood-facades',frame,p,.84,y-100,0xb6bccd))return;
 // A building must never paint OVER Kitty or the front-porch hotspot.
 // Decorative house layers are behind play-space; a collision footprint
 // prevents Kitty walking inside the facade as in the actual 3D geometry.
 const g=scene.add.graphics().setDepth(y-(main?145:100));
 const w=main?225:112,h=main?161:91,d=main?105:52,roof=main?53:29;
 // Based on src/lab/house-layout.js: 14×12 metres, 3.15m per floor,
 // west study/living (x<4.4), central hall (x≈5.9), east kitchen/bath,
 // south entry at x=5.9; south windows at x=2.2, upstairs 2.2/6.1/12.1.
 const left=x-w*.58,middle=x,front=x+w*.48;
 const palette={sage:[0xbfcdb6,0x93a99e,0x617d72,0x4e655f,0xffe7bd],rose:[0xdbcccc,0xc5bfbd,0x86758b,0x74677d,0xb9d9d8],blue:[0xc1cbdc,0x96a5bf,0x65718c,0x4b5976,0xe7d4aa]}[style];
 // South/west facade, two storeys and projecting east facade.
 poly(g,main?0xe2c6c4:palette[0],[[left,y-h],[middle,y-h+d*.31],[middle,y+d*.31],[left,y]]);
 poly(g,main?0xb9b1c6:palette[1],[[middle,y-h+d*.31],[front,y-h-7],[front,y-7],[middle,y+d*.31]]);
 g.lineStyle(main?5:3,0xb38f9f).lineBetween(left,y-h*.45,middle,y-h*.45+d*.31);
 g.lineStyle(main?5:3,0x99879e).lineBetween(middle,y-h*.45+d*.31,front,y-h*.45-7);
 // Roof is a pitched gable as in world.js, not the former flat-box hut.
 poly(g,main?0x735b73:palette[2],[[left-9,y-h],[x-9,y-h-roof],[front+10,y-h-11],[middle+2,y-h+d*.31+9]]);
 poly(g,main?0x5c4b69:palette[3],[[left-9,y-h],[x-13,y-h-roof-5],[middle+2,y-h+d*.31+9]]);
 g.lineStyle(3,0xe2b4bd).lineBetween(left-9,y-h,middle+2,y-h+d*.31+9);
 // Soft hand-painted brick joints. They stay on the solid walls, never
 // in front of the window or doorway interaction points.
 for(let row=0;row<(main?6:3);row++){
  const seamY=y-17-row*(main?20:18);
  for(let col=0;col<5;col++){
   const sx=left+8+col*(w*.105)+(row%2)*9;
   g.lineStyle(1,0xffe2d5,main?.20:.14);
   g.lineBetween(sx,seamY,sx+13,seamY);
  }
 }
 // Shingle texture follows the sloped roof instead of drawing a flat square.
 for(let row=0;row<(main?7:4);row++){
  const yy=y-h-roof*.82+row*(main?10:8);
  for(let col=0;col<(main?9:5);col++){
   const xx=left+18+col*(w/(main?9:5))+(row%2)*7;
   g.lineStyle(2,row%2?0xe0b2b4:0x463f60,.24);
   g.lineBetween(xx,yy,xx+(main?14:10),yy+3);
  }
 }
 if(main){
  // Rain gutter, chimney, and roof vent mirror the lived-in 3D silhouette.
  g.fillStyle(0xb07f82).fillRect(x+39,y-h-roof*.78,22,26);
  g.fillStyle(0x5d4d67).fillRect(x+35,y-h-roof*.82,30,6);
  g.fillStyle(0xddb9b0).fillRect(x+43,y-h-roof*.70,5,16);
  g.fillStyle(0x9b8792).fillRect(front-28,y-h+4,18,7);
  g.fillStyle(0x594d60).fillRect(front-23,y-h+3,9,5);
 }
 // Vertical room divisions correspond to west wing / hallway / kitchen wing.
 if(main)for(const ratio of [.29,.53]){
  const xx=left+w*ratio;
  g.lineStyle(2,0xe7dbcb,.46).lineBetween(xx,y-h*.44+ratio*9,xx,y-h*.12+ratio*9);
 }
 const panes=main?[
  [-.44,-.27],[-.17,-.30],[.22,-.28],[.39,-.19],
  [-.44,-.72],[-.20,-.69],[.18,-.69],[.39,-.61]
 ]:[[-.40,-.28],[.24,-.25],[-.39,-.67],[.25,-.66]];
 for(let i=0;i<panes.length;i++){
  const [xx,yy]=panes[i],wx=x+xx*w,wy=y+yy*h+d*(xx<0?.16:.11),ww=main?19:13,hh=main?23:16;
  g.fillStyle(0x716b88).fillRect(wx,wy,ww,hh);
  g.fillStyle(main?0xf4d9b5:palette[4],.92).fillRect(wx+2,wy+2,ww-4,hh-4);
  g.fillStyle(0xf6e8d5).fillRect(wx+ww/2-1,wy,2,hh);
  g.fillStyle(0xf6e8d5).fillRect(wx,wy+hh/2,ww,2);
  g.fillStyle(0xd6a1b8).fillRect(wx-3,wy+hh,ww+6,3);
  // SOUTH-WEST first-floor window x≈2.2 is the OPEN intro window in
  // house-layout.js. The other south windows have barricade boards.
  if(main&&i===0){
   g.fillStyle(0x4d455a).fillRect(wx+3,wy+3,ww-6,hh-6);
   g.fillStyle(0xffe2af,.78).fillRect(wx+5,wy+5,ww-10,hh-11);
   g.fillStyle(0x8d6a72).fillRect(wx-7,wy,6,hh);
   g.fillStyle(0xa0787b).fillRect(wx+ww+1,wy,6,hh);
  }else if(main&&i===4){
   // Boarded upstairs bedroom as in the 3D façade.
   g.fillStyle(0x70545a).fillRect(wx-3,wy+5,ww+6,5);
   g.fillStyle(0x805e60).fillRect(wx-3,wy+15,ww+6,4);
   g.fillStyle(0xd8b69d).fillRect(wx+2,wy+7,3,2).fillRect(wx+ww-4,wy+17,3,2);
  }
 }
 if(main){
  // Hall entrance at about x=5.9 / 14 along south façade.
  const doorX=left+w*(HOUSE_3D_REFERENCE.frontDoorX/HOUSE_3D_REFERENCE.width),doorY=y-30;
  g.fillStyle(0x986a79).fillRect(doorX-4,doorY-5,32,54);
  g.fillStyle(0x5b4459).fillRect(doorX,doorY,23,51);
  g.fillStyle(0xe8c486).fillCircle(doorX+18,doorY+27,3);
  g.fillStyle(0xcbb9ad).fillRect(doorX-10,doorY+48,45,6);
  g.fillStyle(0xe8d7bd).fillRect(doorX-16,doorY+54,56,6);
  g.fillStyle(0xa39194).fillRect(doorX-20,doorY+61,64,5);
  // Two wall lamps flank the locked front entrance.
  for(const lampX of [doorX-17,doorX+35]){
   g.fillStyle(0x756079).fillRect(lampX-2,doorY+2,4,10);
   g.fillStyle(0xf5d1a3).fillRect(lampX-5,doorY-9,10,12);
   g.fillStyle(0xffefca).fillRect(lampX-3,doorY-7,6,8);
  }
  // Distinct second-floor windows (bedroom, reading room, music room).
  g.fillStyle(0xe1afbb).fillRect(front-45,y-h*.48,50,7);
  for(let j=0;j<5;j++)g.fillStyle(0x756174).fillRect(front-42+j*11,y-h*.48-19,3,18);
  // Climbing ivy below the kitchen wing; foliage uses flat pixel-art shapes.
  for(let i=0;i<11;i++){
   const ivyX=front-7+Math.sin(i*.77)*7,ivyY=y-6-i*9;
   g.fillStyle(i%2?0x738f81:0x91ab91,.83).fillRect(ivyX,ivyY,10,5);
   g.fillStyle(0x5b7e73,.74).fillRect(ivyX+4,ivyY-4,4,6);
  }
  sign(scene,u-1.2,v-.6,'14 ♡');
 }else{
  g.fillStyle(0x755b67).fillRect(x-21,y-23,17,26);
  g.fillStyle(0xe7d5c0).fillRect(x-23,y+1,22,3);
  if(style==='sage'){
   for(const dx of [-42,39]){g.fillStyle(0x667f70).fillEllipse(x+dx,y-8,25,19);g.fillStyle(0xdacbad).fillRect(x+dx-5,y-4,10,6);}
  }else if(style==='blue'){
   g.fillStyle(0x555d73).fillRect(x+25,y-h-roof+5,12,22);
   g.fillStyle(0xd4c0b0).fillRect(x+23,y-h-roof+3,16,4);
  }else{
   g.fillStyle(0xca9fa0).fillRect(x-45,y-31,19,5);
   g.fillStyle(0xf3c1bd).fillEllipse(x-37,y-36,17,8);
  }
 }
}
// Pixel clusters are anchored to world coordinates, never random per frame.
function paintGardenPixels(g:Phaser.GameObjects.Graphics,u:number,v:number,p:{x:number;y:number},path:boolean,edge:boolean){
 const palette=path?[0xac845d,0xe7c292,0xefd3a1]:[0x37633d,0x427647,0x8eb45b,0xa8c36d,0x64964c];
 for(let k=0;k<24;k++){
  const dy=Math.round((hashCell(u,v,201+k)-.5)*34),half=(1-Math.abs(dy)/20)*37;
  const dx=Math.round((hashCell(u,v,251+k)-.5)*2*half),c=palette[Math.floor(hashCell(u,v,301+k)*palette.length)];
  g.fillStyle(c,path?.35:.66).fillRect(Math.round(p.x+dx),Math.round(p.y+dy),2+k%3,1+k%3);
 }
 if(!path&&hashCell(u,v,88)>(edge?.57:.40)){
  const blossoms=[0xffa8cb,0xf5d47c,0xd3b5ee,0xf5ece2,0xeb779f];
  for(let i=0;i<5;i++){
   const x=Math.round(p.x+(hashCell(u,v,370+i)-.5)*35),y=Math.round(p.y+(hashCell(u,v,390+i)-.5)*12);
   g.fillStyle(0x315e39,.85).fillRect(x,y-4,2,6).fillRect(x-3,y-1,4,2);
   const color=blossoms[Math.floor(hashCell(u,v,410+i)*blossoms.length)];
   g.fillStyle(color).fillRect(x-2,y-6,6,3).fillRect(x,y-8,2,7);
   g.fillStyle(0xffefad).fillRect(x,y-6,2,2);
  }
 }
}
// Both waterfalls are strictly outside the bridge's walkable strip.
export const GARDEN_FALLS=[{u:12.3,v:.2,width:1.25,height:35},{u:13.5,v:10.4,width:1.5,height:42}] as const;
export function gardenCurrent(t:number,index:number){return ((t*1.15+index*.173)%1+1)%1;}
function paintGardenBanks(g:Phaser.GameObjects.Graphics){
 for(const bank of [9.48,15.52])for(let v=-3;v<14;v+=.48){
  if(v>2.45&&v<6.55)continue;
  const a=toScreen({u:bank,v}),b=toScreen({u:bank,v:v+.51}),inward=bank<12?1:-1;
  const q=toScreen({u:bank+inward*.28,v}),r=toScreen({u:bank+inward*.28,v:v+.51});
  poly(g,0x453e4c,[[a.x,a.y-9],[b.x,b.y-9],[b.x,b.y+4],[a.x,a.y+4]]);
  poly(g,0x66534b,[[a.x,a.y-9],[b.x,b.y-9],[r.x,r.y-2],[q.x,q.y-2]]);
  g.fillStyle(0x8a7959,.85).fillRect(Math.round(a.x),Math.round(a.y-8),5,3);
  g.fillStyle(0x406a43).fillRect(Math.round(a.x-2),Math.round(a.y-12),7,4);
 }
}
function paintGardenFalls(g:Phaser.GameObjects.Graphics,t:number,reduced:boolean){
 for(const f of GARDEN_FALLS){
  const a=toScreen({u:f.u-f.width/2,v:f.v}),b=toScreen({u:f.u+f.width/2,v:f.v});
  const dx=b.x-a.x,dy=b.y-a.y,cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  poly(g,0x51414a,[[a.x-8,a.y-f.height],[b.x+8,b.y-f.height],[b.x+8,b.y],[a.x-8,a.y]]);
  poly(g,0x2d789d,[[a.x,a.y-f.height],[b.x,b.y-f.height],[b.x,b.y],[a.x,a.y]]);
  for(let i=0;i<10;i++){
   const k=(i+.5)/10,x=a.x+dx*k,y=a.y+dy*k,flow=reduced?i/10:gardenCurrent(t,i);
   g.fillStyle(i%3?0x80cfe4:0xc2f0f4,.76).fillRect(Math.round(x),Math.round(y-f.height),3,f.height);
   g.fillStyle(0xf0fbf7,.85).fillRect(Math.round(x),Math.round(y-f.height+flow*(f.height-9)),2,8);
  }
  g.fillStyle(0xbbeced,.65).fillEllipse(cx,cy+4,Math.abs(dx)+25,14);
  for(let i=0;i<8;i++){const phase=reduced?i/8:gardenCurrent(t*.6,i);g.fillStyle(0xe7fbf3,.6*(1-phase)).fillRect(cx+(i-3.5)*6,cy+phase*12,5,2);}
 }
}
// One paved plaza, quieter connecting lanes, and architecture outside every
// playable route. These helpers are only used by the narrative afternoon map.
export function villagePaved(u:number,v:number){
 const dist=Math.abs(v-routeCenter(u));
 return dist<(u>=26&&u<=37?3.6:1.95);
}
export function villageBuildingSites(){
 return [24.8,28.9,33.3,37.7,42.2].map((u,i)=>{
  let edge=Infinity;
  for(let t=u-1.8;t<=u+1.8;t+=.1)edge=Math.min(edge,routeLimits(t).min);
  return {u,v:edge-1.65,width:3.2,depth:1.65,height:[112,142,132,116,140][i],cafe:i===1};
 });
}
function paintVillagePaving(g:Phaser.GameObjects.Graphics,u:number,v:number){
 const stones=[0xbd9b91,0xd6b4a1,0xc5a5a2,0xb89ba0,0xd2b8a8,0xb99b88];
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const a=u-.48+row*.25,b=v-.48+col*.25,du=.225,dv=.225;
  const corners=[toScreen({u:a,v:b}),toScreen({u:a+du,v:b}),toScreen({u:a+du,v:b+dv}),toScreen({u:a,v:b+dv})];
  const n=hashCell(u*4+row,v*4+col,621),color=stones[Math.floor(n*stones.length)];
  poly(g,color,corners.map(p=>[p.x,p.y] as [number,number]));
  const [p,q]=corners;g.lineStyle(1,0xf5d3b3,.65).lineBetween(p.x,p.y,q.x,q.y);
  if(n>.45)g.fillStyle(0x866b77,.25).fillRect(Math.round(p.x+4),Math.round(p.y+3),3,1);
 }
}
function villageFacade(scene:Phaser.Scene,site:ReturnType<typeof villageBuildingSites>[number],index:number){
 const foot=toScreen(site),g=scene.add.graphics().setDepth(foot.y-150),h=site.height;
 // Keep the recognizable Café Petal sign/terrace and its original facade.
 // Other houses use the approved art at their existing decorative sites.
 const frame=['cottage-pink-00','flower-shop-00','cottage-blue-00','cottage-brown-00','cottage-pink-00'][index];
 if(!site.cafe&&worldProp(scene,'neighborhood-facades',frame,foot,h/120,foot.y-150,0xf4d9c9))return foot;
 const w=site.width,d=site.depth;
 // All front-plane ornaments follow the same projected facade coordinates.
 const pt=(a:number,b:number,c=0)=>{const p=toScreen({u:site.u-w/2+a*w,v:site.v-c*d});return [p.x,p.y-b] as [number,number];};
 const face=(color:number,a:number,b:number,c:number,e:number,depth=0,alpha=1)=>poly(g,color,[pt(a,b,depth),pt(c,b,depth),pt(c,e,depth),pt(a,e,depth)],alpha);
 const palette=[[0xe0b69d,0xaf7f7c,0x805e74],[0xe6cbb0,0xb9959b,0x895974],[0xc1a4ba,0x937a9b,0x655774],[0xd4b7a0,0xa28c91,0x77647a],[0xe6b5b1,0xb58b9e,0x785f7c]][index];
 const [wall,side,roof]=palette;
 poly(g,side,[pt(1,0),pt(1,0,1),pt(1,h,1),pt(1,h)]);
 face(wall,0,0,1,h);face(0x7e6475,0,0,1,5);face(0xf1d6bc,0,h*.44,1,h*.44+4);
 poly(g,roof,[pt(-.05,h+4),pt(1.05,h+4),pt(1.05,h+30,1),pt(-.05,h+30,1)]);
 for(let row=0;row<5;row++)for(let col=0;col<12;col++){
  const p=pt(col/12,h+5+row*5,row/5),q=pt((col+.86)/12,h+5+row*5,row/5);
  g.lineStyle(2,(row+col)%3?0xc6a0aa:0x59465f,.50).lineBetween(...p,...q);
 }
 for(let row=0;row<7;row++)for(let col=0;col<9;col++){
  const a=col/9+.014,b=9+row*14;
  if(b>h-7)continue;
  const p=pt(a,b),q=pt(a+.065,b);g.lineStyle(1,0xf7dfc9,.20).lineBetween(...p,...q);
 }
 for(const a of [.11,.39,.67]){
  const b=h*.58,e=h*.86;
  face(0x765e76,a-.025,b-3,a+.21,e+3);face(0xf5d49a,a,b,a+.185,e);
  face(0xb59ba3,a+.081,b,a+.104,e);face(0xc19b94,a,b+(e-b)*.45,a+.185,b+(e-b)*.45+3);
  face(0x99717f,a-.025,b-7,a+.21,b-3);
  if(index%2===0){face(0x56755c,a-.024,b-9,a+.21,b-5);for(let j=0;j<5;j++)face(j%2?0xe8a0be:0xf5c7c6,a+j*.038,b-6,a+j*.038+.027,b-1);}
 }
 if(site.cafe){
  // Lit shopfront, mullions, striped awning and two tiny table settings.
  face(0x664e64,.06,7,.94,h*.40);face(0xf3cf9b,.085,12,.915,h*.37);
  for(const a of [.30,.54,.75])face(0x856673,a,9,a+.025,h*.40);
  for(let i=0;i<10;i++){
   const a=.045+i*.092,b=a+.092;
   const p=pt(a,h*.43),q=pt(b,h*.43);
   poly(g,i%2?0xf8d4ba:0xb56f86,[p,q,[q[0]-10,q[1]+19],[p[0]-10,p[1]+19]]);
   const e=[p[0]-10,p[1]+19] as const;
   g.fillStyle(i%2?0xe9bda8:0x935a75).fillRect(e[0],e[1],9,5);
  }
  const sign=pt(.51,h*.51);
  scene.add.text(sign[0],sign[1],'CAFÉ PETAL',{fontFamily:'monospace',fontSize:'10px',fontStyle:'bold',color:'#ffe8bc',stroke:'#76516b',strokeThickness:3}).setOrigin(.5).setDepth(foot.y-149);
  for(const offset of [-.8,.8]){
   const t=toScreen({u:site.u+offset,v:site.v+.65});
   g.fillStyle(0x59495e,.35).fillEllipse(t.x+6,t.y+3,45,13);
   g.fillStyle(0x745665).fillRect(t.x-2,t.y-15,4,15);
   g.fillStyle(0xeac19f).fillEllipse(t.x,t.y-17,30,13);
   g.fillStyle(0x9f7c86).fillEllipse(t.x,t.y-18,26,10);
   g.fillStyle(0xffead3).fillRect(t.x-6,t.y-21,5,4).fillRect(t.x+5,t.y-20,5,4);
   for(const side of [-1,1]){g.fillStyle(0x805868).fillRect(t.x+side*20-4,t.y-11,8,11);g.fillStyle(0xd5a0a6).fillRect(t.x+side*20-5,t.y-15,10,5);}
  }
 }else{
  face(0x76576d,.39,4,.61,h*.35);face(0xb48a85,.42,7,.58,h*.32);
  face(0xf8d99d,.45,h*.19,.55,h*.29);face(0xf4d4ae,.35,0,.65,5);
  face(0x795d76,.08,10,.30,h*.36);face(0xeaca9f,.10,13,.28,h*.33);
  face(0x795d76,.70,10,.92,h*.36);face(0xeaca9f,.72,13,.90,h*.33);
 }
 // Warm chimney and downspout details, and offset sunset shadows.
 const p=pt(.82,h+19,.7);g.fillStyle(0x996d7c).fillRect(p[0]-4,p[1]-13,12,20);g.fillStyle(0x6e566f).fillRect(p[0]-6,p[1]-15,16,4);
 return foot;
}
// Dense, blue woodland with a deliberately open playable corridor. The
// placement samples the whole footprint, including optional side trails.
export function forestDecorationSites(){
 const sites:{u:number;v:number;side:number;kind:'tree'|'lamp'}[]=[];
 for(let u=47.3;u<62.4;u+=1.15)for(const side of [-1,1]){
  let edge=side<0?Infinity:-Infinity;
  for(let x=u-.40;x<=u+.40;x+=.10){
   const lim=routeLimits(x);
   edge=side<0?Math.min(edge,lim.min):Math.max(edge,lim.max);
  }
  sites.push({u,v:edge+side*(1.05+hashCell(Math.round(u*10),side,89)*.95),side,kind:'tree'});
 }
 for(const u of [48.1,52.8,57.4,61.4]){
  const side=u<55?-1:1,lim=routeLimits(u);
  sites.push({u,v:(side<0?lim.min:lim.max)+side*.64,side,kind:'lamp'});
 }
 return sites;
}
function paintForestFloor(g:Phaser.GameObjects.Graphics,u:number,v:number,p:{x:number;y:number},path:boolean,edge:boolean){
 const colors=path?[0x544d68,0xab97a2,0xb6a7ac]:[0x182e42,0x345d66,0x426479,0x566c80,0x31555a];
 for(let i=0;i<20;i++){
  const dy=Math.round((hashCell(u,v,710+i)-.5)*32),half=(1-Math.abs(dy)/20)*36;
  const dx=Math.round((hashCell(u,v,740+i)-.5)*2*half);
  g.fillStyle(colors[Math.floor(hashCell(u,v,770+i)*colors.length)],path?.36:.72).fillRect(Math.round(p.x+dx),Math.round(p.y+dy),2+i%4,1+i%2);
 }
 if(!path&&hashCell(u,v,802)>(edge?.63:.40)){
  for(let i=0;i<6;i++){
   const x=p.x-15+i*6,y=p.y-3+Math.sin(i*3+u)*5;
   g.lineStyle(2,i%2?0x527e7e:0x365c62,.78).lineBetween(x,y+2,x+(i%2?3:-3),y-6-i%3);
   if(i%3===0)g.fillStyle(0x8f9bb5,.72).fillRect(x,y-8,2,2);
  }
 }
}
function forestTree(scene:Phaser.Scene,u:number,v:number):ReactiveTree{
 const p=toScreen({u,v}),x=p.x,y=p.y,seed=hashCell(Math.round(u*10),Math.round(v*10),912);
 const h=94+Math.round(seed*34),width=32+Math.round(seed*10);
 const trunk=scene.add.graphics().setDepth(y),crown=scene.add.graphics().setPosition(x,y).setDepth(y+.01);
 trunk.fillStyle(0x142036,.42).fillEllipse(x+18,y+3,85,20);
 trunk.fillStyle(0x34354a).fillRect(x-5,y-52,10,54);
 trunk.fillStyle(0x6a5664).fillRect(x-4,y-49,3,48);
 const colors=[0x172d43,0x213f55,0x31566a,0x437386,0x7392a2];
 // Jagged silhouettes, layered branches and individual pixel clusters.
 for(let row=0;row<4;row++){
  const base=-h*.31-row*h*.16,w=width*(1-row*.17),top=base-h*.42;
  poly(crown,colors[row%2],[[0,top],[-w*.55,base-14],[-w*.38,base-15],[-w,base],[0,base+7],[w,base],[w*.38,base-15],[w*.55,base-14]]);
  poly(crown,colors[2],[[0,top],[-w*.55,base-14],[-w,base],[0,base-4]],.86);
  for(let i=0;i<18;i++){
   const dy=hashCell(row,i,Math.round(seed*1000))*h*.30,span=w*(.22+.78*dy/(h*.30));
   const dx=(hashCell(i,row,913)-.5)*2*span;
   crown.fillStyle(colors[2+i%3],.72).fillRect(Math.round(dx),Math.round(top+dy+5),3+i%4,2);
  }
 }
 return {point:{u,v},screen:p,crown,alpha:1,phase:seed*Math.PI*2};
}
function drawBridge(scene:Phaser.Scene){
 const deck=scene.add.graphics().setDepth(1);
 for(let u=10;u<16;u++){
  for(let v=3;v<=6;v++){
   // Warm, continuous plank palette rather than alternating whole tiles.
   diamond(deck,u,v,[0xb08662,0xb68d68,0xad805c][Math.floor(hashCell(u,v,721)*3)]);
   const p=toScreen({u,v});
   for(let j=0;j<4;j++){const a=toScreen({u:u-.48+j*.25,v:v-.48}),b=toScreen({u:u-.48+j*.25,v:v+.48});deck.lineStyle(2,0x563d36,.65).lineBetween(a.x,a.y,b.x,b.y);deck.lineStyle(1,0xd3a573,.60).lineBetween(a.x+2,a.y+1,b.x+2,b.y+1);}
   for(let j=0;j<5;j++){
    const q=toScreen({u:u-.40+j*.16,v:v-.34+hashCell(u,v,722+j)*.45});
    const end=toScreen({u:u-.40+j*.16,v:v-.34+hashCell(u,v,722+j)*.45+.16});
    deck.lineStyle(1,0x784e42,.34).lineBetween(q.x,q.y,end.x,end.y);
   }
   deck.fillStyle(0x473638,.65).fillRect(p.x-19,p.y-2,3,2).fillRect(p.x+19,p.y+2,3,2);
  }
  for(const v of [2.6,6.4]){
   const p=toScreen({u,v}),rail=scene.add.graphics().setDepth(p.y);
   // Back rail goes behind Kitty; foreground rail covers her feet only
   // when her own depth is behind it, not across the entire map.
   rail.fillStyle(0x806c68).fillRect(p.x-3,p.y-24,6,26);
   rail.fillStyle(0xf5d7bc).fillRect(p.x-5,p.y-28,10,4);
  }
 }
}
export function buildRescueOverworld(scene:Phaser.Scene,ground:Phaser.GameObjects.Graphics,
 ornaments:{flower:(u:number,v:number)=>void;shrub:(u:number,v:number)=>void;
  tree:(u:number,v:number)=>void;mushroom:(u:number,v:number)=>void},
 map:RescueMapId='morning_garden',dawn=false):RescueOverworld{
 const before=new Set(scene.children.list),cfg=RESCUE_SCENES[map],g=ground;
 const reactiveTrees:ReactiveTree[]=[];
 const atlasWater:Phaser.GameObjects.Image[]=[];
 const meadowTiles:Phaser.GameObjects.Image[]=[];
 const environmentalSprites:{image:Phaser.GameObjects.Image;point:IsoPoint;name:string;count:number;fps:number;phase:number;drift:number}[]=[];
 const terrainKey='world2d:terrain-iso82x40',waterKey='world2d:water-iso82x40';
 const hasTerrain=map==='morning_garden'&&!!scene.textures?.exists(terrainKey)&&Array.from({length:16},(_,i)=>'grass-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(terrainKey).has(frame));
 // Blend into the existing palette; solid patches were visibly too bright in
 // the Chromium capture. Continuous coverage includes the meadow shoulder.
 const addMeadow=(u:number,v:number,p:{x:number;y:number},alpha:number)=>{
  if(!hasTerrain)return;
  const frame='grass-'+String(Math.floor(hashCell(u,v,411)*16)).padStart(2,'0');
  meadowTiles.push(scene.add.image(p.x,p.y,terrainKey,frame).setDepth(.09).setAlpha(alpha).setTint(0xa7c79a));
 };
 const hasWater=map==='morning_garden'&&!!scene.textures?.exists(waterKey)&&Array.from({length:16},(_,i)=>'water-iso-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(waterKey).has(frame));
 let parkedVan:Phaser.GameObjects.Image|undefined;
 g.clear();
 const back:Record<RescueMapId,number>={
  morning_garden:0x42674c,afternoon_meeting:0xb18e92,
  dusk_search:0x15263d,night_neighborhood:0x6e7189};
 g.fillStyle(dawn?0xf0dec4:back[map]).fillRect(-1600,-1300,7200,4500);
 let tiles=0;
 const low=Math.floor(cfg.minU),high=Math.ceil(cfg.maxU);
 // A soft, continuous landscape behind the actual walkable tiles. Former
 // maps ended abruptly against a flat pastel void; these distant meadows,
 // wooded shoulders and river extensions remain purely decorative.
 const landscape:Record<RescueMapId,readonly [number,number,number]>={
  morning_garden:[0x385c45,0x57814c,0x285d3e],
  afternoon_meeting:[0x987d87,0xb4a28b,0x786c74],
  dusk_search:[0x172b43,0x263c55,0x192e40],
  night_neighborhood:[0x79858d,0x687a81,0x566a73]
 };
 const [outer,inner,canopy]=dawn?[0xe0ddbd,0xbfcfa1,0x92b18b]:landscape[map];
 const shoulder=(margin:number,color:number,alpha:number)=>{
  const edges:Array<[number,number]>=[],opposite:Array<[number,number]>=[];
  for(let u=low-9;u<=high+9;u+=1){
   const sample=clamp(u,low,high),lim=routeLimits(sample);
   const a=toScreen({u,v:lim.min-margin-.6*Math.sin(u*.52)}),
    b=toScreen({u,v:lim.max+margin+.5*Math.cos(u*.44)});
   edges.push([a.x,a.y]);opposite.push([b.x,b.y]);
  }
  poly(g,color,[...edges,...opposite.reverse()],alpha);
 };
 shoulder(9,outer,.67);shoulder(5.2,inner,.60);
 for(let u=low-5;u<=high+5;u+=2){
  const lim=routeLimits(clamp(u,low,high));
  for(const side of [-1,1]){
   const v=(side<0?lim.min:lim.max)+side*(3.5+hashCell(u,side,34)*2.9);
   const point=toScreen({u,v});
   const scale=.68+hashCell(u,side,35)*.63;
   // Low contrast distant vegetation, not interactable foreground trees.
   g.fillStyle(canopy,.15).fillEllipse(point.x,point.y,74*scale,21*scale);
   g.fillStyle(canopy,.23).fillEllipse(point.x-12,point.y-12,46*scale,23*scale);
   g.fillStyle(canopy,.18).fillEllipse(point.x+13,point.y-8,40*scale,21*scale);
  }
 }
 if(map==='morning_garden'){
  // Water continues beyond both banks of the viewport; the existing bridge
  // and walkable span keep exactly the same coordinates.
  const waterBand=(u:number,v:number)=>{const p=toScreen({u,v});return [p.x,p.y] as [number,number];};
  poly(g,0x23577a,[waterBand(9.5,-14),waterBand(15.5,-14),waterBand(15.5,25),waterBand(9.5,25)]);
  poly(g,0x296a94,[waterBand(10.1,-14),waterBand(14.9,-14),waterBand(14.9,25),waterBand(10.1,25)]);
 }
 for(let u=low-5;u<=high+5;u++)for(let v=-10;v<=22;v++){
  const sample=clamp(u,low,high),lim=routeLimits(sample);
  const extension=u<low||u>high||v<Math.floor(lim.min-1)||v>Math.ceil(lim.max+1);
  const rag=((u*7+v*13)%9===0?-.45:0)+((u*11+v*3)%11===0?.36:0);
  const onLand=v>=Math.floor(lim.min-1.0+rag)&&v<=Math.ceil(lim.max+1.0+rag);
  const bridge=map==='morning_garden'&&u>=10&&u<16;
  if(bridge){
   if(v>=-3&&v<=13){
    const p=toScreen({u,v}),n=hashCell(u,v,2);
    diamond(g,u,v,n>.62?0x326f99:n>.30?0x285e8c:0x24527c);
    for(let k=0;k<8;k++){const x=p.x+Math.round((hashCell(u,v,130+k)-.5)*42),y=p.y+Math.round((hashCell(u,v,150+k)-.5)*15);g.fillStyle(k%3?0x5aa1bb:0x173d67,.20).fillRect(x,y,3+k%4,1+k%2);}
    // Only exposed water. Preserve the original bridge, banks and lily-pad
    // decoration above/beside it, and keep all physics unchanged.
    if(hasWater){
     // The deck at depth 1 masks the crossing; use the entire river width
     // so no adjacent dark/bright checkerboard remains.
     const tile=scene.add.image(p.x,p.y,waterKey,'water-iso-00').setDepth(.10).setAlpha(.77).setTint(0xb1d5ef);
     atlasWater.push(tile);
    }
    // Little lily pads and flowers live far from the wooden crossing.
    if((v<2||v>7)&&n>.84){
     g.fillStyle(0x6e9d84,.68).fillEllipse(p.x-8,p.y+3,16,7);
     g.fillStyle(0xf7e0de,.94).fillRect(p.x-10,p.y+1,4,3);
    }
    if(n>.58){
     g.lineStyle(1,0xddf5e9,.22).lineBetween(p.x-21,p.y+2,p.x-8,p.y+2);
    }
   }
   continue;
  }
  if(!onLand||extension){
   // Noninteractive painted extension: keep the visual ground continuous
   // without changing physical bounds, NPCs, particles or collision.
   if(v>=lim.min-4.6&&v<=lim.max+4.6){
    const n=hashCell(u,v,89),p=toScreen({u,v});
    // Close palette and sparse painted grass blend the walkable meadow
    // into the horizon. No new actors, hitboxes or per-frame work.
    const meadow=blendTerrain(inner,outer,.25);
    diamond(g,u,v,blendTerrain(meadow,n>.5?outer:inner,.22));
    if((u<9||u>16)&&Math.abs(v-routeCenter(sample))>2.5)addMeadow(u,v,p,.24*clamp((lim.max+4.6-v)/2,0,1)*clamp((v-lim.min+4.6)/2,0,1));
    if(n>.67){
     g.fillStyle(canopy,.13).fillEllipse(p.x-8+n*12,p.y,15+n*13,5);
     paintGroundTexture(g,u,v,p,map,false);
    }
   }
   continue;
  }
  tiles++;
  const p=toScreen({u,v}),center=routeCenter(u),distance=Math.abs(v-center);
  // Nonrepeating, seeded micro-palette avoids giant checkerboard squares.
  const grain=hashCell(u,v,3),variation=hashCell(u,v,4);
  const shades=dawn&&map==='night_neighborhood'?[0xb5b6a0,0xc0c0aa,0xbab4a0,0xaab69e,0xc5bfa8]:dawn&&map==='dusk_search'?TERRAIN_PALETTES.morning_garden:TERRAIN_PALETTES[map];
  let c=shades[Math.floor(grain*shades.length)];
  const isPath=distance<1.38;
  const edge=distance>=1.38&&distance<2.15;
  if(map==='morning_garden'){
   if(isPath)c=variation>.65?0xdab684:variation>.28?0xcaa679:0xbd986e;
   else if(edge)c=variation>.5?0x83a45e:0x77934f;
  }else if(map==='afternoon_meeting'){
   if(villagePaved(u,v))c=0x8b717b;
   else if(edge)c=variation>.5?0xb69c87:0xbda58e;
  }else if(map==='dusk_search'){
   if(isPath)c=dawn?(variation>.55?0xc6b99a:0xb5b496):(variation>.55?0x91839a:0x766f8c);
   else if(edge)c=dawn?0x8ea77c:0x49566b;
  }else{
   if(isPath)c=variation>.58?0xb0a8aa:0x989ba6;
   else if(edge)c=0x92979e;
   // Three distinct 3D-inspired outdoor materials: asphalt (street), stone
   // pavement and the front path, with a flowered forecourt in front of the wall.
   const surface=nightStreetSurface({u,v});
   if(surface==='road')c=variation>.55?0x545d6f:0x626876;
   else if(surface==='sidewalk')c=variation>.5?0xa49a9a:0xb7aaa7;
   else if(surface==='yard')c=variation>.5?0xd4bfad:0xbda9a2;
  }
  diamond(g,u,v,c);
  // Pilot pass: grass only in clear meadows. Retain continuous original
  // paths, side trails, riverbank and pavement until in-game visual QA.
  if(distance>=2.15&&(u<10||u>=16)&&!SIDE_TRAILS.some(t=>t.map===map&&u>=t.start-.8&&u<=t.end+.8&&Math.abs(v-sideTrailPoint(t,u).v)<1.45)){
   addMeadow(u,v,p,.72*clamp((distance-1.9)/1.2,0,1));
  }
  if(map==='morning_garden')paintGardenPixels(g,u,v,p,isPath,edge);
  else if(map==='afternoon_meeting'&&villagePaved(u,v))paintVillagePaving(g,u,v);
  else if(map==='dusk_search'&&!dawn)paintForestFloor(g,u,v,p,isPath,edge);
  else{paintGroundTexture(g,u,v,p,map,isPath);premiumGroundAccent(g,u,v,p,map,isPath||edge);}
  if((u*7+v*13)%17===0){
   g.fillStyle(map==='morning_garden'?0xf4c0ce:0xe2bcbd,.52).fillRect(p.x+6,p.y+1,3,3);
  }
  // No obsolete road marking behind the house. Paving seams only on the
  // shared sidewalk; the actual lane markings are drawn on the centerline.
  if(map==='night_neighborhood'&&nightStreetSurface({u,v})==='sidewalk'&&variation>.72){
   g.lineStyle(1,0xa5a0a4,.25).lineBetween(p.x-11,p.y+5,p.x+10,p.y+5);
  }
 }
 // Connect tile paint and branches without replacing plaza paving or road.
 const connectedPalette:Record<RescueMapId,readonly [number,number]>={
  morning_garden:[0xbd986e,0xdab684],afternoon_meeting:[0xa78b81,0xc4a18e],
  dusk_search:dawn?[0x9ca682,0xc3bda0]:[0x66647e,0x91839a],night_neighborhood:[0x858c97,0xb0a8aa]
 };
 for(const [start,end] of mainPathBands(map)){
  const center=(u:number)=>mainPathCenter(map,u),width=(u:number)=>map==='afternoon_meeting'?1.36+.22*Math.min(1,Math.max(0,(u-25)/1),Math.max(0,(38-u)/1)):1.36;
  paintPathRibbon(g,pathRibbon(start,end,center,u=>width(u)+.14),connectedPalette[map][0],map==='afternoon_meeting'?.26:.80);
  paintPathRibbon(g,pathRibbon(start,end,center,width),connectedPalette[map][1],map==='afternoon_meeting'?.20:.68);
  // Only diamonds completely inside the ribbon; the curved edge, side
  // trails and bridge stay original. A translucent texture retains the
  // continuous underlying path instead of replacing it with a tile grid.
  if(hasTerrain)for(let u=Math.ceil(start+.5);u<=end-.5;u++)for(let v=Math.floor(center(u)-1);v<=Math.ceil(center(u)+1);v++){
   const inside=[u-.5,u,u+.5].every(x=>Math.abs(v-center(x))+.5<=width(x));
   if(!inside)continue;
   const frame='dirt-'+String(Math.floor(hashCell(u,v,724)*4)).padStart(2,'0'),p=toScreen({u,v});
   if(scene.textures.get(terrainKey).has(frame))scene.add.image(p.x,p.y,terrainKey,frame).setDepth(.08).setAlpha(.34).setTint(0xd6c6ad);
  }
  for(let u=start+.25;u<end-.2;u+=.32){
   const n=hashCell(Math.round(u*100),3,91),v=center(u)+(n-.5)*1.8,p=toScreen({u,v});
   g.fillStyle(connectedPalette[map][0],.24).fillRect(Math.round(p.x),Math.round(p.y),3+Math.floor(n*4),1);
  }
 }
 // Continuous edge accents: broken clusters at the path's shoulders.
 // Use route limits to avoid bridge water and keep landmarks readable.
 if(map!=='night_neighborhood')for(let u=low+.4;u<high-.4;u+=.55){
  if(map==='morning_garden'&&u>9.35&&u<16.6)continue;
  const center=routeCenter(u),lim=routeLimits(u);
  for(const side of [-1,1]){
   const v=center+side*(1.66+Math.sin(u*2.1)*.19);
   if(v<lim.min+.22||v>lim.max-.22)continue;
   const p=toScreen({u,v}),seed=hashCell(Math.round(u*10),side,77);
   const c=map==='dusk_search'?0x71877d:map==='afternoon_meeting'?0xa4a16d:0x90b27c;
   g.fillStyle(c,.38).fillEllipse(p.x,p.y,10+seed*7,4);
   if(seed>.45)g.fillStyle(map==='dusk_search'?0xb6a0a9:0xe7a9b9,.65).fillRect(p.x-2,p.y-2,3,2).fillRect(p.x+4,p.y,2,1);
  }
 }
 // Shadows are painted on the ground, before the furniture/actors.
 // They are decals, not collision volumes or interactive obstacles.
 for(const item of RESCUE_SCENERY[map]){
  const p=toScreen(item.point);
  if(item.kind==='tree'){
   const tint=map==='dusk_search'?0x465661:0x6f7568;
   for(let j=0;j<3;j++){
    const offset=14+j*12;
    g.fillStyle(tint,.10-j*.018).fillEllipse(p.x+offset,p.y+5+j*3,76-j*8,19-j*3);
   }
  }
 }
 // Paint the actual secondary paths as continuous ground ribbons, using
 // the same coordinates as collision and the expanded terrain bounds.
 const trailPalette=connectedPalette;
 for(const trail of SIDE_TRAILS.filter(t=>t.map===map)){
  const center=(u:number)=>sideTrailPoint(trail,u).v;
  const width=(u:number)=>.48+.43*Math.sqrt(trailWeight(trail,u));
  paintPathRibbon(g,pathRibbon(trail.start,trail.end,center,u=>width(u)+.08),trailPalette[map][0],.80);
  paintPathRibbon(g,pathRibbon(trail.start,trail.end,center,width),trailPalette[map][1],.68);
  const p=sideTrailLandmark(trail),xy=toScreen(p);
  g.fillStyle(trailPalette[map][1],.6).fillEllipse(xy.x,xy.y,92,42);
 }
 // Micro-compositions around existing landmarks. Everything is a ground
 // decal inside the existing ground layer, never a new navigational barrier.
 for(const landmark of rescueLandmarks(map)){
  const xy=toScreen(landmark.point),seed=hashCell(Math.round(landmark.point.u*10),4,90);
  for(let k=0;k<12;k++){
   const a=k*2.4+seed,r=24+(k%4)*7,x=xy.x+Math.cos(a)*r,y=xy.y+Math.sin(a)*r*.42;
   const dark=map==='dusk_search'?0x687b72:0x8d9e70;
   g.fillStyle(dark,.38).fillEllipse(x,y,8+(k%3)*3,4);
   g.fillStyle(map==='dusk_search'?0xb39b9c:0xe9b1bd,.65).fillRect(x-1,y-3,3,2);
  }
 }
 // Irregular shoulders: no single rectangular floor exposed to the player.
 for(let u=low+1;u<high;u+=2){
  const lim=routeLimits(u);
  for(const v of [lim.min-1,lim.max+1]){
   const p=toScreen({u,v});
   g.fillStyle(map==='night_neighborhood'?0x7a7e8b:0x8fac8f,.38).fillEllipse(p.x,p.y,45,11);
  }
 }
 const water=scene.add.graphics().setDepth(.5);
 const atmosphere=scene.add.graphics().setDepth(.7);
 const motes=scene.add.graphics().setDepth(1700);
 const portalGlow=scene.add.graphics().setDepth(1500);
 const reducedMotion=typeof window!=='undefined'&&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // Capped deterministic emitter per map: no Phaser particles, no timers and
 // only three reusable Graphics buffers. Preserves mobile/iPhone performance.
 const particleCount=map==='morning_garden'?30:map==='afternoon_meeting'?40:
  map==='dusk_search'?31:25;
 const particles=Array.from({length:particleCount},(_,i)=>{
  const u=cfg.minU+.8+hashCell(i,7,2)*(cfg.maxU-cfg.minU-1.6);
  const limit=routeLimits(u);
  return {u,v:limit.min-1.4+hashCell(i,9,4)*(limit.max-limit.min+2.8),
   phase:hashCell(i,12,1),speed:.17+hashCell(i,8,3)*.19,
   wobble:hashCell(i,5,6)*Math.PI*2};
 });
 if(map==='morning_garden'){paintGardenBanks(g);drawBridge(scene);}
 // Original Corazones flower/tree/mushroom functions are reused for each map.
 for(let u=low+2;u<high-1;u+=3){
  const lim=routeLimits(u),v=u%2?lim.min-.45:lim.max+.4;
  if(map==='morning_garden'){
   ornaments.flower(u,v);
   if(u%6===2)ornaments.shrub(u+.6,v+.4);
   if(!(u>=9&&u<=16)){reactiveTrees.push(cherryTree(scene,u,lim.min-1.65,false,u%2===0,true));reactiveTrees.push(cherryTree(scene,u+.8,lim.max+2.0,false,u%2!==0,true));}
  }else if(map==='afternoon_meeting'){
   ornaments.flower(u,v);
   if(u%5===0)ornaments.mushroom(u+.2,lim.max+.45);
   if(u%6===1)reactiveTrees.push(cherryTree(scene,u,lim.min-1.1));
  }else if(map==='dusk_search'){
   ornaments.shrub(u,v);
   if(dawn&&u%4===0)reactiveTrees.push(cherryTree(scene,u,lim.max+1.0,false,true));
   if(u%5===0)ornaments.mushroom(u+1,lim.min-.3);
  }else{
   if(u%4===0)ornaments.shrub(u,lim.min-.5);
  }
 }
 if(map==='morning_garden'){
  // Welcoming flowered path and riparian details; solid props are drawn below.
  for(const [u,v] of [[9.6,2.2],[10.6,8.4],[12.3,1.6],[14.2,9.4],[15.5,1.6]])
   reeds(scene,u,v);
  picketFence(scene,4.2,9.2,5);picketFence(scene,6.8,9.6,4);
  // River lookout furniture is now attached to the new trail.
 }else if(map==='afternoon_meeting'){
  // Decorative buildings and terrace are placed outside the playable bounds.
  const buildings=villageBuildingSites();
  buildings.forEach((site,index)=>{const p=villageFacade(scene,site,index);g.fillStyle(0x58465e,.22).fillEllipse(p.x+50,p.y+12,155,42);});
  for(const u of [25,30.8,36.8,41.8]){const lim=routeLimits(u);lamp(scene,u,lim.min-.65);lamp(scene,u+.45,lim.max+.85);}
  const plaza=scene.add.graphics().setDepth(.8),p=toScreen({u:29.3,v:4.6});
  plaza.lineStyle(2,0xe9c5ac,.65).strokeEllipse(p.x,p.y,215,102);
  for(let k=0;k<20;k++){
   const a=k*Math.PI/10,x=p.x+Math.cos(a)*101,y=p.y+Math.sin(a)*46;
   plaza.fillStyle(k%2?0xe6b9a3:0xf7ddbd,.68).fillEllipse(x,y,12,5);
   plaza.fillStyle(0xf8dfd7,.85).fillRect(x-1,y-3,3,2);
  }
  picketFence(scene,25.1,8.9,5);picketFence(scene,41.3,8.9,5);
 }else if(map==='dusk_search'){
  const creek=scene.add.graphics().setDepth(.4);
  if(!dawn)for(const site of forestDecorationSites()){
   if(site.kind==='tree')reactiveTrees.push(forestTree(scene,site.u,site.v));
   else lamp(scene,site.u,site.v);
  }
  for(let u=49;u<60;u++){
   const p=toScreen({u,v:routeLimits(u).max+.4});
   creek.fillStyle(dawn?((u%2)?0x659ca5:0x7eacaf):((u%2)?0x2c536d:0x35677c),.85).fillEllipse(p.x,p.y,85,17);
  }
  // Solid trees and rocks are drawn from RESCUE_SCENERY.
  for(const [u,v] of [[49,9.9],[53,10],[57,9.9],[60,9.5]])
   reeds(scene,u,v);
  // Keep creek banks open, with irregular wet stones on the existing buffer.
  for(let u=49;u<60;u+=.7){const p=toScreen({u,v:routeLimits(u).max+.68});creek.fillStyle(0x516b69,.55).fillEllipse(p.x,p.y+3,17,5);creek.fillStyle(0xa8b6ac,.35).fillEllipse(p.x-2,p.y+1,9,3);}
 }else{
  for(const point of NIGHT_LAMPS)lamp(scene,point.u,point.v);
  // Neighboring homes are outside the main house's street-facing path.
  for(const neighbor of NIGHT_NEIGHBORS)house(scene,neighbor.u,neighbor.v,false,neighbor.style);
  // Main house façade mirrors the actual double-storey 3D floorplan.
  if(dawn)frontalRescueHouse(scene,true);
  else house(scene,NIGHT_HOUSE.center.u,NIGHT_HOUSE.center.v,true);
  // Same marked vehicle as in the filmed capture. Its wheels rest by
  // the curb, outside the 3D-faithful front entrance and navigable path.
  if(!dawn){
  const vanPlace=toScreen(VAN_NIGHT_POSITION);
  scene.add.ellipse(vanPlace.x,vanPlace.y+3,154,25,0x202332,.28)
   .setDepth(vanPlace.y-2);
  parkedVan=scene.add.image(vanPlace.x,vanPlace.y,vanTexture(false))
   .setOrigin(.5,.88).setScale(.88).setDepth(vanPlace.y+4);
  scene.add.text(vanPlace.x,vanPlace.y-88,'☾  '+VAN_PLATE,{
   fontFamily:'monospace',fontSize:'12px',fontStyle:'bold',
   color:'#ffe2c2',stroke:'#392a4b',strokeThickness:4
  }).setOrigin(.5).setDepth(vanPlace.y+17);
  }
  const sidewalk=scene.add.graphics().setDepth(.65);
  // The road is a continuous surface in front of both openings. Use the
  // same normal and dimensions for collision-space classification and art.
  const streetBand=(half:number,color:number)=>{
   for(let i=1;i<NIGHT_STREET.length;i++){
    const a=NIGHT_STREET[i-1],b=NIGHT_STREET[i],du=b.u-a.u,dv=b.v-a.v,len=Math.hypot(du,dv);
    const nu=-dv/len*half,nv=du/len*half;
    poly(sidewalk,color,[[a.u+nu,a.v+nv],[b.u+nu,b.v+nv],[b.u-nu,b.v-nv],[a.u-nu,a.v-nv]].map(([u,v])=>{const p=toScreen({u,v});return [p.x,p.y] as [number,number];}));
   }
   for(const point of NIGHT_STREET){const p=toScreen(point);sidewalk.fillStyle(color).fillEllipse(p.x,p.y,Math.SQRT2*ISO.tileW*half,Math.SQRT2*ISO.tileH*half);}
  };
  streetBand(NIGHT_PAVEMENT_HALF,dawn?0xc5b8a5:0xb7aaa7);
  streetBand(NIGHT_ROAD_HALF+.07,0x8d8890);
  streetBand(NIGHT_ROAD_HALF,dawn?0x777c84:0x545d6f);
  for(let i=1;i<NIGHT_STREET.length;i++){
   const a=NIGHT_STREET[i-1],b=NIGHT_STREET[i],len=Math.hypot(b.u-a.u,b.v-a.v);
   const steps=Math.max(1,Math.floor(len/.95));
   for(let j=0;j<steps;j++){
    const t=(j+.15)/steps,end=(j+.58)/steps;
    const p=toScreen({u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t});
    const q=toScreen({u:a.u+(b.u-a.u)*end,v:a.v+(b.v-a.v)*end});
    sidewalk.lineStyle(2,0xe7d7b4,.74).lineBetween(p.x,p.y,q.x,q.y);
   }
  }
  // Straight front path from the sidewalk to the door; the last segment
  // continues along the porch to the only unboarded window.
  const paving=[NIGHT_HOUSE.sidewalk,NIGHT_HOUSE.gate,NIGHT_HOUSE.yard,
   NIGHT_HOUSE.porch,NIGHT_HOUSE.door,NIGHT_HOUSE.window];
  for(let i=0;i<paving.length-1;i++){
   const a=toScreen(paving[i]),b=toScreen(paving[i+1]);
   sidewalk.lineStyle(i===paving.length-2?6:13,0xf9dfbe,.48);
   sidewalk.lineBetween(a.x,a.y,b.x,b.y);
   sidewalk.lineStyle(2,0xe1bca3,.62);
   sidewalk.lineBetween(a.x,a.y,b.x,b.y);
  }
  // Keep fences and plants outside the street and the straight front walk.
  for(const [u,v] of [[68.0,9.8],[71.0,11.4]])if(nightStreetSurface({u,v})==='grass')picketFence(scene,u,v,5);
  for(const [u,v] of [[71.1,11.5],[74.1,13.1],[80.6,11.95]])
   if(nightStreetSurface({u,v})==='grass')gardenFeature(scene,u,v,'planter');
  gardenFeature(scene,66.8,8.4,'rock');
  gardenFeature(scene,73.3,2.1,'lantern');
  gardenFeature(scene,80.3,3.0,'lantern');
  // The first clear sign points toward the porch rather than to an invisible
  // interaction hidden behind the building's graphic.
  if(!dawn){
  const targets=scene.add.graphics().setDepth(toScreen(NIGHT_HOUSE.door).y+18);
  for(const [where,color] of [[NIGHT_HOUSE.door,0xffd69e],
    [NIGHT_HOUSE.window,0xf8a6d6]] as const){
   const p=toScreen(where);
   targets.fillStyle(color,.23).fillEllipse(p.x,p.y,76,26);
   targets.lineStyle(3,color,.85).strokeEllipse(p.x,p.y,58,20);
  }
  scene.add.text(toScreen(NIGHT_HOUSE.door).x,toScreen(NIGHT_HOUSE.door).y-30,
   'PUERTA',{fontFamily:'monospace',fontSize:'10px',fontStyle:'bold',
    color:'#fff5d9',stroke:'#4b3853',strokeThickness:3})
   .setOrigin(.5).setDepth(toScreen(NIGHT_HOUSE.door).y+18);
  scene.add.text(toScreen(NIGHT_HOUSE.window).x,toScreen(NIGHT_HOUSE.window).y-30,
   'VENTANA',{fontFamily:'monospace',fontSize:'10px',fontStyle:'bold',
    color:'#ffe7fa',stroke:'#4b3853',strokeThickness:3})
   .setOrigin(.5).setDepth(toScreen(NIGHT_HOUSE.window).y+18);
  }
 }
 // Solid existing scenery and collision use the same coordinates.
 for(const item of RESCUE_SCENERY[map]){
  const {u,v}=item.point;
  if(item.kind==='tree')reactiveTrees.push(map==='dusk_search'&&!dawn?forestTree(scene,u,v):cherryTree(scene,u,v,false,map==='morning_garden'&&Math.round(u)%2===0||dawn&&map==='dusk_search',map==='morning_garden'));
  else if(item.kind==='bench')bench(scene,u,v);
  else gardenFeature(scene,u,v,item.kind);
 }
 // Landmarks are drawn from the same world-space records used by collision.
 for(const landmark of rescueLandmarks(map)){
  const {u,v}=landmark.point;
  gardenFeature(scene,u,v,landmark.landmark);
  const side=Math.sign(landmark.offset);
  // Quiet edge flowers flank the path, not its walkable lane.
  ornaments.flower(u-.65,v+side*.5);
  ornaments.flower(u+.65,v+side*.5);
 }
 // Shared trail vocabulary at both ends of every chapter. The road keeps
 // going beyond the playable edge rather than ending against a flat void.
 // Decorative geometry only; existing portal coordinates and collision stay.
 const seam=scene.add.graphics().setDepth(.35);
 const links=[...(map==='morning_garden'?[]:[{u:cfg.minU+.35,v:cfg.spawn.v,dir:-1}]),
  ...(cfg.exit?[{u:cfg.exit.u,v:cfg.exit.v,dir:1}]:[])];
 for(const link of links){
  for(let i=0;i<8;i++){
   const u=link.u+link.dir*i*.56,v=link.v,point=toScreen({u,v});
   const fade=1-i/9;
   const color=map==='morning_garden'?0xf4e4c5:map==='afternoon_meeting'?0xe5caaa:
    map==='dusk_search'?(dawn?0xc6b99a:0x91839a):0x989ba6;
   // Extend the ribbon itself rather than painting conspicuous overlapping
   // bright discs over the walking lane. Alpha falls off toward the horizon.
   const end=u+link.dir*.56;
   paintPathRibbon(seam,pathRibbon(Math.min(u,end),Math.max(u,end),()=>v,()=>1.20),color,.18*fade);
   for(const side of [-1,1]){
    const edge=toScreen({u,v:v+side*1.25});
    seam.fillStyle(map==='night_neighborhood'?0x9b9a9d:0xc4b6a1,.65*fade)
     .fillEllipse(edge.x,edge.y,11,6);
   }
  }
  // Repeated paired posts and pink ribbons form recognizable landmarks.
  for(const side of [-1,1]){
   const point=toScreen({u:link.u-link.dir*.75,v:link.v+side*2.35});
   const post=scene.add.graphics().setDepth(point.y);
   post.fillStyle(0x5c5362,.19).fillEllipse(point.x,point.y,24,8);
   post.fillStyle(0x987b78).fillRect(point.x-3,point.y-33,6,33);
   post.fillStyle(0xf0d9bf).fillRect(point.x-5,point.y-36,10,5);
   post.fillStyle(0xce819f).fillRect(point.x-6,point.y-25,12,5);
   post.fillStyle(0xe8a9b7).fillTriangle(point.x+3,point.y-22,point.x+14,point.y-17,point.x+5,point.y-12);
  }
 }
 // A spatially legible exit: pearly luminous boundary leading to another map.
 if(cfg.exit&&!dawn){
  const p=toScreen(cfg.exit);
  const marker=scene.add.graphics().setDepth(p.y-2);marker.lineStyle(2,0xfff0d2,.65).strokeEllipse(p.x,p.y,44,17);
 }
 // Living flowers, small animals and lighting share the existing Phaser scene.
 // Bounded decorative layers; no collision or new interactive actors.
 const addEnvironment=(atlas:string,name:string,count:number,fps:number,point:IsoPoint,scale:number,depth:number,alpha:number,originY:number,drift=0)=>{
  const key='world2d:'+atlas;
  if(!scene.textures?.exists(key)||!Array.from({length:count},(_,i)=>name+'-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(key).has(frame)))return;
  const p=toScreen(point),image=scene.add.image(p.x,p.y,key,name+'-00').setOrigin(.5,originY).setScale(scale).setDepth(depth).setAlpha(alpha);
  environmentalSprites.push({image,point,name,count,fps,phase:hashCell(Math.round(point.u*10),Math.round(point.v*10),731)*count,drift});
 };
 if(map==='morning_garden'){
  for(const [u,v] of [[11.2,1.5],[13.7,9.8],[12.6,8.3]])addEnvironment('water-life','lotus-float',8,5,{u,v},.55,.63,.95,.85,2);
  for(const [u,v] of [[12.4,1.1],[13.2,10.8],[11.7,8.7]])addEnvironment('water-life','koi-swim',8,9,{u,v},.44,.58,.69,.75,12);
 }
 if(map==='dusk_search'&&!dawn)for(let i=0;i<4;i++){const u=48+i*4;addEnvironment('atmosphere','forest-mist',12,5,{u,v:routeLimits(u).max+.8},.95,.76,.17,.5,12);}
 if((map==='dusk_search'&&!dawn)||map==='night_neighborhood')for(let i=0;i<5;i++){const u=low+1.5+(high-low-3)*i/4;addEnvironment('atmosphere','firefly',8,6,{u,v:routeCenter(u)+(i%2?2.8:-2.8)},.22,1701,.68,.5,8);}
 // Replace selected existing motes, rather than adding a second emitter.
 const weatherKey='world2d:weather-particles',weatherFamily=map==='dusk_search'?'leaf':'petal';
 const weatherReady=map!=='night_neighborhood'&&!!scene.textures?.exists(weatherKey)&&Array.from({length:8},(_,i)=>weatherFamily+'-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get(weatherKey).has(frame));
 const petalSprites=particles.map((_,i)=>weatherReady&&i%2===0?scene.add.image(0,0,weatherKey,weatherFamily+'-00').setScale(.55).setDepth(1700).setVisible(false):undefined);
 const fallsReady=map==='morning_garden'&&!!scene.textures?.exists('world2d:water-life')&&Array.from({length:12},(_,i)=>'waterfall-'+String(i).padStart(2,'0')).every(frame=>scene.textures.get('world2d:water-life').has(frame));
 if(fallsReady)for(const fall of GARDEN_FALLS)addEnvironment('water-life','waterfall',12,12,fall,fall.height/72,.54,1,.94);
 const ecology=createLivingEcology(scene,map,cfg.minU,cfg.maxU,
  routeCenter,reducedMotion);
 const created=scene.children.list.filter(x=>!before.has(x));
 const lampGlows=created.filter((obj):obj is Phaser.GameObjects.Image=>obj instanceof Phaser.GameObjects.Image&&obj.texture.key==='world2d:neighborhood-light');
 let lastVisualPaint=-Infinity,lastStaticNight=NaN;
 let lastPlayerX=toScreen(cfg.spawn).x,lastPlayerY=toScreen(cfg.spawn).y;
 let movement=0,windDirection=1,lastAtlasWater=-1;
 let lastStaticCell=NaN,particlesDrawn=0,waterFrameWrites=0,visualUpdates=0;
 const petalBases=particles.map(p=>toScreen(p));
 const lantern=rescueLandmarks(map).find(o=>o.id==='lantern-clearing');
 const lanternScreen=lantern?toScreen(lantern.point):undefined;
 const riverLines:{u:number;v:number;p:{x:number;y:number}}[]=[];
 if(map==='morning_garden')for(let u=10;u<16;u++)for(let v=-2;v<=12;v++)if(v<3||v>6)riverLines.push({u,v,p:toScreen({u,v})});
 const riverReflections=map==='morning_garden'?Array.from({length:14},(_,i)=>toScreen({u:10.35+hashCell(i,17,4)*5.2,v:i%2?7.2+hashCell(i,9,5)*4.8:-1.7+hashCell(i,9,5)*3.4})):[];
 const riverShimmers=map==='morning_garden'?Array.from({length:11},(_,i)=>toScreen({u:10+hashCell(i,7,2)*6,v:i%2?1.2:9.2})):[];
 const afternoonPools=map==='afternoon_meeting'?Array.from({length:5},(_,i)=>{const u=26+i*3.7;return toScreen({u,v:routeCenter(u)+(i%2?1.8:-1.6)});}):[];
 const villageLampPools=map==='afternoon_meeting'?[25,30.8,36.8,41.8].flatMap(u=>[toScreen({u,v:routeLimits(u).min-.65}),toScreen({u:u+.45,v:routeLimits(u).max+.85})]):[];
 const forestLampPools=map==='dusk_search'&&!dawn?forestDecorationSites().filter(s=>s.kind==='lamp').map(toScreen):[];
 const forestCreek=map==='dusk_search'&&!dawn?Array.from({length:15},(_,i)=>{const u=49+i*.70;return toScreen({u,v:routeLimits(u).max+.4});}):[];
 const forestMist=map==='dusk_search'?Array.from({length:8},(_,i)=>{const u=48+i*1.85,lim=routeLimits(u);return toScreen({u,v:i%2?lim.max+.4:lim.min-.4});}):[];
 const streetPools=map==='night_neighborhood'?NIGHT_LAMPS.map((point,i)=>({u:i,p:toScreen(point),street:toScreen(NIGHT_STREET[Math.min(i+1,NIGHT_STREET.length-1)])})):[];
 const doorLight=toScreen(NIGHT_HOUSE.door),gateLight=toScreen(NIGHT_HOUSE.gate);
 const exitLight=!dawn&&cfg.exit?toScreen(cfg.exit):undefined;
 const update=(elapsed:number,night:number,player:IsoPoint=cfg.spawn):AmbientCue|null=>{
  // About 30 FPS for purely decorative redraw; game input and camera stay 60 FPS.
  if(elapsed-lastVisualPaint<30)return null;
  const visualDt=Number.isFinite(lastVisualPaint)?clamp(elapsed-lastVisualPaint,0,70):30;
  lastVisualPaint=elapsed;visualUpdates++;
  const visualT=reducedMotion?0:elapsed/1000;
  const waterFrame=reducedMotion?0:Math.floor(elapsed*8/1000)%16;
  // All water frames remain synchronized. When far away, skip the entire
  // animation update; on approach every tile catches up to the shared clock.
  if(atlasWater.length&&Math.abs(player.u-12.5)<14&&waterFrame!==lastAtlasWater){
   lastAtlasWater=waterFrame;const frame='water-iso-'+String(waterFrame).padStart(2,'0');
   for(const tile of atlasWater){if(tile.frame.name!==frame){tile.setFrame(frame);waterFrameWrites++;}}
  }
  for(const item of environmentalSprites){
   const visible=Math.abs(item.point.u-player.u)<9;item.image.setVisible(visible);if(!visible)continue;
   const index=reducedMotion?0:Math.floor(elapsed*item.fps/1000+item.phase)%item.count;
   const frame=item.name+'-'+String(index).padStart(2,'0');if(item.image.frame.name!==frame)item.image.setFrame(frame);
   const p=toScreen(item.point),wave=reducedMotion?0:Math.sin(visualT*.65+item.phase);
   item.image.setPosition(p.x+wave*item.drift,p.y+(item.name==='firefly'?-20:0)+wave*item.drift*.18);
  }
  const playerScreen=toScreen(player),dx=playerScreen.x-lastPlayerX,dy=playerScreen.y-lastPlayerY;
  for(const [i,halo] of lampGlows.entries()){
   const visible=Math.abs(halo.x-playerScreen.x)<740&&Math.abs(halo.y-playerScreen.y)<490;
   halo.setVisible(visible);if(!visible)continue;
   const frame='lamp-glow-'+String(reducedMotion?0:(Math.floor(visualT*6)+i*3)%12).padStart(2,'0');
   if(halo.frame.name!==frame)halo.setFrame(frame);
   halo.setAlpha(map==='afternoon_meeting'?.16:.22+night*.13);
  }
  const targetMovement=clamp(Math.hypot(dx,dy)/Math.max(1,visualDt)*7,0,1);
  movement+=(targetMovement-movement)*(1-Math.exp(-visualDt/160));
  if(Math.abs(dx)>.2)windDirection=dx>0?1:-1;
  lastPlayerX=playerScreen.x;lastPlayerY=playerScreen.y;
  for(const tree of reactiveTrees){
   const near=Math.abs(tree.point.u-player.u)<7;
   const hidden=near&&canopyOccludes(tree.screen,playerScreen);
   const target=hidden?.28:1,next=canopyAlpha(tree.alpha,hidden,visualDt,reducedMotion);
   const alpha=Math.abs(next-target)<.002?target:next;
   if(tree.alpha!==alpha){tree.alpha=alpha;tree.crown.setAlpha(alpha);}
   if(tree.atlasFamily&&tree.crown instanceof Phaser.GameObjects.Image){
    const index=reducedMotion?0:Math.floor(visualT*5+tree.phase)%8;
    const frame=tree.atlasFamily+'-'+String(index).padStart(2,'0');
    if(near&&tree.crown.frame.name!==frame)tree.crown.setFrame(frame);
    continue; // baked crown motion; no rotation of the trunk/roots.
   }
   // Sub-pixel sway is purely visual; trunk, ground shadow and collider are fixed.
   const angle=!near||reducedMotion?0:Math.sin(visualT*.85+tree.phase)*.75;
   if(Math.abs(tree.crown.angle-angle)>.015||angle===0&&tree.crown.angle!==0)tree.crown.setAngle(angle);
  }
  // With reduced motion, redraw static culling only when entering another
  // coarse cell or when lighting changes, not on every visual tick.
  const staticCell=Math.floor(player.u);
  if(!reducedMotion||lastStaticNight!==night||lastStaticCell!==staticCell){
  lastStaticNight=night;lastStaticCell=staticCell;particlesDrawn=0;
  water.clear();atmosphere.clear();motes.clear();portalGlow.clear();
  if(map==='morning_garden'){
   for(const {u,v,p} of riverLines){
    const x=p.x+Math.sin(visualT*1.5+u*.66+v*.9)*8;
    water.lineStyle(1,0xecfff7,.31+Math.sin(visualT*1.7+v)*.13).lineBetween(x-9,p.y+3,x+7,p.y+3);
    if((u+v)%4===0)water.fillStyle(0xfcffff,.3).fillRect(x+3,p.y-3,3,2);
    if((u+v)%5===0){
     water.lineStyle(1,0xe5ffff,.16).strokeEllipse(x-3,p.y+5,20+(Math.sin(visualT+u)+1)*8,6);
    }
   }
   if(!fallsReady)paintGardenFalls(water,visualT,reducedMotion);
   // Reflected sky strokes follow the existing current, not the bridge.
   // A small set of deterministic clusters is painted on the water buffer.
   for(let i=0;i<riverReflections.length;i++){
    const p=riverReflections[i],drift=Math.sin(visualT*.78+i)*9;
    const a=.12+.09*Math.pow(Math.sin(visualT*.96+i),2);
    water.lineStyle(2,0xd2f4e1,a).lineBetween(p.x-14+drift,p.y,p.x+10+drift,p.y);
    water.lineStyle(1,0xffefcc,a*.85).lineBetween(p.x-7+drift,p.y+4,p.x+5+drift,p.y+4);
   }
   // Shimmering shallow reflections sit on the WATER, not over Kitty.
   for(let i=0;i<riverShimmers.length;i++){
    const p=riverShimmers[i];
    const x=p.x+Math.sin(visualT*.9+i)*17;
    atmosphere.fillStyle(0xf3f7cf,.10+Math.pow(Math.sin(visualT*1.4+i),2)*.13);
    atmosphere.fillEllipse(x,p.y,20,5);
   }
  }
  if(map==='afternoon_meeting'){
   // Warm pools break up the plaza; they cool and fade after the abduction.
   const tension=clamp((night-.22)/.16,0,1);
   for(const p of afternoonPools){
    lightPool(atmosphere,p.x+10,p.y+2,120,32,tension>.4?0xc0b6d2:0xffe6b2,.20*(1-tension*.65));
   }
   for(const p of villageLampPools)lightPool(atmosphere,p.x,p.y,108,32,0xffd39a,.24+tension*.15);
  }
  if(map==='dusk_search'){
   for(let i=0;i<forestCreek.length;i++){const p=forestCreek[i],x=p.x+Math.sin(visualT*1.8+i)*7;water.lineStyle(1,0x9fc7d9,.25+.12*Math.sin(visualT*1.9+i)).lineBetween(x-8,p.y,x+9,p.y);}
   for(let i=0;i<forestLampPools.length;i++){const p=forestLampPools[i];lightPool(atmosphere,p.x,p.y+3,130,40,0xffc27b,.33+.018*Math.sin(visualT*.8+i));}
   // Layered ground mist on the shoulders, NEVER covering actors or clues.
   for(let i=0;i<forestMist.length;i++){
    const p=forestMist[i];
    const x=p.x+Math.sin(visualT*.22+i)*17;
    lightPool(atmosphere,x,p.y-9,145,22,0xcac6dd,.10+.045*Math.pow(Math.sin(visualT*.38+i),2));
   }
   if(lanternScreen){
    const p=lanternScreen;
    lightPool(atmosphere,p.x,p.y,105,34,0xf0c590,.32);
   }
  }
  if(map==='night_neighborhood'){
   // Ground pools follow the street lamps' actual foot locations.
   // Their soft centers remain readable underneath Kitty and her controls.
   for(const {u,p,street} of streetPools){
    const strength=.40+.018*Math.sin(visualT*.7+u);
    lightPool(atmosphere,p.x,p.y+4,150,45,0xffd5a0,strength);
    lightPool(atmosphere,street.x,street.y,110,27,0xf0c797,strength*.62);
   }
   lightPool(atmosphere,doorLight.x,doorLight.y+3,128,37,0xffce9c,.28);
   lightPool(atmosphere,gateLight.x,gateLight.y,85,26,0xe5d2bd,.14);
  }
  // Same particle budget on every phone: morning butterflies/petals,
  // afternoon blossom drift, dusk leaves, night fireflies.
  for(let i=0;i<particles.length;i++){
   const particle=particles[i],base=petalBases[i],sprite=petalSprites[i];
   const visible=Math.abs(particle.u-(reducedMotion?staticCell+.5:player.u))<8.5;
   if(sprite&&sprite.visible!==visible)sprite.setVisible(visible);
   if(!visible)continue;
   particlesDrawn++;
   const life=(particle.phase+visualT*particle.speed)%1;
   const swing=Math.sin(visualT*1.45+particle.wobble)*13;
   const px=base.x+swing+(life-.5)*12,py=base.y-30+life*49+Math.sin(visualT*.5+particle.wobble)*5;
   // Reuse existing motes: only nearby ones drift aside in Kitty's wake.
   const distance=Math.hypot(px-playerScreen.x,py-(playerScreen.y-13));
   const wake=reducedMotion?0:movement*Math.pow(clamp(1-distance/67,0,1),2);
   const x=px+wake*windDirection*15,y=py-wake*10;
   const alpha=.22+.53*Math.sin(life*Math.PI);
   if(sprite){
    const frame=weatherFamily+'-'+String(reducedMotion?0:Math.floor(visualT*7+i)%8).padStart(2,'0');
    if(sprite.frame.name!==frame)sprite.setFrame(frame);
    sprite.setPosition(x,y).setAlpha(alpha*.86);
    continue;
   }
   if(map==='night_neighborhood'){
    const pulse=Math.pow(Math.sin(visualT*2+i*1.4),2);
    motes.fillStyle(i%3?0xffe0ac:0xf3c1da,(alpha+.15*pulse)*(.55+night*.36));
    motes.fillCircle(x,y,1.3+(i%5===0?1.5:0));
   }else if(map==='dusk_search'){
    if(!dawn&&i%3!==0){const pulse=.25+.75*Math.pow(Math.sin(visualT*1.6+i),2);motes.fillStyle(0xffd78f,alpha*pulse*.12).fillCircle(x,y,5);motes.fillStyle(0xffedb0,alpha*pulse).fillRect(x-1,y-1,2,2);}
    else{motes.fillStyle(0xaebad0,alpha*.55);motes.fillEllipse(x,y,3.5,2);}
   }else{
    const petal=map==='morning_garden'?0xf6bdce:0xe8a1bb;
    motes.fillStyle(i%4===0?0xffe7cc:petal,alpha);
    motes.fillEllipse(x,y,4+(i%3),2.4+(i%2));
    if(map==='morning_garden'&&i%11===0){
     motes.fillStyle(0xf6e8b2,alpha*.9).fillCircle(x+2,y-1,2);
    }
   }
  }
  if(exitLight){
   const p=exitLight,pulse=.36+Math.sin(visualT*2.1)*.10;
   portalGlow.fillStyle(0xfff6d8,.10+pulse*.15).fillEllipse(p.x,p.y-3,105,40);
   portalGlow.lineStyle(2,0xfff2c8,.33+pulse*.34).strokeEllipse(p.x,p.y-3,88,30);
   portalGlow.fillStyle(0xffeed7,.65).fillCircle(p.x,p.y-26+Math.sin(visualT*1.8)*5,3.2);
  }
  }
  return ecology.update(elapsed,player,night);
 };
 update(0,dawn?.06:darknessAt(cfg.spawn.u,'intro',map),cfg.spawn);
 return {map,area:rescueArea,water,tiles,parkedVan,update,ecology,
  artStats:()=>({particlesTotal:particles.length,particlesDrawn,waterTiles:atlasWater.length,meadowTiles:meadowTiles.length,waterFrameWrites,visualUpdates}),
  destroy:()=>{for(const obj of created)if(obj.active)obj.destroy();g.clear();}};
}
