import {inflateZlib} from './inflate.js';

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
 const packed=new Blob(chunks),stride=width*channels;
 const raw=typeof DecompressionStream==='function'
  ? new Uint8Array(await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  : inflateZlib(new Uint8Array(await packed.arrayBuffer()),(stride+1)*height);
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

// Work in the native atlas grid. The four-neighbour detail term is bounded
// at pigment boundaries. Hidden iris RGB and aperture alpha pass through.
export async function prepareMegaCoat(_image,url){
 const response=await fetch(url);
 if(!response.ok)throw Error('No se pudo leer el atlas de Mega Emi');
 const {width,height,data}=await decodeCoatPNG(await response.arrayBuffer());
 const pixels=new Uint8ClampedArray(data.length),row=width*4;
 const luma=i=>data[i]*.299+data[i+1]*.587+data[i+2]*.114;
 for(let y=0;y<height;y++){
  for(let x=0;x<width;x++){
   const src=y*row+x*4,dst=(height-1-y)*row+x*4;
   let lift=0;
   if(data[src+3]===255){
    const Y=luma(src);
    if(x>0&&x<width-1&&y>0&&y<height-1){
     let detail=0;
     for(let k=0;k<4;k++){
      const j=src+(k===0?-4:k===1?4:k===2?-row:row);
      const delta=Y-luma(j);
      if(data[j+3]===255&&Math.abs(delta)<24)detail+=delta*(1-Math.abs(delta)/24);
     }
     lift=.07*detail;
    }
    // Slightly lift midtones. Leave deep tabby markings and white tips anchored.
    const mid=Math.max(0,1-Math.abs(Y-132)/104);
    lift+=3*mid*mid;
   }
   pixels[dst]=data[src]+lift;pixels[dst+1]=data[src+1]+lift;
   pixels[dst+2]=data[src+2]+lift;pixels[dst+3]=data[src+3];
  }
 }
 return {width,height,pixels:new Uint8Array(pixels.buffer)};
}
