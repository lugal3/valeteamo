import {useRef,useState} from 'react';
import {campaignStorage,type CampaignSlot} from '../demo/campaign-slots.js';
import {slotSummary,exportSlot,importSlot,deleteSlot,validateBackup,type ReplayChapter} from '../demo/slot-management.js';
const titles:Record<ReplayChapter,string>={garden:'El jardín',village:'La villa',trail:'El atajo',house:'La casa',picnic:'El picnic'};
// Original vector illustrations, no extra network requests or sprite dependencies.
function SlotIllustration({chapter,empty}:{chapter:ReplayChapter;empty:boolean}){
 const night=!empty&&(chapter==='trail'||chapter==='house'),party=!empty&&chapter==='picnic';
 return <svg className="vt-slot-picture" viewBox="0 0 160 108" aria-hidden="true">
  <rect x="3" y="3" width="154" height="102" rx="6" fill={night?'#a9acc8':party?'#f9d9b3':'#f9e7cd'}/>
  <path d="M5 81 Q38 70 76 83 T155 80 V104 H5Z" fill={night?'#777d9b':'#c8d5a5'}/>
  {night?<><circle cx="29" cy="22" r="12" fill="#fff2c8"/><circle cx="34" cy="18" r="11" fill="#a9acc8"/><path d="M45 20v7m-3-3h6 M126 14v8m-4-4h8" stroke="#fff5dc" strokeWidth="2"/></>:<g fill="#e6b4bf"><path d="M15 21q-8-11-12 0 0 6 12 13 12-7 12-13-4-11-12 0Z"/><path d="M140 19q-5-8-9 0 0 5 9 10 9-5 9-10-4-8-9 0Z"/></g>}
  {chapter==='house'&&!empty?<g stroke="#65465a" strokeWidth="2.5" strokeLinejoin="round"><path d="M111 44h34v40h-34Z" fill="#d8b39e"/><path d="M104 44l24-21 25 21Z" fill="#9d6479"/><path d="M122 65h12v19h-12Z" fill="#75536c"/><rect x="115" y="49" width="9" height="9" fill="#fff0ac"/></g>:party?<g stroke="#8b5363" strokeWidth="2"><path d="M116 68h32v17h-32Z" fill="#e9a2ac"/><path d="M113 67h38v7h-38Z" fill="#fff4dc"/><path d="M132 66V54" stroke="#94728a"/><path d="M132 53q-6-8 0-12 6 7 0 12Z" fill="#efb450" stroke="none"/></g>:<g stroke="#8b9d73" strokeWidth="2" fill="#eab0c1"><path d="M21 93V77 M139 96V79"/><circle cx="21" cy="76" r="5"/><circle cx="139" cy="78" r="5"/></g>}
  <g stroke="#654653" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="80" cy="95" rx="31" ry="5" fill="#75505a" opacity=".15" stroke="none"/>
   <path d="M62 64q-12 4-14 19 8 8 17-2M98 64q12 4 14 19-8 8-17-2" fill="#fffaf2"/>
   <path d="M65 66h30l6 22q-21 11-42 0Z" fill={night?'#a995b9':party?'#eaa3ac':'#91acc4'}/>
   <path d="M62 86q-6 7-2 10h16v-8M98 86q6 7 2 10H84v-8" fill="#fffaf2"/>
   <path d="M49 35 47 15q0-4 5-2l19 10q12-3 23 0l19-10q5-2 5 3l-2 22q11 12 3 25-8 15-39 16-33 0-42-17-7-13 9-27Z" fill="#fffaf2"/>
   <ellipse cx="66" cy="50" rx="3" ry="4.5" fill="#5a4149" stroke="none"/><ellipse cx="99" cy="50" rx="3" ry="4.5" fill="#5a4149" stroke="none"/>
   <ellipse cx="82" cy="57" rx="5" ry="3" fill="#edc66c" strokeWidth="1.5"/>
   <path d="M49 47 36 43M48 55 35 55M49 62 37 66M117 47 130 43M118 55 131 55M117 62 129 66" fill="none"/>
   <path d="M101 27q-16-15-17-2-1 13 17 7 18 8 19-5 0-13-19 0Z" fill={night?'#dd91ba':'#e4798f'}/><circle cx="102" cy="28" r="5" fill="#ed9cad"/>
   {night&&<><path d="M54 77l-8 4 3 8 13-4Z" fill="#b89574"/><path d="M46 81l-7 2 3 7 7-1Z" fill="#fff0ab"/></>}
  </g>
  {empty&&<path d="M139 42q-7-10-13-2-4 8 13 17 17-9 13-17-6-8-13 2Z" fill="#e9a4b5" stroke="#b76e86" strokeWidth="1.5"/>}
 </svg>;
}

export function SlotCard({slot,last,onPlay,onAlbum,onManage}:{slot:CampaignSlot;last:boolean;onPlay:()=>void;onAlbum:()=>void;onManage:()=>void}){
 const s=slotSummary(campaignStorage(slot));
 return <div className="cosmos-slot-row vt-slot-card" data-slot-empty={s.empty}><button className="cosmos-heart-start cosmos-save-slot" data-save-slot={slot} onClick={onPlay}><span className="vt-slot-info"><strong>Partida 0{slot}{last&&<small> · Última</small>}</strong><SlotIllustration chapter={s.chapter} empty={s.empty}/><span className="vt-slot-chapter">{s.empty?'Nueva aventura':titles[s.chapter]} · {s.progress}%</span><progress max={100} value={s.progress} aria-label="Avance de hitos"/><span className="vt-slot-play">{s.empty?'Comenzar':'Continuar'} <span aria-hidden="true">›</span></span><small className="vt-slot-date">{s.updated?new Date(s.updated).toLocaleDateString('es-CL'):'Sin fecha registrada'}</small></span></button><div className="vt-slot-actions"><button className="cosmos-album-button" onClick={onAlbum} aria-label={'Álbum de partida 0'+slot}>Álbum ♡</button><button className="cosmos-album-button" onClick={onManage} aria-label={'Gestionar partida 0'+slot}>Gestionar</button></div></div>;
}
export function SlotManagement({slot,onClose,onReplay}:{slot:CampaignSlot;onClose:()=>void;onReplay:(chapter:ReplayChapter)=>void}){
 const store=campaignStorage(slot),s=slotSummary(store),file=useRef<HTMLInputElement>(null);
 const [confirm,setConfirm]=useState<'delete'|'import'|null>(null),[backup,setBackup]=useState(''),[notice,setNotice]=useState('');
 const download=()=>{try{const url=URL.createObjectURL(new Blob([exportSlot(store)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ValeTeAmo-partida-0'+slot+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice('Respaldo preparado.');}catch{setNotice('No se pudo exportar.');}};
 const read=async(f?:File)=>{if(!f)return;try{if(f.size>2000000)throw Error('Archivo demasiado grande.');const t=await f.text();validateBackup(t);setBackup(t);setConfirm('import');setNotice('');}catch(e){setNotice(e instanceof Error?e.message:'Respaldo no válido.');}};
 return <div className="vt-slot-manage"><h2 id="cosmos-heart-menu-title">Gestionar partida 0{slot}</h2>{confirm?<><p>{confirm==='delete'?'Se borrarán el progreso, las fotos y los finales de esta partida.':'El respaldo reemplazará esta partida, no las otras dos.'}</p><button onClick={()=>{setConfirm(null);setBackup('');}}>Cancelar</button><button className="vt-danger" onClick={()=>{try{const ok=confirm==='delete'?deleteSlot(store):importSlot(store,backup);if(ok){onClose();return;}setNotice('No se pudo completar la operación de almacenamiento.');}catch(e){setNotice(String(e));}setConfirm(null);}}>Confirmar {confirm==='delete'?'eliminación':'importación'}</button></>:<><button onClick={download}>Descargar respaldo</button><input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{void read(e.target.files?.[0]);e.target.value='';}}/><button onClick={()=>file.current?.click()}>Importar respaldo</button><button disabled={s.empty} onClick={()=>setConfirm('delete')}>Eliminar / reiniciar partida</button>{s.replay.length>0&&<><p>Repetir capítulos · sin modificar tu partida</p>{s.replay.map(chapter=><button key={chapter} onClick={()=>onReplay(chapter)}>{titles[chapter]}</button>)}</>}<button onClick={onClose}>Volver a las partidas</button></>}{notice&&<p role="status">{notice}</p>}</div>;
}
