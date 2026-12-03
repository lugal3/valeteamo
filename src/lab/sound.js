// House-only recorded effects and music, with procedural fallback for missing clips.
import {scheduleTensionStep,TENSION_BEAT} from './tension-music.js';
import {houseScoreMood,scoreFallbackGain} from './threat-audio.js';
import {HouseAtmosphere,playFoley} from './atmosphere.js';
import {spookyFoley} from './spooky-foley.js';
import {buildCaptureScream} from './capture-scream.js';
import {RecordedAudio} from './recorded-audio.js';
import {stepAcoustics,roomReflection} from './threat-audio.js';
import {audioProfile,spatialGain,outputGuardCurve,meterPCM} from './audio-mastering.js';
import {playEmoteRhythm} from './emote-audio.js';
import pianoReference from './audio/piano-reference.wav';
const PIANO_ROOTS=[0,4,7,12];
const KEY='valeteamo-lab-sound-v2',LEGACY_KEY='valeteamo-lab-sound-v1';
export const MIX_CHANNELS=[
 ['master','Volumen maestro'],['ambient','Ambiente'],['music','Música de tensión'],['effects','Todos los efectos'],
 ['doors','Puertas y armario','door-open'],['steps','Pasos y escalera','stair'],['creaks','Crujidos de la casa','floor-groan'],
 ['objects','Objetos e interacciones','light'],['alerts','Mensajes y alertas','notification'],['emotes','Música de emotes','six-seven']
];
export const mixLimit=key=>key==='boost'?4:key==='master'?3:MIX_CHANNELS.slice(4).some(([name])=>name===key)?3:2;
const defaults={muted:false,master:1,boost:1,profile:'balanced',ambient:.40,effects:.85,music:.34,doors:1.25,steps:1,creaks:1,objects:1,alerts:1,emotes:1};
const legacyDefaults={effects:.68,doors:1.8};
const captureLevels={'capture-bite':.60,'capture-swallow':.40,'capture-snare':.37,'capture-tug':.47,
 'capture-tear':.38,'capture-breath':.26,'capture-grab':.32,'capture-pulse':.15};
const effectChannel=kind=>{
 if(/^(door|closet|latch|unlock|trying|knock|keys|hatch)/.test(kind))return 'doors';
 if(['wood','stair','tile','carpet','grass','dirt','stone','footstep'].includes(kind))return 'steps';
 if(kind==='floor-groan'||kind==='house-creak')return 'creaks';
 return ['notification','alert','danger-alert'].includes(kind)?'alerts':'objects';
};
export class HouseSound {
 constructor(){let saved,legacy=false;try{const current=localStorage.getItem(KEY);legacy=!current;saved=JSON.parse(current||localStorage.getItem(LEGACY_KEY)||'{}')}catch{}this.settings={...defaults};for(const key of Object.keys(defaults))if(saved?.[key]!==undefined&&!(legacy&&key in legacyDefaults&&saved[key]===legacyDefaults[key]))this.settings[key]=this.settingValue(key,saved[key]);this.context=null;this.ambientNodes=[];this.musicNodes=new Set();this.musicTimer=null;this.musicStep=0;this.tension=.55;this.paused=false;this.storyPhase='explore';this.threat=false;this.scoreMood='ambient';}
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.settings))}catch{}}
 async start(){
  if(!this.context){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
   this.context=new C();this.master=this.context.createGain();this.master.gain.value=this.masterLevel();
   const limiter=this.limiter=this.context.createDynamicsCompressor();limiter.threshold.value=-6;limiter.knee.value=9;limiter.ratio.value=16;limiter.attack.value=.003;limiter.release.value=.16;this.master.connect(limiter);
   // Compressor controls dynamics; the bounded final stage prevents full-scale clipping.
   const guard=this.outputGuard=this.context.createWaveShaper();guard.curve=outputGuardCurve();guard.oversample='none';limiter.connect(guard);
   this.outputMeter=this.context.createAnalyser();this.outputMeter.fftSize=2048;this.meterBuffer=new Float32Array(2048);guard.connect(this.outputMeter);this.outputMeter.connect(this.context.destination);
   this.roomBus=this.context.createGain();
   this.roomFilter=this.context.createBiquadFilter();this.roomFilter.type='lowpass';this.roomFilter.Q.value=.35;
   this.roomBus.connect(this.roomFilter);this.roomFilter.connect(this.master);
   this.updateRoomAcoustics(true);
   this.musicBus=this.context.createGain();this.musicBus.gain.value=this.fallbackMusicLevel();this.musicBus.connect(this.roomBus);
   this.effectsBus=this.context.createGain();this.effectsBus.gain.value=this.channelLevel('effects');this.effectsBus.connect(this.master);this.sequenceNodes=new Set();
   this.recordedMusicBus=this.context.createGain();this.recordedMusicBus.gain.value=this.channelLevel('music');this.recordedMusicBus.connect(this.roomBus);
   this.recordedAmbientBus=this.context.createGain();this.recordedAmbientBus.gain.value=this.channelLevel('ambient');this.recordedAmbientBus.connect(this.roomBus);
   // Parallel, profile-dependent processing of ordinary cues only.
   // Alerts, capture and emotes retain their separate direct path.
   const ctxAudio=this.context;
   this.presenceBus=ctxAudio.createGain();this.presenceDry=ctxAudio.createGain();this.presenceWet=ctxAudio.createGain();
   this.presenceEQ=ctxAudio.createBiquadFilter();this.presenceEQ.type='highpass';this.presenceEQ.frequency.value=105;this.presenceEQ.Q.value=.707;
   this.presenceMid=ctxAudio.createBiquadFilter();this.presenceMid.type='peaking';this.presenceMid.frequency.value=1800;this.presenceMid.Q.value=.85;this.presenceMid.gain.value=3;
   this.presenceComp=ctxAudio.createDynamicsCompressor();this.presenceComp.threshold.value=-24;this.presenceComp.knee.value=12;this.presenceComp.ratio.value=4;this.presenceComp.attack.value=.004;this.presenceComp.release.value=.12;
   this.presenceBus.connect(this.presenceDry);this.presenceDry.connect(this.effectsBus);
   this.presenceBus.connect(this.presenceEQ);this.presenceEQ.connect(this.presenceMid);this.presenceMid.connect(this.presenceComp);this.presenceComp.connect(this.presenceWet);this.presenceWet.connect(this.effectsBus);
   const clarity=this.settings.profile==='clear';this.presenceDry.gain.value=clarity?0:1;this.presenceWet.gain.value=clarity?3.2:0;
   this.channels=Object.fromEntries(MIX_CHANNELS.slice(4).map(([name])=>{const gain=this.context.createGain();gain.gain.value=this.categoryLevel(name);gain.connect(['doors','steps','objects','creaks'].includes(name)?this.presenceBus:this.effectsBus);return [name,gain];}));
   this.recordings=new RecordedAudio(this.context,this.effectsBus,this.recordedMusicBus,this.recordedAmbientBus);const ctx=this.context,recordings=this.recordings;
   void recordings.load(id=>{if(this.context!==ctx||this.recordings!==recordings||id!==this.scoreMood)return;
    this.musicBus.gain.setTargetAtTime(this.fallbackMusicLevel(),ctx.currentTime,.06);
    if(!this.paused&&ctx.state==='running')recordings.setMood(this.scoreMood);
   });
   this.startAmbience();
  }
  return this.resume();
 }
 startAmbience(){
  if(!this.context)return;const ctx=this.context;
  this.atmosphere=new HouseAtmosphere(ctx,this.roomBus);this.atmosphere.setVolume(this.channelLevel('ambient'));
 }
 locate(environment){this.atmosphere?.locate(environment);}
 startMusic(){
  if(!this.context||this.musicTimer!==null||this.paused)return;this.nextBeat=this.context.currentTime+.035;
  const schedule=()=>{const ctx=this.context;if(!ctx||ctx.state!=='running'||this.paused)return;
   // Skip missed beats after a stalled/background tab instead of stacking old notes.
   this.atmosphere?.tick();if(this.nextBeat<ctx.currentTime-.10)this.nextBeat=ctx.currentTime+.035;
   while(this.nextBeat<ctx.currentTime+.20){if(this.scoreMood!=='silent'&&!this.recordings?.buffers.has(this.scoreMood))scheduleTensionStep(ctx,this.musicBus,this.nextBeat,this.musicStep,this.tension,voice=>{this.musicNodes.add(voice);voice.osc.onended=()=>{voice.osc.disconnect();voice.filter.disconnect();voice.gain.disconnect();this.musicNodes.delete(voice);};});this.musicStep++;this.nextBeat+=TENSION_BEAT;}};
  schedule();this.musicTimer=window.setInterval(schedule,80);
 }
 stopMusic(){if(this.musicTimer!==null){window.clearInterval(this.musicTimer);this.musicTimer=null;}for(const voice of this.musicNodes){try{voice.osc.stop();voice.osc.disconnect();voice.filter.disconnect();voice.gain.disconnect();}catch{}}this.musicNodes.clear();}
 setTension(value){this.tension=Math.max(0,Math.min(1,value));}
 setStoryPhase(phase){if(this.storyPhase===phase)return;this.storyPhase=phase;this.syncScore();}
 setThreat(value){if(this.threat===!!value)return;this.threat=!!value;this.syncScore();}
 fallbackMusicLevel(){return scoreFallbackGain(this.scoreMood,this.recordings?.buffers.has(this.scoreMood),this.channelLevel('music'));}
 syncScore(){
  const mood=houseScoreMood(this.storyPhase,this.threat);
  if(this.scoreMood===mood)return;
  this.scoreMood=mood;
  const ctx=this.context;
  if(ctx&&this.musicBus){this.musicBus.gain.cancelScheduledValues(ctx.currentTime);this.musicBus.gain.setTargetAtTime(this.fallbackMusicLevel(),ctx.currentTime,.18);}
  if(!this.paused)this.recordings?.setMood(mood);
 }
 // First and loudest cue on confirmed visual discovery. Unlike regular foley,
 // this is NON-positional: walls, floors and camera distance cannot bury it.
 // Keep the existing master/effects/alerts/mute controls and output limiter.
 playDangerAlert(){
  const ctx=this.context;
  if(!ctx||this.paused||ctx.state!=='running'||this.settings.muted||!this.settings.alerts)return false;
  const now=ctx.currentTime;
  if(this.dangerLastAt!==undefined&&now-this.dangerLastAt<1.5)return false;
  this.dangerLastAt=now;
  const duck=[
   [this.musicBus,this.fallbackMusicLevel()],
   [this.recordedMusicBus,this.channelLevel('music')],
   [this.recordedAmbientBus,this.channelLevel('ambient')]
  ];
  for(const [bus,normal] of duck){
   if(!bus)continue;
   bus.gain.cancelScheduledValues(now);
   bus.gain.setTargetAtTime(normal*.12,now,.018);
   bus.gain.setTargetAtTime(normal,now+1.35,.20);
  }
  // Strong, centred recording, independent of the pursuer's spatial distance.
  const voice=this.recordings?.play?.('custom:danger-alert',{gain:1.2,pan:0,output:this.channels.alerts});
  if(!voice){
   // Temporary immediate signal if the sound asset is still downloading.
   for(const [hz,delay] of [[220,0],[165,.12]]){
    const osc=ctx.createOscillator(),vol=ctx.createGain(),start=now+delay;
    osc.type='sawtooth';osc.frequency.setValueAtTime(hz,start);
    osc.frequency.exponentialRampToValueAtTime(hz*.73,start+.28);
    vol.gain.setValueAtTime(.0001,start);
    vol.gain.exponentialRampToValueAtTime(.36,start+.014);
    vol.gain.exponentialRampToValueAtTime(.0001,start+.40);
    osc.connect(vol);vol.connect(this.channels.alerts);
    osc.onended=()=>{osc.disconnect();vol.disconnect();};
    osc.start(start);osc.stop(start+.41);
   }
  }
  this.lastEffect='danger-alert';this.effectCount=(this.effectCount||0)+1;
  return true;
 }
 masterLevel(){return this.settings.muted?0:.72*this.settings.master*this.settings.boost;}
 channelLevel(key){return this.settings.muted?0:this.settings[key]*(audioProfile(this.settings.profile)[key]??1);}
 categoryLevel(key){return this.settings[key]*(key==='alerts'&&this.settings.profile==='clear'?1/1.35:1);}
 resetMix(){const muted=this.settings.muted;this.settings={...defaults,muted};if(this.context)this.applySettings();else this.save();}
 meter(){if(!this.outputMeter||this.context?.state!=='running')return null;this.outputMeter.getFloatTimeDomainData(this.meterBuffer);return {...meterPCM(this.meterBuffer),reduction:this.limiter?.reduction??0};}
 applySettings(){
  const now=this.context.currentTime,volume=key=>this.channelLevel(key);
  this.master.gain.setTargetAtTime(this.masterLevel(),now,.025);
  this.atmosphere?.setVolume(volume('ambient'));
  this.musicBus.gain.setTargetAtTime(this.fallbackMusicLevel(),now,.06);
  this.recordedMusicBus.gain.setTargetAtTime(volume('music'),now,.06);
  this.recordedAmbientBus.gain.setTargetAtTime(volume('ambient'),now,.06);
  this.effectsBus.gain.setTargetAtTime(volume('effects'),now,.025);
  const clear=this.settings.profile==='clear';
  this.presenceDry?.gain.setTargetAtTime(clear?0:1,now,.035);this.presenceWet?.gain.setTargetAtTime(clear?3.2:0,now,.035);
  for(const [key,bus] of Object.entries(this.channels))bus.gain.setTargetAtTime(this.categoryLevel(key),now,.025);
  this.save();
 }
 settingValue(key,value){return key==='muted'?Boolean(value):key==='profile'?(['balanced','cinema','clear'].includes(value)?value:'balanced'):Math.max(0,Math.min(mixLimit(key),Number(value)||0));}
 set(kind,value){this.settings[kind]=this.settingValue(kind,value);if(this.context)this.applySettings();else this.save();}
 emote(id,duration){
  this.stopEmote();
  if(!this.context||this.paused||this.context.state!=='running'||this.settings.muted)return;
  const output=this.channels.emotes;
  this.emoteStartedAt=this.context.currentTime;
  this.emoteVoice=this.recordings.play('emote-'+id,{gain:.66,output})||playEmoteRhythm(this.context,output,id,duration);
 }
 get emoteElapsed(){return this.emoteVoice?this.context.currentTime-this.emoteStartedAt:null;}
 stopEmote(){this.emoteVoice?.stop();this.emoteVoice=null;}
 carEngine(progress){
  const ctx=this.context;
  if(progress===null||!ctx||this.paused||ctx.state!=='running'||this.settings.muted){
   const voice=this.engine;
   if(!voice)return;
   this.engine=null;
   const now=ctx.currentTime;
   voice.gain.gain.setTargetAtTime(0,now,.038);voice.motor.stop(now+.18);
   return;
  }
  const now=ctx.currentTime;
  if(!this.engine){
   const motor=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   motor.type='sawtooth';motor.frequency.value=42;filter.type='lowpass';filter.frequency.value=180;gain.gain.value=0;
   motor.connect(filter);filter.connect(gain);gain.connect(this.channels.objects);
   motor.onended=()=>{motor.disconnect();filter.disconnect();gain.disconnect();};
   motor.start();this.engine={motor,gain};
  }
  const motion=Math.sin(Math.PI*progress);
  this.engine.motor.frequency.setTargetAtTime(36+motion*17,now,.08);
  this.engine.gain.gain.setTargetAtTime((.028+motion*.068)*(1-.75*progress**5),now,.08);
 }
 rcMotor(speed){
  const ctx=this.context;
  if(speed<=0||!ctx||this.paused||ctx.state!=='running'||this.settings.muted){
   if(this.rcVoice){const {motor,gain}=this.rcVoice;this.rcVoice=null;gain.gain.setTargetAtTime(0,ctx.currentTime,.02);motor.stop(ctx.currentTime+.08);}
   return;
  }
  if(!this.rcVoice){
   const sample=this.recordings?.clipBuffer('rc-motor'),gain=ctx.createGain();
   const motor=sample?ctx.createBufferSource():ctx.createOscillator();
   if(sample){motor.buffer=sample;motor.loop=true;motor.playbackRate.value=.8;}
   else motor.type='triangle';
   gain.gain.value=0;motor.connect(gain);gain.connect(this.channels.objects);
   motor.onended=()=>{motor.disconnect();gain.disconnect();};
   motor.start();this.rcVoice={motor,gain,sampled:!!sample};
  }
  const {motor,gain,sampled}=this.rcVoice;
  const power=Math.min(1,speed/2.5);
  if(sampled)motor.playbackRate.setTargetAtTime(.72+power*.62,ctx.currentTime,.055);
  else motor.frequency.setTargetAtTime(75+power*150,ctx.currentTime,.055);
  gain.gain.setTargetAtTime(sampled?.11+power*.11:.018+power*.032,ctx.currentTime,.055);
 }
 // Optional recorded loops (never synthetic fallback). A slot has at most
 // one active loop; fading an old one does not affect the next voice.
 sampleLoop(slot,id,level=0,rate=1){
  const ctx=this.context,buffer=id&&(this.recordings?.buffers.get('custom:'+id)||this.recordings?.clipBuffer(id));
  const enabled=!!buffer&&!!ctx&&!this.paused&&ctx.state==='running'&&!this.settings.muted&&level>0;
  this.polishLoops??=new Map();let voice=this.polishLoops.get(slot);
  if(voice&&(!enabled||voice.id!==id)){
   this.polishLoops.delete(slot);voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.045);
   try{voice.source.stop(ctx.currentTime+.22);}catch{}voice=null;
  }
  if(!enabled)return;
  if(!voice){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffer;source.loop=true;gain.gain.value=0;source.playbackRate.value=rate;
   source.connect(gain);gain.connect(slot==='heartbeat'?this.channels.alerts:this.channels.objects);source.onended=()=>{source.disconnect();gain.disconnect();};
   source.start();voice={id,source,gain};this.polishLoops.set(slot,voice);
  }
  voice.gain.gain.setTargetAtTime(Math.min(slot==='heartbeat'?.65:.16,Math.max(0,level)),ctx.currentTime,.12);
  voice.source.playbackRate.setTargetAtTime(Math.max(.65,Math.min(1.5,rate)),ctx.currentTime,.09);
 }
 faucet(profile=0){
  const level=typeof profile==='number'?profile:profile.level,impact=typeof profile==='number'?'basin':profile.impact;
  const fill=typeof profile==='number'?0:Math.max(0,Math.min(1,profile.fill||0)),stereo=typeof profile==='number'?0:Math.max(-.85,Math.min(.85,profile.pan||0));
  const ctx=this.context;
  const enabled=ctx?.state==='running'&&!this.paused&&!this.settings.muted&&level>.002&&this.atmosphere?.noise;
  if(!enabled){
   const voice=this.faucetVoice;if(!voice)return;
   this.faucetVoice=null;
   if(ctx){voice.gain.gain.setTargetAtTime(0,ctx.currentTime,.035);try{voice.source.stop(ctx.currentTime+(this.paused?0:.18));}catch{}}
   else{try{voice.source.stop();}catch{}}
   return;
  }
  const recording=this.recordings?.buffers.get('custom:faucet-water');
  // A tap opened before decode finishes should transition from the noise
  // fallback to the authorised recording without a second tap.
  if(this.faucetVoice&&this.faucetVoice.sampled!==!!recording){
   const old=this.faucetVoice;this.faucetVoice=null;
   old.gain.gain.setTargetAtTime(0,ctx.currentTime,.035);try{old.source.stop(ctx.currentTime+.18);}catch{}
  }
  if(!this.faucetVoice){
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
   source.buffer=recording||this.atmosphere.noise;source.loop=true;filter.type=recording?'lowpass':'bandpass';filter.frequency.value=2600;filter.Q.value=.45;gain.gain.value=0;
   source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(this.channels.objects);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect();};
   source.start();this.faucetVoice={source,filter,gain,pan,sampled:!!recording};
  }
  this.faucetVoice.pan.pan.setTargetAtTime(stereo,ctx.currentTime,.10);
  this.faucetVoice.filter.frequency.setTargetAtTime(impact==='glass'?2600+fill*2100:2050,ctx.currentTime,.10);
  this.faucetVoice.filter.Q.setTargetAtTime(impact==='glass'?.65+fill*.55:.48,ctx.currentTime,.10);
  const calibration=recording?(this.recordings.calibration.get('custom:faucet-water')?.gain??1):1;
  this.faucetVoice.gain.gain.setTargetAtTime(Math.min(.40,level*(impact==='glass'?.26-fill*.055:.30)*calibration),ctx.currentTime,.065);
 }
 stopPolishLoops(){for(const slot of this.polishLoops?.keys()||[])this.sampleLoop(slot,null);}
 preparePiano(){
  if(!this.context||this.pianoLoading)return;
  const context=this.context,signal=this.recordings.abort.signal;
  this.pianoLoading=fetch(pianoReference,{signal})
   .then(response=>{if(!response.ok)throw Error('Piano audio unavailable');return response.arrayBuffer();})
   .then(bytes=>context.decodeAudioData(bytes))
   .then(buffer=>{if(!signal.aborted)this.pianoBuffer=buffer;})
   .catch(()=>{if(!signal.aborted)this.pianoLoading=null;});
 }
 stopPiano(){
  this.pianoToken=(this.pianoToken||0)+1;
  if(this.pianoVoice){this.pianoVoice.stop();this.pianoVoice=null;}
  for(const voice of this.pianoNotes||[])voice.stop();
  this.pianoNotes?.clear();
  this.pianoClock=null;
 }
 pianoSegment(start,end,delay=0){
  const context=this.context,token=this.pianoToken;
  if(!context||this.settings.muted)return;
  this.preparePiano();
  void context.resume().then(()=>{
   if(this.context!==context||context.state!=='running'||this.pianoToken!==token||this.settings.muted)return;
   const buffer=this.pianoBuffer;
   if(!buffer||start>=buffer.duration)return;
   const source=context.createBufferSource(),gain=context.createGain(),now=context.currentTime+delay;
   const duration=Math.min(end,buffer.duration)-start;
   source.buffer=buffer;source.connect(gain);gain.connect(this.channels.objects);
   gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.75,now+Math.min(.065,duration*.25));
   gain.gain.setValueAtTime(.75,now+duration-Math.min(.045,duration*.3));
   gain.gain.linearRampToValueAtTime(.0001,now+duration);
   this.pianoVoice=source;
   this.pianoClock={offset:start,startedAt:now,end:start+duration};
   source.onended=()=>{
    if(this.pianoVoice===source)this.pianoVoice=null;
    source.disconnect();gain.disconnect();
   };
   source.start(now,start,duration);
  }).catch(()=>{});
 }
 pianoTime(offset){
  const clock=this.pianoClock;
  if(!this.pianoVoice||clock?.offset!==offset||this.context.currentTime<clock.startedAt)return null;
  return Math.min(clock.end,clock.offset+this.context.currentTime-clock.startedAt);
 }
 intruderChirp(index=0){
  const ctx=this.context,output=this.channels?.emotes;
  if(!ctx||!output||this.paused||this.settings.muted||ctx.state!=='running'||this.sequenceNodes.size>=24)return;
  const now=ctx.currentTime,osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),duration=.065;
  osc.type='sawtooth';osc.frequency.setValueAtTime(125+(index%5)*19,now);osc.frequency.exponentialRampToValueAtTime(68+(index%3)*13,now+duration);
  filter.type='lowpass';filter.frequency.value=1150;filter.Q.value=.8;
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.065,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(filter);filter.connect(gain);gain.connect(output);this.sequenceNodes.add(osc);
  osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();this.sequenceNodes.delete(osc);};
  osc.start(now);osc.stop(now+duration+.01);this.intruderChirps=(this.intruderChirps||0)+1;
 }
 dialogueChirp({frequency,duration,volume}){
  const ctx=this.context,output=this.channels?.emotes;if(!ctx||!output||this.paused||this.settings.muted||ctx.state!=='running')return;
  const now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.value=frequency;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*.7),now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(output);osc.start(now);osc.stop(now+duration+.01);this.sequenceNodes.add(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();this.sequenceNodes.delete(osc);};
 }
 safeKeypad(kind,digit=0,isCurrent=()=>true){
  const ctx=this.context;if(!ctx||this.settings.muted||!this.channels?.objects)return;
  const notes=kind==='success'?[[660,0,.085],[880,.11,.10],[1180,.23,.17]]:
   kind==='error'?[[175,0,.12],[135,.16,.17]]:
   kind==='erase'?[[330,0,.052]]:[[620+Math.max(0,Math.min(9,digit))*38,0,.052]];
  const strike=()=>{
   if(this.context!==ctx||ctx.state!=='running'||this.settings.muted||!isCurrent())return;
   this.lastSafeKeypad=kind;
   for(const [frequency,offset,length] of notes){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+offset;
    osc.type=kind==='error'?'triangle':'sine';osc.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.14,at+.007);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);osc.connect(gain);gain.connect(this.channels.objects);
    this.sequenceNodes.add(osc);osc.onended=()=>{this.sequenceNodes.delete(osc);osc.disconnect();gain.disconnect();};
    osc.start(at);osc.stop(at+length+.01);
   }
  };
  if(ctx.state==='running')strike();else void ctx.resume().then(strike).catch(()=>{});
 }
 resumePiano(){if(this.context&&!this.settings.muted)void this.context.resume().catch(()=>{});}
 pianoReveal(stage){
  const ctx=this.context;
  if(!ctx||ctx.state!=='running'||this.settings.muted)return;
  const output=this.channels.objects;
  if(stage==='drawer'){
   playFoley(ctx,output,this.atmosphere.noise,'window',.18,-.13);
   this.recordings?.play('unlock',{gain:.32,pan:-.13,output});return;
  }
  for(const [i,frequency] of [784,1046.5,1318.5].entries()){
   const at=ctx.currentTime+i*.080,note=ctx.createOscillator(),gain=ctx.createGain();
   note.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.12-i*.02,at+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.48);
   note.connect(gain);gain.connect(output);this.sequenceNodes.add(note);
   note.onended=()=>{note.disconnect();gain.disconnect();this.sequenceNodes.delete(note);};
   note.start(at);note.stop(at+.49);
  }
 }
 piano(index){
  const ctx=this.context,token=this.pianoToken;if(!ctx||this.settings.muted)return;
  const frequency=261.626*2**(index/12);
  const strike=()=>{
   if(this.context!==ctx||ctx.state!=='running'||this.settings.muted||token!==this.pianoToken)return;
   const at=ctx.currentTime;
   this.pianoNotes??=new Set();
   if(this.pianoNotes.size>=48)return;
   const root=PIANO_ROOTS.reduce((nearest,note)=>Math.abs(note-index)<Math.abs(nearest-index)?note:nearest);
   const sample=this.recordings?.buffers.get('upright-'+root);
   if(sample){
    const voice=ctx.createBufferSource(),gain=ctx.createGain();
    voice.buffer=sample;voice.playbackRate.value=2**((index-root)/12);
    gain.gain.value=.52;voice.connect(gain);gain.connect(this.channels.objects);
    this.pianoNotes.add(voice);
    voice.onended=()=>{voice.disconnect();gain.disconnect();this.pianoNotes.delete(voice);};
    voice.start(at);return;
   }
   for(const [multiple,level,decay] of [[1,.13,1.55],[2.005,.045,.84],[3.013,.024,.47],[4.026,.013,.25]]){
    const note=ctx.createOscillator(),gain=ctx.createGain();note.frequency.value=frequency*multiple;
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.009);gain.gain.exponentialRampToValueAtTime(.0001,at+decay);
    note.connect(gain);gain.connect(this.channels.objects);this.pianoNotes.add(note);
    note.onended=()=>{note.disconnect();gain.disconnect();this.pianoNotes.delete(note);};note.start(at);note.stop(at+decay+.02);
   }
  };
  if(ctx.state==='running')strike();else void ctx.resume().then(strike).catch(()=>{});
 }
 // Simple location-dependent stereo and attenuation, including room/floor obstruction.
 effect(kind,origin,listener,occluded=false,{level=1,actor=null,otherRoom=false}={}){
  if(kind==='danger-alert'){this.playDangerAlert();return;}
  const ctx=this.context;if(!ctx||this.paused||ctx.state!=='running'||this.settings.muted)return;
  const output=this.channels[effectChannel(kind)];
  const distance=origin?Math.hypot(origin.x-listener.x,origin.y-listener.y,origin.z-listener.z):0;
  const otherFloor=!!origin&&Math.abs(origin.y-(actor==='pursuer'?(listener.feetY??listener.y):listener.y))>1.85;
  const floorMask=otherFloor?.55:1;
  const safeLevel=Number.isFinite(level)?Math.max(0,Math.min(1.5,level)):0;
  const gain=spatialGain({distance,otherFloor,occluded,level:safeLevel,profile:this.settings.profile});
  if(gain<.0007)return;
  const yaw=listener.yaw||0,dx=origin?origin.x-listener.x:0,dz=origin?origin.z-listener.z:0;
  const stereo=Math.max(-.85,Math.min(.85,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance)));
  const foot=['wood','stair','tile','carpet','grass','stone','dirt'].includes(kind);
  const choose=(prefix,count)=>{this.customIndices??={};const i=this.customIndices[prefix]??0;this.customIndices[prefix]=(i+1)%count;return prefix+(i+1);};
  let custom=foot&&actor==='pursuer'?choose('pursuer-step-',6):foot&&actor==='kitty'&&['wood','stair','tile','carpet'].includes(kind)?choose('kitty-step-',6):
   kind==='clatter'&&!origin?.breaking?choose('object-fall-',4):
   ({'cat':'emy-meow','cat-purr':'emy-purr','matcha-punch':'matcha-punch','matcha-sip':'matcha-sip','drawer-open':'drawer-motion','drawer-close':'drawer-motion','clock-tick':'clock-tick'})[kind];
  const reflection=origin&&!['cat-purr','matcha-sip','clock-tick'].includes(kind)?roomReflection(listener.room):0;
  const cutoff=stepAcoustics({otherFloor,occluded,otherRoom});
  if(custom&&this.recordings?.play?.('custom:'+custom,{gain:gain*(kind==='cat-purr'?1.45:(.92+Math.random()*.16)),pan:stereo,rate:.96+Math.random()*.08,output,cutoff,reflection})){
   if(kind==='cat-purr')this.lastPurr={source:'custom:emy-purr',gain:gain*1.45,count:(this.lastPurr?.count||0)+1};
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  const matchaFoley={
   'matcha-punch':[.15,185,49,900,.78,.009,'triangle'],
   'matcha-flight':[.22,680,155,1250,.23,.032,'sine'],
   'matcha-wall':[.23,128,51,520,.83,.008,'triangle'],
   'matcha-rebound':[.14,210,85,440,.28,.014,'triangle'],
   'matcha-ground':[.30,76,34,190,.64,.013,'triangle'],
   'matcha-thud':[.28,92,38,220,.70,.012,'triangle'],
   'matcha-snore':[.88,67,49,310,.18,.18,'sawtooth'],
   'matcha-wake':[.17,125,196,360,.20,.025,'triangle']
  }[kind];
  if(matchaFoley){
   if(this.sequenceNodes.size>=36)return;
   const [duration,startHz,endHz,cutoff,volume,attack,type]=matchaFoley,at=ctx.currentTime;
   const osc=ctx.createOscillator(),amp=ctx.createGain(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter();
   osc.type=type;osc.frequency.setValueAtTime(startHz,at);osc.frequency.exponentialRampToValueAtTime(endHz,at+duration*.8);
   filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=.6;
   amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,Math.min(.24,gain*volume)),at+attack);amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
   pan.pan.value=stereo;osc.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);this.sequenceNodes.add(osc);
   osc.onended=()=>{this.sequenceNodes.delete(osc);osc.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};osc.start(at);osc.stop(at+duration+.02);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='altar-hiss'&&this.atmosphere?.noise){
   // Short filtered breath from the existing noise buffer; no new asset.
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
   const at=ctx.currentTime;source.buffer=this.atmosphere.noise;source.loop=true;
   filter.type='bandpass';filter.frequency.setValueAtTime(4400,at);filter.frequency.exponentialRampToValueAtTime(1700,at+.42);filter.Q.value=.8;
   amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*.7),at+.05);amp.gain.exponentialRampToValueAtTime(.0001,at+.46);
   pan.pan.value=stereo;source.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);
   this.sequenceNodes.add(source);source.start(at);source.stop(at+.48);
   source.onended=()=>{this.sequenceNodes.delete(source);source.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='altar-record'){
   // Original short, detuned locked-groove motif. No third-party recording,
   // no loop timer. Every voice is tracked and stopped on pause/teardown.
   const start=ctx.currentTime,amp=ctx.createGain(),pan=ctx.createStereoPanner();
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=860;filter.Q.value=.65;
   amp.gain.value=Math.min(.18,gain*.85);pan.pan.value=stereo;
   filter.connect(amp);amp.connect(pan);pan.connect(output);
   let pending=0;
   const voice=(hz,at,len,volume,type='triangle')=>{
    const osc=ctx.createOscillator(),envelope=ctx.createGain();pending++;
    osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.frequency.linearRampToValueAtTime(hz*.94,at+len*.85);
    envelope.gain.setValueAtTime(.0001,at);envelope.gain.exponentialRampToValueAtTime(volume,at+.018);envelope.gain.exponentialRampToValueAtTime(.0001,at+len);
    osc.connect(envelope);envelope.connect(filter);this.sequenceNodes.add(osc);osc.start(at);osc.stop(at+len+.01);
    osc.onended=()=>{this.sequenceNodes.delete(osc);osc.disconnect();envelope.disconnect();if(--pending===0){filter.disconnect();amp.disconnect();pan.disconnect();}};
   };
   for(let i=0;i<3;i++){
    const at=start+i*1.12;voice(196,at+.08,.72,.42);voice(293.66,at+.39,.48,.28);
    voice(1130,at,.055,.35,'sawtooth');
   }
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(/^(fridge|drawer|safe)-(open|close)$/.test(kind)){
   const [type,direction]=kind.split('-'),closing=direction==='close',at=ctx.currentTime;
   const profiles={fridge:[95,420,.32],drawer:[145,310,.24],safe:[180,980,.34]};
   const [low,high,duration]=profiles[type];
   this.impactVoices??=new Set();
   for(const [i,hz] of [low,high].entries()){
    if(this.impactVoices.size>=16)break;
    const osc=ctx.createOscillator(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
    const start=at+(closing?duration*.65:0)+i*.018,end=start+(i?.065:duration*.30);
    osc.type=i?'sine':'triangle';osc.frequency.setValueAtTime(hz,start);
    osc.frequency.exponentialRampToValueAtTime(hz*(closing?.65:.88),end);
    amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*(i?.23:closing?.85:.48)),start+.008);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    pan.pan.value=stereo;osc.connect(amp);amp.connect(pan);pan.connect(output);
    this.impactVoices.add(osc);this.sequenceNodes.add(osc);
    osc.onended=()=>{this.impactVoices.delete(osc);this.sequenceNodes.delete(osc);osc.disconnect();amp.disconnect();pan.disconnect();};
    osc.start(start);osc.stop(end+.01);
   }
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='curtain-slide'||kind==='window-board'){
   if(!this.atmosphere?.noise||this.sequenceNodes.size>=40)return;
   const cloth=kind==='curtain-slide',duration=cloth?.62:.17,at=ctx.currentTime;
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
   source.buffer=this.atmosphere.noise;source.loop=true;filter.type='bandpass';filter.frequency.setValueAtTime(cloth?920:240,at);filter.frequency.exponentialRampToValueAtTime(cloth?420:135,at+duration);filter.Q.value=cloth?.55:2.2;
   amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*(cloth?.6:.55)),at+(cloth?.09:.008));amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
   pan.pan.value=stereo;source.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);
   this.sequenceNodes.add(source);source.onended=()=>{this.sequenceNodes.delete(source);source.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};
   source.start(at);source.stop(at+duration+.01);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(['matcha-scoop','matcha-dust','matcha-pour','matcha-drip','matcha-sip'].includes(kind)){
   if(!this.atmosphere?.noise||this.sequenceNodes.size>=36)return;
   const spec=({'matcha-scoop':[.16,2100,.65],'matcha-dust':[.11,3600,.35],'matcha-pour':[.72,1250,.7],'matcha-drip':[.10,1900,.45],'matcha-sip':[.15,820,.5]})[kind];
   const [duration,hz,volume]=spec,at=ctx.currentTime,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
   source.buffer=this.atmosphere.noise;source.loop=true;filter.type='bandpass';filter.frequency.setValueAtTime(hz,at);filter.frequency.exponentialRampToValueAtTime(hz*.67,at+duration);filter.Q.value=.9;
   amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*volume),at+.025);amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
   pan.pan.value=stereo;source.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);this.sequenceNodes.add(source);source.onended=()=>{this.sequenceNodes.delete(source);source.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};source.start(at);source.stop(at+duration+.01);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='cat-lap'||kind==='water-spill'){
   if(!this.atmosphere?.noise||this.sequenceNodes.size>=40)return;
   const spill=kind==='water-spill',soft=spill&&/fabric|carpet|rug|velvet/.test(origin?.surface||''),duration=spill?.20:.075;
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner(),at=ctx.currentTime;
   source.buffer=this.atmosphere.noise;source.loop=true;filter.type='bandpass';filter.frequency.value=spill?(soft?650:1850):1450;filter.Q.value=spill?.55:.85;
   amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*(spill?(soft?.33:.85):.45)),at+.012);amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
   pan.pan.value=stereo;source.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);
   this.sequenceNodes.add(source);source.onended=()=>{this.sequenceNodes.delete(source);source.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};
   source.start(at);source.stop(at+duration+.01);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='clatter'){
   const material=origin?.material||'ceramic',surface=origin?.surface||'hard';
   const softness=surface==='soft'?.32:surface==='wood'?.72:surface==='metal'?1.06:1;
   // PROVISIONAL crash for falling glass/ceramic: sharp attack, low impact
   // and two bright rattles. No samples/downloads or unbounded timers.
   // It must be audible through nearby walls, without becoming global.
   const activeVoices=this.impactVoices?.size||0;
   const headroom=1/Math.sqrt(1+activeVoices*.35);
   const impact=Math.min(.42,.48/(1+.09*distance*distance)*
    (occluded?.48:1)*(floorMask*.75+.25)*safeLevel*softness)*headroom;
   if(impact<.001)return;
   const now=ctx.currentTime;
   const profiles={
    glass:{tones:[240,2650,3820,5170],tail:.19,spacing:.023},
    ceramic:{tones:[180,1350,2210,3020],tail:.12,spacing:.028},
    metal:{tones:[210,980,1870,2940],tail:.24,spacing:.032},
    wood:{tones:[115,390,720],tail:.075,spacing:.018},
    plastic:{tones:[155,720,1260],tail:.065,spacing:.021},
    fruit:{tones:[95,230],tail:.045,spacing:.012},
    food:{tones:[85,180],tail:.04,spacing:.012},
    egg:{tones:[110,1600,2300],tail:.045,spacing:.014},
    carton:{tones:[125,460],tail:.055,spacing:.015},
    paper:{tones:[160,650],tail:.035,spacing:.012},
    fabric:{tones:[85,180],tail:.035,spacing:.012}
   };
   const breakProfiles={glass:{tones:[310,3050,4810,6350,4030,5520],tail:.22,spacing:.027},ceramic:{tones:[165,970,1830,2830,1550],tail:.13,spacing:.025},egg:{tones:[95,310,1540,2250],tail:.055,spacing:.012}};
   const contactProfiles={glass:{tones:[320,2750],tail:.085,spacing:.014},ceramic:{tones:[210,1420],tail:.07,spacing:.015},egg:{tones:[115,380],tail:.04,spacing:.012}};
   const profile=surface==='soft'?{tones:[100,260],tail:.045,spacing:.012}:(origin?.breaking?breakProfiles[material]:contactProfiles[material])||profiles[material]||profiles.ceramic;
   this.impactVoices??=new Set();
   for(const [i,hz] of profile.tones.entries()){
    if(this.impactVoices.size>=16)break;
    const at=now+i*profile.spacing,osc=ctx.createOscillator(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
    const tail=profile.tail*(i===0?.65:1),pitch=hz*(surface==='wood'?.83:surface==='metal'?1.08:1);
    osc.type=i===0?'triangle':'sine';
    osc.frequency.setValueAtTime(pitch,at);
    osc.frequency.exponentialRampToValueAtTime(pitch*(i===0?.65:material==='metal'?.98:.88),at+tail);
    amp.gain.setValueAtTime(.0001,at);
    amp.gain.exponentialRampToValueAtTime(Math.max(.0002,impact*(i===0?.65:.42/i)),at+.003);
    amp.gain.exponentialRampToValueAtTime(.0001,at+tail);
    pan.pan.value=stereo;osc.connect(amp);amp.connect(pan);pan.connect(output);
    this.impactVoices.add(osc);this.sequenceNodes.add(osc);
    osc.onended=()=>{this.impactVoices.delete(osc);this.sequenceNodes.delete(osc);osc.disconnect();amp.disconnect();pan.disconnect();};
    osc.start(at);osc.stop(at+tail+.01);
   }
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='rc-horn'){
   // PROVISIONAL toy-car horn replaces the old barely audible dual beep.
   // Two close, slightly detuned tones form a short honk with a soft tail.
   const now=ctx.currentTime,level=Math.min(.85,gain*2.3);
   const mix=ctx.createGain(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
   filter.type='lowpass';filter.frequency.value=1600;pan.pan.value=stereo;
   mix.gain.setValueAtTime(.0001,now);
   mix.gain.exponentialRampToValueAtTime(Math.max(.0002,level),now+.026);
   mix.gain.setValueAtTime(Math.max(.0002,level),now+.30);
   mix.gain.exponentialRampToValueAtTime(.0001,now+.58);
   mix.connect(filter);filter.connect(pan);pan.connect(output);
   let ended=0;
   for(const hz of [355,446]){
    const oscillator=ctx.createOscillator(),part=ctx.createGain();
    oscillator.type='sawtooth';oscillator.frequency.setValueAtTime(hz,now);
    oscillator.frequency.linearRampToValueAtTime(hz*.98,now+.35);
    part.gain.value=.45;oscillator.connect(part);part.connect(mix);
    oscillator.onended=()=>{
     oscillator.disconnect();part.disconnect();
     if(++ended===2){mix.disconnect();filter.disconnect();pan.disconnect();}
    };
    oscillator.start(now);oscillator.stop(now+.61);
   }
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(kind==='clock-tick'||kind==='tv-static'||kind==='scratch'){
   playFoley(ctx,output,this.atmosphere.noise,kind,gain*(kind==='clock-tick'?.82:1.7),stereo);
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(this.recordings?.kind(kind,{gain:gain*(kind==='cat-purr'?1.05:1.8),pan:stereo,output,cutoff,reflection,rate:kind==='cat-purr'?1:.96+Math.random()*.08})){if(kind==='cat-purr')this.lastPurr={source:'user-sprite',gain:gain*1.05,count:(this.lastPurr?.count||0)+1};this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;}
  // A missing purr clip uses a short, soft, modulated low-frequency noise,
  // not the generic sawtooth UI chirp. The pet cooldown owns retriggering.
  if(kind==='cat-purr'&&this.atmosphere?.noise){
   const at=ctx.currentTime,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
   source.buffer=this.atmosphere.noise;source.loop=true;filter.type='lowpass';filter.frequency.value=180;filter.Q.value=.8;pan.pan.value=stereo;
   amp.gain.setValueAtTime(0,at);for(let i=1;i<=20;i++)amp.gain.linearRampToValueAtTime(gain*(i%2?.24:.10)*Math.min(1,i/3,(21-i)/4),at+i*.075);amp.gain.linearRampToValueAtTime(0,at+1.65);
   source.connect(filter);filter.connect(amp);amp.connect(pan);pan.connect(output);this.sequenceNodes.add(source);
   source.onended=()=>{this.sequenceNodes.delete(source);source.disconnect();filter.disconnect();amp.disconnect();pan.disconnect();};source.start(at);source.stop(at+1.65);this.lastPurr={source:'procedural',gain,count:(this.lastPurr?.count||0)+1};this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  // Do not substitute artificial pitched tones for missing breathing recordings.
  if(kind==='kitty-breath-calm'||kind==='kitty-breath-fear'||kind==='rc-wheel-wood'||kind==='rc-wheel-tile'||kind==='rc-signal-loss'||kind==='rc-damage'||kind==='inspect-cloth')return;
  if(kind==='house-creak')kind='floor-groan';
  if(kind==='hatch-close')kind='door-close';
  if(kind==='power-cut')kind='latch';
  if(['door','door-open','door-close','floor-groan','stair','wood','latch'].includes(kind)){
   this.foleyVoices??=new Set();if(this.foleyVoices.size>=12)return;
   const voice=spookyFoley(ctx,output,this.atmosphere.noise,kind,gain*(kind.startsWith('door')?2:kind==='floor-groan'?1.5:1),stereo,v=>this.foleyVoices.delete(v));this.foleyVoices.add(voice);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  if(['wood','tile','carpet','grass','dirt','stone','door','drawer','window','latch','cloth','land'].includes(kind)){
   const foley={door:'creak',drawer:'wood',land:'wood'}[kind]||kind;
   playFoley(ctx,output,this.atmosphere.noise,foley,gain*(kind==='carpet'?1.05:2),origin?stereo:(Math.random()-.5)*.18);this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;return;
  }
  const now=ctx.currentTime,vol=ctx.createGain(),pan=ctx.createStereoPanner();
  pan.pan.value=stereo;
  vol.connect(pan);pan.connect(output);
  const oscillator=ctx.createOscillator();oscillator.type=kind==='footstep'||kind==='cat'?'triangle':kind==='pickup'||kind==='rc-beep'?'sine':'sawtooth';
  const base={footstep:95,door:185,drawer:215,pickup:490,light:660,note:380,creak:78,click:425,hide:160,bed:120}[kind]||280;
  const variation=kind==='footstep'?(Math.random()-.5)*20:(Math.random()-.5)*8;
  const duration=kind==='cat'?.42:kind==='rc-beep'?.27:kind==='creak'?.34:kind==='footstep'?.12:.18;
  if(kind==='cat'){
   oscillator.frequency.setValueAtTime(615,now);
   oscillator.frequency.exponentialRampToValueAtTime(815,now+.11);
   oscillator.frequency.exponentialRampToValueAtTime(400,now+.37);
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;
  }else if(kind==='rc-beep'){
   oscillator.frequency.setValueAtTime(880,now);
   oscillator.frequency.setValueAtTime(1046.5,now+.15);
   this.lastEffect=kind;this.effectCount=(this.effectCount||0)+1;
  }else{
   oscillator.frequency.setValueAtTime(base+variation,now);
   oscillator.frequency.exponentialRampToValueAtTime(Math.max(30,(base+variation)*.7),now+.13);
  }
  vol.gain.setValueAtTime(.0001,now);vol.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),now+.012);
  vol.gain.exponentialRampToValueAtTime(.0001,now+duration);
  if(kind==='rc-beep'){
   vol.gain.exponentialRampToValueAtTime(.0001,now+.11);
   vol.gain.setValueAtTime(.0001,now+.145);
   vol.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*.75),now+.165);
  }
  oscillator.connect(vol);oscillator.start(now);oscillator.stop(now+duration+.02);
  oscillator.onended=()=>{oscillator.disconnect();vol.disconnect();pan.disconnect();};
 }
 matchaActivation(){
  const ctx=this.context;if(!ctx||this.paused||ctx.state!=='running'||this.settings.muted||this.sequenceNodes.size>28)return;
  const notes=[72,76,79,84,88],output=this.channels.alerts;
  if(this.recordings?.play?.('custom:matcha-bonus',{gain:.75,output}))return;
  for(let i=0;i<notes.length;i++){const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+i*.085;
   osc.type=i===4?'sine':'triangle';osc.frequency.value=440*Math.pow(2,(notes[i]-69)/12);
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(i===4?.105:.065,at+.018);gain.gain.exponentialRampToValueAtTime(.0001,at+.36);
   osc.connect(gain);gain.connect(output);this.sequenceNodes.add(osc);osc.onended=()=>{this.sequenceNodes.delete(osc);osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+.38);
  }
 }
 sequence(kind,loud=false){const ctx=this.context;if(!ctx||this.paused||ctx.state!=='running'||this.settings.muted)return;const output=this.channels[effectChannel(kind)];if(this.recordings?.kind(kind,{gain:kind==='notification'?(loud?.68:.30):.38,output}))return;for(let i=0;i<3;i++){const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+i*(kind==='keys'?.11:.28);osc.type=kind==='keys'?'sine':'triangle';osc.frequency.setValueAtTime(kind==='keys'?1700+i*330:85,at);osc.frequency.exponentialRampToValueAtTime(kind==='keys'?1100:38,at+.12);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(kind==='keys'?.14:.50,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+.17);osc.connect(gain);gain.connect(output);osc.start(at);osc.stop(at+.2);this.sequenceNodes.add(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();this.sequenceNodes.delete(osc);};}}
 setCaptureQuiet(quiet,occluded=false){
  if(this.captureQuiet===quiet&&this.captureOccluded===occluded)return;
  this.captureQuiet=quiet;
  this.captureOccluded=occluded;
  this.updateRoomAcoustics();
 }
 setHideQuiet(quiet){if(this.hideQuiet===quiet)return;this.hideQuiet=quiet;this.updateRoomAcoustics();}
 updateRoomAcoustics(immediate=false){
  if(!this.roomBus||!this.roomFilter)return;
  const {currentTime,sampleRate}=this.context;
  const occluded=this.captureQuiet&&this.captureOccluded;
  const level=occluded?.08:this.captureQuiet?.26:this.hideQuiet?.025:1;
  const cutoff=occluded?370:this.captureQuiet?1460:this.hideQuiet?900:sampleRate*.48;
  for(const [parameter,target] of [[this.roomBus.gain,level],[this.roomFilter.frequency,cutoff]]){
   parameter.cancelScheduledValues(currentTime);
   if(immediate)parameter.setValueAtTime(target,currentTime);
   else parameter.setTargetAtTime(target,currentTime,this.captureQuiet?.12:this.hideQuiet?.35:.40);
  }
 }
 captureCue(kind,pan=0){
  const ctx=this.context;
  if(!ctx||ctx.state!=='running'||this.paused||this.settings.muted)return;
  if(kind==='capture-reveal'){
   this.captureScream??=buildCaptureScream(ctx);
   const source=ctx.createBufferSource(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();
   source.buffer=this.captureScream;gain.gain.value=2.38;
   stereo.pan.value=pan;source.connect(gain);gain.connect(stereo);stereo.connect(this.channels.alerts);
   this.sequenceNodes.add(source);
   source.onended=()=>{source.disconnect();gain.disconnect();stereo.disconnect();this.sequenceNodes.delete(source);};
   source.start();
   return;
  }
  this.foleyVoices??=new Set();
  const level=captureLevels[kind];
  if(level===undefined)return;
  const voice=spookyFoley(ctx,this.channels.alerts,this.atmosphere.noise,kind,level,pan,v=>this.foleyVoices.delete(v));
  this.foleyVoices.add(voice);
 }
 // A small original music-box tune for the phone. Reuse the house audio
 // context and music bus; no autoplay, streaming or extra AudioContext.
 setPhoneMusic(enabled){this.phoneMusicWanted=!!enabled;this.stopPhoneMusic();if(enabled&&!this.paused){if(this.context?.state==='running')this.startPhoneMusic();else void this.start().then(()=>{if(this.phoneMusicWanted&&!this.paused)this.startPhoneMusic();});}return this.phoneMusicWanted;}
 startPhoneMusic(){
  if(!this.phoneMusicWanted||this.phoneMusicTimer!=null||!this.context||this.paused)return;
  const ctx=this.context,notes=[72,76,79,76,74,77,81,77,71,74,79,74,72,76,79,84];let next=ctx.currentTime+.03,index=0;
  const tick=()=>{if(this.context!==ctx||ctx.state!=='running'||this.paused)return;while(next<ctx.currentTime+.15){
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=440*Math.pow(2,(notes[index++%notes.length]-69)/12);gain.gain.setValueAtTime(.0001,next);gain.gain.exponentialRampToValueAtTime(.18,next+.012);gain.gain.exponentialRampToValueAtTime(.0001,next+.31);osc.connect(gain);gain.connect(this.recordedMusicBus||this.musicBus);osc.start(next);osc.stop(next+.33);(this.phoneMusicVoices??=new Set()).add(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();this.phoneMusicVoices?.delete(osc);};next+=.30;
  }};
  tick();this.phoneMusicTimer=window.setInterval(tick,75);
 }
 stopPhoneMusic(){if(this.phoneMusicTimer!=null){window.clearInterval(this.phoneMusicTimer);this.phoneMusicTimer=null;}for(const node of this.phoneMusicVoices||[])try{node.stop();}catch{}this.phoneMusicVoices?.clear();}
 pause(){this.stopPhoneMusic();this.paused=true;this.carEngine(null);this.rcMotor(0);this.faucet(0);this.stopPolishLoops();this.recordings?.pause(this.emoteVoice);this.stopMusic();for(const node of this.sequenceNodes||[])try{node.stop();}catch{}for(const voice of this.foleyVoices||[])voice.stop();this.atmosphere?.pause();try{if(this.context?.state==='running')void this.context.suspend().catch(()=>{});}catch{}}
 async resume(){
  const ctx=this.context;if(!ctx)return false;
  this.paused=false;
  try{
   await ctx.resume();
   if(this.context!==ctx)return false;
   if(this.paused){if(ctx.state==='running')await ctx.suspend();return false;}
   if(ctx.state!=='running')return false;
   this.atmosphere?.resume();this.startMusic();this.startPhoneMusic();this.recordings?.setMood(this.scoreMood);
   return true;
  }catch{return false;}
 }
 destroy(){this.phoneMusicWanted=false;this.stopPhoneMusic();this.stopPiano();this.stopEmote();this.pause();this.recordings?.destroy();this.atmosphere?.destroy();this.atmosphere=null;this.ambientNodes=[];if(this.context){void this.context.close().catch(()=>{});this.context=null;}}
}
