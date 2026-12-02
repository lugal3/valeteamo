import {campaignStorage} from './campaign-slots.js';
export const ALBUM_KEY='valeteamo-album-v1';
export const ENDINGS=Object.freeze(['escape','captured','vip']);
const validImage=image=>typeof image==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image)&&image.length<=100000;
export function parseAlbum(raw){
 try{const a=JSON.parse(raw);if(a?.version===1)return {version:1,endings:ENDINGS.filter(id=>Array.isArray(a.endings)&&a.endings.includes(id)),photos:Array.isArray(a.photos)?a.photos.filter(p=>p&&typeof p.id==='string'&&typeof p.title==='string'&&validImage(p.image)).slice(0,8):[]};}catch{}
 return {version:1,endings:[],photos:[]};
}
export function openCampaignAlbum(storage){
 try{storage??=campaignStorage();}catch{return undefined;}
 const read=()=>{try{return parseAlbum(storage.getItem(ALBUM_KEY));}catch{return parseAlbum(null);}};
 const write=change=>{try{const next=change(read());storage.setItem(ALBUM_KEY,JSON.stringify(next));return true;}catch{return false;}};
 return {read,ending(id){return ENDINGS.includes(id)&&write(a=>({...a,endings:ENDINGS.filter(e=>e===id||a.endings.includes(e))}));},
 photo(id,title,image){if(!validImage(image)||typeof id!=='string'||typeof title!=='string')return false;
 return write(a=>({...a,photos:[{id:id.slice(0,80),title:title.slice(0,120),image},...a.photos.filter(p=>p.id!==id)].slice(0,8)}));}};
}
// Keep a bounded, local JPEG copy; full-resolution postcard downloads remain unchanged.
export function albumThumbnail(source){
 try{const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;if(!w||!h)return '';
 const c=document.createElement('canvas'),scale=Math.min(1,440/w,300/h);c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext('2d');if(!ctx)return '';
 ctx.fillStyle='#fbf1e5';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height);
 for(const quality of [.72,.5,.3]){const result=c.toDataURL('image/jpeg',quality);if(validImage(result))return result;}
 }catch{}return '';
}
