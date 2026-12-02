const CLIP_URL=new URL('./media/television.mp4',import.meta.url).href;
const STALL_MS=12000,RETRY_MS=1500,MAX_RECOVERIES=2;

export class HouseTelevision {
 constructor(){
  this.video=document.createElement('video');
  this.video.preload='none';this.video.muted=true;this.video.defaultMuted=true;this.video.loop=true;this.video.playsInline=true;
  this.video.setAttribute('muted','');this.video.setAttribute('playsinline','');this.video.setAttribute('aria-hidden','true');
  // Keep the media attached to the document for browsers that defer decoding
  // detached video elements. The actual picture remains the WebGL texture.
  Object.assign(this.video.style,{position:'fixed',left:'0',bottom:'0',width:'1px',height:'1px',opacity:'.01',pointerEvents:'none'});
  this.powered=false;this.playing=false;this.disposed=false;this.pending=false;
  this.generation=0;this.recoveries=0;this.lastTime=0;this.progressAt=0;this.nextAttempt=0;this.lastError=null;
 }
 requestPlay(now){
  if(!this.playing||this.disposed||this.pending)return;
  this.nextAttempt=now+RETRY_MS;
  const generation=this.generation;
  this.pending=true;
  Promise.resolve(this.video.play()).then(()=>{
   if(generation===this.generation){this.pending=false;this.lastError=null;}
  },error=>{
   if(generation===this.generation){this.pending=false;this.lastError=String(error?.name||error);}
  });
 }
 sync(powered,playing){
  if(this.disposed)return;
  const now=performance.now(),video=this.video,wasPowered=this.powered;
  this.powered=!!powered;
  if(!this.powered&&wasPowered){
   if(video.readyState)video.currentTime=0;
  }
  if(this.powered&&!wasPowered){this.recoveries=0;this.lastError=null;}
  const shouldPlay=this.powered&&playing;
  if(shouldPlay!==this.playing){
   this.playing=shouldPlay;this.generation++;this.pending=false;
   if(!shouldPlay){video.pause();return;}
   if(!video.isConnected)document.body.appendChild(video);
   if(!video.hasAttribute('src'))video.src=CLIP_URL;
   this.lastTime=video.currentTime;this.progressAt=now;
   this.requestPlay(now);
  }
  if(!shouldPlay)return;
  if(Math.abs(video.currentTime-this.lastTime)>.03&&video.readyState>=2){
   this.lastTime=video.currentTime;this.progressAt=now;this.recoveries=0;
  }
  if(now-this.progressAt>STALL_MS&&this.recoveries<MAX_RECOVERIES){
   // A decoder/network stall must not leave the TV permanently frozen.
   // Reload only this tiny local clip; never reset the game or fake a frame.
   this.recoveries++;this.generation++;this.pending=false;
   video.pause();video.load();this.lastTime=0;this.progressAt=now;
   this.requestPlay(now);
  }else if(video.paused&&now>=this.nextAttempt&&this.recoveries<MAX_RECOVERIES)this.requestPlay(now);
 }
 diagnostics(){const v=this.video;return {readyState:v.readyState,networkState:v.networkState,paused:v.paused,width:v.videoWidth,height:v.videoHeight,error:v.error?.code??null,playError:this.lastError,recoveries:this.recoveries};}
 destroy(){
  if(this.disposed)return;
  this.sync(false,false);this.disposed=true;this.generation++;this.pending=false;
  this.video.pause();this.video.removeAttribute('src');this.video.load();this.video.remove();
 }
}
