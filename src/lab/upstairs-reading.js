// Optional world flavour. No puzzle state, new input mode or runtime asset.
export const NEWSPAPER_ID='two-direction-newspaper';
export const NEWSPAPER_TITLE='The Daily Meow · Two Direction';
export const NEWSPAPER_TEXT='Edición satírica: se anuncia Two Direction, la secuela imaginaria de One Direction. Dos direcciones, el doble de drama.';
export const READING_NOOK=Object.freeze({rugX:7.5,rugZ:7.8,tableX:7.18,tableZ:11.43,tableTop:.59});
export function installUpstairsReading(add,obj,floor){
 const {rugX:x,rugZ:z,tableX:tx,tableZ:tz,tableTop:top}=READING_NOOK;
 const decor=(id,x,y,z,w,h,d,mat,extra={})=>add('landing-reading-'+id,x,floor+y,z,w,h,d,mat,false,{castShadow:false,...extra});
 decor('rug',x,.013,z,3.48,.026,3.50,'carpet',{color:[.55,.33,.40],ao:.9});
 // Flat woven borders and small geometric accents; no obstacle to navigation.
 for(const side of [-1,1]){
  decor('rug-end-'+side,x,.028,z+side*1.57,3.20,.004,.12,'carpet',{color:[.79,.64,.54]});
  decor('rug-side-'+side,x+side*1.58,.028,z,.075,.004,3.12,'carpet',{color:[.79,.64,.54]});
  for(let i=0;i<5;i++)decor('rug-diamond-'+side+'-'+i,x+(i-2)*.56,.029,z+side*1.25,.15,.004,.15,'carpet',{yaw:Math.PI/4,color:[.71,.48,.49]});
 }
 // Low console against the back wall, outside the stair approach and piano seat.
 add('landing-reading-table-top',tx,floor+top-.045,tz,.76,.09,.56,'wood',true,{shape:'rounded-box',roundness:.13,color:[.48,.30,.24]});
 for(const sx of [-1,1])for(const sz of [-1,1])add('landing-reading-table-leg-'+sx+sz,tx+sx*.28,floor+.25,tz+sz*.19,.075,.50,.075,'wood',true);
 decor('table-shelf',tx,.15,tz,.63,.05,.45,'wood',{color:[.43,.28,.23]});
 decor('book-cover',tx+.21,.19,tz,.22,.035,.27,'pink',{yaw:.16,color:[.59,.29,.35]});
 decor('book-pages',tx+.21,.211,tz,.205,.008,.25,'paper',{yaw:.16,color:[.87,.79,.65]});
 // Existing bench is already solid; cushions sit on its top, not in the aisle.
 for(const [i,bx,color] of [[0,4.70,[.77,.52,.56]],[1,5.18,[.85,.72,.59]]])decor('bench-cushion-'+i,bx,.58,11.65,.39,.12,.33,'velvet',{shape:'rounded-box',roundness:.39,color,yaw:i?.13:-.12});
 // A shaded desk lamp, decorative only; the existing landing circuit lights the nook.
 decor('lamp-base',tx+.24,top+.02,tz-.16,.19,.04,.19,'brass',{shape:'upright-cylinder',segments:12});
 decor('lamp-stem',tx+.24,top+.18,tz-.16,.035,.30,.035,'brass',{shape:'upright-cylinder',segments:8});
 decor('lamp-shade',tx+.24,top+.33,tz-.16,.27,.22,.27,'cream',{shape:'upright-lathe',segments:12,profile:[[-.5,1],[.5,.53],[.5,.43],[-.5,.88]],color:[.92,.79,.61]});
 // The generic note pickup/restore/visibility system owns the newspaper.
 obj(NEWSPAPER_ID,'note',NEWSPAPER_TITLE,tx-.13,floor+top+.054,tz+.035,{text:NEWSPAPER_TEXT,newspaper:true});
}
export function newspaperHTML(){
 return `<article class="two-direction-paper" aria-label="Periódico ficticio de humor">
  <header><div class="td-edition"><span>EDICIÓN ESPECIAL</span><span>FICCIÓN · SÁTIRA</span></div><div class="td-masthead">The Daily Meow</div><div class="td-rule">CULTURA POP <span>★</span> EL DIARIO DE LA CASA</div></header>
  <div class="td-kicker">ÚLTIMA HORA (MÁS O MENOS)</div><h3>¡SE ANUNCIA<br>TWO DIRECTION!</h3><p class="td-deck">La secuela imaginaria de One Direction promete dos direcciones y el doble de drama.</p>
  <div class="td-columns"><figure><svg viewBox="0 0 240 142" role="img" aria-label="Caricatura de dos músicos ficticios con micrófonos y flechas en direcciones opuestas"><rect width="240" height="142" fill="#bfb6a1"/><path d="M0 112L240 89V142H0Z" fill="#736b5d"/><path d="M105 28H40L55 15M40 28L55 41M135 28H200L185 15M200 28L185 41" stroke="#4e493f" stroke-width="5" fill="none"/><g fill="#45423c"><path d="M32 131Q38 82 69 75L88 73Q116 82 120 131Z"/><path d="M121 131Q125 82 156 75L176 73Q206 80 213 131Z"/></g><g fill="#d5c2a0" stroke="#4d463a" stroke-width="2"><ellipse cx="76" cy="61" rx="20" ry="24"/><ellipse cx="166" cy="61" rx="20" ry="24"/></g><g fill="#45423c"><path d="M53 56Q48 24 81 32Q104 35 98 56L83 43L65 48Z"/><path d="M145 53Q148 28 175 34Q192 38 188 56L172 44L154 49Z"/></g><g stroke="#403c35" stroke-width="3" stroke-linecap="round"><path d="M68 61h2m12 0h2m-13 9q5 4 10 0m77-9h2m12 0h2m-13 9q5 4 10 0"/><path d="M97 98l9-31m82 31l9-31"/></g><g fill="#292822"><rect x="101" y="60" width="9" height="14" rx="4" transform="rotate(17 105 67)"/><rect x="192" y="60" width="9" height="14" rx="4" transform="rotate(17 196 67)"/></g><path d="M20 10H220V132H20Z" fill="none" stroke="#f0e8d3" stroke-width="2" stroke-dasharray="2 4"/></svg><figcaption>Ilustración satírica. Los integrantes aún discuten hacia dónde mirar.</figcaption></figure>
  <div><p><b>En un universo completamente inventado,</b> el pop tendría una nueva secuela: Two Direction. Su comité creativo promete conservar los estribillos pegadizos y duplicar las miradas dramáticas.</p><p>El primer álbum llevaría por título <i>Which Way Now?</i>. La gira comenzaría apenas ambos músicos consigan ponerse de acuerdo sobre la salida del escenario.</p></div></div>
  <aside><b>OTRAS NOTICIAS</b> · Los fans ya piden Three Direction. Expertos aseguran que el nombre todavía admite más flechas.</aside><footer>Parodia ficticia creada para ValeTeAmo. No es un anuncio real ni representa a One Direction.</footer>
 </article>`;
}
