import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import type {Sound} from '../audio';
import type {PadSample} from '../adaptive-input.js';
import {advanceEmyFeeding,churuInReach,EMY_MOUTH,emyFeedingExpression,emyFeedingBlink} from './emy-feeding-state';
import './emy-feeding.css';

// The modal controls only the treat. The cat stays anchored, with pre-rendered
// expressions and a tongue animation; the actual Phaser world remains paused.
export function EmyFeeding({audio,onComplete,onCancel}:{audio:Sound;onComplete:()=>void;onCancel:()=>void}){
 const [tip,setTip]=useState({x:.76,y:.68}),[progress,setProgress]=useState(0);
 const [holding,setHolding]=useState(false),[blink,setBlink]=useState(false);

 const stage=useRef<HTMLDivElement>(null),tube=useRef<HTMLButtonElement>(null);
 const live=useRef({tip,progress:0,holding:false,done:false,lastSound:0,opened:false});
 const drag=useRef<number|null>(null),grab=useRef({x:0,y:0}),completion=useRef(onComplete),cancel=useRef(onCancel);
 const reduced=useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 completion.current=onComplete;cancel.current=onCancel;
 const aim=(x:number,y:number)=>{const point={x:Math.max(.06,Math.min(.94,x)),y:Math.max(.12,Math.min(.84,y))};live.current.tip=point;setTip(point);};
 const hold=(value:boolean)=>{live.current.holding=value;setHolding(value);};
 const move=(e:ReactPointerEvent)=>{
  const r=stage.current?.getBoundingClientRect();if(!r)return;
  if(!r.width||!r.height)return;
  aim((e.clientX-r.left)/r.width+grab.current.x,(e.clientY-r.top)/r.height+grab.current.y);
 };
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;tube.current?.focus();
  for(const pose of ['idle','blink','lick','love']){const image=new Image();image.src=`./sprites/emy-${pose}.png`;}
  let raf=0,last=performance.now(),finishTimer=0,padHolding=false,lastPad=0,activeMs=0,padNeedsRelease=false;
  const panel=stage.current?.closest('.emy-feeding');
  const gamepad=(e:Event)=>{const p=(e as CustomEvent<PadSample>).detail,s=live.current;if(s.done||document.hidden||drag.current!==null)return;const now=performance.now(),dt=Math.min(.05,(now-(lastPad||now))/1000);lastPad=now;
   if(p.pressed[1]){cancel.current();return;}
   if(Math.hypot(p.moveX,p.moveY)>.02){aim(s.tip.x+p.moveX*dt*.65,s.tip.y+p.moveY*dt*.65);}
   const held=!!p.buttons[0]||!!p.buttons[2];if(!held)padNeedsRelease=false;if(padNeedsRelease)return;if(held!==padHolding){padHolding=held;hold(held);if(held&&!audio.muted)void audio.start();}
  };panel?.addEventListener('vt-pad-feed',gamepad);
  const stop=()=>{if(padHolding)padNeedsRelease=true;padHolding=false;lastPad=0;live.current.holding=false;setHolding(false);drag.current=null;};
  const frame=(now:number)=>{
   const dt=(now-last)/1000;last=now;
   const s=live.current;
   if(padHolding&&now-lastPad>150){padNeedsRelease=true;padHolding=false;hold(false);}
   if(!document.hidden&&!s.done){
    activeMs+=Math.max(0,Math.min(.1,dt))*1000;
    if(!reduced.current)setBlink(emyFeedingBlink(activeMs));
    // Never display 100% while the completion state is still 99.6%.
    // A player releasing the treat at the displayed 100% would leave the
    // Churu dialog stuck forever. Snap the final half-percent to done.
    const raw=advanceEmyFeeding(s.progress,dt,s.holding,s.tip.x,s.tip.y);
    const next=raw>=99.5?100:raw;
    if(next!==s.progress){
     s.progress=next;setProgress(next);
     if(!s.opened){
      s.opened=true;s.lastSound=now;
      if(!audio.playSample('churu',.12,.85))audio.tone(410,.07,.012,'triangle');
     }
    }
    if(next>=100){
     s.done=true;stop();
     if(!reduced.current)try{navigator.vibrate?.([35,45,70]);}catch{}
     if(!audio.playSample('cat-purr',.28,reduced.current?.8:1.4))audio.playSample('cat',.22);
     finishTimer=window.setTimeout(()=>{
      completion.current();
     },reduced.current?900:1550);
    }
   }
   if(!s.done)raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!live.current.done)cancel.current();}
   // Keep keyboard focus inside the fullscreen interaction.
   if(e.key==='Tab'){
    const buttons=stage.current?.parentElement?.querySelectorAll<HTMLButtonElement>('button');
    if(buttons?.length){e.preventDefault();const i=Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement);buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}
   }
  };
  const visibility=()=>{if(document.hidden)stop();};
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',visibility);
  window.addEventListener('keydown',key,true);
  return()=>{panel?.removeEventListener('vt-pad-feed',gamepad);cancelAnimationFrame(raf);clearTimeout(finishTimer);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('keydown',key,true);previous?.focus();};
 },[audio]);
 const full=progress>=100,eating=holding&&churuInReach(tip.x,tip.y)&&!full;
 const reaction=churuInReach(tip.x,tip.y)||holding;
 const reach=churuInReach(tip.x,tip.y);
 const instruction=full?'Gracias por cuidarla ♡':eating?'¡Así! Mantén el Churu aquí':reach?'Mantén pulsado para alimentar':holding?'Acerca la punta a su boquita':'Arrastra el Churu hacia Emy';
 const expression=emyFeedingExpression(progress,eating,blink,reduced.current);
 const lookX=reduced.current?0:Math.max(-1,Math.min(1,(tip.x-EMY_MOUTH.x)*3));
 const lookY=reduced.current?0:Math.max(-1,Math.min(1,(tip.y-EMY_MOUTH.y)*3));
 return <section className={'emy-feeding'+(full?' is-full':'')} role="dialog" aria-modal="true" aria-labelledby="emy-title" data-progress={Math.floor(progress)} data-eating={eating} data-reach={reach}>
  <div className="emy-scene">
  <header><div className="emy-heading"><span aria-hidden="true">♡</span><h2 id="emy-title">{full?'¡Emy te quiere!':'Un Churu para Emy'}</h2></div>
   <button type="button" className="emy-close" onClick={onCancel} disabled={full} aria-label="Volver al jardín">×</button></header>
  <div className="emy-stage" ref={stage} data-reaction={full?'love':eating?'eating':reaction?'curious':'idle'}>
   <div className="emy-ground" aria-hidden="true"/>
   <div className={'emy-pet'+(full?' is-happy':eating?' is-eating':reaction?' is-curious':'')} style={{'--look-x':lookX+'px','--look-y':lookY+'px'} as React.CSSProperties}>
    <img src={`./sprites/emy-${expression}.png`} alt="Emy, gatita gris de pelo largo y ojos dorados" draggable={false}/>
   </div>
   {(reaction||full||eating)&&<div className="emy-speech" role="status">{full?'¡Miau! ♡':eating?'Ñam…': '¿Miau?'}</div>}
   {full&&<div className="emy-love" aria-hidden="true"><i>♥</i><i>♡</i><i>♥</i></div>}
   {!full&&<span className={'emy-mouth-guide'+(eating?' is-eating':'')} style={{left:EMY_MOUTH.x*100+'%',top:EMY_MOUTH.y*100+'%'}} aria-hidden="true"/>}
   <button ref={tube} type="button" className={'emy-churu'+(full?' is-empty':'')} aria-label="Mover Churu: flechas; mantén espacio o Enter para alimentar" aria-describedby="emy-keys" disabled={full}
    style={{left:tip.x*100+'%',top:tip.y*100+'%','--remaining':String(1-progress/150)} as React.CSSProperties}
    onPointerDown={e=>{if(drag.current!==null||e.button!==0)return;const r=stage.current?.getBoundingClientRect();if(!r||!r.width||!r.height)return;e.preventDefault();e.stopPropagation();grab.current={x:live.current.tip.x-(e.clientX-r.left)/r.width,y:live.current.tip.y-(e.clientY-r.top)/r.height};drag.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);hold(true);void audio.start();}}
    onPointerMove={e=>{if(drag.current===e.pointerId)move(e);}}
    onPointerUp={e=>{if(drag.current===e.pointerId){hold(false);drag.current=null;}}}
    onPointerCancel={e=>{if(drag.current===e.pointerId){hold(false);drag.current=null;}}} onLostPointerCapture={e=>{if(drag.current===e.pointerId){hold(false);drag.current=null;}}}
    onBlur={()=>{hold(false);drag.current=null;}}
    onKeyDown={e=>{if(full)return;const d=.025;
     if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();void audio.start();}
     const p=live.current.tip;
     if(e.key==='ArrowLeft')aim(p.x-d,p.y);if(e.key==='ArrowRight')aim(p.x+d,p.y);
     if(e.key==='ArrowUp')aim(p.x,p.y-d);if(e.key==='ArrowDown')aim(p.x,p.y+d);
     if(e.key===' '||e.key==='Enter')hold(true);
    }} onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();hold(false);}}}>
    <i className="emy-paste"/><span className="emy-wrapper"><b>Churu</b><small>♡</small></span><span className="emy-kitty-paw"/>
   </button>
  </div>
  <footer><div className="emy-progress-row"><img src="./sprites/emy-idle.png" alt="" aria-hidden="true"/><div className="emy-meter" role="progressbar" aria-label="Emy alimentada" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(progress)}><span style={{width:progress+'%'}}/></div><span className="emy-progress-count" aria-hidden="true">{Math.floor(progress)}%</span></div>
   <div className="emy-feed-milestones" aria-hidden="true">{[25,50,75,100].map(mark=><span key={mark} className={progress>=mark?'is-filled':''}>{progress>=mark?'♥':'♡'}</span>)}</div>
   <p className="emy-feed-instruction" aria-live="polite">{instruction}</p>
   <p id="emy-keys" className="emy-keys">Flechas + espacio · Mando: stick + X/cuadrado</p></footer>
  </div>
 </section>;
}
