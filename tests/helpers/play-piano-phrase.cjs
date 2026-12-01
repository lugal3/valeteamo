// Play a known authored phrase through the production keyboard handler.
// A single browser task prevents slow software-rendering frames between notes
// from introducing artificial timing failures. Individual note progression,
// wrong-note and timeout behavior are still asserted by the calling tests.
module.exports=async function playPianoPhrase(page,letters,start){
 await page.evaluate(({letters,start})=>{
  const current=()=>Number(document.querySelector('.piano-score [aria-current]')?.dataset.scoreNote);
  if(current()!==start)throw Error('Unexpected starting score note '+current()+' (expected '+start+')');
  for(const [i,key] of letters.entries()){
   const target=document.activeElement||document.body;
   target.dispatchEvent(new KeyboardEvent('keydown',{key,code:'Key'+key.toUpperCase(),bubbles:true,cancelable:true}));
   target.dispatchEvent(new KeyboardEvent('keyup',{key,code:'Key'+key.toUpperCase(),bubbles:true,cancelable:true}));
   const mode=document.querySelector('[data-piano-mode]')?.dataset.pianoMode;
   const last=start+i===13;
   if(last?mode!=='lead'&&mode!=='recital':current()!==start+i+1)throw Error('Piano did not accept note '+(start+i)+': '+key+' ('+mode+', '+current()+')');
  }
 },{letters,start});
};
