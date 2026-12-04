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
// Original vector art, intentionally no remote assets or additional interactive targets.
function MakingIllustration({index}:{index:number}){
 const shades=['#e3a6be','#c7b4e9','#f2c88f','#b4d4ca','#e8b1aa','#f5d2ad'];
 const accent=shades[index]??shades[0];
 return <svg className="vt-making-art" viewBox="0 0 300 230" aria-hidden="true">
  <rect x="9" y="9" width="282" height="212" rx="15" fill="#291a30" stroke={accent} strokeWidth="1.2"/>
  <rect x="16" y="16" width="268" height="198" rx="10" fill="none" stroke={accent} strokeOpacity=".4" strokeDasharray="3 5"/>
  {Array.from({length:23},(_,i)=><circle key={i} cx={24+i*37%252} cy={25+i*29%170} r={i%4===0?1.8:.9} fill={accent} opacity={.35+i%3*.2}/>)}
  <g fill="none" stroke={accent} strokeWidth="1.5" opacity=".75"><path d="M30 48v14m-7-7h14M259 37v16m-8-8h16M263 181v10m-5-5h10"/><ellipse cx="150" cy="110" rx="109" ry="60" transform="rotate(-22 150 110)" strokeDasharray="2 8"/></g>
  {index===0||index===5?<g stroke={accent} strokeWidth="2.6" strokeLinejoin="round"><path d="M150 147C35 81 88 32 125 61q17 9 25 24 25-45 62-23 47 35-62 85Z" fill="#a75478"/><path d="M106 83q5-14 19-13" fill="none" stroke="#ffe3d7" strokeLinecap="round"/><ellipse cx="150" cy="166" rx="76" ry="16" fill="none"/><ellipse cx="150" cy="166" rx="44" ry="8" fill="none" strokeOpacity=".45"/><path d="M150 151v22M139 162h22" stroke="#ffdfb7"/></g>:index===1?<g stroke={accent} strokeWidth="2" strokeLinejoin="round"><path d="M45 153L103 65 181 151 248 58" strokeDasharray="5 6" fill="none"/>{[[45,153],[103,65],[181,151],[248,58]].map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}><circle r="23" fill="#432d49"/><text textAnchor="middle" y="7" stroke="none" fill="#ffe6dc" fontSize="23">{['✿','✦','♡','⌂'][i]}</text></g>)}</g>:index===2?<g stroke={accent} strokeWidth="2"><rect x="64" y="45" width="172" height="127" rx="9" fill="#432d49"/><path d="M64 67h172" strokeOpacity=".6"/>{[79,89,99].map(x=><circle key={x} cx={x} cy="56" r="2.5" fill={accent}/>)}<path d="M81 89h64M81 105h102M81 121h47M81 137h81M81 153h56" strokeLinecap="round" strokeOpacity=".65"/><path d="M164 90l-16 16 16 16m37-32 16 16-16 16m-23 8 11-46" fill="none" stroke="#fff0c4" strokeWidth="3"/></g>:index===3?<g stroke={accent} strokeWidth="2" strokeLinejoin="round"><rect x="38" y="54" width="112" height="85" rx="7" fill="#432d49"/><path d="M48 126l27-34 19 20 18-37 27 51Z" fill="#719c87"/><circle cx="62" cy="73" r="10" fill="#f0c486" stroke="none"/><path d="M93 139v15m-26 0h52" strokeLinecap="round"/><circle cx="202" cy="118" r="43" fill="#30273c"/><circle cx="202" cy="118" r="33" fill="none" strokeOpacity=".5"/><circle cx="202" cy="118" r="20" fill="#b77f9d"/><circle cx="202" cy="118" r="4" fill="#ffe1b7"/><path d="M248 64v31q-13-3-13 6t13 2V78l19-4V61Z" fill={accent}/></g>:<g stroke={accent} strokeWidth="2" strokeLinejoin="round"><rect x="66" y="42" width="168" height="133" rx="8" fill="#f4dfc8" transform="rotate(-5 150 110)"/><path d="M90 73h115M90 91h84M90 109h115M90 127h65" stroke="#a67a8e" strokeLinecap="round"/><path d="M175 146q-12-15-21-4-5 10 21 27 25-17 20-27-10-11-20 4Z" fill="#be7190" stroke="#a15a7e"/><path d="M209 38l16 20 15-12-15-20Z" fill="#f1baad"/></g>}
  <path d="M101 193h98" stroke={accent} strokeOpacity=".6"/>
  <text x="150" y="204" fill={accent} fontFamily="Georgia,serif" fontSize="9" letterSpacing="3" textAnchor="middle">VALE TE AMO</text>
 </svg>;
}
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
   <div className="vt-extra-body vt-cover-body birthday-countdown ed-countdown" data-archive-theme={theme.id}><DailyEditorial key={theme.id} theme={theme} preview archive><p className="vt-cover-caption">RECUERDO DEL {theme.date} · 2026</p><dl className="birthday-time" aria-label="Cuenta atrás de aquella portada">{[['Días',Math.floor(previewSeconds(index)/86400)],['Horas',12],['Minutos',0],['Segundos',0]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl></DailyEditorial></div></>:<div className="vt-extra-body" key={index}><article className="vt-making-slide vt-making-illustrated" data-making-slide={index+1}><div className="vt-making-copy"><span className="vt-making-kicker">{slide.kicker}</span><h3>{slide.title}</h3><p>{slide.text}</p>
  {index===1&&<div className="vt-making-timeline"><span>✿ 8 portadas</span><span>✦ Galaxia</span><span>♡ Jardín 2D</span><span>⌂ Casa 3D</span></div>}
  {index===2&&<><div className="vt-making-stats"><div className="vt-making-stat"><strong>{stats?fmt(stats.lines):'—'}</strong><small>Líneas fuente no vacías (incluye comentarios)</small></div><div className="vt-making-stat"><strong>{stats?fmt(stats.files):'312+'}</strong><small>Archivos fuente JS, TS y CSS</small></div><div className="vt-making-stat"><strong>{stats?.mergedPullRequests??67}</strong><small>Pull requests fusionados a main antes del cierre</small></div><div className="vt-making-stat"><strong>3</strong><small>Finales de la aventura</small></div></div><p style={{fontSize:11}}>Recuento del código de la edición compilada; fusiones verificadas al 4 de diciembre de 2026.</p></>}
  </div><MakingIllustration index={index}/></article></div>}
  {!locked&&<footer className="vt-extra-nav"><button type="button" aria-label="Anterior" disabled={index===0} onClick={()=>step(-1)}>← Anterior</button><span aria-live="polite">{index+1} / {total}</span><button type="button" aria-label="Siguiente" disabled={index===total-1} onClick={()=>step(1)}>Siguiente →</button></footer>}
 </section>;
}
