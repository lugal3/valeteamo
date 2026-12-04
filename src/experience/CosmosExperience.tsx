import {useCallback,useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {useMenuPad} from '../use-menu-pad';
import {startStagePreload,promoteStagePreload} from '../staged-preload.js';
import {CosmosCanvas} from './CosmosCanvas';
import {VideoGalaxyCanvas} from './VideoGalaxyCanvas';
import {InteractivePostcard} from './InteractivePostcard';
import {GalaxyCouple} from './ReferenceCharacters';
import {createPreviewBridge} from './game-bridge';
import {hasCompletedEpilogue} from '../demo/epilogue-progress.js';
import {CAMPAIGN_SLOTS,campaignStorage,selectCampaignSlot,lastCampaignSlot,type CampaignSlot} from '../demo/campaign-slots.js';
import {CampaignAlbumView} from '../demo/CampaignAlbumView';
import {SlotCard,SlotManagement} from './SlotManagement';
import {GalaxyExtras,type ExtraStar} from './GalaxyExtras';
import {hasOpenedAdventure,rememberAdventureOpened} from './making-of-entry.js';
import type {ReplayChapter} from '../demo/slot-management.js';
import {rememberGalaxyOpened} from './galaxy-entry.js';
import {RESCUE_SAVE_KEY,parseRescue} from '../demo/progression.js';
import {PROLOGUE_SAVE_KEY,parsePrologue} from '../demo/prologue-story.js';
import {ASSET_GUIDE,DEFAULT_PALETTE,MEMORIES,PALETTES,UNLOCK_AT,countdownParts,secondsUntil,type CosmosPalette,type CosmosScene,type GalaxyMemory,type Quality} from './cosmos-config';
import './cosmos.css';
import './video-reference.css';

import {requestTestAccess} from '../test-access.js';
type Props={onAdmin?:()=>void;preview?:boolean;startAt?:CosmosScene;onExit:()=>void;onEnterGame?:(replay?:ReplayChapter)=>void};
function Particles(){return <div className="cosmos-sparks" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:((i*37+17)%100)+'%',top:((i*53+11)%100)+'%',animationDelay:(-i*.37)+'s',animationDuration:(3+i%5)+'s'}}/>)}</div>;}
function PhotoPlaceholder({label,portrait=false}:{label:string;portrait?:boolean}){
 return <div className={'cosmos-photo-placeholder'+(portrait?' portrait':'')} role="img" aria-label={'Espacio para '+label}>
  <GalaxyCouple className="cosmos-placeholder-couple"/>
  <div className="cosmos-photo-caption"><span aria-hidden="true">✧</span><strong>{label}</strong><small>IMAGEN POR AÑADIR</small></div>
 </div>;
}
const galaxyAudioAssets=import.meta.glob<string>('../lab/audio/custom/galaxy-space.{ogg,m4a}',{eager:true,query:'?url',import:'default'});
function useAmbientSound(scene:CosmosScene){
 const context=useRef<AudioContext|null>(null),oscillators=useRef<OscillatorNode[]>([]);
 const master=useRef<GainNode|null>(null),synthetic=useRef<GainNode|null>(null),recorded=useRef<GainNode|null>(null);
 const loading=useRef<AbortController|null>(null),source=useRef<AudioBufferSourceNode|null>(null),sceneRef=useRef(scene),activated=useRef(false);
 sceneRef.current=scene;
 const [enabled,setEnabled]=useState(false);
 const sync=useCallback(()=>{
  const ctx=context.current;if(!ctx)return;
  const useRecording=!!recorded.current&&['loading','galaxy','memory','letter'].includes(sceneRef.current);
  synthetic.current?.gain.setTargetAtTime(useRecording?0:1,ctx.currentTime,.5);
  recorded.current?.gain.setTargetAtTime(useRecording?.85:0,ctx.currentTime,.5);
 },[]);
 const toggle=useCallback(()=>{
  activated.current=true;
  if(enabled){master.current?.gain.setTargetAtTime(0,context.current?.currentTime??0,.2);setEnabled(false);return;}
  try{
   if(!context.current){
    const ctx=new AudioContext(),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),fallback=ctx.createGain();
    filter.type='lowpass';filter.frequency.value=750;gain.gain.value=0;
    filter.connect(fallback);fallback.connect(gain);gain.connect(ctx.destination);
    [110,164.81,220].forEach((freq,i)=>{
     const osc=ctx.createOscillator(),voice=ctx.createGain();osc.type=i===1?'triangle':'sine';osc.frequency.value=freq;
     voice.gain.value=i===0?.12:i===1?.055:.028;
     osc.connect(voice);voice.connect(filter);osc.start();oscillators.current.push(osc);
    });
    context.current=ctx;master.current=gain;synthetic.current=fallback;
    const controller=new AbortController();loading.current=controller;
    void (async()=>{
     for(const ext of ['ogg','m4a']){
      const url=galaxyAudioAssets['../lab/audio/custom/galaxy-space.'+ext];if(!url)continue;
      try{
       const response=await fetch(url,{signal:controller.signal});if(!response.ok)continue;
       const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
       if(controller.signal.aborted||context.current!==ctx)return;
       const loop=ctx.createBufferSource(),volume=ctx.createGain();loop.buffer=buffer;loop.loop=true;volume.gain.value=0;
       loop.connect(volume);volume.connect(gain);source.current=loop;recorded.current=volume;loop.start();sync();return;
      }catch{if(controller.signal.aborted)return;}
     }
    })();
   }
   void context.current.resume().catch(()=>{});
   master.current?.gain.setTargetAtTime(.45,context.current.currentTime,.8);setEnabled(true);sync();
  }catch{setEnabled(false);}
 },[enabled,sync]);
 // Start only on a genuine interaction, never autoplay from a timer.
 useEffect(()=>{
  const start=()=>{if(!activated.current)toggle();};
  window.addEventListener('pointerdown',start);window.addEventListener('keydown',start);
  return()=>{window.removeEventListener('pointerdown',start);window.removeEventListener('keydown',start);};
 },[toggle]);
 useEffect(()=>{
  if(!context.current)return;
  const frequency=scene==='suspense'?[82.4,116.5,123.5]:scene==='finale'?[130.81,164.81,261.63]:[110,164.81,220];
  oscillators.current.forEach((osc,i)=>osc.frequency.setTargetAtTime(frequency[i],context.current!.currentTime,.8));sync();
 },[scene,sync]);
 useEffect(()=>{
  const hidden=()=>{const ctx=context.current;if(!ctx)return;if(document.hidden)void ctx.suspend().catch(()=>{});else if(enabled)void ctx.resume().catch(()=>{});};
  document.addEventListener('visibilitychange',hidden);
  return ()=>document.removeEventListener('visibilitychange',hidden);
 },[enabled]);
 useEffect(()=>()=>{loading.current?.abort();try{source.current?.stop();}catch{}oscillators.current.forEach(osc=>{try{osc.stop();}catch{}});void context.current?.close();context.current=null;},[]);
 return {enabled,toggle};
}
export default function CosmosExperience({preview=false,startAt='countdown',onExit,onEnterGame,onAdmin}:Props){
 const [scene,setScene]=useState<CosmosScene>(startAt);
 const [finishedJourney]=useState(()=>!preview&&CAMPAIGN_SLOTS.some(slot=>{try{return hasCompletedEpilogue(campaignStorage(slot));}catch{return false;}}));
 const slotLabel=(slot:1|2|3)=>{try{const storage=campaignStorage(slot),rescue=parseRescue(storage.getItem(RESCUE_SAVE_KEY)),prologue=parsePrologue(storage.getItem(PROLOGUE_SAVE_KEY));return hasCompletedEpilogue(storage)?'Picnic · aventura completada':rescue.rescued?'Epílogo · continuar':rescue.house?'La casa · continuar':prologue.stage!=='intro'?'Prólogo 2D · continuar':'Nueva aventura';}catch{return 'Guardado no disponible';}};
 const [palette,setPalette]=useState<CosmosPalette>(DEFAULT_PALETTE);
 const [quality,setQuality]=useState<Quality>('auto');
 const [clock,setClock]=useState(()=>secondsUntil());
 const [giftOpening,setGiftOpening]=useState(false);
 const [arrivalReady,setArrivalReady]=useState(false);
 const [gearOpen,setGearOpen]=useState(false);
 const [heartMenuOpen,setHeartMenuOpen]=useState(false);
 const [extraPanel,setExtraPanel]=useState<ExtraStar|null>(null);
 const [makingUnlocked,setMakingUnlocked]=useState(()=>preview||hasOpenedAdventure());
 const closeExtra=()=>{setExtraPanel(null);};
 const openExtra=(star:ExtraStar)=>{if(heartMenuOpen||heartApproaching||enteringAdventure||gearOpen||installOpen||extraPanel||approachTimer.current!==undefined)return;setExtraPanel(star);};
 const [heartApproaching,setHeartApproaching]=useState(false);
 const [enteringAdventure,setEnteringAdventure]=useState(false);
 const [lastSlot]=useState(()=>lastCampaignSlot());
 const approachTimer=useRef<number|undefined>(undefined);
 const enterTimer=useRef<number|undefined>(undefined);
 const [albumSlot,setAlbumSlot]=useState<CampaignSlot|null>(null);
 const [manageSlot,setManageSlot]=useState<CampaignSlot|null>(null);
 const [replaySignal,setReplaySignal]=useState(0);
 const [skipSignal,setSkipSignal]=useState(0);
 const [installOpen,setInstallOpen]=useState(false);
 const [letterOpen,setLetterOpen]=useState(false);
 const root=useRef<HTMLElement>(null);
 const [selected,setSelected]=useState<GalaxyMemory>(MEMORIES.find(m=>m.id==='cartas')!);
 const [seen,setSeen]=useState<string[]>([]);
 const timeout=useRef<number|undefined>(undefined);
 const {enabled:audioEnabled,toggle:toggleAudio}=useAmbientSound(scene);
 const reading=scene==='memory'||scene==='letter';
 const warmGarden=!preview&&!enteringAdventure&&!heartMenuOpen&&!heartApproaching&&!gearOpen&&!installOpen&&extraPanel===null&&albumSlot===null&&manageSlot===null&&(reading||scene==='galaxy'&&arrivalReady);
 useEffect(()=>{if(warmGarden)return startStagePreload('garden');},[warmGarden,scene]);
 useEffect(()=>{
  const tick=()=>setClock(secondsUntil());
  const timer=window.setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick);};
 },[]);
 useEffect(()=>()=>{window.clearTimeout(timeout.current);window.clearTimeout(approachTimer.current);window.clearTimeout(enterTimer.current);},[]);
 const colors=PALETTES[palette];
 const vars={'--cx-pink':colors.pink,'--cx-purple':colors.purple,'--cx-blue':colors.blue,'--cx-gold':colors.gold,'--cx-dark':colors.dark} as CSSProperties;
 const enterGame=useCallback((replay?:ReplayChapter)=>{
  if(enterTimer.current!==undefined)return;
  promoteStagePreload('garden');setEnteringAdventure(true);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  enterTimer.current=window.setTimeout(()=>{if(!preview){rememberAdventureOpened();setMakingUnlocked(true);}createPreviewBridge(()=>{onEnterGame?onEnterGame(replay):onExit();}).send({type:'OPEN_GAME',entry:'rescue-prologue',profile:preview?'demo':'birthday'});},reduced?0:600);
 },[onEnterGame,onExit,preview]);
 const openHeart=()=>{if(approachTimer.current!==undefined||enterTimer.current!==undefined)return;setGearOpen(false);setHeartApproaching(true);approachTimer.current=window.setTimeout(()=>{approachTimer.current=undefined;setHeartApproaching(false);setHeartMenuOpen(true);},window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:420);};
 const returnGalaxy=()=>{window.clearTimeout(approachTimer.current);approachTimer.current=undefined;setHeartApproaching(false);setHeartMenuOpen(false);setArrivalReady(false);setReplaySignal(n=>n+1);setScene('loading');};
 const replayGift=()=>{setHeartMenuOpen(false);setArrivalReady(false);setGiftOpening(false);setScene('gift');};
 const openGift=()=>{
  if(giftOpening)return;setGiftOpening(true);
  window.clearTimeout(timeout.current);
  timeout.current=window.setTimeout(()=>{setScene('intro');setGiftOpening(false);},1550);
 };
 const selectMemory=useCallback((memory:GalaxyMemory)=>{
  if(!preview&&memory.id!=='cartas')return;
  setHeartMenuOpen(false);
  setGearOpen(false);
  setSelected(memory);setSeen(v=>v.includes(memory.id)?v:[...v,memory.id]);setLetterOpen(false);setScene('memory');
 },[preview]);
 const parts=useMemo(()=>countdownParts(clock),[clock]);
 const isGalaxy=scene==='galaxy';
 const isVideoCosmos=scene==='loading'||scene==='galaxy';
 const arrivalComplete=useCallback(()=>{
  setArrivalReady(true);
  if(!preview){try{rememberGalaxyOpened(window.localStorage);}catch{}}
  // Same live canvas continues when the loading scene turns into galaxy.
  setScene(current=>current==='loading'?'galaxy':current);
 },[preview]);
 const enterFromVideo=()=>{
  setHeartMenuOpen(false);
  setGearOpen(false);
  window.clearTimeout(timeout.current);
  setArrivalReady(false);
  setReplaySignal(n=>n+1);
  setScene('loading');
 };
 const skipVideo=()=>{
  setHeartMenuOpen(false);
  setGearOpen(false);
  setSkipSignal(n=>n+1);
  setArrivalReady(true);
  setScene('galaxy');
 };
 const openPreviewScene=(next:CosmosScene)=>{
  setHeartMenuOpen(false);
  setGearOpen(false);
  window.clearTimeout(timeout.current);setGiftOpening(false);
  if(next==='galaxy'||next==='loading'){
   setArrivalReady(false);
   setReplaySignal(n=>n+1);
  }
  setScene(next);
 };
 const replayTunnel=()=>{
  setHeartMenuOpen(false);
  setGearOpen(false);
  setArrivalReady(false);
  setReplaySignal(n=>n+1);
  setScene('loading');
 };
 const leave=()=>{setHeartMenuOpen(false);setGearOpen(false);window.clearTimeout(timeout.current);onExit();};
 useMenuPad(root,{page:scene+':'+heartMenuOpen+':'+gearOpen+':'+installOpen+':'+albumSlot+':'+manageSlot+':'+extraPanel,preferred:heartMenuOpen&&!preview&&albumSlot===null&&manageSlot===null?'[data-save-slot="'+lastSlot+'"]':scene==='galaxy'&&!heartMenuOpen&&!gearOpen?'[data-galaxy-target=heart]':'',back:()=>{if(extraPanel){const nested=root.current?.querySelector<HTMLDialogElement>('.vt-extra-panel dialog[open]');if(nested)nested.close();else closeExtra();}else if(installOpen)setInstallOpen(false);else if(manageSlot!==null)setManageSlot(null);else if(albumSlot!==null)setAlbumSlot(null);else if(heartMenuOpen)setHeartMenuOpen(false);else if(gearOpen)setGearOpen(false);else if(scene==='letter'||scene==='memory'||scene==='gift'||scene==='intro')returnGalaxy();else if(preview)leave();},sample:pad=>{if(extraPanel){if(pad.pressed[4]||pad.pressed[5])root.current?.querySelector('.vt-extra-panel')?.dispatchEvent(new CustomEvent('vt-extra-step',{detail:pad.pressed[5]?1:-1}));return;}if(scene==='galaxy'&&arrivalReady&&!heartMenuOpen&&!gearOpen){root.current?.querySelector('canvas.cosmos-video-canvas')?.dispatchEvent(new CustomEvent('vt-galaxy-orbit',{detail:{x:pad.aimX,y:pad.aimY,zoom:Number(!!pad.buttons[7])-Number(!!pad.buttons[6])}}));}if(scene==='letter'&&Math.hypot(pad.aimX,pad.aimY)>.25)root.current?.querySelector('.cx-postcard-object')?.dispatchEvent(new CustomEvent('vt-postcard-orbit',{detail:{x:pad.aimX,y:pad.aimY}}));}});
 return <main ref={root} data-visual-version="directional-tunnel-v3" className={'cosmos-experience cosmos-'+scene+' cosmos-palette-'+palette+(heartApproaching?' cosmos-heart-approach':'')+(enteringAdventure?' cosmos-enter-adventure':'')} style={vars}>
  {!isVideoCosmos&&<CosmosCanvas interactive={false} quality={quality}/>}
  <VideoGalaxyCanvas visible={isVideoCosmos} interactive={isGalaxy&&arrivalReady&&!heartMenuOpen&&!gearOpen&&!installOpen&&!heartApproaching&&!enteringAdventure&&extraPanel===null} completedJourney={finishedJourney} makingUnlocked={makingUnlocked} onExtraSelect={openExtra}
   quality={quality} palette={palette} onSelect={selectMemory} onHeartSelect={openHeart}
   onArrivalComplete={arrivalComplete} startCompleted={arrivalReady}
   replaySignal={replaySignal} skipSignal={skipSignal}/>
  <div className="cosmos-vignette" aria-hidden="true"/><Particles/>{enteringAdventure&&<div className="cosmos-heart-transition" role="status" aria-label="Entrando en la aventura">♡</div>}
  {preview&&extraPanel===null&&<>
   {gearOpen&&<div className="cosmos-gear-dismiss" onClick={()=>setGearOpen(false)} aria-hidden="true"/>}
   <div className="cosmos-gear-wrap">
    <button type="button" className="cosmos-gear-button" onClick={()=>setGearOpen(v=>!v)}
     aria-label="Ajustes de la galaxia" aria-controls="cosmos-gear-panel" aria-expanded={gearOpen}
     title="Pruebas y opciones">
     <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.1 2.6h3.8l.6 2.1 1.9.8 1.9-1.1 2.7 2.7-1.1 1.9.8 1.9 2.1.6v3.8l-2.1.6-.8 1.9 1.1 1.9-2.7 2.7-1.9-1.1-1.9.8-.6 2.1h-3.8l-.6-2.1-1.9-.8-1.9 1.1-2.7-2.7 1.1-1.9-.8-1.9-2.1-.6v-3.8l2.1-.6.8-1.9-1.1-1.9 2.7-2.7 1.9 1.1 1.9-.8z"/><circle cx="12" cy="12" r="3.3"/></svg>
    </button>
    {gearOpen&&<aside id="cosmos-gear-panel" className="cosmos-gear-panel" aria-label="Controles y pruebas">
     <div className="cosmos-gear-panel-header"><strong>Universo</strong><button type="button" onClick={()=>setGearOpen(false)} aria-label="Cerrar opciones">×</button></div>
     <p>Arrastra para girar · pellizca o usa la rueda para acercarte.</p>
     <button onClick={replayTunnel}>↻ Repetir túnel y formación</button>
     <button onClick={()=>{setGearOpen(false);setHeartMenuOpen(true);}}>♡ Abrir corazón</button>
     {scene==='loading'&&<button onClick={skipVideo}>✧ Ir a la galaxia</button>}
     <div className="cosmos-gear-divider"/>
     <span className="cosmos-gear-subhead">Recuerdos</span>
     <div className="cosmos-gear-memory-list">
      {MEMORIES.map(memory=><button key={memory.id} onClick={()=>selectMemory(memory)}>{memory.title}{seen.includes(memory.id)?' · visto':''}</button>)}
     </div>
     <div className="cosmos-gear-divider"/>
     <button onClick={()=>{setGearOpen(false);setScene('suspense');}}>Continuar la historia</button>
     {preview&&<><span className="cosmos-gear-subhead">Pruebas</span><div className="cosmos-gear-scene-list">
      {(['countdown','gift','intro','loading','galaxy','suspense','finale'] as const).map(s=><button key={s} onClick={()=>openPreviewScene(s)}>{({countdown:'Contador',gift:'Regalo',intro:'Inicio',loading:'Túnel',galaxy:'Galaxia',suspense:'Misterio',finale:'Final'})[s]}</button>)}
     </div></>}
     <span className="cosmos-gear-subhead">Pantalla y sonido</span>
     <button onClick={toggleAudio}>{audioEnabled?'♪ Silenciar ambiente':'♪ Activar ambiente'}</button>
     <button onClick={()=>setInstallOpen(true)}>iPhone · Pantalla completa</button>
     <label className="cosmos-gear-label">Paleta
      <select aria-label="Paleta visual" value={palette} onChange={e=>setPalette(e.target.value as CosmosPalette)}><option value="rosado">Rosado</option><option value="aurora">Aurora</option><option value="medianoche">Medianoche</option></select>
     </label>
     <label className="cosmos-gear-label">Calidad
      <select aria-label="Calidad gráfica" value={quality} onChange={e=>setQuality(e.target.value as Quality)}><option value="auto">Automática</option><option value="suave">Ligera</option><option value="alta">Alta</option></select>
     </label>
     <button className="cosmos-gear-exit" onClick={leave}>← Volver al menú de pruebas</button>
    </aside>}
   </div>
  </>}


  {scene==='countdown'&&<section className="cosmos-content cosmos-countdown-content" aria-labelledby="cx-title">
   <span className="cosmos-kicker">✦ ALGO MÁGICO ESTÁ POR COMENZAR ✦</span>
   <h1 id="cx-title">Hay momentos que<br/><em>merecen un universo.</em></h1>
   <p className="cosmos-subtitle">Cada estrella guarda una historia. La nuestra empieza aquí.</p>
   <div className="cosmos-countdown-clock" role="timer" aria-label="Tiempo restante hasta el 5 de diciembre de 2026">
    {parts.map((p,i)=><div className="cosmos-number-card" key={p.name} style={{'--card-index':i} as CSSProperties}>
     <strong key={p.value}>{String(p.value).padStart(2,'0')}</strong><span>{p.name}</span>
    </div>)}
   </div>
   <div className="cosmos-countdown-footer"><span>05 DICIEMBRE 2026 · SANTIAGO</span><span className="cosmos-celestial-divider">✧</span><span>00:00 HRS</span></div>
   {preview?<button className="cosmos-cta" onClick={()=>setScene('gift')}>Simular desbloqueo <span>↗</span></button>:clock===0?<button className="cosmos-cta" onClick={()=>setScene('gift')}>Abrir la sorpresa <span>↗</span></button>:null}
   {preview&&<small className="cosmos-dev-label">MODO LP · EL CONTADOR REAL SIGUE FUNCIONANDO</small>}
  </section>}

  {scene==='gift'&&<section className="cosmos-content cosmos-gift-content" aria-labelledby="cx-gift-title">
   <span className="cosmos-kicker">CAPÍTULO I · UN REGALO DEL UNIVERSO</span>
   <h1 id="cx-gift-title">Hay algo <em>para ti.</em></h1>
   <p className="cosmos-subtitle">No es solo un regalo. Es un pequeño universo de recuerdos.</p>
   <button type="button" className={'cosmos-gift-object'+(giftOpening?' opening':'')} onClick={openGift} disabled={giftOpening} aria-label="Abrir la caja de regalo">
    <span className="cosmos-gift-aura"/><span className="cosmos-gift-orbit first"/><span className="cosmos-gift-orbit second"/>
    <span className="cosmos-gift-box"><span className="cosmos-gift-lid"/><span className="cosmos-gift-ribbon-v"/><span className="cosmos-gift-ribbon-h"/><span className="cosmos-gift-bow">♡</span></span>
    <span className="cosmos-gift-core">✦</span>
   </button>
   <button type="button" className="cosmos-cta" disabled={giftOpening} onClick={openGift}>{giftOpening?'Abriendo nuestro universo…':'Toca para abrir'} <span>✦</span></button>
   {giftOpening&&<button className="cosmos-skip" onClick={()=>{window.clearTimeout(timeout.current);setGiftOpening(false);setScene('intro');}}>Omitir animación</button>}
   <span className="cosmos-micro">UN PEQUEÑO INSTANTE DE MAGIA</span>
  </section>}

  {scene==='intro'&&<section className="video-reference-intro" aria-labelledby="video-reference-title">
   <div className="video-reference-intro-haze" aria-hidden="true"/>
   <div className="video-reference-intro-card">
    <span className="video-intro-tiny-heart" aria-hidden="true">♥</span>
    <h1 id="video-reference-title">Una Galaxia de<br/>Amor para Ti</h1>
    <GalaxyCouple/>
    <p>FELIZ CUMPLEAÑOS, MI VIDA</p>
    <button type="button" className="video-reference-enter" onClick={enterFromVideo}>ENTRAR A NUESTRO UNIVERSO <span>✧</span></button>
   </div>
   {preview&&<button type="button" className="video-reference-replay" onClick={()=>setScene('gift')}>← Volver al regalo</button>}
  </section>}

  {/* La llegada se dibuja sin recuadro de carga: deja el túnel completamente visible. */}

  {scene==='galaxy'&&arrivalReady&&<><span className="cosmos-screenreader" aria-live="polite">Galaxia interactiva. Explora la aventura, la carta, Making of y Portadas.</span>{!heartMenuOpen&&!gearOpen&&extraPanel===null&&<nav className="galaxy-pad-targets" data-pad-order="horizontal" aria-label="Recuerdos disponibles"><button data-galaxy-target="heart" disabled={heartApproaching||enteringAdventure} onClick={openHeart}>♡ {finishedJourney?'Nuestra aventura':'Aventura'}</button><button data-galaxy-target="letter" disabled={heartApproaching||enteringAdventure} onClick={()=>selectMemory(MEMORIES.find(m=>m.id==='cartas')!)}>✉ Carta de Robin</button><button data-galaxy-target="making-of" disabled={heartApproaching||enteringAdventure} onClick={()=>openExtra('making-of')}>{makingUnlocked?'✦':'🔒'} Making of</button><button data-galaxy-target="portadas" disabled={heartApproaching||enteringAdventure} onClick={()=>openExtra('portadas')}>✧ Portadas</button><button data-galaxy-target="gift" className="galaxy-replay-gift" disabled={heartApproaching||enteringAdventure} onClick={replayGift} aria-label="Repetir sorpresa">↻ Repetir sorpresa</button></nav>}</>}
  {extraPanel&&scene==='galaxy'&&<GalaxyExtras key={extraPanel} star={extraPanel} unlocked={makingUnlocked} onClose={closeExtra}/>}
  {heartMenuOpen&&scene==='galaxy'&&arrivalReady&&<div className="cosmos-heart-backdrop" onClick={e=>{if(e.target===e.currentTarget){setManageSlot(null);setAlbumSlot(null);setHeartMenuOpen(false);}}}>
   <section className={"cosmos-heart-menu"+(!preview&&manageSlot===null&&albumSlot===null?" vt-save-menu":"")} role="dialog" aria-modal="true" aria-label={albumSlot!==null?'Álbum de recuerdos':undefined} aria-labelledby={albumSlot===null?'cosmos-heart-menu-title':undefined}>
    {manageSlot!==null?<SlotManagement key={manageSlot} slot={manageSlot} onClose={()=>setManageSlot(null)} onReplay={chapter=>{setManageSlot(null);setHeartMenuOpen(false);enterGame(chapter);}}/>:albumSlot!==null?<CampaignAlbumView key={albumSlot} slot={albumSlot} onClose={()=>setAlbumSlot(null)}/>:<>
    <span className="cosmos-heart-menu-icon" aria-hidden="true">♡</span>
    {!preview&&onAdmin&&<button type="button" className="cosmos-gear-button" aria-label="Administración" onClick={()=>{void requestTestAccess().then(ok=>{if(ok)onAdmin();});}}>⚙</button>}
    <h2 id="cosmos-heart-menu-title">{finishedJourney?'Un recuerdo que sigue vivo':'¿Comenzamos nuestra aventura?'}</h2>
    <p>{finishedJourney?'Todos están a salvo. Puedes volver al picnic cuando quieras.':'Elige tu partida para continuar nuestra historia.'}</p>
    {preview?<button type="button" className="cosmos-heart-start" onClick={()=>{setHeartMenuOpen(false);enterGame();}}>Comenzar juego 2D <span aria-hidden="true">↗</span></button>:<div className="cosmos-save-slots" role="group" aria-label="Elegir partida">{CAMPAIGN_SLOTS.map(slot=><SlotCard key={slot} slot={slot} last={slot===lastSlot} onPlay={()=>{selectCampaignSlot(slot);setHeartMenuOpen(false);enterGame();}} onAlbum={()=>setAlbumSlot(slot)} onManage={()=>setManageSlot(slot)}/>)}</div>}
    <button type="button" className="cosmos-heart-continue" onClick={()=>setHeartMenuOpen(false)}>Seguir explorando</button></>}
   </section>
  </div>}

  {scene==='memory'&&<section className="cosmos-content cosmos-memory-content" aria-labelledby="cx-memory-title">
   <div className="cosmos-memory-shell">
    <div className="cosmos-polaroid">
     {selected.image?<img src={selected.image} alt={'Fotografía de '+selected.title} onError={e=>{e.currentTarget.style.display='none';e.currentTarget.parentElement?.classList.add('image-failed');}}/>:null}
     <PhotoPlaceholder label={'FOTO · '+selected.id}/>
     <span className="cosmos-polaroid-signature">♡ UN INSTANTE PARA GUARDAR</span>
    </div>
    <div className="cosmos-memory-copy">
     <span className="cosmos-kicker">{selected.eyebrow}</span>
     <h1 id="cx-memory-title">{selected.title}<em>.</em></h1>
     <p>{selected.description}</p>
     <div className="cosmos-memory-stamp">✦ RECUERDO PERSONALIZABLE</div>
     <button className="cosmos-cta" onClick={()=>{setLetterOpen(false);setScene('letter');}}>Abrir nuestra carta <span>✉</span></button>
     <button className="cosmos-link" onClick={returnGalaxy}>← Volver a las estrellas</button>
    </div>
   </div>
  </section>}

  {scene==='letter'&&<section className="cosmos-content cosmos-letter-content" aria-labelledby="cx-letter-title">
   <span className="cosmos-kicker">UN MENSAJE ENTRE LAS ESTRELLAS</span>
   <h1 id="cx-letter-title">Una carta <em>para ti.</em></h1>
   {selected.id==='cartas'?
    <InteractivePostcard key={selected.id} photo="/experience/postcards/robin-starfire.webp" letter={selected.letter} title="Nuestra historia"/>
    :!letterOpen?<button type="button" className="cosmos-envelope" onClick={()=>setLetterOpen(true)} aria-label="Abrir sobre de carta"><span className="cosmos-envelope-top"/><span className="cosmos-envelope-heart">♥</span><span className="cosmos-envelope-hint">TOCA PARA ABRIR</span></button>:<div className="cosmos-letter-paper">
     <span>✦ PARA VALE ✦</span><h2>{selected.title}</h2><p>{selected.letter}</p><small>Texto provisional · edita cosmos-config.ts</small>
    </div>}
   <button className="cosmos-link" onClick={returnGalaxy}>← Volver a la galaxia</button>
  </section>}

  {scene==='suspense'&&<section className="cosmos-content cosmos-suspense-content" aria-labelledby="cx-suspense-title">
   <span className="cosmos-suspense-eye" aria-hidden="true">◈</span>
   <span className="cosmos-kicker">CAPÍTULO III · ALGO CAMBIA EN EL CIELO</span>
   <h1 id="cx-suspense-title">A veces, hasta las estrellas<br/><em>guardan secretos.</em></h1>
   <p className="cosmos-subtitle">Una escena de misterio para una futura secuencia audiovisual. La música se podrá sustituir por archivos originales.</p>
   <button className="cosmos-cta" onClick={()=>setScene('finale')}>Seguir la luz <span>✦</span></button>
   <button className="cosmos-link" onClick={()=>setScene('galaxy')}>← Regresar a las constelaciones</button>
  </section>}

  {scene==='finale'&&<section className="cosmos-content cosmos-finale-content" aria-labelledby="cx-finale-title">
   <span className="cosmos-finale-sigil" aria-hidden="true">♡</span>
   <span className="cosmos-kicker">CAPÍTULO FINAL · POR AHORA</span>
   <h1 id="cx-finale-title">Y esto es solo <em>el comienzo.</em></h1>
   <p className="cosmos-subtitle">La siguiente aventura continúa en nuestro mundo. Esta puerta ya está preparada para conectar el juego existente.</p>
   <div className="cosmos-finale-actions">
    <button className="cosmos-cta" onClick={()=>{if(preview)onExit();else enterGame();}}>{preview?'Volver al panel de pruebas':'Comenzar la aventura'} <span>↗</span></button>
    <button className="cosmos-link" onClick={()=>setScene('galaxy')}>Explorar otra vez ✧</button>
   </div>
  </section>}

  {installOpen&&<div className="cosmos-install-overlay" onClick={e=>{if(e.target===e.currentTarget)setInstallOpen(false);}}>
   <div className="cosmos-install-dialog" role="dialog" aria-modal="true" aria-labelledby="cosmos-install-title">
    <button className="cosmos-install-close" onClick={()=>setInstallOpen(false)} aria-label="Cerrar guía">✕</button>
    <span className="cosmos-kicker">PANTALLA COMPLETA EN IPHONE</span>
    <h2 id="cosmos-install-title">Llévame contigo ♡</h2>
    <p>Para disfrutar la experiencia sin la barra habitual del navegador:</p>
    <ol><li>Abre el enlace en <strong>Safari</strong>.</li><li>Toca el botón <strong>Compartir</strong> (cuadrado con flecha).</li><li>Elige <strong>Añadir a pantalla de inicio</strong>.</li><li>Si aparece, activa <strong>Abrir como app web</strong> y pulsa Añadir.</li><li>Abre el nuevo icono desde la pantalla de inicio.</li></ol>
    <p className="cosmos-install-note">La experiencia está diseñada para jugar en horizontal. Si tienes el iPhone vertical, gíralo para continuar.</p>
    <button className="cosmos-cta" onClick={()=>setInstallOpen(false)}>Entendido ♡</button>
   </div>
  </div>}
  <span className="cosmos-screenreader" aria-live="polite">{scene==='galaxy'?'Mapa estelar abierto':scene==='memory'?'Recuerdo '+selected.title:''}</span>
  <div className="cosmos-hidden-instructions" aria-hidden="true">{ASSET_GUIDE.photos}</div>
 </main>;
}
