// Emit ONLY URLs already present in this build. No glob of private content.
// The countdown stage is restricted to the isolated, pure motion chunk.
export function stagedPreloadPlan(){
 return {name:'valeteamo-staged-preload',apply:'build',generateBundle(_options,bundle){
  const entries=Object.values(bundle);
  const chunks=entries.filter(x=>x.type==='chunk');
  const has=(chunk,pattern)=>chunk.moduleIds.some(id=>pattern.test(id.replaceAll('\\','/')));
  const record=x=>({url:x.fileName,bytes:x.type==='chunk'?Buffer.byteLength(x.code):typeof x.source==='string'?Buffer.byteLength(x.source):x.source.byteLength});
  const plan={version:1,countdown:[],garden:[],house:[]};
  const motion=chunks.find(x=>x.name==='galaxy-motion'&&x.moduleIds.length&&x.moduleIds.every(id=>/\/src\/experience\/(galaxy-arrival|tunnel-perspective)\.ts$/.test(id.replaceAll('\\','/')))&&!x.imports.length&&!x.dynamicImports.length);
  if(motion)plan.countdown.push(record(motion));
  const collect=(key,patterns,limit)=>{
   const selected=new Set();
   for(const pattern of patterns)for(const chunk of chunks)if(has(chunk,pattern))selected.add(chunk);
   // Do not recursively pull the complete import tree: that could include
   // the engine, private content, other skins or unrelated game modes.
   plan[key]=Array.from(selected).map(record).filter(x=>x.bytes<=limit).slice(0,5);
  };
  collect('garden',[/\/src\/demo\/RescueDemo\.tsx$/, /\/src\/iso-game\.ts$/],1800000);
  collect('house',[/\/src\/lab\/house\.js$/, /\/src\/lab\/emy-variants\/mega\/mesh\.js$/],1800000);
  const mesh=entries.find(x=>x.type==='asset'&&(/(?:^|\/)mega-mesh[-.]/.test(x.fileName)||x.originalFileNames?.some(n=>n.endsWith('/mega-mesh.bin'))));
  if(mesh){const item=record(mesh);if(item.bytes<=1200000)plan.house.push(item);}
  this.emitFile({type:'asset',fileName:'preload-plan.json',source:JSON.stringify(plan)});
 }};
}
