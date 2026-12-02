// Cosmetic local access gate. Not a server-side authorization boundary.
let pending=null;
export function validTestCode(value){return typeof value==='string'&&value.trim().toUpperCase()==='LP';}
export function requestTestAccess(){
 if(pending)return pending;
 const dialog=document.createElement('dialog');
 dialog.className='birthday-admin';dialog.setAttribute('aria-label','Administración');
 dialog.innerHTML='<form><h2>Administración</h2><label>Código de acceso<input type="password" autocomplete="off" required autofocus></label><p role="alert" hidden>El código no es correcto.</p><button type="submit">Entrar</button><button type="button" data-cancel>Cancelar</button></form>';
 const input=dialog.querySelector('input'),error=dialog.querySelector('[role=alert]');
 const host=document.fullscreenElement||document.body;host.append(dialog);
 let accepted=false;
 pending=new Promise(resolve=>{
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(validTestCode(input.value)){accepted=true;dialog.close();}else{error.hidden=false;input.select();}});
  dialog.querySelector('[data-cancel]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{input.value='';dialog.remove();pending=null;resolve(accepted);},{once:true});
 });
 try{dialog.showModal();}catch{dialog.remove();pending=null;return Promise.resolve(false);}
 return pending;
}
