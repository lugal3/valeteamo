import type Phaser from 'phaser';

// 57 hand-reviewed candidate frames, 64x64 each, packed row-major in 8 columns.
export const EMY_ATLAS_KEY='rescue-emy-2d-source';
export const EMY_ATLAS_ANIMATIONS={
 idle:{start:0,count:6,fps:5,loop:true},
 walk:{start:6,count:8,fps:9,loop:true},
 run:{start:14,count:6,fps:12,loop:true},
 sit:{start:20,count:3,fps:5,loop:true},
 groom:{start:23,count:6,fps:7,loop:true},
 love:{start:29,count:6,fps:7,loop:true},
 eat:{start:35,count:6,fps:9,loop:true},
 'love-walk':{start:41,count:8,fps:9,loop:true},
 alert:{start:49,count:4,fps:8,loop:false},
 fear:{start:53,count:4,fps:8,loop:false},
} as const;
export type Emy2DPose=keyof typeof EMY_ATLAS_ANIMATIONS;
const installed=new WeakSet<Phaser.Textures.TextureManager>();
const fallback={idle:'idle',walk:'walk',run:'walk',sit:'idle',groom:'idle',love:'love',eat:'eat','love-walk':'love-walk',alert:'idle',fear:'idle'} as const;
const key=(pose:Emy2DPose,frame:number)=>'rescue-emy-v2-'+pose+'-'+frame;
export function emyAtlasFrame(pose:Emy2DPose,elapsed:number,reduced=false){
 const anim=EMY_ATLAS_ANIMATIONS[pose];
 const tick=reduced||!Number.isFinite(elapsed)?0:Math.floor(Math.max(0,elapsed)*anim.fps/1000);
 return anim.loop?tick%anim.count:Math.min(tick,anim.count-1);
}
// Register once per texture manager; no canvases or new textures in update().
// Separate keys deliberately preserve the existing photo save/restore contract.
export function installEmyAtlas(scene:Phaser.Scene){
 const manager=scene.textures;
 if(installed.has(manager))return true;
 if(!manager.exists(EMY_ATLAS_KEY))return false;
 const source=manager.get(EMY_ATLAS_KEY).getSourceImage() as HTMLImageElement;
 if(!source||source.width!==512||source.height!==512)return false;
 const created:string[]=[];
 try{
  for(const pose of Object.keys(EMY_ATLAS_ANIMATIONS) as Emy2DPose[]){
   const anim=EMY_ATLAS_ANIMATIONS[pose];
   for(let i=0;i<anim.count;i++){
    const name=key(pose,i),index=anim.start+i;
    if(manager.exists(name))continue;
    const tex=manager.createCanvas(name,64,64);
    if(!tex)throw Error('Emy texture allocation failed');
    created.push(name);
    const ctx=tex.getContext();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(source,(index%8)*64,Math.floor(index/8)*64,64,64,0,0,64,64);
    tex.refresh();
   }
  }
  installed.add(manager);return true;
 }catch{
  for(const name of created)manager.remove(name);
  return false;
 }
}
export function emyTextureAt(scene:Phaser.Scene,pose:Emy2DPose,elapsed:number,legacyFrame=0,reduced=false){
 if(installed.has(scene.textures))return key(pose,emyAtlasFrame(pose,elapsed,reduced));
 return 'rescue-grey-cat-'+fallback[pose]+'-'+(reduced?0:Math.max(0,Math.floor(Number.isFinite(legacyFrame)?legacyFrame:0))%4);
}
export function hasEmyAtlas(scene:Phaser.Scene){return installed.has(scene.textures);}

// Keep time relative to the pose transition, rather than the scene's age.
// Weak keys ensure a destroyed actor cannot retain a timer between maps.
const actorClocks=new WeakMap<object,{pose:Emy2DPose,since:number,last:number}>();
export function emyActorTexture(scene:Phaser.Scene,actor:object,pose:Emy2DPose,clock:number,legacyFrame=0,reduced=false){
 if(!hasEmyAtlas(scene))return emyTextureAt(scene,pose,clock,legacyFrame,reduced);
 const now=Number.isFinite(clock)?clock:0;
 let state=actorClocks.get(actor);
 if(!state||state.pose!==pose||now<state.last){
  state={pose,since:now,last:now};actorClocks.set(actor,state);
 }
 state.last=now;
 return emyTextureAt(scene,pose,now-state.since,legacyFrame,reduced);
}
// The authored atlas faces screen-left. Mirror only for rightward motion.
// Preserve the previous direction during tiny vertical/zero-x steps.
export function emyAtlasFlip(dx:number,previous:boolean){
 return Math.abs(dx)<.08?previous:dx>0;
}
export const EMY_ATLAS_FOOT_ORIGIN=57/64;
