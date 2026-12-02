import {useMemo,useState} from 'react';
import {campaignStorage,type CampaignSlot} from './campaign-slots.js';
import {openCampaignAlbum,ENDINGS,type EndingId,type CampaignAlbum} from './campaign-album.js';
import {hasCompletedEpilogue} from './epilogue-progress.js';
import './campaign-album.css';
const labels:Record<EndingId,{title:string;description:string}>={escape:{title:'Nuestro regreso',description:'Final canónico · todos a salvo.'},captured:{title:'Una pesadilla',description:'Final alternativo · la casa se queda en silencio.'},vip:{title:'El club secreto',description:'Final extra · Kitty, socia VIP.'}};
export function CampaignAlbumView({slot,onClose,preview=false}:{slot:CampaignSlot;onClose:()=>void;preview?:boolean}){
 const [selected,setSelected]=useState<string|null>(null);
 const data=useMemo<Pick<CampaignAlbum,'endings'|'photos'>&{canonical:boolean}>(()=>{if(preview)return {endings:['escape','captured','vip'],photos:[],canonical:true};try{const storage=campaignStorage(slot),a=openCampaignAlbum(storage)?.read()??{endings:[],photos:[]};return {...a,canonical:hasCompletedEpilogue(storage)};}catch{return {endings:[],photos:[],canonical:false};}},[slot,preview]);
 const photo=data.photos.find(p=>p.id===selected);
 return <div className="campaign-album"><header><span>♡ PARTIDA 0{slot}</span><h2>Álbum de recuerdos</h2></header>
 <div className="campaign-album-endings">{ENDINGS.map((id,i)=>{const unlocked=data.endings.includes(id)||(id==='escape'&&data.canonical);return <div key={id} className={unlocked?'unlocked':''}><strong>{unlocked?labels[id].title:'Final '+(i+1)+' · por descubrir'}</strong><small>{unlocked?labels[id].description:'♡ Recuerdo aún oculto'}</small></div>;})}</div>
 {photo?<div className="campaign-album-preview"><img src={photo.image} alt={photo.title}/><strong>{photo.title}</strong><button onClick={()=>setSelected(null)}>Ver todas las fotos</button></div>:<div className="campaign-album-photos">{data.photos.map(p=><button key={p.id} onClick={()=>setSelected(p.id)}><img src={p.image} alt=""/><span>{p.title}</span></button>)}{!data.photos.length&&<p>Tus próximas fotografías aparecerán aquí.</p>}</div>}
 <button className="campaign-album-close" onClick={onClose}>Volver a las partidas</button></div>;
}
