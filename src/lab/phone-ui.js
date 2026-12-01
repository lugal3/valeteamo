import {mountPostprocessingApp} from './postprocessing-phone.js';
import {EmyPreview} from './emy-gallery-preview.js';
import {MEGA_LAB_DEFAULT,MEGA_MODES,MEGA_FILTERS,MEGA_ADJUST,megaLabHTML,megaLabInfo} from './mega-lab.js';
import {EMY_MODELS} from './emy-model-selector.js';
import {DEFAULT_HUD,normalizeHUD,readHUD,writeHUD,hudRect} from './hud-layout.js';
import {formatPhoneTime} from './device-time.js';
import {phoneHome,phoneChat,phoneNotice,gallerySprites,earlierMessages,phoneJournal,PHONE_PAGES} from './phone-content.js';
const keyIcon='<path d="M14 10 5 19H2v-3l9-9"/><circle cx="15.5" cy="6.5" r="4"/><path d="M7 13l2 2"/>';
const dockPaths={
 empty:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6V3a1.5 1.5 0 0 1 3 0v8V5a1.5 1.5 0 0 1 3 0v7V9a1.5 1.5 0 0 1 3 0v6c0 4-3 7-7 7h-1c-3 0-5-2-7-5l-2-3a1.6 1.6 0 0 1 2.5-2L8 14"/>',
 flashlight:'<path d="m6 4 12 0-2 8v8H8v-8Z"/><path d="M7 8h10M10 16h4"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4M11 5h2"/>',
 screwdriver:'<path d="m4 20 8-8m-1-2 6-7 4 4-7 7z"/>',
 key:keyIcon,'master-key':keyIcon,'red-key':keyIcon,
 paper:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/>',
 rc:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 11h4m-2-2v4m6-3 3-2 3 2m-5 3h4"/><circle cx="20" cy="16" r=".5"/>'
};
const dockIcon=kind=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dockPaths[kind]}</svg>`;

export class PhoneUI{
 constructor(root,onEquip,onClose,{canUse=()=>true,canEquip=canUse,onEdit=()=>{},onPhoto=()=>{},onMap=()=>{},onAppChange=()=>{},onHint=()=>{},onMusic=()=>{},onManual=()=>{},manualHTML=()=>'',postprocessing=()=>null,megaRenderer=()=>null,onEmyModel=async()=>{throw Error('No disponible');}}={}){
  this.getPostprocessing=postprocessing;this.getMegaRenderer=megaRenderer;this.megaLab={...MEGA_LAB_DEFAULT};this.emyLabOpen=false;
  this.emyModel='original';this.emyDraft='original';this.emyFull=false;this.emyBusy=false;this.emyStatus='';this.root=root;this.open=false;this.app='home';this.last='';this.readCount=0;this.readMessages=new WeakSet();this.score=0;this.direction=[1,0];this.pending=[1,0];this.resetSnake();
  this.gallery=[...gallerySprites];this.selectedPhoto=null;this.photoCount=0;this.messageTimes=new WeakMap();this.messageCount=0;this.latestNotice=null;this.clockMinute=-1;this.history=earlierMessages();
  this.canUse=canUse;this.onEdit=onEdit;this.onAppChange=onAppChange;this.onMusic=onMusic;this.manualHTML=manualHTML;this.homePage=0;this.flash=true;this.musicPlaying=false;this.notes=[];this.objective='';this.hint='';this.photoFlashTimer=0;this.editing=false;this.preview=false;this.onPresentationChange=()=>{};
  try{this.layout=readHUD(window.localStorage);}catch{this.layout={...DEFAULT_HUD};}
  const host=document.createElement('div');host.className='house-equipment';host.innerHTML=`<nav class="house-hotbar" aria-label="Objetos equipados"><button data-equip="flashlight" aria-label="Equipar linterna" title="Linterna"><span></span><small></small></button><button data-equip="phone" aria-label="Equipar teléfono" title="Teléfono"><span></span><small></small><b class="phone-badge" hidden aria-hidden="true">0</b></button></nav><button class="phone-notice" type="button" hidden></button>
  <section class="phone-screen" hidden role="dialog" aria-modal="true" aria-label="Teléfono de Kitty"><div class="phone-shell" data-page="home"><div class="phone-status"><time></time><i aria-hidden="true"></i><svg viewBox="0 0 44 14" aria-hidden="true"><path fill="currentColor" d="M1 10h2v3H1zm4-3h2v6H5zm4-3h2v9H9zm4-3h2v12h-2zm8 3h17v6H21z"/><rect x="19" y="2" width="21" height="10" rx="2" stroke="currentColor" fill="none"/><path d="M42 5v4" stroke="currentColor"/></svg></div><header><button data-app="home" aria-label="Volver al inicio del teléfono">‹</button><b></b><button data-app="close" aria-label="Guardar teléfono">×</button></header><main tabindex="-1"></main><button class="phone-home-indicator" data-app="home" aria-label="Inicio del teléfono"></button></div></section>
  <section class="hud-editor" hidden role="dialog" aria-label="Editar controles"><h2>Coloca tu hotbar</h2><p>La casa queda en pausa mientras ajustas.</p><label>Anclaje <select data-hud="anchor"><option value="left">Izquierda</option><option value="right">Derecha</option><option value="bottom">Abajo</option><option value="top">Arriba</option></select></label><label>Tamaño <input data-hud="size" type="range" min="40" max="64" step="2"></label><label>Desplazar X <input data-hud="x" type="range" min="-180" max="180" step="1"></label><label>Desplazar Y <input data-hud="y" type="range" min="-120" max="120" step="1"></label><label>Opacidad <input data-hud="opacity" type="range" min=".25" max=".9" step=".05"></label><output class="hud-measure"></output><div><button data-layout="copy">Copiar ajuste</button><button data-layout="reset">Restablecer</button><button data-layout="preview">Vista previa</button><button data-layout="done">Listo</button></div><small class="hud-copy-status" role="status"></small></section><div class="hud-preview-tools" hidden><output></output><button data-layout="back">Volver al editor</button><button data-layout="done">Listo</button></div>`;root.append(host);this.host=host;
  this.settings=root.querySelector('#lab-camera-settings');
  if(this.settings){
   host.querySelector('.phone-home-indicator').before(this.settings);
   this.settings.hidden=true;
  }
  const feed=root.querySelector('#house-messages');this.managedNotice=!!feed;if(feed){host.append(feed);feed.append(host.querySelector('.phone-notice'));}
  const nav=this.nav=host.querySelector('.house-hotbar');
  root.append(nav);
  // Virtual controller slot: never changes keyboard shortcuts or touch layout.
  this.emptySlot=document.createElement('button');this.emptySlot.dataset.equip='empty';this.emptySlot.title='Manos libres';this.emptySlot.setAttribute('aria-label','Manos libres');this.emptySlot.innerHTML=dockIcon('empty');
  nav.addEventListener('click',event=>{const slot=event.target.closest('[data-equip]');if(slot&&!this.editing&&canEquip())onEquip(slot.dataset.equip);});
  for(const [kind,label] of [['key','Llave con lazo'],['red-key','Llave roja'],['master-key','Llave maestra'],['paper','Nota'],['rc','Auto RC y tablet'],['screwdriver','Destornillador']]){
   const button=document.createElement('button');button.type='button';button.dataset.equip=kind;button.setAttribute('aria-label',label);button.title=label;
   button.innerHTML='<span>'+dockIcon(kind)+'</span><small></small>';nav.append(button);
  }
  const shell=host.querySelector('.phone-shell');let swipe=null,suppressUntil=0;
  shell.addEventListener('pointerdown',e=>{if(this.open&&this.app==='home'&&e.button===0)swipe={id:e.pointerId,x:e.clientX,y:e.clientY};});
  shell.addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.25){this.changePage(this.homePage+(dx<0?1:-1));suppressUntil=performance.now()+350;}});
  shell.addEventListener('pointercancel',()=>{swipe=null;});
  host.addEventListener('click',e=>{
   const action=e.target.closest('[data-layout]')?.dataset.layout;if(action){this.layoutAction(action);return;}
   if(this.editing)return;
   if(!this.open&&!canUse())return;
   if(e.target.closest('.phone-notice')){onEquip('phone',false);this.show('messages');return;}
   if(performance.now()<suppressUntil&&this.app==='home'){e.preventDefault();return;}
   const dot=e.target.closest('button[data-home-page]');if(dot){this.changePage(Number(dot.dataset.homePage));return;}
   if(this.app==='emy'&&this.open){
    const action=e.target.closest('[data-mega-action]')?.dataset.megaAction;
    const mode=e.target.closest('[data-mega-mode]')?.dataset.megaMode;
    const filter=e.target.closest('[data-mega-filter]')?.dataset.megaFilter;
    const adjust=e.target.closest('[data-mega-adjust]')?.dataset.megaAdjust;
    if(action||mode!==undefined||filter!==undefined||adjust){
     if(action==='open'||action==='back'){this.emyLabOpen=action==='open';this.last='';if(this.events)this.update(this.events,0);this.host.querySelector(this.emyLabOpen?'[data-mega-mode]':'[data-mega-action=open]')?.focus({preventScroll:true});return;}
     if(action==='house'){if(this.emyModel==='mega'){this.applyMegaLab();this.close();onClose();}return;}
     if(action==='reset')this.megaLab={...MEGA_LAB_DEFAULT};
     if(mode!==undefined)this.megaLab.mode=Number(mode);
     if(filter!==undefined)this.megaLab.filter=Number(filter);
     if(adjust){const [key,dir]=adjust.split(':');const spec=MEGA_ADJUST[key];if(spec){const [,min,max,step]=spec;this.megaLab[key]=Math.round(Math.min(max,Math.max(min,this.megaLab[key]+Number(dir)*step))*1000)/1000;}}
     this.applyMegaLab();this.refreshMegaLab();return;
    }
   }
   const previewAction=e.target.closest('[data-emy-preview]')?.dataset.emyPreview;
   if(previewAction){if(previewAction==='full')this.fullEmy(true);if(previewAction==='back')this.fullEmy(false);if(previewAction==='reset')this.emyViewer?.reset();if(previewAction==='plus')this.emyViewer?.adjustZoom(1.2);if(previewAction==='minus')this.emyViewer?.adjustZoom(1/1.2);return;}
   const draft=e.target.closest('[data-emy-model]');
   if(draft&&this.app==='emy'&&this.open){if(!this.emyBusy){this.emyDraft=draft.dataset.emyModel;this.emyLabOpen=false;this.emyStatus='';this.last='';this.update(this.events,0);}return;}
   const model=e.target.closest('[data-emy-apply]');
   if(model&&this.app==='emy'&&this.open){
    const id=this.emyDraft;
    if(this.emyBusy||id===this.emyModel||!canUse())return;
    this.emyBusy=true;this.emyStatus='Cargando modelo…';this.last='';if(this.events)this.update(this.events,0);
    void Promise.resolve().then(()=>onEmyModel(id)).then(()=>{this.emyModel=id;if(id!=='mega'){this.emyLabOpen=false;this.megaLab={...MEGA_LAB_DEFAULT};}this.applyMegaLab();this.emyStatus='Modelo aplicado ♡';}).catch(error=>{console.warn('Emy model selector',error);this.emyStatus='No se pudo cambiar. Se conserva el anterior.';}).finally(()=>{this.emyBusy=false;this.last='';if(this.events&&this.host.isConnected)this.update(this.events,0);});
    return;
   }
   const manual=e.target.closest('[data-manual]');if(manual){onManual(manual.dataset.manual);return;}
   const b=e.target.closest('[data-app]');if(b){if(b.dataset.app==='maps'){onMap();return;}if(b.dataset.app==='close'){this.close();onClose();}else{this.setApp(b.dataset.app);}}
   if(e.target.closest('[data-photo=take]'))onPhoto();
   if(e.target.closest('[data-photo=flash]')){this.flash=!this.flash;this.last='';this.update(this.events,0);}
   if(e.target.closest('[data-phone-hint]')&&this.open&&this.app==='messages'){if(this.events?.requestHint(onHint())){this.last='';this.update(this.events,0);}return;}
   if(e.target.closest('[data-phone-music]')){this.musicPlaying=!!onMusic(!this.musicPlaying);this.last='';this.update(this.events,0);}
   const photo=e.target.closest('[data-photo-index]');if(photo){this.selectedPhoto=this.gallery[Number(photo.dataset.photoIndex)];this.last='';}
   if(e.target.classList.contains('phone-screen')){this.close();onClose();}
   const d=e.target.closest('[data-dir]');if(d)this.turn(Number(d.dataset.dir));
  });
  for(const kind of ['flashlight','phone'])nav.querySelector('[data-equip='+kind+'] span').innerHTML=dockIcon(kind);
  host.addEventListener('input',e=>{const key=e.target.dataset.hud;if(!key)return;this.layout=normalizeHUD({...this.layout,[key]:e.target.value});this.applyLayout();try{writeHUD(window.localStorage,this.layout);}catch{}});
  this.resize=()=>this.applyLayout();window.addEventListener('resize',this.resize);this.observer=new ResizeObserver(this.resize);this.observer.observe(root);this.applyLayout();
 }
 applyLayout(){
  const nav=this.nav,count=nav.querySelectorAll('button:not([hidden])').length;
  const width=this.root.clientWidth,height=this.root.clientHeight;
  if(!width||!height)return;
  const style=getComputedStyle(this.root);
  const inset=edge=>parseFloat(style.getPropertyValue('--house-safe-'+edge))||0;
  const left=inset('left'),right=inset('right'),top=inset('top'),bottom=inset('bottom');
  const rect=hudRect(this.layout,width-left-right,height-top-bottom,count);
  rect.x+=left;rect.y+=top;
  if(this.layout.anchor==='bottom'&&width-left-right<680&&count>4){
   rect.y=Math.min(rect.y,height-bottom-70-rect.h);
  }
  this.rect=rect;
  this.root.dataset.hotbarAnchor=this.layout.anchor;this.root.style.setProperty('--hud-slot',rect.slot+'px');this.root.style.setProperty('--hud-opacity',this.layout.opacity);
  Object.assign(nav.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'});nav.classList.toggle('vertical',rect.vertical);
  const text=`X ${rect.x} · Y ${rect.y} · ${Math.round(rect.w)} × ${Math.round(rect.h)} px · botón ${Math.round(rect.slot)} px`;
  this.host.querySelector('.hud-measure').textContent=text;this.host.querySelector('.hud-preview-tools output').textContent=text;
  this.onPresentationChange();
 }
 edit(){this.close();this.editing=true;this.preview=false;this.previousEditFocus=document.activeElement;this.syncEditor();this.onEdit(true);this.host.querySelector('[data-hud=anchor]').focus();}
 syncEditor(){this.host.querySelector('.hud-editor').hidden=!this.editing||this.preview;this.host.querySelector('.hud-preview-tools').hidden=!this.editing||!this.preview;this.root.classList.toggle('house-hud-editing',this.editing);for(const f of this.host.querySelectorAll('[data-hud]'))f.value=this.layout[f.dataset.hud];this.applyLayout();}
 async layoutAction(action){
  if(action==='done'){this.editing=false;this.preview=false;this.syncEditor();this.onEdit(false);if(this.previousEditFocus?.isConnected)this.previousEditFocus.focus();}
  if(action==='preview'||action==='back'){this.preview=action==='preview';this.syncEditor();this.host.querySelector(this.preview?'.hud-preview-tools button':'[data-hud=anchor]').focus();}
  if(action==='reset'){this.layout={...DEFAULT_HUD};try{writeHUD(window.localStorage,this.layout);}catch{}this.syncEditor();}
  if(action==='copy'){const text=JSON.stringify({...this.layout,viewport:[this.root.clientWidth,this.root.clientHeight],rect:this.rect});try{await navigator.clipboard.writeText(text);this.host.querySelector('.hud-copy-status').textContent='Ajuste copiado. Puedes pegarlo junto a tu captura.';}catch{this.host.querySelector('.hud-copy-status').textContent=text;}}
 }
 motionAllowed(){return !this.root.classList.contains('house-motion-reduced')&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
 equip(kind){
  const changed=this.selectedEquipment!==kind;this.selectedEquipment=kind;
  for(const b of this.nav.querySelectorAll('[data-equip]')){
   const selected=b.dataset.equip===kind;
   if(b.getAttribute('aria-pressed')!==String(selected))b.setAttribute('aria-pressed',String(selected));
   if(changed&&selected&&this.motionAllowed()&&b.animate){b.querySelector('span')?.animate([{transform:'translateY(4px) scale(.87)',opacity:.65},{transform:'translateY(-2px) scale(1.08)',opacity:1},{transform:'translateY(0) scale(1)',opacity:1}],{duration:260,easing:'ease-out'});}
  }
  if(kind!=='phone')this.close();
 }
 revealEquipment(dir){
  const slots=this.padSlots(),i=slots.findIndex(b=>b.dataset.equip===this.selectedEquipment);
  if(i<0)return;
  if(!this.carousel){this.carousel=document.createElement('div');this.carousel.className='pad-equipment-carousel';this.carousel.setAttribute('aria-hidden','true');this.root.append(this.carousel);}
  this.carousel.replaceChildren();
  const track=document.createElement('div');track.className='pad-equipment-track';
  for(const offset of [-1,0,1]){if(offset&&slots.length<2)continue;if(offset===1&&slots.length===2)continue;const source=slots[(i+offset+slots.length)%slots.length],item=document.createElement('div');item.className='pad-equipment-item'+(offset===0?' active':'');const icon=source.querySelector('svg')||source.querySelector('span');if(icon)item.append(icon.cloneNode(true));else item.textContent=(source.getAttribute('aria-label')||'?').slice(0,1);const badge=source.querySelector('.phone-badge:not([hidden])');if(badge)item.append(badge.cloneNode(true));track.append(item);}
  const name=document.createElement('small');name.textContent=slots[i].title||slots[i].getAttribute('aria-label')||'';
  const controls=document.createElement('span');controls.className='pad-equipment-controls';controls.textContent='L1 / R1 · Cambiar objeto';
  this.carousel.append(track,name,controls);this.root.classList.add('house-equipment-reveal');clearTimeout(this.equipmentRevealTimer);
  if(this.motionAllowed())track.animate([{transform:'translateX('+dir*12+'px)',opacity:.55},{transform:'translateX(0)',opacity:1}],{duration:180,easing:'ease-out'});
  this.equipmentRevealTimer=setTimeout(()=>this.root.classList.remove('house-equipment-reveal'),1500);
 }
 visibleSlots(){return [...this.nav.querySelectorAll('[data-equip]:not([hidden])')];}
 padSlots(){return [this.emptySlot,...this.visibleSlots().filter(b=>!b.disabled)];}
 setInventory(inventory){
  const available={'master-key':inventory.masterKey,screwdriver:inventory.screwdriver,flashlight:inventory.torch,phone:true,key:inventory.key,'red-key':inventory.redKey,paper:!!inventory.pendingNote||inventory.notes.length>0,rc:!!inventory.rc};
  const old=new Map(this.visibleSlots().map(button=>[button,button.getBoundingClientRect()]));
  for(const button of this.nav.querySelectorAll('[data-equip]'))button.hidden=!available[button.dataset.equip];
  const papers=this.nav.querySelector('[data-equip=paper]');
  const label=inventory.notes.at(-1)?.id==='piano-sheet'&&!inventory.pendingNote?'Partitura':'Notas';
  papers.setAttribute('aria-label',label);
  this.visibleSlots().forEach((button,i)=>{button.querySelector('small').textContent=String(i+1);button.title=button.getAttribute('aria-label');});
  this.applyLayout();
  if(this.motionAllowed()&&this.nav.isConnected)for(const button of this.visibleSlots()){
   const before=old.get(button),after=button.getBoundingClientRect();
   if(!after.width||!button.animate)continue;
   if(!before?.width)button.animate([{opacity:0,transform:'scale(.78)'},{opacity:1,transform:'scale(1)'}],{duration:210,easing:'ease-out'});
   else {const x=before.left-after.left,y=before.top-after.top;if(Math.hypot(x,y)>2)button.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:230,easing:'ease-out'});}
  }
 }
 minimizePostprocessing(){
  this.postprocessingFocus=document.activeElement?.id;this.close();
  if(!this.postprocessingPreview){const button=document.createElement('button');button.className='pp-return';button.textContent='↩ Postprocesado';button.addEventListener('click',()=>this.show('postprocessing'));this.root.append(button);this.postprocessingPreview=button;}
  this.postprocessingPreview.hidden=false;
 }
 get unreadCount(){return Math.max(0,this.messageCount-this.readCount);}
 snapshotChat(events){return events.snapshotChat(message=>this.readMessages.has(message));}
 restoreChat(events,saved){this.readMessages=new WeakSet(events.restoreChat(saved)||[]);this.messageTimes=new WeakMap();this.latestNotice=null;this.last='';this.update(events,0);}
 show(app='home'){
  if(!this.canUse()||this.editing||this.open)return;
  if(this.postprocessingPreview)this.postprocessingPreview.hidden=true;
  this.open=true;this.root.classList.add('house-phone-open');this.app=app;if(app==='emy')this.emyDraft=this.emyModel;this.selectedPhoto=null;this.last='';this.previousFocus=document.activeElement;this.syncAppMode();
  this.host.querySelector('.phone-screen').hidden=false;
  if(this.motionAllowed()){const shell=this.host.querySelector('.phone-shell');shell.animate?.([{opacity:0,translate:'0 28px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}],{duration:260,easing:'cubic-bezier(.22,.7,.3,1)'});}
  if(this.events)this.update(this.events,0);
  this.host.querySelector('[data-app=close]').focus();if(app==='postprocessing'&&this.postprocessingFocus){this.root.querySelector('#'+this.postprocessingFocus)?.focus();this.postprocessingFocus=null;}this.onPresentationChange();
 }
 get canWalk(){return this.open&&!['settings','snake','emy','postprocessing'].includes(this.app);}
 syncAppMode(){this.root.classList.toggle('house-phone-walk',this.canWalk);this.host.querySelector('.phone-screen').setAttribute('aria-modal',String(!this.canWalk));this.root.classList.toggle('house-phone-camera',this.open&&this.app==='camera');this.onAppChange(this.open?this.app:null);}
 setApp(app){
  if(this.app==='emy'&&app!=='emy')this.disposeEmy();if(app==='emy'&&this.app!=='emy')this.emyDraft=this.emyModel;
  const shell=this.host.querySelector('.phone-shell'),turn=this.open&&(this.app==='camera')!==(app==='camera');
  if(turn)this.rotation?.cancel();
  const before=turn?shell.getBoundingClientRect():null;
  if(this.app==='postprocessing'&&app!=='postprocessing'){this.postprocessingApp?.dispose();this.postprocessingApp=null;}
  this.app=app;this.selectedPhoto=null;if(app==='snake')this.resetSnake();this.last='';this.syncAppMode();if(this.events)this.update(this.events,0);
  if(!before?.width||!shell.animate||this.root.classList.contains('house-motion-reduced')||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const after=shell.getBoundingClientRect(),angle=app==='camera'?-90:90;
  if(!after.width||!after.height)return;
  // Final layout is immediately the correct orientation; rotate the actual
  // chassis around its center, with a small uniform scale during the turn to
  // keep its corners inside the viewport. Never interpolate width and height.
  const dx=before.left+before.width/2-after.left-after.width/2,dy=before.top+before.height/2-after.top-after.height/2;
  const clearance=Math.min(1,(window.innerHeight-16)/Math.hypot(after.width,after.height));
  this.rotation=shell.animate([
   {transform:'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg)'},
   {transform:'translate('+dx*.5+'px,'+dy*.5+'px) rotate('+angle*.5+'deg) scale('+clearance+')',offset:.5},
   {transform:'translate(0,0) rotate(0deg)'}
  ],{duration:320,easing:'cubic-bezier(.22,.7,.3,1)'});
 }
 changePage(page){this.homePage=Math.max(0,Math.min(PHONE_PAGES.length-1,page));this.last='';if(this.events)this.update(this.events,0);}
 close(){this.postprocessingApp?.dispose();this.postprocessingApp=null;this.disposeEmy();this.rotation?.cancel();if(this.settings){this.settings.open=false;this.settings.hidden=true;}const wasOpen=this.open;this.open=false;this.root.classList.remove('house-phone-open');if(wasOpen)this.syncAppMode();this.host.querySelector('.phone-screen').hidden=true;if(wasOpen&&this.previousFocus?.isConnected)this.previousFocus.focus({preventScroll:true});if(wasOpen)this.onPresentationChange();}
 resetSnake(){this.snake=[[4,6],[3,6],[2,6]];this.food=[9,6];this.direction=[1,0];this.pending=[1,0];this.clock=0;this.score=0;this.dead=false;}
 turn(index){const d=[[0,-1],[1,0],[0,1],[-1,0]][index];if(d[0]!==-this.direction[0]||d[1]!==-this.direction[1])this.pending=d;}
 key(key){const n={ArrowUp:0,w:0,ArrowRight:1,d:1,ArrowDown:2,s:2,ArrowLeft:3,a:3}[key];if(this.open&&this.app==='snake'&&n!==undefined)this.turn(n);}
 rememberEmy(canvas){
  if(this.emyMemory)return;
  const image=document.createElement('canvas'),scale=Math.min(1,640/canvas.width);image.width=Math.round(canvas.width*scale);image.height=Math.round(canvas.height*scale);
  image.getContext('2d').drawImage(canvas,0,0,image.width,image.height);
  this.emyMemory=true;this.gallery.push({url:image.toDataURL('image/jpeg',.83),label:'Emy ♡ · Nuestro encuentro'});this.last='';
 }
 takePhoto(canvas){
  const image=document.createElement('canvas'),aspect=16/9,sw=Math.min(canvas.width,canvas.height*aspect),sh=Math.min(canvas.height,canvas.width/aspect),scale=Math.min(1,960/sw);
  image.width=Math.round(sw*scale);image.height=Math.round(sh*scale);
  image.getContext('2d').drawImage(canvas,(canvas.width-sw)/2,(canvas.height-sh)/2,sw,sh,0,0,image.width,image.height);
  const photo={url:image.toDataURL('image/jpeg',.78),label:'Casa · '+formatPhoneTime()};
  this.gallery.unshift(photo);
  if(this.flash){this.root.classList.add('phone-photo-taken');clearTimeout(this.photoFlashTimer);this.photoFlashTimer=setTimeout(()=>this.root.classList.remove('phone-photo-taken'),160);}
  if(this.gallery.length>gallerySprites.length+8+Number(!!this.emyMemory))this.gallery.splice(8,1);
  this.photoCount++;this.last='';
 }
 updateCamera(canvas,now){
  if(!this.open||this.app!=='camera'||now-(this.lastPreview||0)<125)return;
  const preview=this.host.querySelector('.phone-camera-view canvas');if(!preview)return;
  this.lastPreview=now;
  // Center-crop instead of stretching the house into a different aspect ratio.
  const aspect=preview.width/preview.height,sw=Math.min(canvas.width,canvas.height*aspect),sh=Math.min(canvas.height,canvas.width/aspect);
  preview.getContext('2d').drawImage(canvas,(canvas.width-sw)/2,(canvas.height-sh)/2,sw,sh,0,0,preview.width,preview.height);
 }
 update(events,dt){
  this.events=events;
  const incoming=events.messages.filter(message=>message.from!=='Tú');
  this.messageCount=incoming.length;
  if(this.open&&this.app==='messages')for(const message of incoming)this.readMessages.add(message);
  this.readCount=incoming.filter(message=>this.readMessages.has(message)).length;
  for(const message of events.messages)if(!this.messageTimes.has(message))this.messageTimes.set(message,formatPhoneTime());
  const latest=incoming.at(-1),unread=this.messageCount>this.readCount;
  const count=this.unreadCount,label=count>9?'9+':String(count);
  const badge=this.nav.querySelector('.phone-badge');if(badge.hidden===unread)badge.hidden=!unread;
  if(badge.textContent!==label)badge.textContent=label;
  const phoneSlot=this.nav.querySelector('[data-equip=phone]'),accessible=count?'Equipar teléfono · '+count+(count===1?' mensaje sin leer':' mensajes sin leer'):'Equipar teléfono';
  if(phoneSlot.getAttribute('aria-label')!==accessible){phoneSlot.setAttribute('aria-label',accessible);phoneSlot.title=accessible;}
  const carouselBadge=this.carousel?.querySelector('.phone-badge');if(carouselBadge){carouselBadge.hidden=!unread;if(carouselBadge.textContent!==label)carouselBadge.textContent=label;}
  const notice=this.host.querySelector('.phone-notice');
  const noticeHidden=!unread||this.open;if(!this.managedNotice&&notice.hidden!==noticeHidden)notice.hidden=noticeHidden;
  if(latest&&latest!==this.latestNotice){notice.innerHTML=phoneNotice(latest,this.messageTimes.get(latest));this.latestNotice=latest;}
  if(!this.open)return;
  if(this.app==='postprocessing')this.postprocessingApp?.update();
  const minute=Math.floor(Date.now()/60000);
  if(this.clockMinute!==minute){this.clockMinute=minute;this.host.querySelector('.phone-status time').textContent=formatPhoneTime();}
  if(this.app==='messages')events.read();
  if(this.app==='snake'&&!this.dead){this.clock+=dt;if(this.clock>=.18){this.clock=0;this.direction=this.pending;const head=[this.snake[0][0]+this.direction[0],this.snake[0][1]+this.direction[1]],eat=head[0]===this.food[0]&&head[1]===this.food[1],body=eat?this.snake:this.snake.slice(0,-1);if(head.some(v=>v<0||v>=12)||body.some(p=>p[0]===head[0]&&p[1]===head[1]))this.dead=true;else{this.snake.unshift(head);if(eat){this.score++;const free=[];for(let x=0;x<12;x++)for(let y=0;y<12;y++)if(!this.snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);if(free.length)this.food=free[Math.floor(Math.random()*free.length)];else this.dead=true;}else this.snake.pop();}}}
  // A changing message, photo or game clock must not detach the home
  // controls while a player is pressing them. The unread dots update in
  // place, independently of the page and the actual app grid.
  const stamp=this.app==='home'?'home|'+this.homePage:
   [this.app,this.homePage,events.messages.length,events.typing,!!events.hintReply,this.score,this.dead,this.photoCount,this.flash,this.musicPlaying,this.hint,this.app==='journal'?this.notes.length+':'+this.objective:'',this.app==='progress'?this.progress?.mask:0,this.app==='emy'?this.emyModel+':'+this.emyDraft+':'+this.emyBusy+':'+this.emyStatus+':'+this.emyLabOpen:''].join('|');
  if(stamp!==this.last){const hintFocused=this.app==='messages'&&document.activeElement?.matches('[data-phone-hint]');this.last=stamp;this.renderApp(events,unread);this.homeUnread=unread;if(hintFocused)this.host.querySelector('[data-phone-hint]')?.focus({preventScroll:true});}
  if(this.app==='emy'&&this.emyLabOpen)this.refreshMegaLab();
  if(this.app==='home'&&this.homeUnread!==unread){
   for(const icon of this.host.querySelectorAll('.phone-app-icon.messages')){
    const dot=icon.querySelector('i');
    if(unread&&!dot){const marker=document.createElement('i');marker.setAttribute('aria-label','Mensaje sin leer');icon.append(marker);}
    else if(!unread&&dot)dot.remove();
   }
   this.homeUnread=unread;
  }
  if(this.app==='snake'){
   const board=this.host.querySelector('canvas'),signature=this.food.join(',')+'|'+this.snake.map(p=>p.join(',')).join(';');
   if(board!==this.snakeBoard||signature!==this.snakePaint){
    this.snakeBoard=board;this.snakePaint=signature;const c=board.getContext('2d');c.fillStyle='#222b29';c.fillRect(0,0,240,240);c.fillStyle='#f49cba';c.fillRect(this.food[0]*20+2,this.food[1]*20+2,16,16);c.fillStyle='#bad59e';for(const [x,y]of this.snake)c.fillRect(x*20+1,y*20+1,18,18);
   }
  }
 }
 renderApp(events,unread){
  const shell=this.host.querySelector('.phone-shell'),main=shell.querySelector('main'),previous=shell.dataset.page;
  shell.dataset.page=this.app;
  if(this.settings){
   this.settings.hidden=this.app!=='settings';
   this.settings.open=this.app==='settings';
  }
  main.hidden=this.app==='settings';
  if(this.app==='postprocessing'){const controller=this.getPostprocessing();if(controller&&this.postprocessingApp?.controller!==controller){this.postprocessingApp?.dispose();this.postprocessingApp=mountPostprocessingApp(main,controller,{phone:this});}}
  if(this.app==='progress')main.innerHTML=this.progress?.html||'';
  shell.querySelector('header b').innerHTML={postprocessing:'Postprocesado',home:'',messages:'<span class="phone-avatar">☺</span> Amigos :)',snake:'Snake · '+this.score,photos:'Fotos',camera:'Cámara',settings:'Settings',progress:'Progreso',journal:'Diario',music:'Música',clock:'Reloj',calendar:'Calendario',weather:'Tiempo',calculator:'Calculadora',contacts:'Contactos',heart:'Recuerdos',manual:'Manual de campo',emy:'Emi 🐾'}[this.app]||'';
  shell.querySelector('header [data-app=home]').hidden=this.app==='home';
  if(this.app==='home')main.innerHTML=phoneHome(unread,this.homePage);
  if(this.app==='messages'){
   main.innerHTML=phoneChat(events.messages,events.typing,message=>this.messageTimes.get(message),this.history,!!events.hintReply);
   const chat=main.querySelector('.phone-chat');chat.scrollTop=chat.scrollHeight;

  }
  if(this.app==='snake')main.innerHTML=`<canvas width="240" height="240" aria-label="Tablero de Snake"></canvas>${this.dead?'<button data-app="snake">Reintentar Snake</button>':''}<div class="snake-controls"><button data-dir="0" aria-label="Arriba">↑</button><button data-dir="3" aria-label="Izquierda">←</button><button data-dir="2" aria-label="Abajo">↓</button><button data-dir="1" aria-label="Derecha">→</button></div>`;
  if(this.app==='photos')main.innerHTML=this.selectedPhoto?`<button data-app="photos">‹ Todas las fotos</button><img class="phone-full-photo" src="${this.selectedPhoto.url}" alt="${this.selectedPhoto.label}">`:`<div class="phone-gallery">${this.gallery.map((photo,i)=>`<button data-photo-index="${i}"><img loading="lazy" src="${photo.url}" alt=""><span>${photo.label}</span></button>`).join('')}</div>`;
  if(this.app==='camera')main.innerHTML=`<div class="phone-camera-view"><canvas width="480" height="270" aria-label="Visor de la casa"></canvas><div class="phone-camera-grid" aria-hidden="true"></div></div><div class="phone-camera-actions"><button data-app="photos" aria-label="Abrir Fotos">${this.photoCount?`<img src="${this.gallery[0].url}" alt="">`:'▧'}</button><button data-photo="take" aria-label="Fotografiar la casa"></button><button data-photo="flash" aria-label="Flash" aria-pressed="${this.flash}">${this.flash?'⚡':'⚡̸'}</button></div><small class="phone-camera-mode">FOTO · 16:9</small>`;
  if(this.app==='journal')main.innerHTML=phoneJournal(this.notes,this.objective);
  if(this.app==='manual')main.innerHTML=this.manualHTML();
  if(this.app==='emy'){
   main.innerHTML='<div class="phone-emy-models emy-gallery"><div class="emy-preview-slot"></div><button data-emy-preview="full" aria-label="Ampliar modelo">⛶ Pantalla completa</button><div class="emy-model-options">'+EMY_MODELS.map(m=>'<button data-emy-model="'+m.id+'" aria-pressed="'+(this.emyDraft===m.id)+'" '+(this.emyBusy?'disabled':'')+'><b>'+m.label+'</b><small>'+(this.emyModel===m.id?'En uso':m.description)+'</small></button>').join('')+'</div><button data-emy-apply '+(this.emyBusy||this.emyDraft===this.emyModel?'disabled':'')+'>Aplicar modelo</button><p role="status" aria-live="polite">'+this.emyStatus+'</p></div>';
   const gallery=main.querySelector('.emy-gallery');
   if(this.emyDraft==='mega'){
    if(this.emyLabOpen){
     gallery.querySelector('.emy-model-options')?.remove();gallery.querySelector('[data-emy-apply]')?.remove();
     gallery.insertAdjacentHTML('beforeend',megaLabHTML());
    }else gallery.querySelector('.emy-preview-slot').insertAdjacentHTML('beforebegin','<button type="button" data-mega-action="open">⚙ Laboratorio Mega Emi</button>');
   }else this.emyLabOpen=false;
   this.mountEmy(main.querySelector('.emy-preview-slot'));
   if(this.emyLabOpen)this.refreshMegaLab();
  }
  if(this.app==='music')main.innerHTML='<div class="phone-music"><div class="phone-album">♫</div><h2>Una melodía para Kitty</h2><p>Melodía original · caja musical</p><button data-phone-music aria-pressed="'+this.musicPlaying+'">'+(this.musicPlaying?'Ⅱ Pausar':'▶ Reproducir')+'</button></div>';
  if(['weather','clock','calendar','calculator','contacts','heart'].includes(this.app)){
   const descriptions={weather:'Noche tranquila · sin conexión meteorológica',clock:formatPhoneTime(),calendar:'Un día especial ♡',calculator:'Calculadora · vista decorativa',contacts:'Amigos :) · Lois · Emy ♡',heart:'Cada recuerdo cuenta ♡'};
   main.innerHTML='<div class="phone-quiet-app"><strong>'+descriptions[this.app]+'</strong></div>';
  }
  if(previous!==this.app)main.focus({preventScroll:true});
 }
 applyMegaLab(){
  this.getMegaRenderer()?.setMegaLab(this.megaLab);
  this.emyViewer?.setMegaLab(this.emyDraft==='mega'?this.megaLab:MEGA_LAB_DEFAULT);
 }
 refreshMegaLab(){
  const panel=this.host.querySelector('.mega-lab');if(!panel)return;
  for(const button of panel.querySelectorAll('[data-mega-mode],[data-mega-filter]')){const pressed=button.dataset.megaMode!==undefined?Number(button.dataset.megaMode)===this.megaLab.mode:Number(button.dataset.megaFilter)===this.megaLab.filter;button.setAttribute('aria-pressed',String(pressed));button.style.background=pressed?'#73526f':'';button.style.color=pressed?'white':'';}
  for(const output of panel.querySelectorAll('[data-mega-value]'))output.textContent=this.megaLab[output.dataset.megaValue].toFixed(2);
  const renderer=this.getMegaRenderer(),viewer=this.emyViewer;
  const info='Visor: '+megaLabInfo(viewer?.texture)+'\nCasa: '+(renderer?.megaActive?megaLabInfo(renderer.emyCoatTexture):'Aplica Mega Emi primero')+'\nModo: '+MEGA_MODES[this.megaLab.mode]+' · material 20.45\n'+(renderer?renderer.canvas.width+'×'+renderer.canvas.height+' · '+renderer.quality+' · post '+(renderer.megaPostActive?'ON':'OFF'):'')+'\nVisor '+(viewer?viewer.canvas.width+'×'+viewer.canvas.height:'—');
  const out=panel.querySelector('[data-mega-info]');if(out.textContent!==info)out.textContent=info;
  panel.querySelector('[data-mega-action=house]').disabled=this.emyModel!=='mega';
 }
 mountEmy(slot){
  if(!this.emyCanvas){this.emyCanvas=document.createElement('canvas');this.emyCanvas.setAttribute('aria-label','Vista previa 3D de Emy');this.emyPreviewStatus=document.createElement('small');this.emyPreviewStatus.className='emy-preview-status';}
  if(!this.emyFull)slot.append(this.emyCanvas,this.emyPreviewStatus);
  if(!this.emyViewer){try{this.emyViewer=new EmyPreview(this.emyCanvas,s=>{if(this.emyPreviewStatus)this.emyPreviewStatus.textContent=s;});}catch(e){this.emyPreviewStatus.textContent='Vista previa no disponible';return;}}
  if(this.emyPreviewId!==this.emyDraft){this.emyPreviewId=this.emyDraft;void this.emyViewer.select(this.emyDraft);}
  this.applyMegaLab();this.emyViewer.request();
 }
 fullEmy(open){
  if(open===this.emyFull||!this.emyViewer)return;
  this.emyFull=open;
  if(open){const panel=document.createElement('section');panel.className='emy-full-view';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Visor de Emy');panel.innerHTML='<header><button data-emy-preview="back">‹ Volver</button><b>Emy · Vista 3D</b><button data-emy-preview="reset">Restablecer</button></header><div class="emy-full-canvas"></div><footer><button data-emy-preview="minus">−</button><span>Arrastra para girar · pellizca para acercar</span><button data-emy-preview="plus">+</button></footer>';this.host.append(panel);this.root.classList.add('house-emy-full');this.emyPanel=panel;panel.querySelector('.emy-full-canvas').append(this.emyCanvas,this.emyPreviewStatus);panel.querySelector('button').focus();}
  else{this.root.classList.remove('house-emy-full');this.host.querySelector('.emy-preview-slot')?.append(this.emyCanvas,this.emyPreviewStatus);this.emyPanel?.remove();this.emyPanel=null;this.host.querySelector('[data-emy-preview=full]')?.focus();}
  this.onEdit();this.emyViewer.request();
 }
 disposeEmy(){const full=this.emyFull;this.emyFull=false;this.root.classList.remove('house-emy-full');this.emyPanel?.remove();this.emyPanel=null;this.emyViewer?.destroy();this.emyViewer=null;this.emyCanvas?.remove();this.emyCanvas=null;this.emyPreviewStatus?.remove();this.emyPreviewStatus=null;this.emyPreviewId=null;if(full)this.onEdit();}
 destroy(){this.postprocessingPreview?.remove();this.postprocessingApp?.dispose();this.disposeEmy();this.carousel?.remove();this.root.classList.remove('house-equipment-reveal');clearTimeout(this.equipmentRevealTimer);clearTimeout(this.photoFlashTimer);this.root.classList.remove('phone-photo-taken');this.observer.disconnect();this.nav.remove();window.removeEventListener('resize',this.resize);this.host.remove();}
}
