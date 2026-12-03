// Validate the uploaded release without Phaser or network requests.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.env.WORLD_2D_ASSET_DIR||'src/demo/assets/world-2d');
const manifestPath=path.join(root,'world-manifest.json');
if(!fs.existsSync(manifestPath)){
 const partial=fs.existsSync(root)&&fs.readdirSync(root).some(n=>/\.(png|json)$/.test(n));
 assert(!partial,'Incomplete world-2d upload: world-manifest.json missing');
 if(process.argv.includes('--allow-missing')){console.log('SKIP world-2d asset validation: release not uploaded');process.exit(0);}
 throw Error('Upload the world-2d release before running test:world-art');
}
const read=n=>fs.readFileSync(path.join(root,n)),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const m=JSON.parse(read('world-manifest.json'));
assert.equal(m.version,1);assert.equal(m.texturePrefix,'world2d:');assert.deepEqual(m.tileSize,[82,40]);
assert.equal(Object.keys(m.atlases).length,m.counts.atlases);
const frames=new Map();let count=0,cells=0,bytes=0;
for(const [name,a] of Object.entries(m.atlases)){
 assert.equal(a.png,name+'.png');assert.equal(a.json,name+'.json');
 const png=read(a.png),metadata=read(a.json);
 assert.equal(hash(png),a.sha256,name+' PNG hash');assert.equal(hash(metadata),a.metadataSha256,name+' JSON hash');
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],a.size);
 const j=JSON.parse(metadata),[w,h]=a.size;
 assert.deepEqual([j.meta.size.w,j.meta.size.h],a.size);
 assert.equal(Object.keys(j.frames).length,a.frames);
 const rects=new Set();for(const [key,f] of Object.entries(j.frames)){
  const r=f.frame;assert([r.x,r.y,r.w,r.h].every(Number.isInteger));assert(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=w&&r.y+r.h<=h,name+':'+key);
  assert(!f.rotated&&!f.trimmed);assert.equal(f.sourceSize.w,r.w);assert.equal(f.sourceSize.h,r.h);
  rects.add([r.x,r.y,r.w,r.h].join(','));
 }
 assert.equal(rects.size,a.storedCells,name+' stored cells');frames.set(name,j.frames);count+=a.frames;cells+=rects.size;bytes+=a.rgbaBytes;
}
assert.equal(count,m.counts.atlasEntries);assert.equal(cells,m.counts.storedCells);
for(const [key,a] of Object.entries(m.animations)){
 const atlas=frames.get(a.atlas);assert(atlas,key+' atlas');assert(a.frames.length>0,key+' frames');
 assert(Number.isFinite(a.fps)&&a.fps>=0,key+' fps');
 assert(a.origin.length===2&&a.origin.every(n=>Number.isFinite(n)&&n>=0&&n<=1),key+' origin');
 for(const frame of a.frames){assert(atlas[frame],key+' missing '+frame);assert.deepEqual([atlas[frame].frame.w,atlas[frame].frame.h],a.size);}
}
for(const [key,profile] of Object.entries(m.mapProfiles)){
 assert(profile.atlases.every(n=>frames.has(n)),key+' unknown atlas');
 assert(!profile.atlases.some(n=>m.atlases[n].optional),key+' loads optional duplicate');
 assert.equal(profile.atlases.reduce((n,k)=>n+m.atlases[k].rgbaBytes,0),profile.rgbaBytesEstimate);
}
console.log('PASS world-2d: '+frames.size+' atlases / '+count+' logical entries / '+cells+' stored cells / '+bytes+' RGBA bytes; hashes, frames and profiles valid');
