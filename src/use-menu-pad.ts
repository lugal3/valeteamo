import {useEffect,useRef,type RefObject} from 'react';
import {createInputSession,type PadSample} from './adaptive-input.js';
import {createHouseMenu} from './lab/gamepad-menu.js';
type Options={enabled?:boolean;page?:string;back?:()=>void;sample?:(pad:PadSample)=>void;preferred?:string;confirmAny?:()=>void};
export function useMenuPad(root:RefObject<HTMLElement|null>,options:Options={}){
 const latest=useRef(options);latest.current=options;
 useEffect(()=>{
  if(options.enabled===false||!root.current)return;
  const surface=root.current,session=createInputSession(surface),menu=createHouseMenu();
  let raf=0,initial=true;
  const tick=()=>{
   raf=requestAnimationFrame(tick);
   const pad=session.poll();
   if(session.mode!=='gamepad'||session.calibrating||document.hidden){menu.clear();initial=true;return;}
   const o=latest.current;
   const scope=Array.from(surface.querySelectorAll<HTMLElement>('dialog[open]')).find(el=>el.getClientRects().length)??Array.from(surface.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],#cosmos-gear-panel')).find(el=>el.getClientRects().length)??surface;
   if(initial){initial=false;menu.step(scope,pad,{page:o.page??'',preferred:o.preferred??'',confirm:false});return;}
   if(pad.pressed[1]&&o.back){o.back();menu.clear();return;}
   if(o.confirmAny&&pad.pressed.some(Boolean)){o.confirmAny();return;}
   o.sample?.(pad);
   menu.step(scope,pad,{page:o.page??'',preferred:o.preferred??''});
  };
  raf=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(raf);menu.clear();session.destroy();};
 },[root,options.enabled]);
}
