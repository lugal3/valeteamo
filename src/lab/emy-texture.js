// Generated albedo only; no reference photographs are shipped.
export const EMY_COAT_URL=new URL('./assets/emy/coat-v2.jpg',import.meta.url).href;
const coatTransforms=new Map(),refinedCoats=new Map();
export function registerEmyCoatTransform(url,transform){coatTransforms.set(url,transform);}
export function createEmyCoatTexture(gl){
 const texture=gl.createTexture();let selected,disposed=false;
 const decoded=new Map(),pending=new Map();
 const state={texture,ready:false,failed:false,uploaded:null,filter:0};
 const bind=()=>{gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,texture);};
 bind();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([139,142,145,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
 state.setFilter=(requested=0)=>{
  const mode=state.uploaded?.url?.includes('variant=mega')&&[0,1,2].includes(requested)?requested:0;
  if(disposed||gl.isContextLost?.()||state.filter===mode)return;
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);
  bind();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,[gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.NEAREST][mode]);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mode===2?gl.NEAREST:gl.LINEAR);
  state.filter=mode;gl.activeTexture(active);
 };
 state.prepare=(url=EMY_COAT_URL)=>{
  if(disposed)return Promise.reject(Error('Textura destruida'));
  if(decoded.has(url))return Promise.resolve(decoded.get(url));
  if(!pending.has(url))pending.set(url,new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=async()=>{if(disposed){reject(Error('Textura destruida'));return;}try{const transform=coatTransforms.get(url);let result=image;if(transform){if(!refinedCoats.has(url))refinedCoats.set(url,Promise.resolve().then(()=>transform(image,url)).catch(error=>{refinedCoats.delete(url);throw error;}));result=await refinedCoats.get(url);}if(disposed)throw Error('Textura destruida');decoded.set(url,result);resolve(result);}catch(error){reject(error);}};
   image.onerror=()=>reject(Error('No se pudo cargar el pelaje de Emy'));
   image.src=url;
  }).finally(()=>pending.delete(url)));
  return pending.get(url);
 };
 const upload=(url,image)=>{
  if(disposed||selected!==url||gl.isContextLost?.())return;
  const active=gl.getParameter(gl.ACTIVE_TEXTURE),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),premult=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
  try{
   const mega=url.includes('variant=mega');
   if(mega&&gl.getError){for(let i=0;i<8;i++){if(gl.getError()===gl.NO_ERROR)break;}}
   bind();gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(image.pixels){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,image.width,image.height,0,gl.RGBA,gl.UNSIGNED_BYTE,image.pixels);}else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
   if(mega&&gl.getError){const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('Mega Emi: WebGL upload 0x'+error.toString(16));}
   state.uploaded={url,width:image.width,height:image.height};if(!mega)state.setFilter(0);state.ready=true;state.failed=false;state.error=undefined;
  }
  catch(error){state.ready=false;state.failed=true;state.error=String(error);throw error;}
  finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,premult);gl.activeTexture(active);}
 };
 state.enable=(url=EMY_COAT_URL)=>{
  if(disposed||url===selected&&!state.failed)return;
  selected=url;state.ready=false;state.failed=false;
  if(decoded.has(url)){upload(url,decoded.get(url));return;}
  void state.prepare(url).then(image=>upload(url,image)).catch(error=>{if(!disposed&&selected===url){state.failed=true;state.error=String(error);}});
 };
 state.destroy=()=>{disposed=true;decoded.clear();pending.clear();gl.deleteTexture(texture);};
 return state;
}
