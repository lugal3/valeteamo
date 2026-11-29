// Real WebGL captures; no deployment and no changes to the game state.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const output=resolve(process.argv[2]||'output/emy-textured-poses');
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,logLevel:'silent',server:{host:'127.0.0.1',port:0},plugins:[{
 name:'emy-pose-capture',
 configureServer({middlewares}){middlewares.use('/__emy_pose_capture',(_req,res)=>{
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><canvas style="display:block;width:640px;height:480px"></canvas>');
 });}
}]});
let browser;
const manifest={sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),captures:[],errors:[]};
try{
 await server.listen();
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:640,height:480},deviceScaleFactor:1});
 page.on('pageerror',error=>manifest.errors.push(error.message));
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__emy_pose_capture');
 await page.evaluate(async()=>{
  const {installEmyModel,poseEmy}=await import('/src/lab/emy-cat.js');
  const {HouseRenderer}=await import('/src/lab/renderer.js');
  const add=(id,x,y,z,w,h,d,mat,solid,extra)=>({id,x,y,z,w,h,d,mat,solid,...extra});
  const cat={parts:installEmyModel(add,{neural:true}),x:0,y:0,z:0,yaw:0,age:0};
  poseEmy(cat,{reduced:true});
  const renderer=new HouseRenderer(document.querySelector('canvas'),'medium');
  renderer.rebuild([{id:'floor-preview',x:0,y:-.057,z:0,w:12,h:.10,d:12,mat:'plaster',solid:true,color:[.33,.37,.44]},...cat.parts.map(p=>p.box)]);
  for(let i=0;i<240&&!renderer.emyCoatTexture.ready;i++){
   if(renderer.emyCoatTexture.failed)throw Error('Coat texture failed to load');
   await new Promise(r=>setTimeout(r,25));
  }
  if(!renderer.emyCoatTexture.ready)throw Error('Coat texture never became ready');
  window.auditEmyWalk=async()=>{
   const {EMY_NEURAL_BIND,EMY_NEURAL_SCALE}=await import('/src/lab/emy-neural-rig.js');
   const reports=[];
   for(const hz of [30,60,120]){
    const walker={parts:installEmyModel(add,{neural:true}),x:0,y:0,z:0,yaw:0,age:0};
    poseEmy(walker,{reduced:true});
    let maxContactError=0,maxSegmentRatio=0,minSegmentRatio=Infinity,contacts=0;
    const length=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
    for(let i=1;i<=hz*2;i++){
     walker.z+=.38/hz;walker.age=i/hz;
     poseEmy(walker,{mode:'walk',walking:true,phase:walker.age,dt:1/hz,blend:1});
     for(const [key,leg] of Object.entries(walker.landmarks.legs)){
      const bind=EMY_NEURAL_BIND.legs[key];
      for(const [a,b] of [['hip','knee'],['knee','paw']]){
       const ratio=length(leg[a],leg[b])/(EMY_NEURAL_SCALE*length(bind[a],bind[b]));
       if(!Number.isFinite(ratio))throw Error('Non-finite walking segment');
       maxSegmentRatio=Math.max(maxSegmentRatio,ratio);minSegmentRatio=Math.min(minSegmentRatio,ratio);
      }
      const anchor=walker.footContacts?.[key];
      if(anchor){
       maxContactError=Math.max(maxContactError,length([leg.paw[0],leg.paw[1],walker.z+leg.paw[2]],[anchor.x,anchor.y,anchor.z]));
       contacts++;
      }
     }
    }
    reports.push({hz,maxContactError,maxSegmentRatio,minSegmentRatio,contacts});
   }
   return reports;
  };
  window.captureEmy=({mode,phase,angle,elevation,distance,leap,flash,shot,portrait=false,rescue=false})=>{
   if(rescue){
    mode='idle';
   }
   cat.age=phase;cat.alarm=rescue?(leap?.alarm??0):mode==='alert'?(leap?.alarm??.9):0;
   cat.earFlatten=cat.alarm*.85;cat.earTurn=cat.alarm*.32;
   cat.darkEyes=mode==='alert';cat.walkTravel=phase*.48;
   cat.lastFootRoot=cat.footContacts=null;
   // The leap review displays the actor's arc above the same floor.
   const u=leap?.flight??0;
   cat.y=rescue?(leap?.height??0):mode==='leap'&&leap?.airborne?4*.38*u*(1-u):0;
   poseEmy(cat,{mode,phase,activityAge:mode==='stretch'?15+phase:null,walking:mode==='walk',reduced:false,blend:1,leap:mode==='alert'?undefined:leap});
   const h=cat.y+(portrait?.49:mode==='sleep'?.16:['crouch','stretch'].includes(mode)?.24:.33);
   const horizontal=distance*Math.cos(elevation),targetZ=portrait?.38:0;
   const camera={x:Math.sin(angle)*horizontal,y:h+Math.sin(elevation)*distance,z:targetZ+Math.cos(angle)*horizontal,yaw:angle+Math.PI,pitch:-elevation};
   const gl=renderer.gl;
   let png;
   renderer.render(camera,flash,0,false,{reduced:true,shotLight:shot,captureProjection:1.05,weather:{sky:[.16,.19,.24]},onWorldFrame:()=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)im.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
    ctx.putImageData(im,0,0);png=c.toDataURL('image/png');
   }});
   if(!png||gl.getError()!==gl.NO_ERROR)throw Error('WebGL capture failed: '+mode);
   return png;
  };
 });
 manifest.walkDiagnostics=await page.evaluate(()=>window.auditEmyWalk());
 console.log('Walk landmark diagnostics:',JSON.stringify(manifest.walkDiagnostics));
 const views=[['front',0],['three-right',Math.PI/4],['right',Math.PI/2],['rear',Math.PI],['left',-Math.PI/2],['three-left',-Math.PI/4]];
 const poses=[['idle',1],['walk',0],['walk',.15],['walk',.3],['walk',.45],['walk',.6],['walk',.9],['sit',1],['groom',0],['groom',.2],['groom',.4],['groom',.58],['groom',.94],['groom',1.2],['groom',1.5],['groom',1.75],['groom',2.1],['groom',2.35],['stretch',0],['stretch',.35],['stretch',.72],['stretch',1],['stretch',2.3],['stretch',2.7],['stretch',3],
 ['sleep',1],['purr',0],['purr',.5],['purr',1],['purr',1.5],['purr',2.4],['purr',3.4],['alert',0,{alarm:.3}],['alert',.4,{alarm:.6}],['alert',1],['alert',1.5],['alert',2],['crouch',1],['crouch',1.25,{compression:.5,flight:0,airborne:false}],['crouch',1.5,{compression:1,flight:0,airborne:false}],['jump',.5,{compression:0,flight:.5,airborne:true}],
 ['leap',0,{compression:0,flight:0,airborne:false}],
 ['leap',.15,{compression:.85,flight:0,airborne:false}],
 ['leap',.2,{compression:1,flight:0,airborne:false}],
 ['leap',.3,{compression:.2,flight:.15,airborne:true}],
 ['leap',.45,{compression:0,flight:.4,airborne:true}],
 ['leap',.65,{compression:0,flight:.72,airborne:true}],
 ['leap',.82,{compression:0,flight:.97,airborne:true}],
 ['leap',.84,{compression:0,flight:1,airborne:false}],
 ['leap',.99,{compression:1,flight:1,airborne:false}],
 ['leap',1.14,{compression:0,flight:1,airborne:false}],['idle',4.51]];
 for(const [mode,phase,leap] of poses){
  const frames=[];
  for(const [name,angle] of views){
   const file=mode+'-'+phase+'-'+name+'.png';
   const options={mode,phase,angle,elevation:.14,distance:1.22,leap,flash:.35,shot:.75};
   const data=await page.evaluate(opts=>window.captureEmy(opts),options);
   await writeFile(resolve(output,file),Buffer.from(data.split(',')[1],'base64'));
   frames.push(data);manifest.captures.push({file,...options});
  }
  const sheet=await page.evaluate(async({frames,views,mode,phase})=>{
   const c=document.createElement('canvas');c.width=1440;c.height=780;
   const ctx=c.getContext('2d');ctx.fillStyle='#171a20';ctx.fillRect(0,0,c.width,c.height);
   ctx.font='bold 22px system-ui';ctx.fillStyle='#fff';ctx.fillText('EMY · '+mode+' · '+phase+' s',20,30);
   for(let i=0;i<frames.length;i++){
    const im=new Image();im.src=frames[i];await im.decode();
    const x=(i%3)*480,y=42+Math.floor(i/3)*365;
    ctx.drawImage(im,x,y,480,330);ctx.font='18px system-ui';ctx.fillText(views[i][0],x+12,y+354);
   }return c.toDataURL('image/png');
  },{frames,views,mode,phase});
  await writeFile(resolve(output,mode+'-'+phase+'-sheet.png'),Buffer.from(sheet.split(',')[1],'base64'));
 }
 // Matched facial views with a fixed camera target and three light levels.
 // Include actual darkness, flashlight-only, and the existing review light.
 // Capture the special rescue using its actual authored beat sampler,
 // and the shared under-bed compressed pose using the real rig.
 const lights=[['room',0,0],['flash',.70,0],['review',.35,.75]];
 for(const [mode,phase] of [['idle',1],['idle',4.51],['purr',1],['alert',1],['groom',.58]]){
  for(const [name,flash,shot] of lights){
   for(const [view,angle] of [['front',0],['three-right',Math.PI/4],['three-left',-Math.PI/4]]){
    const options={mode,phase,angle,elevation:.08,distance:.60,portrait:true,flash,shot};
    const file='face-'+mode+'-'+phase+'-'+name+'-'+view+'.png';
    const data=await page.evaluate(opts=>window.captureEmy(opts),options);
    await writeFile(resolve(output,file),Buffer.from(data.split(',')[1],'base64'));
    manifest.captures.push({file,...options});
   }
  }
 }
 const {sampleEmergencyRescue,EMY_RESCUE_BEATS}=await import('../../src/lab/emy-emergency-shot.js');
 const point=(x,z)=>({x,y:0,z});
 // Synthetic clear stage only for pose review; the gameplay route suite
 // independently checks actual collision-safe rescue stages.
 const stage={kitty:point(0,0),foe:point(0,.8),recoil:point(0,1.2),start:point(-1,0),takeoff:point(-.6,.5),hit:point(-.3,.7),land:point(-.7,0),guard:point(-.5,0),safe:point(0,-.3),side:1,angle:0,arc:2.9,compact:false};
 for(const phase of [EMY_RESCUE_BEATS.plant,1.12,1.32,1.55,EMY_RESCUE_BEATS.impact,1.85,2.1,2.29,2.5,3.24]){
  const p=sampleEmergencyRescue(phase,stage).cat;
  const leap={compression:p.compression,flight:p.flight,airborne:p.airborne,grip:p.pawGrip,rake:p.rake,strike:p.strike,alarm:p.alarm,height:p.y};
  for(const [view,angle] of views){
   const options={mode:'idle',phase,angle,elevation:.14,distance:1.22,leap,flash:.35,shot:.75,rescue:true};
   const file='rescue-'+phase+'-'+view+'.png';
   const data=await page.evaluate(opts=>window.captureEmy(opts),options);
   await writeFile(resolve(output,file),Buffer.from(data.split(',')[1],'base64'));
   manifest.captures.push({file,...options});
  }
 }
 if(manifest.errors.length)throw Error(manifest.errors.join('\n'));
}finally{
 await writeFile(resolve(output,'manifest.json'),JSON.stringify(manifest,null,2));
 await browser?.close();await server.close();
}
