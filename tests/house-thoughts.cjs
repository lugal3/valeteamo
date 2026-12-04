const assert=require('node:assert/strict');
(async()=>{
 const {createHouseThoughts,houseThoughtCandidate,hasObjectThought,objectThought}=await import('../src/lab/house-thoughts.js');
 const base={phase:'explore',room:'Estudio'},run=(t,s,n)=>{let out=[];for(let i=0;i<n;i++){const x=t.step(.1,s);if(x)out.push(x);}return out;};
 for(const phase of ['arrival','hide','hunt','patrol','lockdown','ending','safe','failed'])assert.equal(houseThoughtCandidate({phase,room:'Estudio'}),null);
 const t=createHouseThoughts();assert.equal(run(t,base,10).length,0);
 assert.equal(run(t,{...base,blocked:true},40).length,0);
 assert.equal(run(t,base,10).length,0,'Needs fresh dwell after interruption');
 const first=run(t,base,4);assert.equal(first.length,1);assert(first[0].text.includes('Emy'));
 assert.equal(run(t,base,300).length,0,'Never repeats within the house visit');
 const next={phase:'explore',room:'Sala de música'};
 assert.equal(run(t,{...next,busy:true},200).length,0,'Puzzle hints take precedence');
 assert.equal(run(t,{...next,danger:true},40).length,0);
 assert.equal(run(t,next,10).length,0);
 assert.equal(run(t,next,4).length,1);
 t.interrupt();assert.equal(run(t,next,300).length,0,'Checkpoint interruption preserves seen thoughts');
 assert.equal(t.seen().length,2);
 const companion=createHouseThoughts(),withEmy={phase:'explore',room:'Sala de música',emyFollowing:true};
 assert.equal(run(companion,withEmy,20)[0].id,'emy');
 assert.equal(run(companion,withEmy,150)[0].id,'room:Sala de música','Emy thought must not mask later room thoughts');
 const ending=createHouseThoughts();
 assert.equal(run(ending,{phase:'rc-setup',room:'Cocina y comedor',louisPhase:'hidden'},20).length,1);
 assert.equal(run(ending,{phase:'escape',louisPhase:'follow',danger:true},200).length,0);
 const approved=[["coffee-cup","Está frío… Espero que su dueño tarde mucho en volver."],["picture-living-tour","Me gustan estos dos. Sin importar lo que pase, siempre encuentran la forma de estar juntos."],["study-books","¿Por qué alguien tendría tantas cosas sobre Louis? Esto empieza a parecerme extraño…"],["oven","Con todo esto del rescate, hasta se me olvidó comer algo."],["bedside-plush","Tiene el nombre de Louis bordado. Espero que le haya hecho compañía."],["record-player","¿Quién habrá escuchado tantas veces la misma canción? Aunque… yo también haría eso."],["guitar","Tiene una cuerda rota. Cuando salgamos de aquí, le conseguiré una nueva."],["picture-archive","No entiendo por qué alguien querría guardar esto aquí… Qué gustos más extraños."],["reading-books","Entradas de conciertos, fechas de ensayos… Alguien parece saber demasiado sobre Louis."]];
 for(const [id,text] of approved){
  assert.equal(hasObjectThought(id),true);
  const line=objectThought(id,base);assert.equal(line.text,text);assert.equal(line.inspection,true);assert.equal(line.room,base.room);assert.equal(line.phase,base.phase);assert(line.remaining>=4&&line.remaining<=6.5);
  assert.equal(objectThought(id,{...base,blocked:true}),null);
  for(const phase of ['arrival','hide','hunt','lockdown','safe','failed','ending'])assert.equal(objectThought(id,{...base,phase}),null);
 }
 for(const id of ['mirror-note','note-hall','piano-sheet','altar-ticket','altar-house-sketch','matcha-note','toString',undefined]){assert.equal(hasObjectThought(id),false);assert.equal(objectThought(id,base),null);}
 console.log('PASS explicit object thoughts: nine approved lines, safe phases and no puzzle notes');
 console.log('PASS optional house thoughts: safe context, dwell, cooldown, one-shot, hint priority and danger suppression');
})().catch(e=>{console.error(e);process.exitCode=1;});
