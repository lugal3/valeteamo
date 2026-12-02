const assert=require('node:assert/strict');
(async()=>{
 const {chooseTrialContact}=await import('../src/lab/v5-trial-fixtures.js');
 const p={x:6,y:0,z:6,yaw:0};
 assert.equal(chooseTrialContact(p,()=>true).z,6.7);
 assert.equal(chooseTrialContact(p,()=>false),null);
 const q=chooseTrialContact(p,a=>a.x>6.2);assert(q.x>6.2);assert.equal(q.y,0);
 const fs=require('node:fs');const house=fs.readFileSync('src/lab/house.js','utf8');
 assert(house.includes("'retry-ending','exit','reset','finish'"),'defeat retry is permitted by the state guard');
 assert(house.includes("scenario?.v5==='matcha'")&&house.includes('beginMatchaCounter()'));
 const menu=fs.readFileSync('src/PlaytestMenu.tsx','utf8');for(const id of ['v5-matcha','v5-altar','v5-look','v5-defeat','v5-album'])assert(menu.includes(id),id);
 console.log('PASS isolated V5 lab fixtures, retry guard and menu endpoints');
})().catch(e=>{console.error(e);process.exitCode=1;});
