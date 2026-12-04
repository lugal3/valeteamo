import {useRef,useState} from 'react';
import {campaignStorage,type CampaignSlot} from '../demo/campaign-slots.js';
import {slotSummary,exportSlot,importSlot,deleteSlot,validateBackup,type ReplayChapter} from '../demo/slot-management.js';
const titles:Record<ReplayChapter,string>={garden:'El jardín',village:'La villa',trail:'El atajo',house:'La casa',picnic:'El picnic'};
// Original vector illustrations, no extra network requests or sprite dependencies.
function SlotIllustration({chapter,empty,slot}:{chapter:ReplayChapter;empty:boolean;slot:CampaignSlot}){
 const night=!empty&&(chapter==='trail'||chapter==='house'),party=!empty&&chapter==='picnic';
 const sky=night?'#a9acc8':party?'#f9d9b3':(['#f6d9d8','#eee2bd','#dce0f1'] as const)[slot-1];
 const dress=night?'#a995b9':party?'#eaa3ac':(['#c77c9a','#86a99c','#9c9bc2'] as const)[slot-1];
 return <svg className="vt-slot-picture" viewBox="0 0 160 108" aria-hidden="true">
  <rect x="3" y="3" width="154" height="102" rx="6" fill={sky}/>
  <g fill="none" stroke="#fff9eb" strokeWidth=".8" opacity=".8"><rect x="6" y="6" width="148" height="96" rx="4" strokeDasharray="2 2"/><path d="M14 43q12-9 21-1M118 35q12-8 29-2M15 13h15M130 97h15"/></g>
  {Array.from({length:12},(_,i)=><path key={i} d="M0 -3L.8 -.8L3 0L.8 .8L0 3L-.8 .8L-3 0L-.8 -.8Z" transform={'translate('+(11+(i*29)%138)+' '+(10+(i*17)%44)+')'} fill={night?'#fff2cf':'#fffaf0'} opacity={.55+i%3*.15}/>)}
  {!night&&<g fill="#fff9ec" opacity=".85"><path d="M13 38q-5-8 5-10 3-9 11-5 11-2 13 8 8 5-3 8Z"/><path d="M116 29q1-7 8-7 3-9 11-3 8-2 10 7 7 3 1 6Z"/></g>}
  <path d="M5 81 Q38 70 76 83 T155 80 V104 H5Z" fill={night?'#777d9b':'#c8d5a5'}/>
  {night?<><circle cx="29" cy="22" r="12" fill="#fff2c8"/><circle cx="34" cy="18" r="11" fill="#a9acc8"/><path d="M45 20v7m-3-3h6 M126 14v8m-4-4h8" stroke="#fff5dc" strokeWidth="2"/></>:<g fill="#e6b4bf"><path d="M15 21q-8-11-12 0 0 6 12 13 12-7 12-13-4-11-12 0Z"/><path d="M140 19q-5-8-9 0 0 5 9 10 9-5 9-10-4-8-9 0Z"/></g>}
  {chapter==='house'&&!empty?<g stroke="#65465a" strokeWidth="2.5" strokeLinejoin="round"><path d="M111 44h34v40h-34Z" fill="#d8b39e"/><path d="M104 44l24-21 25 21Z" fill="#9d6479"/><path d="M122 65h12v19h-12Z" fill="#75536c"/><rect x="115" y="49" width="9" height="9" fill="#fff0ac"/></g>:party?<g stroke="#8b5363" strokeWidth="2"><path d="M116 68h32v17h-32Z" fill="#e9a2ac"/><path d="M113 67h38v7h-38Z" fill="#fff4dc"/><path d="M132 66V54" stroke="#94728a"/><path d="M132 53q-6-8 0-12 6 7 0 12Z" fill="#efb450" stroke="none"/></g>:<g stroke="#8b9d73" strokeWidth="2" fill="#eab0c1"><path d="M21 93V77 M139 96V79"/><circle cx="21" cy="76" r="5"/><circle cx="139" cy="78" r="5"/></g>}
  <g aria-hidden="true" fill={night?'#d4c3df':'#f8f1c9'} opacity=".9">{Array.from({length:13},(_,i)=><ellipse key={i} cx={8+(i*19)%145} cy={84+(i*7)%17} rx="2.4" ry="1.4"/>)}</g>
  <g stroke="#654653" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="80" cy="95" rx="31" ry="5" fill="#75505a" opacity=".15" stroke="none"/>
   <path d="M62 64q-12 4-14 19 8 8 17-2M98 64q12 4 14 19-8 8-17-2" fill="#fffaf2"/>
   <path d="M65 66h30l6 22q-21 11-42 0Z" fill={dress}/>
   <path d="M62 86q-6 7-2 10h16v-8M98 86q6 7 2 10H84v-8" fill="#fffaf2"/>
   <path d="M49 35 47 15q0-4 5-2l19 10q12-3 23 0l19-10q5-2 5 3l-2 22q11 12 3 25-8 15-39 16-33 0-42-17-7-13 9-27Z" fill="#fffaf2"/>
   <ellipse cx="66" cy="50" rx="3" ry="4.5" fill="#5a4149" stroke="none"/><ellipse cx="99" cy="50" rx="3" ry="4.5" fill="#5a4149" stroke="none"/>
   <ellipse cx="82" cy="57" rx="5" ry="3" fill="#edc66c" strokeWidth="1.5"/>
   <path d="M49 47 36 43M48 55 35 55M49 62 37 66M117 47 130 43M118 55 131 55M117 62 129 66" fill="none"/>
   <path d="M101 27q-16-15-17-2-1 13 17 7 18 8 19-5 0-13-19 0Z" fill={night?'#dd91ba':'#e4798f'}/><circle cx="102" cy="28" r="5" fill="#ed9cad"/>
   <path d="M75 82q5 4 10 0" stroke="#fff7e9" strokeWidth="1.2" fill="none"/><circle cx="80" cy="73" r="2" fill="#f8e5a3" stroke="none"/>
   {night&&<><path d="M54 77l-8 4 3 8 13-4Z" fill="#b89574"/><path d="M46 81l-7 2 3 7 7-1Z" fill="#fff0ab"/></>}
  </g>
  {!empty&&!night&&<g transform="translate(20 84)" stroke="#665965" strokeWidth="1.4" strokeLinejoin="round"><path d="M-8 7Q-18 7-16-1" fill="none" strokeWidth="3"/><ellipse cy="6" rx="11" ry="8" fill="#b7b0b5"/><path d="M-12-6l-2-11 10 5 8-1 9-5-1 12Q19 9 0 10-18 9-12-6Z" fill="#c4bec2"/><path d="M-5 4Q0 0 5 4L4 8H-4Z" fill="#f2eae0" stroke="none"/><ellipse cx="-5" cy="-3" rx="2" ry="2.8" fill="#e8c570"/><ellipse cx="5" cy="-3" rx="2" ry="2.8" fill="#e8c570"/><path d="M-1 1h2l-1 2Z" fill="#996d7e"/></g>}
  {empty&&<g fill="#e9a4b5" stroke="#b76e86" strokeWidth="1.2"><path d="M139 42q-7-10-13-2-4 8 13 17 17-9 13-17-6-8-13 2Z"/><path d="M25 55q-5-6-9-1-3 5 9 12 12-7 9-12-4-5-9 1Z"/></g>}
  <path d="M4 19V4h26M130 104h26V89" fill="none" stroke="#fff8df" strokeWidth="2"/>
 </svg>;
}

export function SlotCard({slot,last,onPlay,onAlbum,onManage}:{slot:CampaignSlot;last:boolean;onPlay:()=>void;onAlbum:()=>void;onManage:()=>void}){
 const s=slotSummary(campaignStorage(slot));
 const milestone=s.chapter==='picnic'?3:s.chapter==='house'?2:s.chapter==='trail'?1:0;
 return <div className="cosmos-slot-row vt-slot-card" data-slot-empty={s.empty} data-card-slot={slot}><button className="cosmos-heart-start cosmos-save-slot" data-save-slot={slot} onClick={onPlay}><span className="vt-slot-info"><strong>Partida 0{slot}{last&&<small> · Última</small>}</strong><span className="vt-slot-artframe"><SlotIllustration chapter={s.chapter} empty={s.empty} slot={slot}/><span className="vt-slot-sticker" aria-hidden="true">{s.empty?'♡':s.progress===100?'✦':'✿'}</span></span><span className="vt-slot-chapter">{s.empty?'Nueva aventura':titles[s.chapter]} <b>{s.progress}%</b></span><progress max={100} value={s.progress} aria-label="Avance de hitos"/><span className="vt-slot-route" aria-hidden="true">{['Jardín','Rastro','Casa','Picnic'].map((name,i)=><span key={name} data-reached={!s.empty&&i<=milestone}><i>{['✿','◇','⌂','♡'][i]}</i><em>{name}</em></span>)}</span><span className="vt-slot-play">{s.empty?'Comenzar':'Continuar'} <span aria-hidden="true">›</span></span><small className="vt-slot-date">{s.updated?new Date(s.updated).toLocaleDateString('es-CL'):'Sin fecha registrada'}</small></span></button><div className="vt-slot-actions"><button className="cosmos-album-button" onClick={onAlbum} aria-label={'Álbum de partida 0'+slot}>Álbum ♡</button><button className="cosmos-album-button" onClick={onManage} aria-label={'Gestionar partida 0'+slot}>Gestionar</button></div></div>;
}
export function SlotManagement({slot,onClose,onReplay}:{slot:CampaignSlot;onClose:()=>void;onReplay:(chapter:ReplayChapter)=>void}){
 const store=campaignStorage(slot),s=slotSummary(store),file=useRef<HTMLInputElement>(null);
 const [confirm,setConfirm]=useState<'delete'|'import'|null>(null),[backup,setBackup]=useState(''),[notice,setNotice]=useState('');
 const download=()=>{try{const url=URL.createObjectURL(new Blob([exportSlot(store)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ValeTeAmo-partida-0'+slot+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Respaldo preparado.');}catch{setNotice('No se pudo exportar.');}};
 const read=async(f?:File)=>{if(!f)return;try{if(f.size>2000000)throw Error('Archivo demasiado grande.');const t=await f.text();validateBackup(t);setBackup(t);setConfirm('import');setNotice('');}catch(e){setNotice(e instanceof Error?e.message:'Respaldo no válido.');}};
 return <div className="vt-slot-manage"><h2 id="cosmos-heart-menu-title">Gestionar partida 0{slot}</h2>{confirm?<><p>{confirm==='delete'?'Se borrarán el progreso, las fotos y los finales de esta partida.':'El respaldo reemplazará esta partida, no las otras dos.'}</p><button onClick={()=>{setConfirm(null);setBackup('');}}>Cancelar</button><button className="vt-danger" onClick={()=>{try{const ok=confirm==='delete'?deleteSlot(store):importSlot(store,backup);if(ok){onClose();return;}setNotice('No se pudo completar la operación de almacenamiento.');}catch(e){setNotice(String(e));}setConfirm(null);}}>Confirmar {confirm==='delete'?'eliminación':'importación'}</button></>:<><button onClick={download}>Descargar respaldo</button><input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{void read(e.target.files?.[0]);e.target.value='';}}/><button onClick={()=>file.current?.click()}>Importar respaldo</button><button disabled={s.empty} onClick={()=>setConfirm('delete')}>Eliminar / reiniciar partida</button>{s.replay.length>0&&<><p>Repetir capítulos · sin modificar tu partida</p>{s.replay.map(chapter=><button key={chapter} onClick={()=>onReplay(chapter)}>{titles[chapter]}</button>)}</>}<button onClick={onClose}>Volver a las partidas</button></>}{notice&&<p role="status">{notice}</p>}</div>;
}
