// Physical movement keys survive Shift/CapsLock/layout changes between down/up.
const CODES={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',ShiftLeft:'ShiftLeft',ShiftRight:'ShiftRight'};
export function movementKey(event){
 if(event.code&&event.code!=='Unidentified')return CODES[event.code]||null;
 const key=event.key||'';return key.startsWith('Arrow')?CODES[key]||null:/^[wasd]$/i.test(key)?key.toLowerCase():null;
}
export function releasedPointer(event,type){return (type==='mouse'||type==='pen')&&event.buttons===0;}
export function hasControlTouch(touches,control){return Array.from(touches||[]).some(t=>control?.contains(t.target));}

// CSS-pixel threshold absorbs ordinary thumb jitter. Once classified as a
// drag, a return to the original point never converts it back into a tap.
export function advanceHudDrag(gesture,x,y,threshold=8){return !!gesture.dragged||Math.hypot(x-gesture.x,y-gesture.y)>=threshold;}

// Touch-managed HUD presses are explicitly activated on release. Native
// compatibility clicks can arrive later than a rendered frame (or a fixed
// timeout on a busy phone). Keep the suppression until a new physical press,
// rather than expiring it or consuming it on the first duplicate. Keyboard,
// controller and explicit button.click() activations remain independent.
export function createHudClickGuard(){
 const buttons=new WeakSet(),ids=new Set();
 return {
  press(button,id){if(button)buttons.delete(button);ids.delete(id);},
  claim(button,id){
   if(button)buttons.add(button);
   if(Number.isFinite(id)){ids.delete(id);ids.add(id);if(ids.size>16)ids.delete(ids.values().next().value);}
  },
  blocks(button,event){
   if(!(event.detail>0||event.pointerType==='touch'))return false;
   return !!(button&&buttons.has(button)||event.pointerType==='touch'&&ids.has(event.pointerId));
  }
 };
}
