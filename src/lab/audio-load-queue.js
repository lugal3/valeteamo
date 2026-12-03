// Bound both download + decode concurrency. Each job owns codec fallback.
export function audioLoadLimit(memory,coarse=false){return coarse||Number.isFinite(memory)&&memory<=4?2:3;}
export function audioLoadPriority(id){
 if(id==='ambient')return 0;
 if(id==='user-sprite')return 1;
 if(id==='alert'||id==='custom:danger-alert')return 2;
 if(id==='tension')return 3;
 if(/^(door-|unlock|trying-door|light|notification|cat|wood-1|stair-1|custom:(rain|faucet-water|cat-purr|cat-meow))/.test(id))return 4;
 if(/^(custom:|wood-|stair-)/.test(id))return 5;
 return 6;
}
export async function runAudioJobs(jobs,{limit=2,signal,metrics={},yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 const queue=jobs.map((job,index)=>({...job,index})).sort((a,b)=>audioLoadPriority(a.id)-audioLoadPriority(b.id)||a.index-b.index);
 Object.assign(metrics,{total:queue.length,started:0,completed:0,failed:0,active:0,peak:0});
 let cursor=0;
 const count=Math.max(1,Math.min(4,Math.floor(limit)||2,queue.length||1));
 async function worker(){
  while(!signal?.aborted&&cursor<queue.length){
   const job=queue[cursor++];metrics.started++;metrics.active++;metrics.peak=Math.max(metrics.peak,metrics.active);
   try{await job.run();if(!signal?.aborted)metrics.completed++;}
   catch{if(!signal?.aborted)metrics.failed++;}
   finally{metrics.active--;}
   if(!signal?.aborted&&cursor<queue.length)await yieldControl();
  }
 }
 await Promise.all(Array.from({length:count},worker));
 return metrics;
}
