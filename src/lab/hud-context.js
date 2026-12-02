// V2 phase 11: platform-aware short instructions. No gameplay state changes.
export function rcControlHint(touch=false,noise=0,trapReady=false){
 if(trapReady)return touch?'¡Trampa lista! Toca Cerrar escotilla.':'¡Trampa lista! Pulsa T para cerrar la escotilla.';
 if(noise>0)return 'Señuelo activo · el secuestrador puede seguir la bocina.';
 return touch?'Joystick izquierdo: mover y girar · Bocina: atraer · Guardar: salir':
  'W/S: acelerar y retroceder · A/D: girar · Q: bocina · Esc: guardar';
}
export function throwableHint(touch=false){
 return touch==='gamepad'?'Stick derecho: apuntar · □: interactuar · R2: lanzar · △: dejar':
  touch===true||touch==='touch'?'Apunta moviendo la cámara · Toca la acción contextual · Mantén Cargar para lanzar':
  'Apunta con el ratón · E: interactuar · G: lanzar · F: dejar';
}
export function threatAccessibility(mode='search'){
 if(mode==='chase')return 'Peligro inmediato: busca cobertura y rompe la línea de visión';
 if(mode==='watch')return 'Alerta: el secuestrador está investigando';
 return 'Sin persecución inmediata';
}

// V3: purely visual, bounded hop with a refractory period.
export const HOP_DURATION=.36,HOP_COOLDOWN=.62;
export function hopOffset(age,reduced=false){
 if(!Number.isFinite(age)||age<=0||age>=HOP_DURATION)return 0;
 return (reduced?.025:.12)*Math.sin(Math.PI*age/HOP_DURATION)**2;
}

// Cancellation stops the camera movement, but cannot skip the refractory period.
// Advancing a paused frame with dt=0 never rearms the jump.
export function advanceHop(age,cancelled,dt,allowed){
 const step=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
 return {age:Math.min(HOP_COOLDOWN,age+step),cancelled:cancelled||!allowed};
}
