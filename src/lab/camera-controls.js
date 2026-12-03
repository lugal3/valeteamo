// VALETEAMO V4 camera model — the user's drag direction is the viewing direction.
// No browser dependencies: identical math for desktop pointer, touchscreen and tests.
export const MAX_PITCH=1.10;
export const CAMERA_SETTINGS_KEY='valeteamo-house-camera-v4';
// Previous key and its factory default, used for one-time migration only.
const PREV_CAMERA_SETTINGS_KEY='valeteamo-house-camera-v3';
const PREV_DEFAULT_SENSITIVITY=0.82;
export const DEFAULT_CAMERA_SETTINGS=Object.freeze({sensitivity:1.05,invertX:false});
// Device-specific look gains: desktop mouse is deliberately unchanged.
export const deviceLookMultiplier=device=>device==='touch'?1.35:device==='gamepad'?1.34*1.35:1;
export const SENSITIVITY_MIN=0.35,SENSITIVITY_MAX=2.2,SENSITIVITY_STEP=0.05;
// Device preference, not a save-slot or postprocessing preset setting.
export const BRIGHTNESS_MIN=100,BRIGHTNESS_MAX=175,BRIGHTNESS_DEFAULT=135,BRIGHTNESS_STEP=5;
export function normalizeBrightness(value){return typeof value==='number'&&Number.isFinite(value)?clamp(value,BRIGHTNESS_MIN,BRIGHTNESS_MAX):BRIGHTNESS_DEFAULT;}
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function applyLookDelta(target,dx,dy,sensitivity=1,invertX=false){
 const sx=clamp(Number(sensitivity)||1,SENSITIVITY_MIN,SENSITIVITY_MAX);
 const x=clamp(Number(dx)||0,-160,160);
 const y=clamp(Number(dy)||0,-160,160);
 return {yaw:target.yaw+(invertX?-1:1)*x*.00335*sx,
  pitch:clamp(target.pitch-y*.00335*sx,-MAX_PITCH,MAX_PITCH)};
}
export function followLook(current,target,delta,response=18){
 const amount=1-Math.exp(-Math.max(0,Number(response)||18)*clamp(delta,0,.1));
 // Shortest angular route: prevents one-frame 360-degree swings when a new
 // camera target or checkpoint uses the equivalent ±PI representation.
 // Retain an unbounded yaw otherwise, so desktop pointer rotation stays natural.
 const difference=target.yaw-current.yaw;
 const yawDelta=Math.abs(difference)<Math.PI?difference:
  Math.atan2(Math.sin(difference),Math.cos(difference));
 return {yaw:current.yaw+yawDelta*amount,
  pitch:clamp(current.pitch+(target.pitch-current.pitch)*amount,-MAX_PITCH,MAX_PITCH)};
}
export function readCameraSettings(storage){
 try{
  // v4 key takes priority.
  const v4=JSON.parse(storage?.getItem(CAMERA_SETTINGS_KEY)||'null');
  if(v4!==null){
   return {sensitivity:clamp(Number(v4?.sensitivity)||DEFAULT_CAMERA_SETTINGS.sensitivity,SENSITIVITY_MIN,SENSITIVITY_MAX),
     invertX:v4?.invertX===true,...presentationPreferences(v4)};
  }
  // Migrate from v3: treat factory default (0.82) as "never customised" → use new default.
  const v3=JSON.parse(storage?.getItem(PREV_CAMERA_SETTINGS_KEY)||'null');
  const prevSens=Number(v3?.sensitivity);
  const sens=Number.isFinite(prevSens)&&Math.abs(prevSens-PREV_DEFAULT_SENSITIVITY)>1e-9
   ?clamp(prevSens,SENSITIVITY_MIN,SENSITIVITY_MAX)
   :DEFAULT_CAMERA_SETTINGS.sensitivity;
  return {sensitivity:sens,invertX:v3?.invertX===true};
 }catch{return {...DEFAULT_CAMERA_SETTINGS};}
}
function presentationPreferences(settings){
 const result={};
 if(settings?.brightness!==undefined)result.brightness=normalizeBrightness(settings.brightness);
 if(['fixed','medium','low'].includes(settings?.qualityMode))result.qualityMode=settings.qualityMode;
 if(['easy','story','normal','tense'].includes(settings?.difficulty))result.difficulty=settings.difficulty;
 if(typeof settings?.adaptive==='boolean')result.adaptive=settings.adaptive;
 for(const key of ['bob','motion','captions','hints','threatText','haptics','immersive','showFPS'])if(typeof settings?.[key]==='boolean')result[key]=settings[key];
 return result;
}
export function writeCameraSettings(storage,settings){
 try{let previous;try{previous=JSON.parse(storage?.getItem(CAMERA_SETTINGS_KEY)||'{}');}catch{previous={};}storage?.setItem(CAMERA_SETTINGS_KEY,JSON.stringify({...previous,sensitivity:clamp(settings.sensitivity,SENSITIVITY_MIN,SENSITIVITY_MAX),invertX:!!settings.invertX,...presentationPreferences(settings)}));return true;}catch{return false;}
}
