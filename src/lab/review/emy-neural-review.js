import {EMY_FACE_YAW,EMY_NEURAL_SCALE} from '../emy-neural-rig.js';
import {HouseRenderer} from '../renderer.js';
import {installEmyModel,poseEmy} from '../emy-cat.js';

const canvas = document.querySelector('canvas');
const status = document.querySelector('[role=status]');
const action = document.querySelector('#action');
const views = {
 face:{angle:EMY_FACE_YAW+.12, height:.10, distance:.48, center:[.014,.449,.354]},
 three:{angle:.91, height:.15, distance:.99, center:[0,.29,0]},
 side:{angle:Math.PI/2, height:.07, distance:1.02, center:[0,.29,0]},
};

function start() {
 const add=(id,x,y,z,w,h,d,mat,solid,extra)=>({id,x,y,z,w,h,d,mat,solid,...extra});
 const cat={parts:installEmyModel(add,{neural:true}),x:0,y:0,z:0,yaw:0,age:0};
 poseEmy(cat,{reduced:true});
 const renderer = new HouseRenderer(canvas);
 renderer.rebuild([
  {id:'floor-preview',x:0,y:-.057,z:0,w:12,h:.10,d:12,mat:'plaster',solid:true,color:[.33,.37,.44]},
  ...cat.parts.map(part=>part.box),
 ]);
 let activeView='face',camera={...views.face};
 function draw() {
  const head=cat.landmarks.head;
  const height=cat.visualMode==='sleep'?.16:['crouch','stretch'].includes(cat.visualMode)?.23:
   ['sit','groom','purr'].includes(cat.visualMode)?.33:camera.center[1];
  const [x,y,z]=activeView==='face'?[head[0],head[1]+.022*EMY_NEURAL_SCALE,head[2]+.015*EMY_NEURAL_SCALE]:[camera.center[0],height,camera.center[2]].map(v=>v*EMY_NEURAL_SCALE);
  const distance=camera.distance*EMY_NEURAL_SCALE;
  const horizontal = distance * Math.cos(camera.height);
  renderer.render({
   x:x+Math.sin(camera.angle)*horizontal,
   y:y+Math.sin(camera.height)*distance,
   z:z+Math.cos(camera.angle)*horizontal,
   yaw:camera.angle+Math.PI,pitch:-camera.height,
  },.27,0,false,{reduced:true,shotLight:.75,
   captureProjection:Math.min(1.64,1.23*canvas.clientWidth/canvas.clientHeight),weather:{sky:[.16,.19,.24]}});
  if (renderer.gl.getError() !== renderer.gl.NO_ERROR) throw new Error('Error de WebGL al dibujar la malla.');
 }
 const buttons = document.querySelectorAll('[data-view]');
 for (const button of buttons) {
  button.addEventListener('click', () => {
   for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
   activeView=button.dataset.view;
   camera={...views[activeView]};
   draw();
  });
 }
 function turn(yaw, pitch) {
  camera.angle += yaw;
  camera.height = Math.max(-.15, Math.min(1.40, camera.height + pitch));
  draw();
 }
 let drag;
 canvas.addEventListener('pointerdown',e => {
  drag = [e.clientX,e.clientY];
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e => {
  if (!drag) return;
  turn((drag[0]-e.clientX)*.008,(e.clientY-drag[1])*.008);
  drag = [e.clientX,e.clientY];
 });
 canvas.addEventListener('lostpointercapture',() => { drag = null; });
 canvas.addEventListener('keydown',e => {
  const step = {ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.10],ArrowDown:[0,-.10]}[e.key];
  if (!step) return;
  e.preventDefault();
  turn(...step);
 });
 let raf,last=0,started=performance.now();
 const animate=now=>{
  raf=requestAnimationFrame(animate);
  if(renderer.emyCoatTexture.failed){
   status.textContent='No se pudo cargar el pelaje de Emy.';
   cancelAnimationFrame(raf);
   return;
  }
  if(!renderer.emyCoatTexture.ready||document.hidden||now-last<33)return;
  last=now;
  const mode=action.value,phase=(now-started)/1000;
  cat.age=phase;
  cat.alarm=mode==='alert'?.9:0;
  cat.earFlatten=cat.alarm*.85;
  cat.earTurn=cat.alarm*.32;
  cat.darkEyes=mode==='alert';
  cat.walkTravel=phase*.48;
  cat.lastFootRoot=cat.footContacts=null;
  poseEmy(cat,{mode,phase,walking:mode==='walk',reduced:mode==='idle'&&matchMedia('(prefers-reduced-motion: reduce)').matches});
  draw();
  if(status.textContent!=='Malla articulada · WebGL1')status.textContent='Malla articulada · WebGL1';
 };
 action.addEventListener('change',()=>{started=performance.now();});
 const observer = new ResizeObserver(draw);
 observer.observe(canvas);
 window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  observer.disconnect();
  cancelAnimationFrame(raf);
  renderer.destroy();
 });
 draw();
 raf=requestAnimationFrame(animate);
}

try {
 start();
} catch (error) {
 status.textContent = error.message;
 console.error(error);
}
