import {useEffect,useRef,useState} from 'react';
import './splash.css';
import {useMenuPad} from '../use-menu-pad';
import {playWelcomeMelody} from './welcome-melody';

export function Splash({onStart,muted}:{onStart:()=>void,muted:boolean}){
 const [hasPicture,setHasPicture]=useState(true),begun=useRef(false);
 const splashRoot=useRef<HTMLElement>(null);
 const start=()=>{if(begun.current)return;begun.current=true;playWelcomeMelody(muted);onStart();};
 useMenuPad(splashRoot,{confirmAny:start});
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{if(event.key==='Tab'||event.key==='Shift'||event.key==='Escape'||event.repeat)return;start();};
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[onStart,muted]);
 return <main ref={splashRoot} className="valeteamo-splash" onClick={start} onPointerDown={e=>{if(e.pointerType==='touch')start();}}>
  <div className="splash-frame">
   <div className="splash-backdrop" aria-hidden="true"/>
   {hasPicture?<img src="./demo-assets/portada-v2.webp" alt="VALETEAMO: Kitty y Louis comparten un picnic bajo los árboles junto a un sendero luminoso" onError={()=>setHasPicture(false)}/>:<div className="splash-fallback" role="img" aria-label="Portada temporal del jardín de Valeteamo">
    <div className="splash-clouds" aria-hidden="true">☁　　 ☁</div><h1>VALETEAMO</h1><div className="splash-fallback-art" aria-hidden="true">✿ ♡ ✿</div><p>Un jardín, una sorpresa y una aventura juntos</p>
   </div>}
   <div className="splash-particles" aria-hidden="true">
    {Array.from({length:22},(_,i)=><span key={i} className="splash-particle" style={{left:`${6+(i*47)%88}%`,top:`${10+(i*31)%78}%`,animationDelay:`${-(i*0.63)%8}s`,animationDuration:`${4.5+(i%5)*1.2}s`}}>{i%3===0?'✦':i%3===1?'✿':'·'}</span>)}
   </div>
   <div className="splash-petals" aria-hidden="true">
    {Array.from({length:12},(_,i)=><span key={i} className="splash-petal" style={{left:`${(11+i*31)%94}%`,top:`${(9+i*17)%80}%`,animationDelay:`${-i*.7}s`,animationDuration:`${7+(i%4)*1.6}s`}}>{i%2?'❀':'✿'}</span>)}
   </div>
   <span className="splash-water" aria-hidden="true"/>
  </div>
  <button className="splash-start" aria-label="Presiona cualquier botón para iniciar" onClick={e=>{e.stopPropagation();start();}}><span className="splash-hidden">Presiona cualquier botón para iniciar</span></button>
  <span className="splash-audio-hint">{muted?'Sonido desactivado':'Toca PLAY para comenzar ♡'}</span>
 </main>;
}