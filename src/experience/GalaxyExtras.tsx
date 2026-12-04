import {useEffect,useRef,useState} from 'react';
import {DAILY_THEMES,previewSeconds} from '../birthday-daily.js';
import {DailyEditorial} from '../DailyEditorial';
export type ExtraStar='making-of'|'portadas';
type Stats={files:number;lines:number;mergedPullRequests:number;asOf:string};
const slides=[
 {kicker:'01 / El comienzo',title:'Un universo para ti.',text:'Quería hacer algo que no se pudiera envolver en una caja. Así nació ValeTeAmo: una cuenta atrás que terminó convirtiéndose en un pequeño mundo para explorar juntos.'},
 {kicker:'02 / El viaje',title:'De una idea a una aventura.',text:'Cada día tuvo su propia portada. Después llegaron la galaxia, la carta, un jardín pixel art y una casa en tres dimensiones. Cada parte se construyó para que pudieras descubrirla a tu ritmo.'},
 {kicker:'03 / Entre bastidores',title:'Pequeñas decisiones, miles de líneas.',text:'Diseñar, probar, corregir y volver a probar. Estos son algunos números del trabajo que hay detrás de este regalo.'},
 {kicker:'04 / El oficio',title:'Arte, sonido y código.',text:'React y Vite dan forma a la experiencia; Phaser mueve el mundo 2D; el renderizador WebGL construye la casa. Animaciones, música, controles, guardados y pruebas fueron encontrando su lugar. Firebase lo convierte en un universo al que puedes volver.'},
 {kicker:'05 / Créditos',title:'Hecho pensando en ti.',text:'Idea, dirección creativa, historia, decisiones de diseño y pruebas: Luis. Desarrollo e iteración técnica y artística con herramientas de inteligencia artificial. Hello Kitty y los personajes de referencia pertenecen a sus respectivos creadores. Este es un regalo personal, no una obra comercial ni oficial.'},
 {kicker:'06 / Para Vale',title:'Gracias por estar aquí.',text:'No quería construir algo perfecto. Quería construir algo que fuera nuestro. Gracias por explorar este pequeño universo. Feliz cumpleaños, Valentina. Te amo. — Luis'}
];
const fmt=(n:number)=>n.toLocaleString('es-CL');
export function GalaxyExtras({star,unlocked,onClose}:{star:ExtraStar;unlocked:boolean;onClose:()=>void}){
 const covers=star==='portadas',locked=!covers&&!unlocked,total=covers?DAILY_THEMES.length:slides.length;
 const [index,setIndex]=useState(0),[stats,setStats]=useState<Stats|null>(null);
 const root=useRef<HTMLElement>(null),close=useRef<HTMLButtonElement>(null);
 const latest=useRef(onClose);latest.current=onClose;
 const step=(delta:number)=>setIndex(i=>Math.max(0,Math.min(total-1,i+delta)));
 useEffect(()=>{close.current?.focus({preventScroll:true});const el=root.current;if(!el)return;
  const nav=(e:Event)=>{if(!locked&&!el.querySelector('dialog[open]'))step(Number((e as CustomEvent<number>).detail)||0);};
  const key=(e:KeyboardEvent)=>{if(el.querySelector('dialog[open]'))return;
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();latest.current();return;}
   if(e.key==='Tab'){const items=Array.from(el.querySelectorAll<HTMLElement>('button:not(:disabled),input:not([type=hidden]),[tabindex="0"]')).filter(n=>n.getClientRects().length&&!n.closest('dialog:not([open])'));if(!items.length)return;const i=items.indexOf(document.activeElement as HTMLElement);if(e.shiftKey&&i<=0){e.preventDefault();items[items.length-1].focus();}else if(!e.shiftKey&&(i===items.length-1||i<0)){e.preventDefault();items[0].focus();}return;}
   if(locked||e.target instanceof HTMLInputElement)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}
  };
  el.addEventListener('vt-extra-step',nav);window.addEventListener('keydown',key);
  return()=>{el.removeEventListener('vt-extra-step',nav);window.removeEventListener('keydown',key);};
 },[total,locked]);
 useEffect(()=>{if(covers||locked)return;const abort=new AbortController();void fetch(import.meta.env.BASE_URL+'making-of-stats.json',{signal:abort.signal}).then(r=>r.ok?r.json():null).then(s=>{if(s&&Number.isInteger(s.files)&&Number.isInteger(s.lines)&&s.lines>0)setStats(s);}).catch(()=>{});return()=>abort.abort();},[covers,locked]);
 const theme=DAILY_THEMES[index],slide=slides[index];
 return <section ref={root} className="vt-extra-panel" role="dialog" aria-modal="true" aria-label={covers?'Portadas':'Making of'}>
  <header className="vt-extra-bar"><h2>{covers?'Portadas':'Making of'}</h2><button ref={close} type="button" aria-label="Volver a la galaxia" onClick={onClose}>← <span>Volver a la galaxia</span></button></header>
  {locked?<div className="vt-extra-body"><article className="vt-making-slide"><span className="vt-making-kicker">🔒 Una estrella por descubrir</span><h3>Making of está bloqueado</h3><p>Comienza nuestra aventura al menos una vez para descubrir cómo se hizo este universo. No necesitas terminarla.</p></article></div>:covers?<><nav className="vt-cover-tabs" aria-label="Elegir portada">{DAILY_THEMES.map((item,i)=><button type="button" key={item.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{item.date}</button>)}</nav>
   <div className="vt-extra-body vt-cover-body birthday-countdown ed-countdown" data-archive-theme={theme.id}><DailyEditorial key={theme.id} theme={theme} preview archive><p className="vt-cover-caption">RECUERDO DEL {theme.date} · 2026</p><dl className="birthday-time" aria-label="Cuenta atrás de aquella portada">{[['Días',Math.floor(previewSeconds(index)/86400)],['Horas',12],['Minutos',0],['Segundos',0]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl></DailyEditorial></div></>:<div className="vt-extra-body" key={index}><article className="vt-making-slide"><span className="vt-making-kicker">{slide.kicker}</span><h3>{slide.title}</h3><p>{slide.text}</p>
  {index===1&&<div className="vt-making-timeline"><span>✿ 8 portadas</span><span>✦ Galaxia</span><span>♡ Jardín 2D</span><span>⌂ Casa 3D</span></div>}
  {index===2&&<><div className="vt-making-stats"><div className="vt-making-stat"><strong>{stats?fmt(stats.lines):'—'}</strong><small>Líneas fuente no vacías (incluye comentarios)</small></div><div className="vt-making-stat"><strong>{stats?fmt(stats.files):'312+'}</strong><small>Archivos fuente JS, TS y CSS</small></div><div className="vt-making-stat"><strong>{stats?.mergedPullRequests??67}</strong><small>Pull requests fusionados a main antes del cierre</small></div><div className="vt-making-stat"><strong>3</strong><small>Finales de la aventura</small></div></div><p style={{fontSize:11}}>Recuento del código de la edición compilada; fusiones verificadas al 4 de diciembre de 2026.</p></>}
  </article></div>}
  {!locked&&<footer className="vt-extra-nav"><button type="button" aria-label="Anterior" disabled={index===0} onClick={()=>step(-1)}>← Anterior</button><span aria-live="polite">{index+1} / {total}</span><button type="button" aria-label="Siguiente" disabled={index===total-1} onClick={()=>step(1)}>Siguiente →</button></footer>}
 </section>;
}
