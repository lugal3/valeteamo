import {USER_AUDIO_SPRITE} from './audio/user-sprite-index.js';
import {measurePCM,measurePCMCooperative,calibrationGain} from './audio-mastering.js';
import {audioLoadLimit,runAudioJobs} from './audio-load-queue.js';
const spriteURL=new URL('./audio/user-sprite.ogg',import.meta.url).href;
const spriteMP3URL=new URL('./audio/user-sprite.mp3',import.meta.url).href;
import sample0 from './audio/door-open.wav';
import sample1 from './audio/door-close.wav';
import sample2 from './audio/closet-close.wav';
import sample3 from './audio/unlock.wav';
import sample4 from './audio/trying-door.wav';
import sample5 from './audio/notification.wav';
import sample6 from './audio/light.wav';
import sample7 from './audio/wood-1.wav';
import sample8 from './audio/wood-2.wav';
import sample9 from './audio/wood-3.wav';
import sample10 from './audio/stair-1.wav';
import sample11 from './audio/stair-2.wav';
import sample12 from './audio/stair-3.wav';
import sample13 from './audio/ambient.wav';
import sample14 from './audio/tension.wav';
import sample15 from './audio/alert.wav';
import sample16 from './audio/preview-cat.wav';
import sample17 from './audio/preview-hatch-close.wav';
import sample18 from './audio/preview-power-cut.wav';
import sample19 from './audio/preview-rc-motor.wav';
import sample20 from './audio/upright-0.wav';
import sample21 from './audio/upright-4.wav';
import sample22 from './audio/upright-7.wav';
import sample23 from './audio/upright-12.wav';
const emoteURLs=import.meta.glob('./audio/emote-*.{mp3,ogg,wav}',{eager:true,query:'?url',import:'default'});
// Optional raw recordings: Vite includes only assets that actually exist.
const polishURLs=import.meta.glob('./audio/{kitty-breath-calm,kitty-breath-fear,house-creak,floor-groan,rc-wheel-wood,rc-wheel-tile,rc-signal-loss,rc-damage,inspect-cloth}.wav',{eager:true,query:'?url',import:'default'});
const scoreAssets=import.meta.glob('./audio/music/*.{ogg,m4a}',{eager:true,query:'?url',import:'default'});
const scoreCandidates=(name)=>['ogg','m4a'].map(ext=>scoreAssets['./audio/music/'+name+'.'+ext]).filter(Boolean);
const houseScore={ambient:scoreCandidates('3d-exploracion'),tension:scoreCandidates('3d-peligro')};
const customAssets=import.meta.glob('./audio/custom/*.{ogg,m4a}',{eager:true,query:'?url',import:'default'});
const customIds=[...new Set(Object.keys(customAssets).map(path=>path.split('/').at(-1).replace(/\.[^.]+$/,'')))].filter(id=>id!=='galaxy-space');
const customCandidates=id=>['ogg','m4a'].map(ext=>customAssets['./audio/custom/'+id+'.'+ext]).filter(Boolean);
export const SAMPLE_URLS=Object.fromEntries([
 ...Object.entries(polishURLs).map(([path,url])=>[path.split('/').at(-1).replace(/\.[^.]+$/,''),url]),
 ...Object.entries(emoteURLs).map(([path,url])=>[path.split('/').at(-1).replace(/\.[^.]+$/,''),url]),
 ['door-open',sample0],
 ['door-close',sample1],
 ['closet-close',sample2],
 ['unlock',sample3],
 ['trying-door',sample4],
 ['notification',sample5],
 ['light',sample6],
 ['wood-1',sample7],
 ['wood-2',sample8],
 ['wood-3',sample9],
 ['stair-1',sample10],
 ['stair-2',sample11],
 ['stair-3',sample12],
 ['ambient',sample13],
 ['tension',sample14],
 ['alert',sample15],
 ['cat',sample16],
 ['hatch-close',sample17],
 ['power-cut',sample18],
 ['rc-motor',sample19],
 ['upright-0',sample20],
 ['upright-4',sample21],
 ['upright-7',sample22],
 ['upright-12',sample23]
]);
export class RecordedAudio{
 constructor(ctx,effects,music,ambient=music){this.ctx=ctx;this.effects=effects;this.music=music;this.ambient=ambient;this.buffers=new Map();this.voices=new Set();this.loops=new Map();this.offsets={};this.indices={};this.abort=new AbortController();this.dead=false;this.mood='ambient';this.played=0;this.errors=[];this.sprite=null;this.userBufferCache=new Map();this.calibration=new Map();
  // Short deterministic diffuse reflections; shared across positional recordings.
  const length=Math.floor(ctx.sampleRate*.85),impulse=ctx.createBuffer(1,length,ctx.sampleRate),data=impulse.getChannelData(0);let seed=1337;
  for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/4294967296*2-1)*Math.pow(1-i/length,4);}
  this.reverb=ctx.createConvolver();this.reverb.buffer=impulse;this.reverb.connect(effects);
 }
 load(onReady=()=>{}){
  if(this.loadPromise)return this.loadPromise;
  const alive=()=>!this.dead&&!this.abort.signal.aborted;
  const ready=id=>{if(alive())try{onReady(id);}catch{}};
  const jobs=[
   ...Object.entries(SAMPLE_URLS).map(([id,url])=>({id,run:async()=>{
    let failure=null;
    for(const candidate of [...(houseScore[id]??[]),url]){
     if(this.dead||this.abort.signal.aborted)return;
     try{const r=await fetch(candidate,{signal:this.abort.signal});if(!r.ok)throw Error('HTTP '+r.status);
      const bytes=await r.arrayBuffer();if(!alive())return;
      const data=await this.ctx.decodeAudioData(bytes);if(!alive())return;
      if(!/^(ambient|tension|emote-|upright-|piano|rc-motor)/.test(id))await this.measureCooperative(id,data);
      if(alive()){this.buffers.set(id,data);ready(id);}
      return;
     }catch(e){failure=e;}
    }
    if(failure&&alive()){this.errors.push(id+': '+failure.message);throw failure;}
   }})),
   ...customIds.map(id=>({id:'custom:'+id,run:async()=>{
    for(const url of customCandidates(id)){
     if(this.dead||this.abort.signal.aborted)return;
     try{const response=await fetch(url,{signal:this.abort.signal});if(!response.ok)continue;
      const bytes=await response.arrayBuffer();if(!alive())return;
      const buffer=await this.ctx.decodeAudioData(bytes);if(!alive())return;
      await this.measureCooperative('custom:'+id,buffer);
      if(alive()){this.buffers.set('custom:'+id,buffer);ready('custom:'+id);}
      return;
     }catch{}
    }
    if(alive())throw Error('No compatible custom recording: '+id);
   }})),
   {id:'user-sprite',run:async()=>{
    let failure=null;
    // Opus/Ogg is smaller; MP3 preserves support for older iOS/Safari.
    for(const url of [spriteURL,spriteMP3URL]){
     if(this.dead||this.abort.signal.aborted)break;
     try{
      const response=await fetch(url,{signal:this.abort.signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      const bytes=await response.arrayBuffer();if(!alive())return;
      const data=await this.ctx.decodeAudioData(bytes);if(!alive())return;
      for(const [id,clip] of Object.entries(USER_AUDIO_SPRITE)){if(!alive())return;const trim=clip.leadIn||0;await this.measureCooperative(id,data,clip.start+trim,clip.duration-trim);}
      if(alive()){this.sprite=data;this.spriteCodec=url===spriteURL?'opus':'mp3';ready('user-sprite');}
      failure=null;break;
     }catch(e){failure=e;}
    }
    if(failure&&alive()){this.errors.push('user-sprite: '+failure.message);throw failure;}
   }}
  ];
  this.loadMetrics={};const memory=typeof navigator==='undefined'?undefined:navigator.deviceMemory;
  const coarse=typeof window!=='undefined'&&!!window.matchMedia?.('(pointer:coarse)').matches;
  this.loadPromise=runAudioJobs(jobs,{limit:audioLoadLimit(memory,coarse),signal:this.abort.signal,metrics:this.loadMetrics});
  return this.loadPromise;
 }
 async measureCooperative(id,buffer,start=0,duration=buffer.duration-start){
  const metrics=await measurePCMCooperative(buffer,start,duration,this.abort.signal);
  if(!this.dead&&metrics){const entry={...metrics,gain:calibrationGain(id,metrics)};this.calibration.set(id,entry);return entry;}
 }
 measure(id,buffer,start=0,duration=buffer.duration-start){const metrics=measurePCM(buffer,start,duration);const entry={...metrics,gain:calibrationGain(id,metrics)};this.calibration.set(id,entry);return entry;}
 clipBuffer(id){
  const clip=USER_AUDIO_SPRITE[id];if(!clip||!this.sprite)return this.buffers.get(id)||null;
  if(this.userBufferCache.has(id))return this.userBufferCache.get(id);
  const sampleRate=this.sprite.sampleRate;
  const frames=Math.max(1,Math.floor(clip.duration*sampleRate));
  const offset=Math.round(clip.start*sampleRate);
  const buffer=this.ctx.createBuffer(this.sprite.numberOfChannels,frames,sampleRate);
  for(let ch=0;ch<this.sprite.numberOfChannels;ch++){
   buffer.getChannelData(ch).set(this.sprite.getChannelData(ch).subarray(offset,offset+frames));
  }
  this.userBufferCache.set(id,buffer);return buffer;
 }
 play(id,{gain=1,pan=0,rate=1,output=this.effects,cutoff=18000,reflection=0}={}){
  const clip=USER_AUDIO_SPRITE[id];
  const buffer=clip&&this.sprite?this.sprite:this.buffers.get(id);
  if(this.dead||!buffer||this.ctx.state!=='running'||this.voices.size>=18)return false;
  const source=this.ctx.createBufferSource(),vol=this.ctx.createGain(),stereo=this.ctx.createStereoPanner();source.buffer=buffer;source.playbackRate.value=rate;vol.gain.value=gain*(this.calibration.get(id)?.gain??1);stereo.pan.value=pan;const lowpass=this.ctx.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=Math.min(this.ctx.sampleRate*.48,cutoff);
  source.connect(lowpass);lowpass.connect(vol);vol.connect(stereo);stereo.connect(output);
  let wet;
  if(reflection>0&&this.reverb){wet=this.ctx.createGain();wet.gain.value=reflection;stereo.connect(wet);wet.connect(this.reverb);}
  const voice={stop:()=>{source.onended=null;try{source.stop();}catch{}source.disconnect();lowpass.disconnect();vol.disconnect();stereo.disconnect();wet?.disconnect();this.voices.delete(voice);}};source.onended=voice.stop;this.voices.add(voice);if(clip&&this.sprite){const trim=Math.max(0,Math.min(clip.leadIn||0,clip.duration-.05));source.start(0,clip.start+trim,clip.duration-trim);}
  else source.start();this.lastPlayed=id;this.played++;return voice;
 }
 kind(kind,options={}){
  let id=({'keys':'unlock',trying:'trying-door',knock:'trying-door',door:'door-open',cat:'cat-meow'})[kind]||kind;
  if(!this.sprite&&kind==='cat')id='cat';
  if(kind==='wood'||kind==='stair'){const i=this.indices[kind]||0;this.indices[kind]=(i+1)%3;id=kind+'-'+(i+1);}
  return this.play(id,options);
 }
 setMood(mood){this.mood=mood;if(this.dead||this.ctx.state!=='running')return;const audible=this.buffers.has(mood)?mood:null;for(const id of ['ambient','tension']){
  const buffer=this.buffers.get(id);if(!buffer)continue;let loop=this.loops.get(id);
  if(!loop&&id!==audible)continue;
  if(!loop){const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(id==='ambient'?this.ambient:this.music);gain.gain.value=0;source.start(0,(this.offsets[id]||0)%buffer.duration);loop={source,gain,started:this.ctx.currentTime,offset:this.offsets[id]||0};this.loops.set(id,loop);}
  loop.gain.gain.setTargetAtTime(id===audible?(id==='ambient'?.10:.27):0,this.ctx.currentTime,.35);
 }}
 pause(preserve=null){for(const v of this.voices)if(v!==preserve)v.stop();for(const [id,l]of this.loops){this.offsets[id]=(l.offset+this.ctx.currentTime-l.started)%l.source.buffer.duration;try{l.source.stop();}catch{}l.source.disconnect();l.gain.disconnect();}this.loops.clear();}
 destroy(){this.dead=true;this.abort.abort();this.pause();this.buffers.clear();this.userBufferCache.clear();this.calibration.clear();this.sprite=null;this.reverb?.disconnect();}
}
