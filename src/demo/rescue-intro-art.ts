import type Phaser from 'phaser';
import {installEmyAtlas} from './emy-2d-atlas';

export const CHURU_TEXTURE='rescue-churu';
export const greyCatTexture=(pose:'idle'|'eat'|'walk'|'love'|'love-walk',frame:number)=>`rescue-grey-cat-${pose}-${frame%4}`;
export const valeTexture=(walking:boolean,frame:number,facing:'down'|'right'|'up'='down')=>`rescue-vale-${walking?'walk':'idle'}-${frame%4}${facing==='down'?'':'-'+facing}`;
export const valeTalkTexture=(frame:number,facing:'down'|'right'|'up'='down')=>`rescue-vale-talk-${frame%3}${facing==='down'?'':'-'+facing}`;

export function installRescueIntroArt(scene:Phaser.Scene){
 type Block=(x:number,y:number,w:number,h:number,color:string)=>void;
 const sprite=(key:string,width:number,height:number,paint:(b:Block)=>void)=>{
  if(scene.textures.exists(key))return;
  const texture=scene.textures.createCanvas(key,width,height);
  if(!texture)return;
  const ctx=texture.getContext();
  paint((x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);});
  texture.refresh();
 };

 sprite(CHURU_TEXTURE,28,38,b=>{
  const outline='#743552',wrapper='#d75d8a';
  b(6,3,16,31,outline);b(7,5,14,26,wrapper);b(8,6,2,20,'#fbaac1');
  b(7,5,14,3,'#ffdbe0');b(7,28,14,4,'#f6a7bd');
  b(8,11,12,12,'#fff0cb');b(10,15,8,5,'#f69786');b(13,13,2,3,'#f69786');
  b(11,16,2,2,'#78465d');b(16,16,2,2,'#78465d');b(11,25,8,2,'#ffdbe0');
 });

 // Emy: long silver fur, pale chest ruff, green eyes and a large plume tail.
 if(!installEmyAtlas(scene))for(const pose of ['idle','eat','walk','love','love-walk'] as const)for(let frame=0;frame<4;frame++){
  sprite(greyCatTexture(pose,frame),64,48,b=>{
   const ink='#44464c',fur='#85878a',shade='#62666d',bright='#b8bab7',ruff='#d2d0c5';
   const love=pose.startsWith('love'),walk=pose.includes('walk'),step=walk?[0,2,0,-2][frame]:0;
   const cluster=(x:number,y:number,rows:readonly (readonly [number,number])[],color:string)=>rows.forEach(([dx,w],i)=>b(x+dx,y+i,w,1,color));
   const blink=pose==='idle'&&frame===3,nod=pose==='eat'?frame%2:0;
   // Raised bushy tail behind the body, visibly thicker than a shorthair cat.
   b(45,18,12,20,ink);b(50,9+frame%2,9,20,ink);b(53,5+frame%2,6,15,ink);
   b(48,18,7,16,fur);b(53,10+frame%2,4,17,bright);b(52,7,4,8,fur);
   cluster(48,6+frame%2,[[5,3],[3,6],[2,8],[1,9],[1,9],[0,10]],shade);
   b(54,9+frame%2,3,4,bright);b(50,19,4,3,shade);b(48,27,5,3,bright);
   cluster(23,21,[[7,15],[4,21],[2,24],[1,26],[0,28],[0,28],[0,28],[0,28],[0,28],[0,28],[0,28],[0,28],[0,28],[0,28],[1,26],[1,26],[2,24],[4,21],[7,15]],ink);
   cluster(25,23,[[6,13],[3,19],[1,22],[0,24],[0,24],[0,24],[0,24],[0,24],[0,24],[0,24],[1,22],[2,20],[4,17],[6,13]],fur);
   b(31,25,13,3,bright);b(35,28,5,5,shade);b(43,26,4,5,shade);b(32,33,13,4,shade);b(27,30,4,4,bright);
   b(27+step,36,8,9,ink);b(42-step,35,8,10,ink);
   b(28+step,39,7,5,bright);b(43-step,38,6,6,fur);
   cluster(13,24+nod,[[4,14],[2,18],[1,20],[0,22],[0,22],[1,20],[0,22],[1,20],[1,20],[2,18],[3,16],[2,18],[4,14],[5,12],[6,10],[7,8],[8,6]],bright);
   cluster(17,25+nod,[[3,8],[1,12],[0,14],[0,14],[1,12],[0,14],[1,12],[2,10],[3,8],[2,10],[3,8],[4,6],[5,4]],ruff);
   b(19,41,5,4,bright);b(20,42,3,2,ruff);
   // Pointed tufted ears and fluffy cheeks around a dark tabby forehead.
   cluster(6,9+nod,[[6,19],[4,23],[3,25],[2,27],[2,27],[2,27],[1,29],[1,29],[0,31],[0,31],[0,31],[0,31],[0,31],[0,31],[0,31],[1,29],[2,27],[4,23],[6,19],[8,15],[10,11],[12,7]],ink);
   cluster(9,3+nod,[[1,2],[1,3],[0,5],[0,6],[0,7],[0,8],[0,8],[0,8]],ink);cluster(26,2+nod,[[4,2],[3,3],[2,4],[1,5],[0,6],[0,7],[0,8],[0,8],[0,8]],ink);
   b(11,6+nod,4,9,'#b08b88');b(28,5+nod,3,9,'#b08b88');
   cluster(9,11+nod,[[5,16],[3,20],[2,22],[1,24],[1,24],[1,24],[0,26],[0,26],[0,26],[0,26],[1,24],[1,24],[2,22],[4,18],[6,14]],fur);
   cluster(7,23+nod,[[4,21],[2,25],[1,27],[0,29],[2,25],[3,23],[5,19],[8,13]],bright);
   b(12,14+nod,2,2,bright);b(29,14+nod,2,2,bright);
   b(14,12+nod,4,5,shade);b(20,13+nod,4,4,shade);b(26,11+nod,3,6,shade);
   for(const x of [12,26]){
    if(love){b(x,19+nod,2,2,'#e2759a');b(x+3,19+nod,2,2,'#e2759a');b(x,21+nod,5,2,'#e2759a');b(x+1,23+nod,3,1,'#e2759a');}
    else{b(x,19+nod,5,blink?1:5,ink);if(!blink){b(x+1,20+nod,3,3,'#b3c280');b(x+2,19+nod,1,4,'#30373b');b(x+1,19+nod,1,1,'#f2efcf');}}
   }
   b(17,24+nod,5,4,ruff);b(23,24+nod,5,4,ruff);
   b(20,24+nod,4,2,'#bd8c7e');b(21,26+nod,2,1,ink);
   b(18,28+nod,3,1,shade);b(23,28+nod,3,1,shade);b(21,27+nod,2,2,ink);
   if(pose==='eat'){b(20,28+nod,4,3,'#e6a3ab');b(20,29+nod,4,1,'#f2bcc0');}
   b(4,25+nod,9,1,'#e4e1d5');b(3,28+nod,10,1,'#e4e1d5');
   b(32,25+nod,9,1,'#e4e1d5');b(32,28+nod,10,1,'#e4e1d5');
  });
 }
 sprite('emy-kitty-wave',18,22,b=>{
  b(4,3,10,16,'#ad99a9');b(2,7,14,10,'#ad99a9');
  b(5,4,8,14,'#fff8ed');b(3,8,12,8,'#fff8ed');b(4,16,10,3,'#e6d3de');
 });

 // Vale matches the reference card: long black hair, red top and dark trousers.
 // Keep the same texture keys, four-frame timing and foot anchor for the couple.
 for(const facing of ['down','right','up'] as const)for(const pose of ['idle','walk','talk'] as const)for(let frame=0;frame<(pose==='talk'?3:4);frame++){
  const walking=pose==='walk',talking=pose==='talk';
  sprite(talking?valeTalkTexture(frame,facing):valeTexture(walking,frame,facing),43,58,b=>{
   const ink='#25252d',hair='#202126',shine='#37383d',skin='#e9b48f',light='#fbd4af',top='#b93d51';
   // Four distinct step/idle frames; speaking has its own small nod.
   const bob=walking?[0,1,0,2][frame]:talking?[0,1,-1][frame]:[0,1,-1,1][frame],step=walking?[2,0,-2,0][frame]:0;
   const back=facing==='up',side=facing==='right';
   const cluster=(x:number,y:number,rows:readonly (readonly [number,number])[],color:string)=>rows.forEach(([offset,width],i)=>b(x+offset,y+i,width,1,color));
   // Long hair behind the shoulders, with rounded ends.
   b(7,12+bob,29,32,ink);b(4,25+bob,35,14,ink);
   b(5,33+bob,14,13,hair);b(25,32+bob,13,14,hair);
   b(7,15+bob,29,27,hair);b(8,43+bob,8,4,hair);b(28,43+bob,7,4,hair);
   // Curled locks framing the shoulders, wider and darker than the torso.
   cluster(3,27+bob,[[3,7],[1,9],[0,10],[0,11],[0,12],[0,12],[1,12],[1,11],[0,12],[0,11],[1,10],[2,8],[3,5],[4,3]],ink);
   cluster(29,26+bob,[[1,7],[2,9],[2,10],[2,11],[2,11],[1,12],[1,12],[1,11],[2,11],[3,10],[2,9],[2,8],[1,7],[1,5],[2,3]],ink);
   cluster(5,26+bob,[[3,5],[2,6],[1,7],[1,7],[0,8],[0,8],[1,7],[2,6],[2,6],[1,7],[1,7],[2,5],[3,4]],'#303035');
   cluster(31,27+bob,[[0,5],[1,6],[2,6],[2,6],[2,7],[1,7],[0,7],[0,6],[1,6],[2,5],[2,4],[1,3]],'#303035');
   cluster(6,30+bob,[[0,2],[0,2],[1,2],[1,2],[2,2],[2,2],[1,2],[0,2],[0,2]],shine);
   cluster(34,28+bob,[[0,2],[1,2],[2,2],[2,2],[2,2],[1,2],[0,2],[0,2]],shine);
   // Side profile has a narrow torso and staggered feet in screen X.
   if(side){
    const stride=walking?[3,0,-3,0][frame]:0;
    b(15-stride,43,7,10,ink);b(16-stride,44,5,7,'#30333a');
    b(15-stride,51,10,3,'#1c2026');b(16-stride,53,8,1,'#ddd6d0');
    b(19+stride,43,7,10,ink);b(20+stride,44,5,7,'#30333a');
    b(19+stride,51,10,3,'#1c2026');b(20+stride,53,8,1,'#ddd6d0');
    b(16,31+bob,13,15,ink);b(17,32+bob,11,12,top);
    b(18,34+bob,6,7,'#d55464');b(17,41+bob,11,3,'#8f2e43');
    b(21,29+bob,5,5,skin);b(20,33+bob,5,1,'#782a3b');
    b(19+Math.sign(stride),34+bob,6,10,ink);
    b(20+Math.sign(stride),35+bob,4,8,skin);b(21+Math.sign(stride),36+bob,2,5,light);
   }else{
   // Dark pants and little black shoes, feet stay inside the existing frame.
   b(12,43+step,8,11,ink);b(23,43-step,8,11,ink);
   b(13,44+step,6,7,'#30333a');b(24,44-step,6,7,'#30333a');
   b(11,51+step,10,3,'#1c2026');b(23,51-step,10,3,'#1c2026');
   b(13,31+bob,18,15,ink);b(15,32+bob,14,12,top);
   b(15,41+bob,14,3,'#8f2e43');
   cluster(15,34+bob,[[1,8],[0,10],[0,11],[0,7],[1,3]],'#d55464');
   b(27,36+bob,1,5,'#a83249');
   b(18,29+bob,7,5,skin);b(18,33+bob,7,1,'#782a3b');
   b(9,32+bob,5,12,ink);b(29,32+bob,5,12,ink);
   b(10,33+bob,3,10,skin);b(30,33+bob,3,10,skin);
   b(11,34+bob,2,6,light);b(30,34+bob,2,6,light);
   }
   // Oversized chibi head and big dark eyes.
   b(9,5+bob,26,26,ink);b(5,10+bob,34,17,ink);
   b(8,24+bob,28,5,ink);b(12,29+bob,20,3,ink);
   b(9,13+bob,25,15,skin);b(11,16+bob,22,12,light);
   b(13,27+bob,18,3,light);b(17,30+bob,10,1,skin);
   const blink=frame===3&&!walking&&!talking;
   b(13,19+bob,6,blink?1:6,ink);b(25,19+bob,6,blink?1:6,ink);
   if(!blink){b(14,23+bob,4,2,'#57413f');b(26,23+bob,4,2,'#57413f');}
   if(!blink){b(15,19+bob,2,2,'#fff8ef');b(26,19+bob,2,2,'#fff8ef');}
   cluster(10,25+bob,[[2,4],[1,5],[2,3]],'#e7a09b');cluster(28,25+bob,[[1,4],[0,5],[1,3]],'#e7a09b');
   b(19,26+bob,6,1,'#925c62');b(20,27+bob,4,1,'#925c62');
   if(talking&&frame>0){b(19,26+bob,6,frame===1?2:3,'#824b58');b(21,27+bob,2,1,'#e7a4a1');}
   // Black fringe, no bow or hair accessory in the supplied reference.
   b(10,4+bob,25,10,hair);b(6,8+bob,32,10,hair);
   b(5,12+bob,5,11,hair);b(35,12+bob,4,12,hair);
   b(14,3+bob,16,3,hair);
   cluster(9,5+bob,[[5,12],[3,15],[1,12],[0,8],[0,6],[1,4]],'#303035');
   cluster(18,5+bob,[[3,9],[1,11],[0,9],[0,6],[1,4],[2,3]],shine);
   cluster(29,8+bob,[[0,5],[1,5],[2,5],[3,4],[4,3]],'#303035');
   cluster(13,6+bob,[[2,5],[0,5],[0,3]],'#454345');
   b(8,14+bob,5,9,hair);b(14,13+bob,4,7,hair);
   b(20,13+bob,4,7,hair);b(27,13+bob,5,8,hair);
   b(17,18+bob,2,3,hair);b(23,17+bob,2,3,hair);
   cluster(14,13+bob,[[0,3],[0,3],[1,3],[1,2]],'#2c2b30');
   cluster(26,12+bob,[[0,4],[0,4],[1,3],[1,2]],'#303035');
   // Directional variants retain the original palette and silhouette.
   if(back){
    b(7,13+bob,29,19,hair);b(8,28+bob,28,9,hair);
    b(9,23+bob,3,14,hair);b(32,23+bob,3,14,hair);
    cluster(10,15+bob,[[3,9],[2,10],[1,10],[1,9],[0,9],[0,8],[1,7],[2,5],[2,4]],shine);
    cluster(24,15+bob,[[2,5],[2,6],[2,7],[1,7],[0,7],[0,6],[1,5],[2,3]],'#303035');
    b(15,34+bob,14,5,hair);b(17,39+bob,10,2,'#303035');
    if(frame%2)b(11,34+bob,2,7,shine);else b(29,33+bob,2,7,shine);
    if(frame===3)b(26,36+bob,2,4,shine);
   }else if(side){
    b(7,14+bob,17,18,hair);b(9,24+bob,15,12,hair);
    b(13,17+bob,9,10,hair);
    cluster(9,19+bob,[[2,6],[1,7],[0,7],[0,6],[1,5],[1,4]],shine);
    b(24,18+bob,9,11,light);b(25,19+bob,5,blink?1:6,ink);
    if(!blink)b(26,19+bob,2,1,'#fff8ef');
    b(31,23+bob,3,3,skin);b(33,24+bob,2,2,light);
    b(29,25+bob,3,1,'#e7a09b');b(30,27+bob,3,talking&&frame>0?frame:1,'#925c62');
    b(20,28+bob,4,5,hair);
   }
   // White soles from the reference card, existing feet anchors.
   if(!side){b(12,53+step,8,1,'#ddd6d0');b(24,53-step,8,1,'#ddd6d0');}
  });
 }
}
