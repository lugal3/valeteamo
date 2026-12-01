// Emy V4 only: regrade the approved UV atlas, never the mesh or rig.
// The reference vertices are read-only and used only to locate facial paint.
import {EMY_NEURAL,EMY_REST} from './assets/emy/neural-bind.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const floats=s=>new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const ints=s=>new Uint16Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export function facialWeights(point,rest=EMY_REST){
 const head=rest.scanHead,eyes=rest.eyeCentersInScan,mid=eyes[0].map((v,k)=>(v+eyes[1][k])*.5),yaw=rest.scanFaceYaw;
 const dx=point[0]-mid[0],dz=point[2]-mid[2],side=dx*Math.cos(yaw)-dz*Math.sin(yaw),front=dx*Math.sin(yaw)+dz*Math.cos(yaw),dy=point[1]-mid[1];
 const width=Math.max(.055,Math.hypot(eyes[0][0]-eyes[1][0],eyes[0][2]-eyes[1][2]));
 const radial=Math.hypot(point[0]-head[0],point[2]-head[2]);
 const headWeight=smooth(head[1]-.14,head[1]-.055,point[1])*(1-smooth(.16,.24,radial));
 // Face plane, gentle cheeks and lower muzzle; leave back of ears/ruff darker.
 const face=headWeight*smooth(-.09,-.012,front)*(1-smooth(width*.70,width*1.1,Math.abs(side)))*(1-smooth(.064,.125,Math.abs(dy+.015)));
 const muzzle=face*(1-smooth(width*.24,width*.47,Math.abs(side)))*smooth(-.095,-.047,dy)*(1-smooth(-.024,.008,dy))*smooth(-.016,.028,front);
 const eyeGuard=Math.max(...eyes.map(e=>1-smooth(.72,1.30,Math.hypot((point[0]-e[0])/.027,(point[1]-e[1])/.022,(point[2]-e[2])/.033))));
 return [face,muzzle,eyeGuard];
}
// Bake a small UV mask in the original atlas space. Barycentric interpolation
// keeps the treatment attached to the face even when Emy bends or turns.
export function bakeFaceMask(attributes,reference,indices,rest=EMY_REST,size=512){
 const count=attributes.length/8,weights=new Float32Array(count*3),mask=new Float32Array(size*size*3),coverage=new Uint8Array(size*size);
 for(let i=0;i<count;i++)weights.set(facialWeights(reference.subarray(i*3,i*3+3),rest),i*3);
 for(let t=0;t<indices.length;t+=3){
  const a=indices[t],b=indices[t+1],c=indices[t+2];
  if(a>=count||b>=count||c>=count)continue;
  const ax=attributes[a*8+6]*size-.5,ay=(1-attributes[a*8+7])*size-.5;
  const bx=attributes[b*8+6]*size-.5,by=(1-attributes[b*8+7])*size-.5;
  const cx=attributes[c*8+6]*size-.5,cy=(1-attributes[c*8+7])*size-.5;
  const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-7)continue;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(size-1,Math.ceil(Math.max(ax,bx,cx)));
  const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(size-1,Math.ceil(Math.max(ay,by,cy)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,w=1-u-v;
   if(Math.min(u,v,w)<-.005)continue;
   const i=y*size+x;coverage[i]=1;
   for(let k=0;k<3;k++)mask[i*3+k]=Math.max(mask[i*3+k],clamp(weights[a*3+k]*u+weights[b*3+k]*v+weights[c*3+k]*w));
  }
 }
 // Extend paint by two texels into UV padding to avoid seam halos at mip levels.
 for(let pass=0;pass<2;pass++){
  const old=coverage.slice(),copy=mask.slice();
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
   const i=y*size+x;if(old[i])continue;
   const near=[i-1,i+1,i-size,i+size].filter(j=>old[j]);if(!near.length)continue;
   coverage[i]=1;for(let k=0;k<3;k++)mask[i*3+k]=near.reduce((s,j)=>s+copy[j*3+k],0)/near.length;
  }
 }
 return {mask,size};
}
function sampleMask({mask,size},u,v,k){
 const x=clamp(u*size-.5,0,size-1),y=clamp(v*size-.5,0,size-1),a=Math.floor(x),b=Math.floor(y),c=Math.min(a+1,size-1),d=Math.min(b+1,size-1);
 return mix(mix(mask[(b*size+a)*3+k],mask[(b*size+c)*3+k],x-a),mix(mask[(d*size+a)*3+k],mask[(d*size+c)*3+k],x-a),y-b);
}
export function regradePixel(r,g,b,alpha,low,face,muzzle,guard){
 // Alpha is the existing eye aperture, not fur opacity. Keep all four eye
 // channels unchanged, including antialiased eyelids and pupil borders.
 if(alpha<250||guard>.88)return [r,g,b,alpha];
 const Y=.299*r+.587*g+.114*b;
 const dark=1-smooth(20,68,Y),detail=mix(.25,.43,face),base=mix(low,Y,detail);
 // Preserve the source pattern and very dark nose; compress noisy baked
 // shadows and remove yellow/brown chroma without bleaching the entire cat.
 const value=clamp(127+(base-127)*.83+3+face*10+muzzle*10,0,255);
 const preserve=smooth(.32,.88,guard);
 const natural=mix(value,Y,dark*.82+preserve*(1-dark*.82));
 const amount=mix(.18,.25,face);
 const out=[natural+(r-Y)*amount-2.0,natural+(g-Y)*amount+.3,natural+(b-Y)*amount+3.8];
 return [...out.map((v,i)=>Math.round(clamp(mix(v,[r,g,b][i],preserve*.85),0,255))),alpha];
}
let faceMask;
// Decode the approved PNG without canvas premultiplication. Eye alpha stores
// a data mask, so its hidden RGB values are part of the texture, too.
export async function decodeCoatPNG(buffer){
 const bytes=new Uint8Array(buffer),view=new DataView(buffer);
 if(bytes.length<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a)throw Error('Invalid coat PNG');
 const width=view.getUint32(16),height=view.getUint32(20),depth=bytes[24],type=bytes[25],interlace=bytes[28],channels=type===6?4:type===2?3:0;
 if(!width||!height||width>4096||height>4096||depth!==8||!channels||interlace!==0)throw Error('Unsupported coat PNG format');
 const chunks=[];
 for(let at=8;at+12<=bytes.length;){
  const len=view.getUint32(at),tag=view.getUint32(at+4);if(at+12+len>bytes.length)throw Error('Invalid PNG chunk');
  if(tag===0x49444154)chunks.push(bytes.subarray(at+8,at+8+len));
  at+=12+len;if(tag===0x49454e44)break;
 }
 const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate'));
 const raw=new Uint8Array(await new Response(stream).arrayBuffer()),stride=width*channels;
 if(raw.length!==(stride+1)*height)throw Error('Invalid coat scanlines');
 const rgba=new Uint8ClampedArray(width*height*4),rows=new Uint8Array(stride*2);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){
  const start=y*(stride+1),filter=raw[start],row=(y%2)*stride,prev=(1-y%2)*stride;
  if(filter>4)throw Error('Invalid PNG filter');
  for(let x=0;x<stride;x++){
   const a=x>=channels?rows[row+x-channels]:0,b=y?rows[prev+x]:0,c=y&&x>=channels?rows[prev+x-channels]:0;
   rows[row+x]=(raw[start+x+1]+(filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):0))&255;
  }
  for(let x=0;x<width;x++){const i=(y*width+x)*4,j=row+x*channels;rgba[i]=rows[j];rgba[i+1]=rows[j+1];rgba[i+2]=rows[j+2];rgba[i+3]=channels===4?rows[j+3]:255;}
 }
 return {width,height,data:rgba};
}

export async function preparePolishCoat(image,url){
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
 if(!width||!height)throw Error('Invalid Emy V4 coat dimensions');
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 let original=ctx.getImageData(0,0,width,height);
 // Preserve source alpha and RGB exactly on normal modern browsers. The
 // fallback remains available for older WebKit without DecompressionStream.
 if(typeof DecompressionStream==='function'&&url){
  const response=await fetch(url);if(!response.ok)throw Error('Could not read Emy V4 coat');
  const decoded=await decodeCoatPNG(await response.arrayBuffer());
  if(decoded.width!==width||decoded.height!==height)throw Error('Coat dimensions differ');
  original=decoded;
 }
 const data=original.data;
 const small=document.createElement('canvas');small.width=Math.max(1,Math.round(width/4));small.height=Math.max(1,Math.round(height/4));
 const sc=small.getContext('2d',{willReadFrequently:true});sc.imageSmoothingQuality='high';sc.drawImage(canvas,0,0,small.width,small.height);
 // Resampling is restricted to the albedo; retain the original alpha exactly.
 ctx.clearRect(0,0,width,height);ctx.imageSmoothingQuality='high';ctx.drawImage(small,0,0,width,height);
 const filtered=ctx.getImageData(0,0,width,height).data;
 faceMask??=bakeFaceMask(floats(EMY_NEURAL.attributes),floats(EMY_NEURAL.skinReference),ints(EMY_NEURAL.indices));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4;if(data[i+3]<250)continue;
  const u=(x+.5)/width,v=(y+.5)/height,face=sampleMask(faceMask,u,v,0),muzzle=sampleMask(faceMask,u,v,1),guard=sampleMask(faceMask,u,v,2);
  const Y=.299*data[i]+.587*data[i+1]+.114*data[i+2];
  const low=filtered[i+3]<245?Y:.299*filtered[i]+.587*filtered[i+1]+.114*filtered[i+2];
  const rgba=regradePixel(data[i],data[i+1],data[i+2],data[i+3],low,face,muzzle,guard);
  data[i]=rgba[0];data[i+1]=rgba[1];data[i+2]=rgba[2];
 }
 // Raw RGBA upload avoids a second canvas premultiplication round trip.
 // Match the original image upload's UNPACK_FLIP_Y_WEBGL orientation.
 const pixels=new Uint8Array(data.length),row=width*4;
 for(let y=0;y<height;y++)pixels.set(data.subarray(y*row,(y+1)*row),(height-1-y)*row);
 return {width,height,pixels};
}
