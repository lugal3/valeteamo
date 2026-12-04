import {cloneElement,isValidElement,lazy,Suspense,useEffect,useRef,useState,type FormEvent,type ReactElement,type ReactNode,type CSSProperties} from 'react';
import './birthday-countdown.css';
import {validTestCode} from './test-access.js';
import {useMenuPad} from './use-menu-pad';
import {canReturnToGalaxy} from './experience/galaxy-entry.js';
import type {ReplayChapter} from './demo/slot-management.js';
import './birthday-daily.css';
import {DAILY_THEMES,dailyThemeIndex,previewSeconds} from './birthday-daily.js';
import {DailyAtmosphere} from './DailyAtmosphere';
import {DailyEditorial} from './DailyEditorial';
import {countdownPreloadAllowed,startStagePreload,promoteStagePreload} from './staged-preload.js';

const CosmosExperience=lazy(()=>import('./experience/CosmosExperience'));

// Medianoche del 5 de diciembre de 2026 en Santiago de Chile.
const opensAt = Date.parse('2026-12-05T00:00:00-03:00');
const remaining = () => Math.max(0,Math.ceil((opensAt-Date.now())/1000));

type Simulation={onExit:()=>void;onEnterGame:()=>void};
export function BirthdayCountdown({children,simulation,stylePreview}:{children:ReactNode;simulation?:Simulation;stylePreview?:{onExit:()=>void}}){
 const [previewIndex,setPreviewIndex]=useState(()=>dailyThemeIndex());
 const [dayIndex,setDayIndex]=useState(()=>dailyThemeIndex());
 const theme=DAILY_THEMES[stylePreview?previewIndex:dayIndex];
 const simulationTarget=useRef(Date.now()+10000);
 const getRemaining=()=>stylePreview?previewSeconds(previewIndex):simulation?Math.max(0,Math.ceil((simulationTarget.current-Date.now())/1000)):remaining();
 const [entered,setEntered]=useState(false);
 const [launchClassic,setLaunchClassic]=useState(false);
 const [initialReplay,setInitialReplay]=useState<ReplayChapter|undefined>();
 const [adminMode,setAdminMode]=useState(false);
 const [returning]=useState(()=>{try{return !simulation&&!stylePreview&&canReturnToGalaxy(window.localStorage);}catch{return false;}});
 const [giftLaunched,setGiftLaunched]=useState(returning);
 const [installOpen,setInstallOpen]=useState(false);
 const [liveSeconds,setSeconds]=useState(getRemaining);
 const seconds=stylePreview?previewSeconds(previewIndex):liveSeconds;
 const [code,setCode]=useState('');
 const [invalid,setInvalid]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const countdownRoot=useRef<HTMLElement>(null);
 useMenuPad(countdownRoot,{enabled:!entered&&!giftLaunched,page:String(seconds===0),back:()=>{if(dialog.current?.open)dialog.current.close();else if(installOpen)setInstallOpen(false);else stylePreview?.onExit();}});
 const locked=seconds>0&&!entered;
 const warmCountdown=!simulation&&!stylePreview&&!entered&&!giftLaunched&&countdownPreloadAllowed(Date.now(),opensAt);
 useEffect(()=>{if(warmCountdown&&!installOpen)return startStagePreload('countdown',()=>!dialog.current?.open);},[warmCountdown,installOpen]);

 useEffect(()=>{
  if(!locked||stylePreview)return;
  const refresh=()=>{setSeconds(getRemaining());setDayIndex(dailyThemeIndex());};
  const timer=window.setInterval(refresh,250);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{
   window.clearInterval(timer);
   document.removeEventListener('visibilitychange',refresh);
  };
 },[locked]);

 function openAdmin(){
  setCode('');
  setInvalid(false);
  dialog.current?.showModal();
 }

 function enterAdmin(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(validTestCode(code)){
   dialog.current?.close();
   setAdminMode(true);
   setEntered(true);
  }else setInvalid(true);
 }

 if(entered){
  const initialRoute=adminMode?'tests':launchClassic?'rescue':null;
  return initialRoute&&isValidElement(children)
   ?cloneElement(children as ReactElement<{initialRoute?:'classic'|'rescue'|'tests';initialReplay?:ReplayChapter}>,{initialRoute,initialReplay})
   :children;
 }
 if(giftLaunched)return <Suspense fallback={<main className="birthday-countdown" role="status">Abriendo el universo…</main>}><CosmosExperience preview={!!simulation} startAt={returning?'loading':'gift'} onExit={simulation?.onExit??(()=>setEntered(true))} onAdmin={!simulation?()=>{setAdminMode(true);setEntered(true);}:undefined} onEnterGame={simulation?.onEnterGame??((replay)=>{setInitialReplay(replay);setLaunchClassic(true);setEntered(true);})}/></Suspense>;
 const parts=[
  ['Días',Math.floor(seconds/86400)],
  ['Horas',Math.floor(seconds/3600)%24],
  ['Minutos',Math.floor(seconds/60)%60],
  ['Segundos',seconds%60]
 ] as const;

 const editorial=seconds>0&&!simulation;
 return <main ref={countdownRoot} className={editorial?"birthday-countdown ed-countdown":"birthday-countdown"} data-daily-theme={theme.id} data-daily-date={theme.date}>
  {!editorial&&<DailyAtmosphere key={theme.id} theme={theme}/>}
  {stylePreview?<button className="birthday-admin-toggle" type="button" onClick={stylePreview.onExit} aria-label="Volver a pruebas">←</button>:simulation?<button className="birthday-admin-toggle" type="button" onClick={simulation.onExit} aria-label="Volver a pruebas">←</button>:<button className="birthday-admin-toggle" type="button" aria-label="Administración" aria-haspopup="dialog" onClick={openAdmin}>
   <span aria-hidden="true">⚙</span>
  </button>}
  {editorial?<><DailyEditorial key={theme.id} theme={theme} preview={!!stylePreview}><dl className="birthday-time" role="timer" aria-label="Tiempo para abrir el regalo">
    {parts.map(([label,value])=><div key={label} style={{'--dial':(value/(label==='Días'?8:label==='Horas'?24:60))*360+'deg'} as CSSProperties}>
     <dt>{label}</dt><dd>{String(value).padStart(2,'0')}</dd>
    </div>)}
   </dl></DailyEditorial><div className="ed-tools">{stylePreview&&<nav className="daily-preview" aria-label="Elegir diseño diario">{DAILY_THEMES.map((item,i)=><button key={item.id} type="button" aria-pressed={i===previewIndex} onClick={()=>setPreviewIndex(i)}>{item.date}</button>)}</nav>}
   <button className="birthday-iphone-help" type="button" onClick={()=>setInstallOpen(v=>!v)} aria-expanded={installOpen}>✦ iPhone: cómo abrir sin las barras de Safari</button>
   {installOpen&&<div className="birthday-iphone-panel"><p>1. Abre este enlace en Safari.</p><p>2. Pulsa Compartir → Añadir a pantalla de inicio.</p><p>3. Si aparece, activa «Abrir como app web».</p><p>4. Abre el icono recién creado. La experiencia está diseñada para verse en horizontal. Gira tu iPhone para continuar.</p></div>}
</div></>:
  <section className="birthday-countdown-content" aria-labelledby="birthday-countdown-title">
   <header className="daily-heading">
   <div className="birthday-countdown-emblem" aria-hidden="true">{theme.emblem}</div>
   <span className="birthday-cosmic-label">{stylePreview?'LP · ESTILOS DIARIOS':simulation?'LP · SIMULACIÓN T−10 s':'UNA AVENTURA PARA DOS · ♡'}</span>
   <h1 id="birthday-countdown-title">Feliz cumpleaños <em>Vale</em></h1>
   <p><time dateTime="2026-12-05">5 de diciembre</time> · El universo espera por ti</p>
   </header>
   <div className="daily-message" key={seconds===0?'birthday':theme.id}><span className="daily-edition">{seconds===0?'05 DIC · Tu día':`${theme.date} · ${theme.name}`}</span><p>{seconds===0?'¡Llegó tu día, Vale! Que comience la sorpresa. Feliz cumpleaños. ♡':theme.message}</p></div>
   <div className="daily-clock">
   {seconds>0?<dl className="birthday-time" role="timer" aria-label="Tiempo para abrir el regalo">
    {parts.map(([label,value])=><div key={label} style={{'--dial':(value/(label==='Días'?8:label==='Horas'?24:60))*360+'deg'} as CSSProperties}>
     <dt>{label}</dt><dd>{String(value).padStart(2,'0')}</dd>
    </div>)}
   </dl>:<button className="birthday-submit" type="button" onClick={()=>{promoteStagePreload('countdown');setGiftLaunched(true);}}>Abrir mi sorpresa</button>}
   </div>
   <footer className="daily-footer">
   {stylePreview&&<nav className="daily-preview" aria-label="Elegir diseño diario">{DAILY_THEMES.map((item,i)=><button key={item.id} type="button" aria-pressed={i===previewIndex} onClick={()=>setPreviewIndex(i)}>{item.date}</button>)}</nav>}
   <div className="birthday-countdown-divider" aria-hidden="true"><i/>✿<i/></div>
   <button className="birthday-iphone-help" type="button" onClick={()=>setInstallOpen(v=>!v)} aria-expanded={installOpen}>✦ iPhone: cómo abrir sin las barras de Safari</button>
   {installOpen&&<div className="birthday-iphone-panel"><p>1. Abre este enlace en Safari.</p><p>2. Pulsa Compartir → Añadir a pantalla de inicio.</p><p>3. Si aparece, activa «Abrir como app web».</p><p>4. Abre el icono recién creado. La experiencia está diseñada para verse en horizontal. Gira tu iPhone para continuar.</p></div>}
   </footer>
  </section>}
  <dialog ref={dialog} className="birthday-admin" aria-labelledby="birthday-admin-title">
   <form onSubmit={enterAdmin}>
    <div className="birthday-admin-header">
     <h2 id="birthday-admin-title">Administración</h2>
     <button type="button" className="birthday-admin-close" aria-label="Cerrar administración" onClick={()=>dialog.current?.close()}>×</button>
    </div>
    <label htmlFor="birthday-access-code">Código de acceso</label>
    <input id="birthday-access-code" type="password" autoFocus autoComplete="off" value={code}
     aria-invalid={invalid} aria-describedby={invalid?'birthday-code-error':undefined}
     onChange={event=>{setCode(event.target.value);setInvalid(false);}}/>
    {invalid&&<p id="birthday-code-error" role="alert">El código no es correcto.</p>}
    <button className="birthday-submit" type="submit">Entrar</button>
   </form>
  </dialog>
 </main>;
}
