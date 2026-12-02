// Fallback for older WebKit without DecompressionStream. Reading the RGBA
// bytes directly avoids losing the painted iris in premultiplied canvas RGB.
export function inflateZlib(bytes,size){
 const out=new Uint8Array(size);
 if(bytes.length<6||(bytes[0]&15)!==8||(bytes[1]&32))throw Error('Invalid PNG compression');
 let bit=16,at=0;
 const bits=count=>{
  let n=0;
  for(let i=0;i<count;i++,bit++){
   if((bit>>>3)>=bytes.length-4)throw Error('Truncated PNG stream');
   n|=((bytes[bit>>>3]>>>(bit&7))&1)<<i;
  }
  return n;
 };
 function tree(lengths){
  const counts=new Uint16Array(16),next=new Uint16Array(16),table=new Map();
  for(const n of lengths)if(n)counts[n]++;
  for(let n=1;n<=15;n++)next[n]=(next[n-1]+counts[n-1])<<1;
  lengths.forEach((n,index)=>{if(n)table.set((1<<n)+next[n]++,index);});
  return table;
 }
 function symbol(table){
  let code=1;
  for(let n=1;n<=15;n++){code=(code<<1)|bits(1);if(table.has(code))return table.get(code);}
  throw Error('Invalid PNG Huffman code');
 }
 const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
 let final;
 do{
  final=bits(1);const type=bits(2);
  if(type===0){
   bit=(bit+7)&~7;const len=bits(16),inv=bits(16);
   if((len^inv)!==65535||at+len>size)throw Error('Invalid stored block');
   for(let i=0;i<len;i++)out[at++]=bits(8);
   continue;
  }
  let lit,dist;
  if(type===1){
   lit=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
   dist=tree(Array(32).fill(5));
  }else if(type===2){
   const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,codes=Array(19).fill(0);
   for(let i=0;i<nc;i++)codes[order[i]]=bits(3);
   const table=tree(codes),lengths=[];
   while(lengths.length<nl+nd){
    const c=symbol(table);
    if(c<16)lengths.push(c);
    else{
     if(c===16&&!lengths.length)throw Error('Invalid length repeat');
     const value=c===16?lengths[lengths.length-1]:0;
     let repeat=c===18?11+bits(7):3+bits(c===16?2:3);
     while(repeat--)lengths.push(value);
    }
   }
   if(lengths.length!==nl+nd)throw Error('Invalid PNG code lengths');
   lit=tree(lengths.slice(0,nl));dist=tree(lengths.slice(nl));
  }else throw Error('Reserved PNG block');
  for(;;){
   const c=symbol(lit);
   if(c===256)break;
   if(c<256){if(at===size)throw Error('Oversized PNG');out[at++]=c;continue;}
   if(c>285)throw Error('Invalid PNG length');
   const extra=Math.max(0,((c-261)>>2)),group=c-257;
   const length=c===285?258:c<=264?group+3:3+((4+(group&3))<<extra)+bits(extra);
   const d=symbol(dist);
   if(d>29)throw Error('Invalid PNG distance');
   const e=(d>>1)-1,back=d<4?d+1:1+((2+(d&1))<<e)+bits(e);
   if(back>at||at+length>size)throw Error('Invalid PNG back-reference');
   for(let j=0;j<length;j++,at++)out[at]=out[at-back];
  }
 }while(!final);
 if(at!==size)throw Error('Truncated coat pixels');
 return out;
}
