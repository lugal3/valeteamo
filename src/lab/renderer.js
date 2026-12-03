import {PostprocessingController} from './postprocessing/controller.js';
import {normalizeBrightness,BRIGHTNESS_DEFAULT} from './camera-controls.js';
import {MEGA_LAB_DEFAULT,MEGA_MODES} from './mega-lab.js';
import {interactionOutlineMatcher} from './interaction-outline.js';
import {emySurface,emyTailSurface,writeEmySurface} from './emy-surface.js';
import {createEmyCoatTexture} from './emy-texture.js';
const variantSurface=box=>box.emyVariant?.surface?.emySurface(box)||emySurface(box);
const variantTail=box=>box.emyVariant?.surface?.emyTailSurface()||emyTailSurface();
function writeVariantSurface(out,start,box){
 const write=box.emyVariant?.surface?.writeEmySurface||writeEmySurface;
 write(out,start,box);
 if(box.emyVariant?.id==='corrected'&&box.emySpec.neural){
  const length=variantSurface(box).vertices.length;
  for(let i=start+11;i<start+length;i+=16)if(Math.abs(out[i]-20.25)<.01)out[i]=20.35;
 }
}
import {createPose,createRigBinding,evaluateRig,JOINT_INDEX} from './character-rig.js';
import {sampleBlink} from './animations/face.js';
import {facetSurface,smoothSurface,torusSurface,roundedBoxSurface} from './chibi-geometry.js';
import {loisFaceSurface,loisPhotoFaceUV} from './lois-ps2-face.js';
import {sampleLoisRig,writeLoisRigPart} from './lois-ps2-rig.js';
import {createLoisFaceTexture} from './lois-ps2-texture.js';
import {BATH_MIRROR,mirrorVisible,kittyMirrorPieces,reflectedBathroom,reflectMesh,poseReflectedKitty} from './mirror.js';
import {ART_SIZE,ART_COLUMNS,ART_ROWS,POSTER_IMAGES,artTile,createArtworkCanvas} from './artwork.js';
import {climbingHandPieces} from './first-person.js';
import {samplePianoPose} from './piano-recital.js';
import {propGrip} from './prop-grip.js';
import {drawViewModel} from './viewmodel.js';
import {pursuerPieces,posePursuer} from './pursuer-model.js';
import {pursuerShadowPieces,shadowRelevant,shadowNeedsUpdate} from './pursuer-shadow.js';
import {houseRenderSize} from './frame-budget.js';
import {createDirtyRanges,reflectVertexRange} from './dirty-ranges.js';
import {buildStaticBatches,visibleStaticRuns} from './static-visibility.js';
import {CAPTURE_FABRIC,pursuerInterior} from './pursuer-face.js';
import {createPursuerTexture} from './pursuer-texture.js';
import {captureBasis} from './capture-shot.js';
import {captureGrasp,createTentacleMesh} from './pursuer-tentacles.js';
import {sampleWardrobeWalk} from './animations/wardrobe-entry.js';
import {VERTEX_SHADER as VS,FRAGMENT_SHADER as FS} from './material-shaders.js';
// Minimal WebGL1 3D renderer: real perspective, depth buffer, world geometry and spotlight.
// No additional packages, CDNs, runtime downloads or concurrent Phaser loops.
import {MATERIAL,lineBlocked} from './world.js';
import {materialPixels,materialStyle,surfaceFrame,ATLAS_SIZE,TILE_SIZE,GUTTER,INNER,ATLAS_SIZE_MED,TILE_SIZE_MED,GUTTER_MED,INNER_MED} from './materials.js';
import {HouseShadows,castsShadow,nearbyLights,FLASH_REACH,FLASH_SPREAD,LAMP_REACH,VISIBLE_LAMPS,NIGHT_SKY} from './lighting.js';
import {circuitPowered} from './house-lights.js';
export {pickupGeometry} from './pickup-models.js';
function shader(gl,kind,source){const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error('Shader: '+msg);}return s;}
function program(gl,low=false){const source=low?FS.replace('uniform float uFlash,uOcclude;','uniform float uFlash; const float uOcclude=0.0;'):FS;const p=gl.createProgram(),v=shader(gl,gl.VERTEX_SHADER,VS),f=shader(gl,gl.FRAGMENT_SHADER,source);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Shader linkage');return p;}
function createAtlas(gl){
 const canvas=createArtworkCanvas();
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 return tex;
}
function loadPosterTiles(gl,texture){
 const scratch=document.createElement('canvas');scratch.width=scratch.height=ART_SIZE;
 const ctx=scratch.getContext('2d');
 const images=POSTER_IMAGES.map(([index,url])=>{
  const image=new Image(),tile=artTile(index);
  image.onload=()=>{
   ctx.drawImage(image,0,0,ART_SIZE,ART_SIZE);
   const unit=gl.getParameter(gl.ACTIVE_TEXTURE),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
   gl.texSubImage2D(gl.TEXTURE_2D,0,tile.x,(ART_ROWS-1)*ART_SIZE-tile.y,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.activeTexture(unit);
  };
  image.src=url;return image;
 });
 return ()=>{for(const image of images)image.onload=null;};
}
const faces=[
 // right, left, top, bottom, south, north; each face has an explicit outward normal.
 {normal:[1,0,0],corners:[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]],dir:'east'},
 {normal:[-1,0,0],corners:[[-1,-1,1],[-1,-1,-1],[-1,1,-1],[-1,1,1]],dir:'west'},
 {normal:[0,1,0],corners:[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],dir:'top'},
 {normal:[0,-1,0],corners:[[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]],dir:'bottom'},
 {normal:[0,0,1],corners:[[1,-1,1],[-1,-1,1],[-1,1,1],[1,1,1]],dir:'south'},
 {normal:[0,0,-1],corners:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]],dir:'north'}
];
function createMaterials(gl,quality='medium'){
 const pixels=materialPixels(quality),textures=[];
 const size=quality==='low'?ATLAS_SIZE:ATLAS_SIZE_MED;
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 for(const [i,data] of [pixels.color].entries()){
  const texture=gl.createTexture();textures.push(texture);gl.activeTexture(gl.TEXTURE2+i);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  // Tile-local repeat uses gutters. Linear filtering avoids cross-tile mip bleed.
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 }
 return textures;
}
export function geometry(boxes){
 const vertices=[],indices=[],groups=[],ranges=[],colors=MATERIAL;let offset=0;
 for(const box of boxes){
  const baseColor=box.color||colors[box.mat]||colors.cream;
  const color=box.ao?[baseColor[0]*box.ao,baseColor[1]*box.ao,baseColor[2]*box.ao]:baseColor;
  const style=box.liquidStyle|| (box.weatherPane?112:(box.atmosphere==='steam'?11:materialStyle(box))+(box.chibi?(box.emissive?96:64):(box.atmosphere?16:box.holidayBulb?48:box.glow?32:0))),first=vertices.length;
  const range={start:first,end:first,indexStart:indices.length,indexEnd:indices.length};ranges.push(range);
  const projectReference=()=>{
   if(!box.photoMapped)return;
   // Curving the photographic hair onto the scalp must NOT distort the
   // approved source picture. Hair cards carry source pixels directly in
   // their temporary UV slots, while the face retains its original
   // world-to-UV projection.
   if(box.shape==='lois-photo-hair'){
    for(let j=first;j<vertices.length;j+=16){
     const sx=vertices[j+9],sy=vertices[j+10];
     vertices[j+9]=Math.max(.003,Math.min(.997,(sx-110)/650));
     vertices[j+10]=Math.max(.003,Math.min(.997,1-sy/850));
     vertices[j+11]=4;
     vertices[j+3]=1;vertices[j+4]=1;vertices[j+5]=1;
    }
    return;
   }
   // UV projection from the user's approved OPTION A reference.
   // Source crop: x 110..760, y 0..850. Both hair and face use source pixels.
   const ax=box.source?.x||0,ay=box.source?.y||0;
   for(let j=first;j<vertices.length;j+=16){
    const x=vertices[j]-ax,y=vertices[j+1]-ay-(box.rigBone==='head'?.065:0);
    // The face has its own landmark-aware UV projection. The approved
    // frontal photo remains untouched while sides and under-chin sample
    // feature-free skin from the same atlas, never duplicated eyes/nose.
    if(box.rigPart==='face'){
     const uv=loisPhotoFaceUV(x,y,vertices[j+8],(vertices[j+2]-box.z)/(box.d*.5));
     vertices[j+9]=uv[0];vertices[j+10]=uv[1];
    }else if(box.rigPart==='neck'){
     // Match the photographic cheek skin on the new throat using a small
     // feature-free patch. Previous implementations either drew a flat gray
     // trapezoid or stretched the bottom of the beard over the entire neck.
     const sx=590+Math.max(-9,Math.min(9,x*55));
     const sy=554+Math.max(-14,Math.min(14,(y-1.45)*60));
     vertices[j+9]=Math.max(.003,Math.min(.997,(sx-110)/650));
     vertices[j+10]=Math.max(.003,Math.min(.997,1-sy/850));
    }else{
     let srcX=450+x*1300;
     let srcY=470-(y-1.656)*1327;
     // Rounded scalp and temples must never sample the photo's eyes.
     if(box.rigPart==='hair-back'||box.rigPart==='hair-cap'||
       box.rigPart==='crown'||box.rigPart?.startsWith('temple-'))
      srcY=Math.min(srcY,310);
     vertices[j+9]=Math.max(.003,Math.min(.997,(srcX-110)/650));
     vertices[j+10]=Math.max(.003,Math.min(.997,1-srcY/850));
    }
    vertices[j+11]=4;
    vertices[j+3]=1;vertices[j+4]=1;vertices[j+5]=1;
   }
  };
  const rotateMesh=()=>{
   range.end=vertices.length;range.indexEnd=indices.length;
   if(box.faceMaterial)for(let i=first+11;i<vertices.length;i+=16)vertices[i]=box.faceMaterial;
   if(!box.yaw&&!box.pitch&&!box.roll){projectReference();return;}const c=Math.cos(box.yaw||0),s=Math.sin(box.yaw||0),cp=Math.cos(box.pitch||0),sp=Math.sin(box.pitch||0),cr=Math.cos(box.roll||0),sr=Math.sin(box.roll||0);
   for(let i=first;i<vertices.length;i+=16){const dx=vertices[i]-box.x,dy=vertices[i+1]-box.y,x=dx*cr-dy*sr,y=dx*sr+dy*cr,z=vertices[i+2]-box.z,pz=y*sp+z*cp;vertices[i]=box.x+x*c-pz*s;vertices[i+1]=box.y+y*cp-z*sp;vertices[i+2]=box.z+x*s+pz*c;for(const offset of [6,13]){const ax=vertices[i+offset],ay=vertices[i+offset+1],nx=ax*cr-ay*sr,ny=ax*sr+ay*cr,nz=vertices[i+offset+2],rz=ny*sp+nz*cp;vertices[i+offset]=nx*c-rz*s;vertices[i+offset+1]=ny*cp-nz*sp;vertices[i+offset+2]=nx*s+rz*c;}}
   projectReference();
  };
  if(box.shape==='liquid-clipped'){
   const count=box.meshCapacity;
   for(let i=0;i<count;i++){vertices.push(box.x,box.y,box.z,...color,0,1,0,.5,.5,0,style,1,0,0);indices.push(offset+i);}
   offset+=count;rotateMesh();continue;
  }
  if(box.shape==='prop-contact'){
   const sides=16;
   vertices.push(box.x,box.y,box.z,...color,0,1,0,.5,.5,0,style,1,0,0);
   for(let i=0;i<=sides;i++){
    const a=i*Math.PI*2/sides,c=Math.cos(a),s=Math.sin(a);
    vertices.push(box.x+c*box.w/2,box.y,box.z+s*box.d/2,...color,0,1,0,.5+c*.5,.5+s*.5,0,style,1,0,0);
   }
   for(let i=0;i<sides;i++)indices.push(offset,offset+i+2,offset+i+1);
   offset+=sides+2;rotateMesh();continue;
  }
  if(box.shape==='lois-tee-torso'){
   // Single tapered T-shirt shell: broader at the shoulders, softened
   // chest and narrower waist. Prevents the conspicuous rectangular
   // shirt panel of the old Photo-A body without changing any rig bone.
   const sides=Math.max(10,Math.round(box.segments||12));
   const rings=[[-.5,.83,.82],[-.16,.91,.95],[.28,1.09,1.03],[.5,.82,.76]];
   const point=(a,row)=>{
    const [yy,width,depth]=rings[row];
    return [box.x+Math.cos(a)*box.w*.5*width,
     box.y+yy*box.h,
     box.z+Math.sin(a)*box.d*.5*depth];
   };
   for(let row=0;row<rings.length-1;row++){
    for(let k=0;k<sides;k++){
     const a=k*Math.PI*2/sides,b=(k+1)*Math.PI*2/sides,mid=(a+b)*.5;
     const n=[Math.cos(mid),.03,Math.sin(mid)];
     const quad=[point(a,row),point(b,row),point(b,row+1),point(a,row+1)];
     for(let v=0;v<4;v++){
      const u=k/sides+(v===1||v===2?1/sides:0),vv=(row+(v>=2?1:0))/(rings.length-1);
      vertices.push(...quad[v],...color,...n,u,vv,0,style,-Math.sin(mid),0,Math.cos(mid));
     }
     indices.push(offset,offset+2,offset+1,offset,offset+3,offset+2);
     offset+=4;
    }
   }
   rotateMesh();continue;
  }
  if(box.shape==='lois-neck-lowpoly'){
   // A low-poly but smoothly shaded, skin-textured throat supporting
   // the jaw from below. Six variable-radius rings tuck into the head and
   // the shirt; all reuse the one Photo-A atlas and existing rig.
   const sides=Math.max(8,Math.round(box.segments||12));
   // From the collar upwards: a gentle taper, then a smaller upper neck
   // hidden inside the jaw. Offsetting the upper rings back avoids a dark
   // face/neck intersection directly beneath the chin.
   // Seat the throat gently under the new chin shelf. The top two rings
   // lean forward inside the mandibular volume, avoiding a visible dark
   // gap where the photographic face ends in low camera angles.
   const rings=[
    [-.50,1.10,-.024],[-.23,1.01,-.011],[.07,.93,.002],
    [.34,.83,.010],[.60,.71,.017],[.76,.60,.025]
   ];
   const point=(angle,row)=>{
    const [yy,scale,depth]=rings[row];
    return [
     box.x+Math.cos(angle)*box.w*.5*scale,
     box.y+yy*box.h,
     box.z+depth+Math.sin(angle)*box.d*.5*scale
    ];
   };
   for(let row=0;row<rings.length-1;row++){
    for(let k=0;k<sides;k++){
     const a=k*Math.PI*2/sides,b=(k+1)*Math.PI*2/sides;
     const quad=[point(a,row),point(b,row),point(b,row+1),point(a,row+1)];
     for(let v=0;v<4;v++){
      const u=k/sides+(v===1||v===2?1/sides:0),vv=(row+(v>=2?1:0))/(rings.length-1);
      // Continuous vertex normals soften the segmented neck without adding
      // polygons; shaded facial skin no longer looks vertically striped.
      const angle=(v===0||v===3)?a:b;
      const length=Math.hypot(Math.cos(angle),.07,Math.sin(angle));
      const n=[Math.cos(angle)/length,.07/length,Math.sin(angle)/length];
      vertices.push(...quad[v],...color,...n,u,vv,0,style,-Math.sin(angle),0,Math.cos(angle));
     }
     indices.push(offset,offset+2,offset+1,offset,offset+3,offset+2);
     offset+=4;
    }
   }
   rotateMesh();continue;
  }
  if(box.shape==='lois-photo-hair'){
   // Polygon cards carry the user's approved source pixels, never a new
   // illustrated face. Source coordinates are baked into world positions and
   // projectReference() derives their UV. Existing rig handles their motion.
   const poly=box.photoPolygon||[];
   if(poly.length>=3){
    const center=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);
    // The old flat cards floated in front of the head at profile/3-4
    // angles. Wrap each sample around the cap in X/Z and tuck the very
    // tall source-image crown into the backing hair shell instead.
    const map=([sx,sy])=>{
     const x=(sx-450)/1300,sourceY=1.656+(470-sy)/1327;
     const crown=Math.max(0,sourceY-1.77);
     const side=Math.min(1,Math.abs(x)/.23);
     const y=sourceY-crown*.48;
     const z=(box.photoDepth||.17)-.086*side*side-.013*Math.min(1,crown/.2);
     return [box.x+x,box.y+y,box.z+z];
    };
    for(let k=0;k<poly.length;k++){
     for(const point of [center,poly[k],poly[(k+1)%poly.length]]){
      const xyz=map(point);
      vertices.push(...xyz,...color,0,0,1,point[0],point[1],0,style,1,0,0);
     }
     // Two-sided polygons remain visible on 3/4 head turns. The source
     // image has no alpha channel and polygons stay within the hair area.
     indices.push(offset,offset+1,offset+2,offset,offset+2,offset+1);
     offset+=3;
    }
   }
   rotateMesh();continue;
  }
  if(box.emySpec){
   const mesh=box.emySpec.form==='tail'?(box.emyTailMesh||variantTail(box)):variantSurface(box);
   const posed=new Float32Array(mesh.vertices.length);writeVariantSurface(posed,0,box);
   for(const value of posed)vertices.push(value);for(const i of mesh.indices)indices.push(offset+i);
   groups.push({start:offset,end:offset+posed.length/16,joint:'emy'});offset+=posed.length/16;
   range.end=vertices.length;range.indexEnd=indices.length;continue;
  }
  if(box.shape==='lois-face'){
    const mesh=loisFaceSurface(box,color,style);
    vertices.push(...mesh.vertices);
    for(const i of mesh.indices)indices.push(offset+i);
    groups.push({start:offset,end:offset+mesh.vertices.length/16,joint:box.joint||'root'});
    offset+=mesh.vertices.length/16;rotateMesh();continue;
   }
  if(box.triangles||box.shape==='lathe'||box.smooth){
   const mesh=box.triangles?facetSurface(box,color,style):smoothSurface(box,color,style);
   for(const n of mesh.vertices)vertices.push(n);
   for(const i of mesh.indices)indices.push(offset+i);
   groups.push({start:offset,end:offset+mesh.vertices.length/16,joint:box.joint||'root',blinkY:box.blinkY,
    flex:box.flex,strain:box.strain});offset+=mesh.vertices.length/16;rotateMesh();continue;
  }
  if(box.shape==='torus'){
   const mesh=torusSurface(box,color,style);
   for(const n of mesh.vertices)vertices.push(n);
   for(const i of mesh.indices)indices.push(offset+i);
   groups.push({start:offset,end:offset+mesh.vertices.length/16,joint:box.joint||'root'});offset+=mesh.vertices.length/16;rotateMesh();continue;
  }
  if(box.shape==='rounded-box'||box.shape==='cushion'){
   const mesh=roundedBoxSurface(box,color,style);
   for(const n of mesh.vertices)vertices.push(n);
   for(const i of mesh.indices)indices.push(offset+i);
   groups.push({start:offset,end:offset+mesh.vertices.length/16,joint:box.joint||'root'});offset+=mesh.vertices.length/16;rotateMesh();continue;
  }
  if(box.shape==='gable'){
   const w=box.w/2,h=box.h/2,d=box.d/2;
   const p=[[-w,-h,-d],[w,-h,-d],[0,h,-d],[-w,-h,d],[w,-h,d],[0,h,d]];
   for(const face of [[0,2,1],[3,4,5],[0,3,5,2],[1,2,5,4],[0,1,4,3]]){
    const [a,b,c]=face.map(i=>p[i]),u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const center=face.reduce((sum,i)=>sum.map((x,k)=>x+p[i][k]/face.length),[0,0,0]),sign=n.reduce((sum,x,k)=>sum+x*center[k],0)>=0?1:-1,length=Math.hypot(...n),normal=n.map(x=>x/length*sign),frame=surfaceFrame(box,normal,style);
    for(const i of face){const point=p[i],uv=[frame.tangent,frame.bitangent].map(axis=>axis.reduce((sum,x,k)=>sum+x*point[k],0));vertices.push(box.x+point[0],box.y+point[1],box.z+point[2],...color,...normal,...uv,0,style,...frame.tangent);}
    for(let i=1;i<face.length-1;i++)if(sign>0)indices.push(offset,offset+i+1,offset+i);else indices.push(offset,offset+i,offset+i+1);offset+=face.length;
   }
   rotateMesh();continue;
  }
  if(box.shape==='round'||box.shape==='cylinder'){
   const maxDim=Math.max(box.w,box.h,box.d),segments=box.segments||(maxDim<.25?6:10),rings=box.shape==='round'?(box.rings||(maxDim<.25?3:5)):1;
   const point=(u,v)=>{
    const angle=u*Math.PI*2;
    if(box.shape==='round'){const lat=(v-.5)*Math.PI;return [Math.cos(angle)*Math.cos(lat),Math.sin(lat),Math.sin(angle)*Math.cos(lat)];}
    return [Math.cos(angle),Math.sin(angle),v*2-1];
   };
   // Dynamic primitives share identical side vertices between adjacent quads.
   // Keep the UV seam and cap normals separate; triangle winding and surface
   // samples are unchanged. This preserves the WebGL1 uint16 scene budget.
   const shared=box.dynamic&&!box.rigBone&&!box.photoMapped?new Map():null;
   for(let row=0;row<rings;row++)for(let column=0;column<segments;column++){
    const corners=[[column,row],[column+1,row],[column+1,row+1],[column,row+1]],ids=[];
    for(const [col,r] of corners){
     const key=r*(segments+1)+col;
     if(shared?.has(key)){ids.push(shared.get(key));continue;}
     const u=col/segments,v=r/rings;
     const p=point(u,v),n=box.shape==='round'?[p[0]/box.w,p[1]/box.h,p[2]/box.d]:[p[0],p[1],0],length=Math.hypot(...n)||1;
     const tangent=box.shape==='round'?[-Math.sin(u*Math.PI*2),0,Math.cos(u*Math.PI*2)]:[-p[1],p[0],0];
     vertices.push(box.x+p[0]*box.w/2,box.y+p[1]*box.h/2,box.z+p[2]*box.d/2,...color,...n.map(x=>x/length),u,v,0,style,...tangent);
     ids.push(offset);shared?.set(key,offset);offset++;
    }
    const [a,b,c,d]=ids;
    if(box.shape==='cylinder')indices.push(a,c,b,a,d,c);
    else indices.push(a,b,c,a,c,d);
   }
   if(box.shape==='cylinder')for(const sign of [-1,1])for(let i=0;i<segments;i++){
    for(const angle of [null,i*Math.PI*2/segments,(i+1)*Math.PI*2/segments]){
     const x=angle===null?0:Math.cos(angle),y=angle===null?0:Math.sin(angle);
     vertices.push(box.x+x*box.w/2,box.y+y*box.h/2,box.z+sign*box.d/2,...color,0,0,sign,x*.5+.5,y*.5+.5,0,style,1,0,0);
    }
    if(sign>0)indices.push(offset,offset+2,offset+1);else indices.push(offset,offset+1,offset+2);offset+=3;
   }
   rotateMesh();continue;
  }
  if(box.shape==='leaf'){
   // Tapered, faceted leaves with actual depth; no alpha quads or blocking foliage.
   const points=[[0,-.5,0],[-.5,-.08,0],[0,.5,0],[.5,-.08,0],[0,0,.5],[0,0,-.5]];
   const transformed=points.map(([x,y,z])=>{
    const px=x*box.w+(y+.5)*(box.lean||0),pz=z*box.d;
    return [box.x+px,box.y+y*box.h,box.z+pz];
   });
   for(const triangle of [[0,1,4],[1,2,4],[2,3,4],[3,0,4],[1,0,5],[2,1,5],[3,2,5],[0,3,5]]){
    const [a,b,c]=triangle.map(i=>transformed[i]),ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
    const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const length=Math.hypot(...normal)||1;
    const n=normal.map(v=>-v/length),frame=surfaceFrame(box,n,style);
    for(const index of triangle){const p=transformed[index],uv=points[index];vertices.push(...p,...color,...n,uv[0]+.5,uv[1]+.5,0,style,...frame.tangent);}
    indices.push(offset,offset+1,offset+2);offset+=3;
   }
   rotateMesh();continue;
  }
  // A window weather surface needs only one quad. Both windings share the
  // same four vertices (the shader uses absolute normal components).
  // Avoid six-face cuboids and keep the world inside WebGL1 uint16 limits.
  if(box.weatherPane){
   const face=faces.find(f=>f.dir===(box.w<box.d?'east':'south'));
   const frame=surfaceFrame(box,face.normal,11);
   for(const [dx,dy,dz] of face.corners){
    vertices.push(box.x+(box.w<box.d?0:dx*box.w/2),box.y+dy*box.h/2,
     box.z+(box.w<box.d?dz*box.d/2:0),...color,...face.normal,0,0,0,style,...frame.tangent);
   }
   indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3,
    offset,offset+2,offset+1,offset,offset+3,offset+2);
   offset+=4;rotateMesh();continue;
  }
  const start=offset;
  for(const face of faces){
   const art=box.art!==undefined&&box.front===face.dir?box.art+1:0;
   const tile=art?artTile(art-1):null;
   const video=box.video&&box.front===face.dir;
   const frame=surfaceFrame(box,face.normal,style);
   face.corners.forEach(([dx,dy,dz],i)=>{
    const u=(i===0||i===3)?0:1,v=i<2?0:1;
    const position=[dx*box.w/2,dy*box.h/2,dz*box.d/2];
    if(box.worldUV){position[0]+=box.x;position[1]+=box.y;position[2]+=box.z;}
    else if(box.mat==='floor'||box.id.startsWith('floor-up-')){position[0]+=box.x;position[2]+=box.z;}
    const uv=video?[u,v]:tile?[(tile.x+.5+u*(ART_SIZE-1))/(ART_SIZE*ART_COLUMNS),(ART_SIZE*(ART_ROWS-1)-tile.y+.5+v*(ART_SIZE-1))/(ART_SIZE*ART_ROWS)]:
     [frame.tangent,frame.bitangent].map((axis,j)=>axis.reduce((sum,a,k)=>sum+a*position[k],0)*frame.scale[j]);
    vertices.push(box.x+dx*box.w/2,box.y+dy*box.h/2,box.z+dz*box.d/2,
     color[0],color[1],color[2],...face.normal,...uv,video?2:art?1:0,style,...frame.tangent);
   });
   indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);offset+=4;
  }
  if(box.joint)groups.push({start,end:offset,joint:box.joint});
  rotateMesh();
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),groups,ranges};
}
function filteredIndices(mesh,flags){
 const indices=new Uint16Array(mesh.indices.length);let count=0;
 for(let i=0;i<flags.length;i++){
  if(!flags[i])continue;
  const {indexStart,indexEnd}=mesh.ranges[i],slice=mesh.indices.subarray(indexStart,indexEnd);
  indices.set(slice,count);count+=slice.length;
 }
 return indices.subarray(0,count);
}
function uploadShadowIndices(gl,buffer,mesh,flags){
 const indices=filteredIndices(mesh,flags);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 return indices.length;
}
export class HouseRenderer {
 setMegaLab(settings){this.megaLab={...settings};}
 constructor(canvas,quality='medium'){
  this.brightness=BRIGHTNESS_DEFAULT;
  this.canvas=canvas;this.quality=quality;this.adaptiveScale=1;
  const gl=canvas.getContext('webgl',{alpha:false,stencil:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl)throw Error('El navegador no permite WebGL. Activa aceleración gráfica o prueba otro navegador.');
  // Opt-in device diagnosis: never changes saved effects or the default game.
  this.megaDiagMode=MEGA_LAB_DEFAULT.mode;this.megaLab=null;this.megaActive=false;this.megaPostActive=false;
  if(new URLSearchParams(window.location.search).get('megaDiag')==='1'){
   const panel=this.megaDiagPanel=document.createElement('button');
   panel.type='button';panel.style.cssText='position:fixed;left:8px;top:8px;z-index:99999;max-width:90vw;padding:8px;background:#161616;color:white;border:1px solid #ddd;border-radius:6px;font:12px monospace;text-align:left;touch-action:none';
   panel.textContent='Mega diagnóstico: normal';
   for(const type of ['pointerdown','pointerup','touchstart','touchend'])panel.addEventListener(type,e=>e.stopPropagation());
   panel.addEventListener('click',e=>{e.stopPropagation();this.megaDiagMode=((this.megaLab?.mode??this.megaDiagMode)+1)%MEGA_MODES.length;this.setMegaLab({...MEGA_LAB_DEFAULT,...this.megaLab,mode:this.megaDiagMode});});
   document.body.append(panel);
  }
  this.gl=gl;this.postprocessing=new PostprocessingController(gl);this.programs={medium:program(gl),low:program(gl,true)};this.program=this.programs[quality==='low'?'low':'medium'];this.texture=createAtlas(gl);this.disposeArtwork=loadPosterTiles(gl,this.texture);this.materialQuality=quality;this.materialTextures=createMaterials(gl,quality);this.loisFaceTexture=createLoisFaceTexture(gl,quality);
  this.pursuerTexture=createPursuerTexture(gl);
  this.emyCoatTexture=createEmyCoatTexture(gl);
  this.mirrorSupported=gl.getContextAttributes().stencil;this.mirrorBuffers=Array.from({length:8},()=>gl.createBuffer());this.mirrorDrawn=false;
  this.vbo=gl.createBuffer();this.ibo=gl.createBuffer();this.count=0;
  this.dynamicVbo=gl.createBuffer();this.dynamicIbo=gl.createBuffer();this.dynamicCount=0;this.dynamicBoxes=[];
  this.handVbo=gl.createBuffer();this.handIbo=gl.createBuffer();this.handGeometry={};this.handVertices=null;this.handIndexReady=false;
  this.occluders=[];this.lightPose='';this.fixtures=[];this.dirtyLampShadows=new Set();
  this.shadows=new HouseShadows(gl);
  this.shadowMeshes=[this.vbo,this.dynamicVbo].map(vertices=>({vertices,indices:gl.createBuffer(),count:0}));
  this.lampUniforms=new Float32Array(VISIBLE_LAMPS*4);
  this.tvTexture=gl.createTexture();this.tvFrame=-1;
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.tvTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  this.locations={};
  for(const [quality,p] of Object.entries(this.programs)){
   const atrib={},uniform={};for(const key of ['aPos','aCol','aNormal','aUV','aArt','aStyle','aTangent'])atrib[key]=gl.getAttribLocation(p,key);
   for(const key of ['uEye','uLightEye','uRight','uUp','uForward','uProjection','uNear','uFar','uAtlas','uFlash','uWorldBrightness','uTime','uHolidayMotion','uHolidayPower','uFridgeLight','uLightDepth','uOcclude','uMaterials','uAtlasSize','uTileSize','uGutter','uInner','uMirrorPass','uHasShadows','uHeld','uTV','uTVSignal','uRain','uDawn','uAltarPulse','uShot','uLoisFace','uFascia','uFasciaReady','uPursuerSkin','uPursuerSkinReady','uPursuerKey','uScanOutline','uFocusShell','uFocusAlpha'])uniform[key]=gl.getUniformLocation(p,key);
   uniform.uEmyCoat=gl.getUniformLocation(p,'uEmyCoat');uniform.uMegaDiag=gl.getUniformLocation(p,'uMegaDiag');uniform.uMegaTune=gl.getUniformLocation(p,'uMegaTune');
   uniform.uLamps=gl.getUniformLocation(p,'uLamps[0]');
   this.locations[quality]={atrib,uniform};
  }
  Object.assign(this,this.locations[quality==='low'?'low':'medium']);
  gl.useProgram(this.program);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.BLEND);gl.clearColor(...NIGHT_SKY,1);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.uniform1i(this.uniform.uAtlas,0);
  gl.uniform1i(this.uniform.uLightDepth,1);
  gl.uniform1i(this.uniform.uMaterials,2);
 }
 rebuild(boxes){
  this.worldBoxes=boxes;this.postprocessing.contacts?.rebuild(boxes);
  // Opaque room walls write depth before furniture and the large exterior slabs.
  // This avoids shading the garden and neighboring houses behind interior walls.
  const order=b=>/^(west-|east-|north-|south-|music-west|music-south|kitchen-divider|bath-divider|stairwell-side)/.test(b.id)?0:/^(garden-|neighbor-|distant-|tree-|car-|moon|road|pavement|front-path)/.test(b.id)?4:/^(base|floor-up-|ceiling|roof)/.test(b.id)?3:1;
  const gl=this.gl,staticBoxes=boxes.filter(b=>!b.dynamic).sort((a,b)=>order(a)-order(b)),mesh=geometry(staticBoxes);
  const {vertices,indices}=mesh;this.worldVertices=vertices;this.worldIndices=indices;this.count=indices.length;this.staticBatches=buildStaticBatches(vertices,indices);this.focusStatic=staticBoxes.map((box,i)=>({box,...mesh.ranges[i]}));this.focusTarget=null;this.focusParts=[];
  this.dynamicBoxes=boxes.filter(b=>b.dynamic);
  const emyBox=this.dynamicBoxes.find(box=>box.emySpec?.neural)||this.dynamicBoxes.find(box=>box.emySpec);
  this.megaActive=emyBox?.emyVariant?.id==='mega';
  if(emyBox)this.emyCoatTexture.enable(emyBox.emyVariant?.url);
  // Avoid fetching the face atlas in unrelated 3D scenes and editor previews.
  // The only retained atlas is Photo-A; no source swapping or duplicate GPU texture.
  if(this.dynamicBoxes.some(box=>box.shape==='lois-face'&&box.faceTexture!==false))this.loisFaceTexture.enable();
  const dynamic=geometry(this.dynamicBoxes);this.dynamicMesh=dynamic;this.dynamicCount=dynamic.indices.length;
  if(dynamic.vertices.length/16>65530)throw Error('Demasiada geometría dinámica para WebGL1: '+dynamic.vertices.length/16+' > 65530');
  this.dynamicVisible=this.dynamicBoxes.map(()=>true);
  this.dynamicTemplate=dynamic.vertices;this.dynamicVertices=new Float32Array(dynamic.vertices);this.dynamicRanges=dynamic.ranges;
  this.dynamicOrigins=this.dynamicBoxes.map(b=>[b.x,b.y,b.z,b.yaw||0,b.roll||0,b.pitch||0]);this.dynamicPositions=new Float32Array(this.dynamicBoxes.length*6);this.dynamicPositions.fill(Infinity);
  this.dynamicRigBinds=this.dynamicBoxes.map(b=>b.rigBone&&b.source?[b.source.x,b.source.y,b.source.z]:null);
  this.dynamicRigKeys=new Array(this.dynamicBoxes.length);
  this.dynamicRevision=0;this.reflectedRevision=-1;this.reflectedUploads=0;
  this.reflectionDirty=createDirtyRanges(32,128);this.reflectionDirty.add(0,this.dynamicVertices.length);this.reflectedBytes=0;
  this.dynamicDirty=createDirtyRanges(48,128);this.dynamicUploads=0;this.dynamicUploadBytes=0;
  this.dynamicEyeScale=new Float32Array(this.dynamicBoxes.length);this.dynamicEyeScale.fill(-1);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicVbo);gl.bufferData(gl.ARRAY_BUFFER,this.dynamicVertices,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.dynamicIbo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,dynamic.indices,gl.STATIC_DRAW);
  this.baseVertexCount=(vertices.length+dynamic.vertices.length)/16;this.baseTriangleCount=(indices.length+dynamic.indices.length)/3;
  this.vertexCount=this.baseVertexCount;this.triangleCount=this.baseTriangleCount;
  this.occluders=boxes.filter(b=>b.solid||b.doorLeaf);this.lightPose='';
  this.holidayPower=boxes.find(b=>b.holidayPower)?.holidayPower;
  this.fixtures=boxes.flatMap(box=>box.fixture?[box.fixture]:[]);
   this.fridgeLamp=boxes.find(box=>box.id==='fridge-interior-lamp');
  this.dirtyLampShadows=new Set(this.fixtures);
  this.dynamicCasters=this.dynamicBoxes.map(castsShadow);
  const staticShadowIndices=filteredIndices(mesh,staticBoxes.map(castsShadow));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.shadowMeshes[0].indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,staticShadowIndices,gl.STATIC_DRAW);
  this.shadowMeshes[0].count=staticShadowIndices.length;this.shadowMeshes[0].batches=buildStaticBatches(vertices,staticShadowIndices);
  this.shadowMeshes[1].count=uploadShadowIndices(gl,this.shadowMeshes[1].indices,dynamic,this.dynamicCasters);
  if(vertices.length/16>65530)throw Error('Demasiada geometría para WebGL1');
  gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  this.bind(this.vbo,this.ibo);
  this.prepareMirror(boxes,dynamic.indices);
 }
 // A dedicated tiny dynamic batch avoids exceeding UNSIGNED_SHORT indices in
 // the already dense Emy/Lois buffer (WebGL1 on mobile has no guaranteed uint extension).
 setNoiseProps(props=[]){
  this.focusTarget=null;
  // Story visibility rebuilds reuse the same environmental objects. Their
  // templates and GPU buffers remain valid until a new world is installed.
  if(this.noiseProps===props&&this.noiseCount&&this.noiseRenderParts.length===props.length+(props.renderExtras?.length||0)+props.reduce((n,p)=>n+(p.shards?.length||0)+(p.parts?.length||0),0)){
   this.vertexCount=this.baseVertexCount+this.noiseVertexCount;
   this.triangleCount=this.baseTriangleCount+this.noiseCount/3;
   return;
  }
  this.noiseProps=props;this.noisePropById=new Map(props.map(p=>[p.id,p]));
  this.noiseCount=0;this.noiseVertexCount=0;
  if(!props.length){this.noiseRenderParts=[];this.noiseLiquidIndices=[];this.noiseContactIndices=[];this.vertexCount=this.baseVertexCount??0;this.triangleCount=this.baseTriangleCount??0;return;}
  const gl=this.gl;
  this.noiseVbo??=gl.createBuffer();
  this.noiseIbo??=gl.createBuffer();
  this.noiseRenderParts=[...props,...props.flatMap(prop=>[...(prop.shards||[]),...(prop.parts||[])]),...(props.renderExtras||[])];
  const mesh=geometry(this.noiseRenderParts.map(({box})=>{
   // Existing lathe and cylinder primitives use Z as their longitudinal
   // axis. Bake a vertical template once; physics keeps true world dimensions.
   if(box.shape==='upright-torus')return {...box,shape:'torus',yaw:0,pitch:Math.PI/2,roll:0};
   if(box.shape==='upright-lathe'||box.shape==='upright-cylinder')return {...box,shape:box.shape==='upright-lathe'?'lathe':'cylinder',h:box.d,d:box.h,yaw:0,pitch:-Math.PI/2,roll:0};
   return {...box,yaw:0,pitch:0,roll:0};
  }));
  this.noiseOpaqueRuns=[];this.noiseLiquidIndices=[];this.noiseContactIndices=[];
  for(let i=0;i<this.noiseRenderParts.length;i++){
   const range=mesh.ranges[i],box=this.noiseRenderParts[i].box;
   if(box.liquidStyle===116){this.noiseContactIndices.push(i);continue;}
   if(box.liquidStyle){this.noiseLiquidIndices.push(i);continue;}
   const last=this.noiseOpaqueRuns[this.noiseOpaqueRuns.length-1];
   if(last&&last.end===range.indexStart)last.end=range.indexEnd;
   else this.noiseOpaqueRuns.push({start:range.indexStart,end:range.indexEnd});
  }
  if(mesh.vertices.length/16>65530)throw Error('Demasiados objetos ruidosos para WebGL1');
  this.noiseTemplate=mesh.vertices;
  this.noiseVertices=new Float32Array(mesh.vertices);
  this.noiseRanges=mesh.ranges;
  this.noiseOrigins=this.noiseRenderParts.map(prop=>({x:prop.box.x,y:prop.box.y,z:prop.box.z}));
  this.noiseSignatures=new Float64Array(this.noiseRenderParts.length*13);this.noiseSignatures.fill(NaN);
  this.noiseSignatureScratch=new Float64Array(13);
  this.noiseLiquidDistances=new Float64Array(this.noiseRenderParts.length);
  this.noiseUploadViews=mesh.ranges.map(({start,end})=>this.noiseVertices.subarray(start,end));
  this.noiseCount=mesh.indices.length;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.noiseVbo);
  gl.bufferData(gl.ARRAY_BUFFER,this.noiseVertices,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.noiseIbo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  this.noiseVertexCount=mesh.vertices.length/16;
  this.vertexCount=(this.baseVertexCount??0)+this.noiseVertexCount;
  this.triangleCount=(this.baseTriangleCount??0)+mesh.indices.length/3;
 }
 drawNoiseProps(){
  if(!this.noiseCount)return;
  const gl=this.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.noiseVbo);
  for(let i=0;i<this.noiseRenderParts.length;i++){
   const prop=this.noiseRenderParts[i],box=prop.box;
   const v=this.noiseSignatureScratch,base=i*13,cache=this.noiseSignatures;
   v[0]=box.x;v[1]=box.y;v[2]=box.z;v[3]=box.roll||0;v[4]=box.pitch||0;v[5]=box.yaw||0;
   v[6]=prop.held?1:0;v[7]=prop.broken?1:0;v[8]=prop.carryHidden?1:0;
   v[9]=box.scaleX??1;v[10]=box.scaleY??1;v[11]=box.scaleZ??1;v[12]=box.meshRevision||0;
   // Hidden parts have no draw range submitted. Keep the last uploaded
   // signature so a returning part is updated before it is drawn.
   if(prop.broken||prop.carryHidden||prop.concealed||box.y<=-50)continue;
   let changed=false;
   for(let j=0;j<13;j++)if(cache[base+j]!==v[j]){changed=true;break;}
   if(!changed)continue;
   cache.set(v,base);
   const {start,end}=this.noiseRanges[i],origin=this.noiseOrigins[i];
   const roll=box.roll||0,pitch=box.pitch||0,yaw=box.yaw||0;
   const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
   const rotate=(x,y,z,out,k)=>{
    const rx=x*cr-y*sr,ry=x*sr+y*cr;
    const py=ry*cp-z*sp,pz=ry*sp+z*cp;
    out[k]=rx*cy-pz*sy;out[k+1]=py;out[k+2]=rx*sy+pz*cy;
   };
   if(box.shape==='liquid-clipped'){
    const mesh=box.liquidVertices||[];
    for(let k=start,j=0;k<end;k+=16,j+=6){
     this.noiseVertices[k]=box.x+(mesh[j]||0);
     this.noiseVertices[k+1]=box.y+(mesh[j+1]||0);
     this.noiseVertices[k+2]=box.z+(mesh[j+2]||0);
     this.noiseVertices[k+6]=mesh[j+3]||0;
     this.noiseVertices[k+7]=mesh[j+4]??1;
     this.noiseVertices[k+8]=mesh[j+5]||0;
     if(box.color){this.noiseVertices[k+3]=box.color[0];this.noiseVertices[k+4]=box.color[1];this.noiseVertices[k+5]=box.color[2];}
     this.noiseVertices[k+12]=box.renderLiquidStyle??box.liquidStyle;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,start*4,this.noiseUploadViews[i]);continue;
   }
   for(let k=start;k<end;k+=16){
    const dx=this.noiseTemplate[k]-origin.x,dy=this.noiseTemplate[k+1]-origin.y,dz=this.noiseTemplate[k+2]-origin.z;
    rotate(dx*(box.scaleX??1),dy*(box.scaleY??1),dz*(box.scaleZ??1),this.noiseVertices,k);
    this.noiseVertices[k]+=box.x;this.noiseVertices[k+1]+=box.y;this.noiseVertices[k+2]+=box.z;
    // Only the equipped object gets an unlit view-model fill. Keep tile UVs intact.
    this.noiseVertices[k+12]=this.noiseTemplate[k+12]+(prop.held&&!box.liquidStyle&&!box.noHeldFill?96:0);
    for(let offset=6;offset<=13;offset+=7)rotate(this.noiseTemplate[k+offset],this.noiseTemplate[k+offset+1],this.noiseTemplate[k+offset+2],this.noiseVertices,k+offset);
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,start*4,this.noiseUploadViews[i]);
  }
  this.bind(this.noiseVbo,this.noiseIbo);
  // Coalesce adjacent visible ranges; hidden pooled fragments and props
  // must not submit triangles merely because they share the same buffer.
  let start=-1,end=-1;
  const flush=()=>{if(start>=0&&end>start)gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);start=end=-1;};
  for(let i=0;i<this.noiseRenderParts.length;i++){
   const p=this.noiseRenderParts[i],b=p.box,r=this.noiseRanges[i];
   if(b.liquidStyle||p.broken||p.carryHidden||p.concealed||b.y<=-50){flush();continue;}
   if(r.indexEnd<=r.indexStart)continue;
   if(end!==r.indexStart){flush();start=r.indexStart;}
   end=r.indexEnd;
  }
  flush();
 }
 drawNoiseLiquids(camera){
  if(!this.noiseCount||!this.noiseLiquidIndices?.length)return;
  const gl=this.gl;
  const indices=this.noiseVisibleLiquids??=[];indices.length=0;
  const distances=this.noiseLiquidDistances;
  for(const i of this.noiseLiquidIndices){
   const p=this.noiseRenderParts[i],box=p.box;
   if(p.broken||p.carryHidden||p.concealed||box.y<=-50)continue;
   const group=box.liquidGroup?this.noisePropById.get(box.liquidGroup)?.box||box:box;
   distances[i]=(group.x-camera.x)**2+(group.y-camera.y)**2+(group.z-camera.z)**2;
   indices.push(i);
  }
  const order=p=>p.liquidStyle===114?2:p.liquidStyle===115?1:0;
  indices.sort((a,b)=>{
   const pa=this.noiseRenderParts[a].box,pb=this.noiseRenderParts[b].box;
   return distances[b]-distances[a]||order(pa)-order(pb)||a-b;
  });
  if(!indices.length)return;
  this.bind(this.noiseVbo,this.noiseIbo);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  for(const i of indices){const {indexStart,indexEnd}=this.noiseRanges[i];gl.drawElements(gl.TRIANGLES,indexEnd-indexStart,gl.UNSIGNED_SHORT,indexStart*2);}
  gl.depthMask(true);gl.disable(gl.BLEND);
 }
 updateVisibility(){
  // Pickups and the hatch lock already have vertex data. Remove only their
  // indices, so the walls, rig and reflected scene keep their GPU buffers.
  const visible=this.dynamicBoxes.map(box=>!box.hiddenGeometry&&!box.source?.taken);
  if(visible.every((value,i)=>value===this.dynamicVisible[i]))return;
  const gl=this.gl,indices=filteredIndices(this.dynamicMesh,visible);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.dynamicIbo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.mirrorBuffers[7]);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  this.mirrorMeshes[3].indices=indices;
  this.dynamicCount=indices.length;
  if(this.dynamicCasters.some((caster,i)=>caster&&visible[i]!==this.dynamicVisible[i])){
   this.shadowMeshes[1].count=uploadShadowIndices(gl,this.shadowMeshes[1].indices,this.dynamicMesh,this.dynamicCasters.map((caster,i)=>caster&&visible[i]));
   this.lightPose='';this.dirtyLampShadows=new Set(this.fixtures);
  }
  this.dynamicVisible=visible;this.focusTarget=null;
 }
 prepareMirror(boxes,dynamicIndices){
  const gl=this.gl;
  this.mirrorBoxes=boxes;this.mirrorEquipment='flashlight';
  this.mirrorMeshes=[geometry([{...BATH_MIRROR,x:BATH_MIRROR.x-.0005}]),geometry(boxes.filter(b=>!b.dynamic&&!b.id.includes('mirror'))),geometry(kittyMirrorPieces()),{vertices:new Float32Array(this.dynamicVertices.length),indices:dynamicIndices}];
  reflectMesh(this.mirrorMeshes[1].vertices);
  this.kittyVertices=new Float32Array(this.mirrorMeshes[2].vertices.length);this.mirrorPose=null;this.mirrorUploads=0;this.characterBinding=createRigBinding(this.mirrorMeshes[2].groups);
  this.mirrorMeshes.forEach((mesh,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,this.mirrorBuffers[i*2]);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,i>=2?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.mirrorBuffers[i*2+1]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);});
 }
 drawMirror(camera,motion){
  const gl=this.gl;this.mirrorDrawn=false;
  if(!this.mirrorSupported||!mirrorVisible(camera,motion.bathDoorAmount||0))return;
  if(![0,-.6,.6].some(dz=>!lineBlocked(this.occluders,camera,{x:BATH_MIRROR.x-.03,y:BATH_MIRROR.y,z:BATH_MIRROR.z+dz})))return;
  const equipment=motion.animator?.performing||motion.equipment==='hop-hands'?'empty':motion.equipment||'flashlight';
  if(equipment!==this.mirrorEquipment){this.mirrorEquipment=equipment;this.mirrorMeshes[2]=geometry(kittyMirrorPieces(equipment));this.kittyVertices=new Float32Array(this.mirrorMeshes[2].vertices.length);this.characterBinding=createRigBinding(this.mirrorMeshes[2].groups);this.mirrorPose=null;gl.bindBuffer(gl.ARRAY_BUFFER,this.mirrorBuffers[4]);gl.bufferData(gl.ARRAY_BUFFER,this.kittyVertices,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.mirrorBuffers[5]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.mirrorMeshes[2].indices,gl.STATIC_DRAW);}
  const draw=i=>{this.bind(this.mirrorBuffers[i*2],this.mirrorBuffers[i*2+1]);gl.drawElements(gl.TRIANGLES,this.mirrorMeshes[i].indices.length,gl.UNSIGNED_SHORT,0);};
  // Mark only visible mirror fragments. Walls/door/furniture still occlude it.
  gl.enable(gl.STENCIL_TEST);gl.stencilMask(0xff);gl.stencilFunc(gl.ALWAYS,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
  gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);draw(0);
  gl.stencilFunc(gl.EQUAL,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilMask(0);
  // Reset depth only inside the aperture, leaving the rest of the house intact.
  gl.depthMask(true);gl.depthFunc(gl.ALWAYS);gl.depthRange(1,1);draw(0);
  gl.depthRange(0,1);gl.depthFunc(gl.LESS);gl.colorMask(true,true,true,true);
  gl.uniform1f(this.uniform.uOcclude,0);
  gl.uniform1f(this.uniform.uMirrorPass,1);gl.frontFace(gl.CW);draw(1);
  // The reflected dynamic batch is byte-identical until a real pose upload.
  if(this.reflectedRevision!==this.dynamicRevision){
   gl.bindBuffer(gl.ARRAY_BUFFER,this.mirrorBuffers[6]);
   for(const [start,end] of this.reflectionDirty.drain()){
    const view=reflectVertexRange(this.dynamicVertices,this.mirrorMeshes[3].vertices,start,end,reflectMesh);
    gl.bufferSubData(gl.ARRAY_BUFFER,start*4,view);this.reflectedUploads++;this.reflectedBytes+=view.byteLength;
   }
   this.reflectedRevision=this.dynamicRevision;
  }
  draw(3);
  const animator=motion.animator;
  const pose=[camera.x,camera.y,camera.z,camera.yaw,motion.feetY,!!motion.crouched,animator?.reduced&&animator?.weight===0&&!animator?.performing?0:animator?.time,animator?.distance,animator?.weight,equipment,animator?.emote,animator?.emoteTime,animator?.transition?.age,motion.noteRaise,animator?.hopAge];
  if(!this.mirrorPose||pose.some((v,i)=>v!==this.mirrorPose[i])){
   if(animator){
    const bones=animator.sample(motion.crouched?'crouch':motion.equipment==='phone'?'hold-phone':'locomotion');
    if(equipment==='note'){
     const drop=.30+(1-motion.noteRaise)*.85;
     bones[JOINT_INDEX.rightArm*6]+=drop;
     bones[JOINT_INDEX.rightHand*6]-=drop;
    }
    evaluateRig(this.characterBinding,bones);
   }
   const blink=animator?sampleBlink(animator.time,{reduced:animator.reduced}):0;
   poseReflectedKitty(this.mirrorMeshes[2].vertices,this.kittyVertices,camera,{...motion,blink},animator?this.characterBinding:null);
   gl.bindBuffer(gl.ARRAY_BUFFER,this.mirrorBuffers[4]);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.kittyVertices);this.mirrorPose=pose;this.mirrorUploads++;
  }
  draw(2);
  if(motion.pursuer?.active)this.drawPursuer(motion.pursuer,true,motion.reduced);
  gl.uniform1f(this.uniform.uMirrorPass,0);gl.frontFace(gl.CCW);gl.colorMask(false,false,false,false);gl.depthFunc(gl.ALWAYS);draw(0);
  gl.colorMask(true,true,true,true);gl.depthFunc(gl.LESS);gl.stencilMask(0xff);gl.disable(gl.STENCIL_TEST);this.mirrorDrawn=true;
 }
 updateDynamic(time=0,motion={}){
  const gl=this.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamicVbo);
  const reduced=motion.reduced||false;
  this.dynamicRigKeys ||= [];
  this.dynamicDirty??=createDirtyRanges(48,128);this.reflectionDirty??=createDirtyRanges(32,128);
  const rigCache=new Map(); // once per character each frame, never once per limb
  const shadowedRigs=new Set();
  // Adjacent rigid parts share one GPU upload instead of ~60 tiny calls.
  // Flush before unrelated geometry to preserve the original ordering.
  let rigStart=-1,rigEnd=-1;
  const metrics=this.loisRigMetrics={samples:0,uploads:0,bytes:0,parts:0};
  const flushRig=()=>{
   if(rigStart<0)return;
   this.dynamicDirty.add(rigStart,rigEnd);this.reflectionDirty.add(rigStart,rigEnd);
   this.dynamicRevision++;metrics.uploads++;metrics.bytes+=(rigEnd-rigStart)*4;
   rigStart=-1;rigEnd=-1;
  };
  const bobAmp=reduced?0:0.012,swayAmp=reduced?0:0.14;
  for(let i=0;i<this.dynamicBoxes.length;i++){
   if(!this.dynamicVisible[i])continue;
   const box=this.dynamicBoxes[i],source=box.source;
   if(box.emySpec){
    // Emy alone uses scale-aware anatomical parts and a continuous tail.
    // Batched with neighboring rig parts; other characters keep their path.
    const signature=(box.emyRevision||0)+':'+(box.emyTailRevision||0);
    if(this.dynamicRigKeys[i]===signature)continue;
    this.dynamicRigKeys[i]=signature;
    const {start,end}=this.dynamicRanges[i];
    writeVariantSurface(this.dynamicVertices,start,box);
    if(rigStart<0)rigStart=start;rigEnd=end;
    if(this.dynamicCasters?.[i]??castsShadow(box)){
     this.lightPose='';
     for(const lamp of this.fixtures)if(!this.dirtyLampShadows.has(lamp)&&Math.hypot(lamp.x-box.x,lamp.y-box.y,lamp.z-box.z)<LAMP_REACH+1)this.dirtyLampShadows.add(lamp);
    }
    continue;
   }
   // The PS2 option-B Lois uses a parented rigid rig. The legacy fallback
   // retains the original louisPartPose path below, unchanged.
   if(source?.kind==='louis-companion'&&box.rigBone){
    let rig=rigCache.get(source);
    if(!rig){rig=sampleLoisRig(source,reduced);rigCache.set(source,rig);metrics.samples++;}
    const bone=rig.bones[box.rigBone],face=rig.face,name=box.rigPart||'';
    const {start,end}=this.dynamicRanges[i];
    const eyes=/^(eye|iris|pupil|glint)-/.test(name),look=/^(iris|pupil|glint)-/.test(name);
    const animatedMouth=box.shape==='lois-face'||/^(upper-lip|lower-lip|under-lip)$/.test(name);
    const signature=[source.x,source.y,source.z,source.yaw,...bone.rotation,...bone.translation,
     eyes?face.blink:0,look?face.gazeYaw:0,look?face.gazePitch:0,
     name.startsWith('brow-')?face.browLift:0,animatedMouth?face.jawOpen:0].join(',');
    if(signature===this.dynamicRigKeys[i])continue;
    this.dynamicRigKeys[i]=signature;
    writeLoisRigPart(this.dynamicVertices,this.dynamicTemplate,start,end,box,
     this.dynamicRigBinds[i],source,rig);
    if(rigStart<0){rigStart=start;rigEnd=end;}
    else rigEnd=end; // Include unchanged adjacent joints: one bounded upload per actor.
    metrics.parts++;
    // One shadow invalidation per actor instead of per hair strand / joint.
    if(this.dynamicCasters[i]&&!shadowedRigs.has(source)){
     shadowedRigs.add(source);this.lightPose='';
     for(const lamp of this.fixtures)
      if(!this.dirtyLampShadows.has(lamp)&&Math.hypot(lamp.x-source.x,lamp.y-source.y,lamp.z-source.z)<LAMP_REACH+2)
       this.dirtyLampShadows.add(lamp);
    }
    continue;
   }
   flushRig();
   let eyeScale=1;
   if(source){
    const offset=box.sourceOffset||[0,0,0];
    const bob=source.kind==='key'?Math.sin(time*3.2+(source.x+source.z)*2.5)*bobAmp:0;
    const sway=(box.id.includes('bow-left')||box.id.includes('bow-right'))?Math.sin(time*4.2)*swayAmp:0;
    if(source.kind==='rc-car'||source.master||source.carried){
     const angle=-(source.yaw||0),c=Math.cos(angle),s=Math.sin(angle);
     const tilt=source.kind==='rc-car'&&reduced?0:(source.tilt||0),cp=Math.cos(tilt),sp=Math.sin(tilt);
     const roll=source.kind==='rc-car'&&!reduced?(source.roll||0):0,cr=Math.cos(roll),sr=Math.sin(roll);
     const lx=offset[0]*cr-offset[1]*sr,ly=offset[0]*sr+offset[1]*cr,depth=ly*sp+offset[2]*cp;
     box.x=source.x+lx*c-depth*s;
     box.y=source.concealed?-100:source.y+ly*cp-offset[2]*sp+(source.kind==='rc-car'&&!reduced?(source.suspension||0):0);
     box.z=source.z+lx*s+depth*c;
     box.yaw=angle+(box.baseYaw??0);
     if(source.kind==='rc-car'){box.pitch=tilt;box.roll=roll;}
     else if(source.master||source.carried)box.pitch=tilt;
    }else{
     box.x=source.x+offset[0];
     box.y=source.concealed?-100:source.y+offset[1]+bob;
     box.z=source.z+offset[2];
     if(sway)box.yaw=(box.baseYaw||0)+sway;
    }
   } else if(box.ambient==='curtain-sway'){
     const origin=this.dynamicOrigins[i],phase=box.ambientPhase||0;
     box.yaw=origin[3]+(reduced?0:(box.ambientAmplitude||.02)*Math.sin(time*.74+phase));

    } else if(box.ambient==='captive-breath'){
    box.y=this.dynamicOrigins[i][1]+(reduced||motion.feetY>-.3?0:Math.sin(time*2.3)*.010);
   }
   const at=i*6,bx=box.x,by=box.y,bz=box.z,byaw=box.yaw||0,roll=box.roll||0,pitch=box.pitch||0;
   const {start,end}=this.dynamicRanges[i],glow=box.holidayPower?(box.holidayPower.on&&box.holidayPower.supply.on?48:0):circuitPowered(box.fixture?.circuit)||box.power?.on?32:0;
   const moved=Math.abs(eyeScale-(this.dynamicEyeScale?.[i]??1))>.00001||Math.fround(bx)!==this.dynamicPositions[at]||Math.fround(by)!==this.dynamicPositions[at+1]||Math.fround(bz)!==this.dynamicPositions[at+2]||Math.fround(byaw)!==this.dynamicPositions[at+3]||Math.fround(roll)!==this.dynamicPositions[at+4]||Math.fround(pitch)!==this.dynamicPositions[at+5];
   if(!moved&&this.dynamicVertices[start+12]===this.dynamicTemplate[start+12]+glow)continue;
   this.dynamicPositions[at]=bx;this.dynamicPositions[at+1]=by;this.dynamicPositions[at+2]=bz;this.dynamicPositions[at+3]=byaw;this.dynamicPositions[at+4]=roll;this.dynamicPositions[at+5]=pitch;
   if(this.dynamicEyeScale)this.dynamicEyeScale[i]=eyeScale;
   const origin=this.dynamicOrigins[i];
   const angle=byaw-origin[3],c=Math.cos(angle),s=Math.sin(angle),cr=Math.cos(roll-origin[4]),sr=Math.sin(roll-origin[4]);
   const cp=Math.cos(pitch-origin[5]),sp=Math.sin(pitch-origin[5]);
   for(let v=start;v<end;v+=16){
    const localX=this.dynamicTemplate[v]-origin[0],localY=(this.dynamicTemplate[v+1]-origin[1])*eyeScale;
    const x=localX*cr-localY*sr,y=localX*sr+localY*cr,localZ=this.dynamicTemplate[v+2]-origin[2],z=y*sp+localZ*cp;
    this.dynamicVertices[v]=bx+x*c-z*s;
    this.dynamicVertices[v+1]=by+y*cp-localZ*sp;
    this.dynamicVertices[v+2]=bz+x*s+z*c;
    this.dynamicVertices[v+12]=this.dynamicTemplate[v+12]+glow;
    for(let offset=6;offset<=13;offset+=7){
     const tx=this.dynamicTemplate[v+offset],ty=this.dynamicTemplate[v+offset+1];
     const nx=tx*cr-ty*sr,ny=tx*sr+ty*cr,tz=this.dynamicTemplate[v+offset+2],nz=ny*sp+tz*cp;
     this.dynamicVertices[v+offset]=nx*c-nz*s;
     this.dynamicVertices[v+offset+1]=ny*cp-tz*sp;
     this.dynamicVertices[v+offset+2]=nx*s+nz*c;
    }
   }
   this.dynamicDirty.add(start,end);this.reflectionDirty.add(start,end);
   this.dynamicRevision++;
   if(moved&&this.dynamicCasters[i]){
    this.lightPose='';
    const reach=LAMP_REACH+Math.hypot(box.w,box.h,box.d)/2;
    for(const lamp of this.fixtures)if(!this.dirtyLampShadows.has(lamp)&&Math.hypot(lamp.x-bx,lamp.y-by,lamp.z-bz)<reach)this.dirtyLampShadows.add(lamp);
   }
  }
  flushRig();
  this.dynamicUploads=0;this.dynamicUploadBytes=0;
  for(const [start,end] of this.dynamicDirty.drain()){
   const view=this.dynamicVertices.subarray(start,end);gl.bufferSubData(gl.ARRAY_BUFFER,start*4,view);
   this.dynamicUploads++;this.dynamicUploadBytes+=view.byteLength;
  }
 }
 updatePursuerShadow(actor,time,reduced){
  if(!this.shadows.available)return;
  const previous=this.pursuerShadowPose;
  if(!shadowNeedsUpdate(previous,actor,time,this.quality==='low'))return;
  this.lightPose='';
  for(const lamp of this.fixtures)if(shadowRelevant(lamp,previous)||shadowRelevant(lamp,actor?.active?actor:null))this.dirtyLampShadows.add(lamp);
  if(!actor?.active){this.pursuerShadowPose=null;if(this.pursuerShadowCaster)this.pursuerShadowCaster.count=0;return;}
  const gl=this.gl;
  if(!this.pursuerShadowCaster){
   const mesh=this.preparePursuerShadowMesh();
   this.pursuerShadowCaster={vertices:gl.createBuffer(),indices:gl.createBuffer(),count:0,mesh,posed:new Float32Array(mesh.vertices.length)};
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.pursuerShadowCaster.indices);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
   this.shadowMeshes.push(this.pursuerShadowCaster);
  }
  const caster=this.pursuerShadowCaster;
  // The shadow proxy has different extents from the visible mesh. Ground
   // both with the visible pose's exact offset; reuse that pose when drawn.
   let groundOffset=null;
   if(actor.mode==='matcha-ko'&&!actor.captureFace){
    const prepared=this.preparePursuerMesh('patrol'),{mesh,posed,shell}=prepared,groups=shell.groups;
    groundOffset=posePursuer(mesh.vertices,posed,groups,actor,reduced);
    this.pursuerFramePose={actor,reduced,groups,prepared};
    this.pursuerPoseEvaluations=(this.pursuerPoseEvaluations||0)+1;
    this.pursuerUploaded=null;
   }
   posePursuer(caster.mesh.vertices,caster.posed,caster.mesh.groups,actor,reduced,groundOffset);
  gl.bindBuffer(gl.ARRAY_BUFFER,caster.vertices);
  gl.bufferData(gl.ARRAY_BUFFER,caster.posed,gl.DYNAMIC_DRAW);
  caster.count=caster.mesh.indices.length;
  this.pursuerShadowPose={x:actor.x,y:actor.y,z:actor.z,yaw:actor.facing??actor.yaw,walk:actor.walk||0,bedTime:actor.bedTime||0,matchaAge:actor.matchaAge||0,matchaPoseSpace:actor.matchaPoseSpace,matchaFallLimit:actor.matchaFallLimit,matchaBodyYaw:actor.matchaBodyYaw,matchaWallCue:actor.matchaWallCue,recoveryCount:actor.recoveryCount,mode:actor.mode,time};
 }
 updateShadows(camera,flash,light,basis){
  const lamps=nearbyLights(this.fixtures,camera);
  this.lampUniforms.fill(0);
  lamps.forEach((lamp,i)=>{
   const {x,y,z,tile,strength:level=1}=lamp;
   this.lampUniforms.set([x,y,z,tile+(level===1?0:level)],i*4);
  });
  this.shadowPasses=0;
  if(!this.shadows.available)return;
  const pose=flash?[camera.x,camera.y,camera.z,camera.yaw,camera.pitch].join(','):'';
  const torchChanged=flash&&pose!==this.lightPose,dirty=lamps.filter(lamp=>this.dirtyLampShadows.has(lamp));
  this.shadowPasses=Number(!!torchChanged)+dirty.length;
  if(!torchChanged&&!dirty.length)return;
  this.shadows.begin();
  if(torchChanged){
   this.shadows.draw(0,light,this.shadowMeshes,basis,FLASH_REACH,FLASH_SPREAD);
   this.lightPose=pose;
  }
  for(const lamp of dirty){
   this.shadows.draw(lamp.tile,lamp,this.shadowMeshes);
   this.dirtyLampShadows.delete(lamp);
  }
  this.shadows.end(this.canvas.width,this.canvas.height);
 }
 bind(vertexBuffer,indexBuffer){
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
  const stride=16*4,layout=[['aPos',3,0],['aCol',3,3],['aNormal',3,6],['aUV',2,9],['aArt',1,11],['aStyle',1,12],['aTangent',3,13]];
  for(const [name,size,start] of layout){const at=this.atrib[name];if(at<0)continue;gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,stride,start*4);}
 }
 drawFirstPerson(camera,right,up,forward,time,flash,motion={}){
  const kind=motion.equipment||'flashlight',state={camera,right,up,forward,time,flash,motion};
  drawViewModel(this,kind,state);
  if(motion.carryingProp&&kind==='empty'&&!motion.heldProp?.carryHidden){
   const b=motion.heldProp?.box;
   drawViewModel(this,'prop-paw',{...state,keepDepth:true});
   if(b&&propGrip(motion.heldProp).wide)drawViewModel(this,'prop-paw-left',{...state,keepDepth:true});
   else if(motion.freeSwitchPaw)drawViewModel(this,'switch-free-paw',{...state,keepDepth:true});
  }
  else if(motion.petAction>0&&motion.petTarget)drawViewModel(this,'switch-free-paw',{...state,keepDepth:kind!=='empty'});
   else if(motion.freeSwitchPaw&&kind!=='switch-paw'&&kind!=='empty')drawViewModel(this,'switch-free-paw',{...state,keepDepth:true});
 }
 drawClimbingHands(hands,basis=null){
  const gl=this.gl;gl.uniform1f(this.uniform.uFlash,0);
  for(let side=0;side<2;side++){
   const hand=hands[side];if(!hand)continue;
   const model=this.handGeometry['climb'+side]??=geometry(climbingHandPieces(side?-1:1));
   const vertices=this.climbVertices??=new Float32Array(model.vertices.length);vertices.set(model.vertices);
   if(hand.curl){
    const angle=.82*hand.curl,c=Math.cos(angle),s=Math.sin(angle);
     // The fingers fold into the palm as Kitty braces or is held by the cuff.
    for(const {start,end} of model.ranges.slice(2,5))for(let i=start;i<end;i+=16){
     const pivot=-.037,y=vertices[i+1],z=vertices[i+2]-pivot;
     vertices[i+1]=y*c+z*s;vertices[i+2]=pivot+z*c-y*s;
     for(const offset of [6,13]){
      const at=i+offset,ny=vertices[at+1],nz=vertices[at+2];
      vertices[at+1]=ny*c+nz*s;vertices[at+2]=nz*c-ny*s;
     }
    }
   }
   const angle=hand.roll||0,flex=hand.flex||0,cr=Math.cos(angle),sr=Math.sin(angle),cf=Math.cos(flex),sf=Math.sin(flex);
   for(let i=0;i<vertices.length;i+=16){
    if(angle||flex)for(const offset of [0,6,13]){
     const at=i+offset,x=vertices[at],y=vertices[at+1],z=vertices[at+2];
     const lift=y*cf-z*sf;
     vertices[at]=x*cr-lift*sr;vertices[at+1]=x*sr+lift*cr;vertices[at+2]=y*sf+z*cf;
    }
    if(basis){
     const {right,up,forward}=basis;
     for(const offset of [0,6,13]){
      const at=i+offset,x=vertices[at],y=vertices[at+1],z=vertices[at+2];
      const scale=offset===0?.67:1;
      for(let k=0;k<3;k++)vertices[at+k]=(-x*right[k]+y*up[k]-z*forward[k])*scale;
     }
     for(let k=3;k<6;k++)vertices[i+k]*=hand.shade??.47;
     if(hand.shade!==undefined)vertices[i+11]=CAPTURE_FABRIC;
    }
    vertices[i]+=hand.x;vertices[i+1]+=hand.y;vertices[i+2]+=hand.z;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,this.handVbo);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.handIbo);if(this.handIndexKind!=='climb'){gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);this.handIndexKind='climb';}
   this.bind(this.handVbo,this.handIbo);gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_SHORT,0);
  }
 }
 drawActor(subject,motion){
  const equipment=motion.actorWalk||motion.actorPiano||motion.actorPose?'empty':motion.equipment||'flashlight',gl=this.gl;
  if(this.actorEquipment!==equipment){this.actorEquipment=equipment;this.actorMesh=geometry(kittyMirrorPieces(equipment));this.actorVertices=new Float32Array(this.actorMesh.vertices.length);this.actorBinding=createRigBinding(this.actorMesh.groups);}
  const animator=motion.animator;
  if(motion.actorPose){evaluateRig(this.actorBinding,motion.actorPose);}
  else if(motion.actorPiano){
   const {instrument,hands}=motion.actorPiano;
   this.actorPose??=createPose();
   evaluateRig(this.actorBinding,samplePianoPose(instrument,hands,this.actorPose));
  }else if(motion.actorWalk){
   this.actorPose??=createPose();this.actorScratch??=createPose();
   evaluateRig(this.actorBinding,sampleWardrobeWalk(motion.actorWalk,this.actorPose,this.actorScratch));
  }else if(animator)evaluateRig(this.actorBinding,animator.sample('look-behind',.5));
  const blink=sampleBlink(motion.actorTime??animator?.time??0,{
   reduced:animator?.reduced??motion.reduced,firstAt:motion.actorTime===undefined?undefined:.25
  });
  poseReflectedKitty(this.actorMesh.vertices,this.actorVertices,subject,{feetY:motion.actorPiano?.instrument.floor??motion.feetY,blink},(animator||motion.actorPose||motion.actorWalk||motion.actorPiano)?this.actorBinding:null);reflectMesh(this.actorVertices);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.handVbo);gl.bufferData(gl.ARRAY_BUFFER,this.actorVertices,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.handIbo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.actorMesh.indices,gl.STATIC_DRAW);this.handIndexKind='actor';this.bind(this.handVbo,this.handIbo);gl.drawElements(gl.TRIANGLES,this.actorMesh.indices.length,gl.UNSIGNED_SHORT,0);
 }
 preparePursuerShadowMesh(){return this.pursuerShadowMesh??=geometry(pursuerShadowPieces());}
 prepareLowMaterials(){if(!this.lowMaterialsPrepared){materialPixels('low');this.lowMaterialsPrepared=true;}}
 preparePursuerMesh(name){
  if(name!=='capture'&&name!=='patrol')return null;
  this.pursuerMeshes??={};
  if(!this.pursuerMeshes[name]){
   const outside=pursuerPieces(name==='capture');
   const mesh=geometry(name==='capture'?[...outside,...pursuerInterior()]:outside);
   const posed=new Float32Array(mesh.vertices.length),shell=mesh.ranges[outside.length-1];
   this.pursuerMeshes[name]={mesh,posed,shell:{count:shell.indexEnd,
    groups:mesh.groups.filter(g=>g.end*16<=shell.end),vertices:posed.subarray(0,shell.end)}};
  }
  return this.pursuerMeshes[name];
 }
 drawPursuer(actor,mirrored=false,reduced=false,scale=1){
  const gl=this.gl,name=actor.captureFace?'capture':'patrol';
  const prepared=this.preparePursuerMesh(name),{mesh,posed,shell}=prepared;
  this.pursuerVbo??=gl.createBuffer();this.pursuerIbo??=gl.createBuffer();
  if(this.pursuerIndex!==name){
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.pursuerIbo);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
   this.pursuerIndex=name;
  }
  const exposed=actor.captureFace&&(actor.captureFace.left>0||actor.captureFace.right>0||actor.captureFace.jaw>0);
  const {count,groups,vertices}=exposed
   ?{count:mesh.indices.length,groups:mesh.groups,vertices:posed}
   :shell;
  // Within this synchronous render call all passes use the same immutable
  // actor snapshot. Never reuse a pose across frames or mutate the base pose.
  const cached=this.pursuerFramePose;
  if(!cached||cached.actor!==actor||cached.reduced!==reduced||cached.groups!==groups||cached.prepared!==prepared){
   posePursuer(mesh.vertices,posed,groups,actor,reduced);
   this.pursuerFramePose={actor,reduced,groups,prepared};this.pursuerPoseEvaluations=(this.pursuerPoseEvaluations||0)+1;
   this.pursuerUploaded=null;
  }
  let upload=vertices;
  if(mirrored||scale!==1){
   if(!prepared.scratch||prepared.scratch.length!==posed.length)prepared.scratch=new Float32Array(posed.length);
   upload=prepared.scratch.subarray(0,vertices.length);upload.set(vertices);
   if(scale!==1)for(let i=0;i<upload.length;i+=16){
    upload[i]=actor.x+(upload[i]-actor.x)*scale;
    upload[i+1]=actor.y+1.1+(upload[i+1]-actor.y-1.1)*scale;
    upload[i+2]=actor.z+(upload[i+2]-actor.z)*scale;
   }
   if(mirrored)reflectMesh(upload);
  }
  if(mirrored||scale!==1||this.pursuerUploaded!==this.pursuerFramePose){
   gl.bindBuffer(gl.ARRAY_BUFFER,this.pursuerVbo);gl.bufferData(gl.ARRAY_BUFFER,upload,gl.DYNAMIC_DRAW);
   this.pursuerUploaded=mirrored||scale!==1?null:this.pursuerFramePose;
  }
  this.bind(this.pursuerVbo,this.pursuerIbo);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
 }
 // Stencil-shell pass: a real contour of the pursuer's posed 3D mesh,
 // rather than an approximate 2D location icon. Ignore depth only for the rim.
 drawScanOutline(actor,reduced=false){
  const gl=this.gl;
  gl.clearStencil(0);gl.stencilMask(0xff);gl.clear(gl.STENCIL_BUFFER_BIT);
  gl.enable(gl.STENCIL_TEST);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  gl.stencilFunc(gl.ALWAYS,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
  gl.colorMask(false,false,false,false);
  this.drawPursuer(actor,false,reduced);
  gl.colorMask(true,true,true,true);gl.stencilFunc(gl.NOTEQUAL,1,0xff);
  gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilMask(0);
  // Draw a restrained translucent halo and a fine bright inner rim.
  // Both remain outside the real animated stencil silhouette.
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  if(!reduced&&this.quality!=='low'){
   gl.uniform1f(this.uniform.uScanOutline,2);
   this.drawPursuer(actor,false,reduced,1.095);
  }
  gl.uniform1f(this.uniform.uScanOutline,1);
  this.drawPursuer(actor,false,reduced,1.045);
  gl.uniform1f(this.uniform.uScanOutline,0);gl.disable(gl.BLEND);
  gl.stencilMask(0xff);gl.disable(gl.STENCIL_TEST);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
 }
 // Reuse the exact rendered triangle ranges, including animated door/prop geometry.
 drawInteractionOutline(target,time,reduced=false){
  if(!target||!this.mirrorSupported){this.focusTarget=null;return;}
  const gl=this.gl;
  if(this.focusTarget!==target){
   this.focusTarget=target;this.focusSince=time;
   const matches=interactionOutlineMatcher(target);
   this.focusParts=this.focusStatic.filter(p=>matches(p.box)&&p.indexEnd>p.indexStart).map(p=>({...p,dynamic:false}));
   let offset=0;
   for(let i=0;i<this.dynamicBoxes.length;i++){
    const box=this.dynamicBoxes[i],range=this.dynamicRanges[i],count=range.indexEnd-range.indexStart;
    if(!this.dynamicVisible[i])continue;
    if(count&&matches(box))this.focusParts.push({box,indexStart:offset,indexEnd:offset+count,dynamic:true});
    offset+=count;
   }
   if(target.kind==='noise-prop'&&!target.held&&!target.spent){const i=this.noiseProps?.indexOf(target)??-1,range=this.noiseRanges?.[i];if(range&&range.indexEnd>range.indexStart)this.focusParts.push({box:target.box,indexStart:range.indexStart,indexEnd:range.indexEnd,dynamic:'noise'});}
  }
  const parts=this.focusParts;if(!parts.length)return;
  const alpha=reduced?.85:Math.max(.05,Math.min(.85,(time-this.focusSince)*7));
  const draw=width=>{
   let dynamic=null;
   for(const p of parts){
    if(p.box.hiddenGeometry||p.box.source?.taken||p.dynamic==='noise'&&(target.held||target.spent||target.broken||target.concealed||target.carryHidden||p.box.y<=-50))continue;
    if(dynamic!==p.dynamic){dynamic=p.dynamic;this.bind(dynamic==='noise'?this.noiseVbo:dynamic?this.dynamicVbo:this.vbo,dynamic==='noise'?this.noiseIbo:dynamic?this.dynamicIbo:this.ibo);}
    gl.uniform4f(this.uniform.uFocusShell,p.box.x,p.box.y,p.box.z,width);
    gl.drawElements(gl.TRIANGLES,p.indexEnd-p.indexStart,gl.UNSIGNED_SHORT,p.indexStart*2);
   }
  };
  gl.clearStencil(0);gl.stencilMask(0xff);gl.clear(gl.STENCIL_BUFFER_BIT);
  gl.enable(gl.STENCIL_TEST);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);
  gl.stencilFunc(gl.ALWAYS,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
  gl.colorMask(false,false,false,false);gl.uniform1f(this.uniform.uFocusAlpha,1);draw(0);
  gl.colorMask(true,true,true,true);gl.stencilFunc(gl.NOTEQUAL,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilMask(0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(this.uniform.uFocusAlpha,alpha);draw(1.35/Math.max(1,this.canvas.height));
  gl.uniform4f(this.uniform.uFocusShell,0,0,0,0);gl.uniform1f(this.uniform.uFocusAlpha,0);
  gl.disable(gl.BLEND);gl.stencilMask(0xff);gl.disable(gl.STENCIL_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);
 }
 drawCaptureGrasp(camera,basis,actor,grasp){
  const limbsVisible=grasp.time>=grasp.timing.tear+.18;
  const gl=this.gl;
  if(limbsVisible&&!this.tentacles){
   this.tentacles=createTentacleMesh();
   this.tentacleVbo=gl.createBuffer();this.tentacleIbo=gl.createBuffer();
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.tentacleIbo);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.tentacles.indices,gl.STATIC_DRAW);
  }
  const hands=captureGrasp(camera,basis,actor,grasp,limbsVisible?this.tentacles:null);
  if(hands){
   gl.uniform1f(this.uniform.uHeld,1);
   this.drawClimbingHands(hands,basis);
   gl.uniform1f(this.uniform.uHeld,0);
  }
  if(!limbsVisible)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.tentacleVbo);
  gl.bufferData(gl.ARRAY_BUFFER,this.tentacles.vertices,gl.DYNAMIC_DRAW);
  this.bind(this.tentacleVbo,this.tentacleIbo);
  gl.drawElements(gl.TRIANGLES,this.tentacles.indices.length,gl.UNSIGNED_SHORT,0);
 }
 resize(capture=false){
  const {width:w,height:h}=houseRenderSize(this.canvas.clientWidth,this.canvas.clientHeight,window.devicePixelRatio,this.quality,capture,this.adaptiveScale);
  if(w!==this.canvas.width||h!==this.canvas.height){this.canvas.width=w;this.canvas.height=h;this.gl.viewport(0,0,w,h);}
 }
 updateTelevision(television){
  const gl=this.gl;
  gl.uniform1i(this.uniform.uTV,3);
  if(!television?.powered){this.tvFrame=-1;gl.uniform1f(this.uniform.uTVSignal,0);return;}
  const video=television.video,ready=video.readyState>=2&&video.videoWidth>0;
  gl.uniform1f(this.uniform.uTVSignal,ready?2:1);
  if(!ready)return;
  const frame=Math.floor(video.currentTime*12);
  if(frame===this.tvFrame)return;
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.tvTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  this.tvFrame=frame;
 }
 restorePostprocessingState(){
  const gl=this.gl;
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.useProgram(this.program);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.STENCIL_TEST);gl.stencilMask(0xff);gl.disable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.materialTextures[0]);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.shadows.texture);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);
  this.bind(this.vbo,this.ibo);
 }
 render(camera,flash,time,showHand=false,motion={}){
  time=this.postprocessing.visualTime??time;
  this.pursuerFramePose=null;this.pursuerUploaded=null;this.pursuerPoseEvaluations=0;
  this.lastShowHand=showHand;
  this.lastScanOutline=!!motion.scanOutline&&!!motion.pursuer?.active;
  const beamPower=typeof flash==='number'?flash:Number(Boolean(flash));
  this.resize(!!motion.grasp);const gl=this.gl,quality=this.quality==='low'?'low':'medium';
  if(this.materialQuality!==quality){
   this.materialQuality=quality;
   for(const t of this.materialTextures)gl.deleteTexture(t);
   this.materialTextures=createMaterials(gl,quality);
  }
  this.loisFaceTexture.setQuality(quality);
  this.updateDynamic(time,motion);
  const basis=captureBasis(camera),{right,up,forward}=basis;
  // Keep the light source inside the player's collision radius near walls.
  const light={x:camera.x+right[0]*.12+forward[0]*.06,y:camera.y+forward[1]*.06-.12,z:camera.z+right[2]*.12+forward[2]*.06};
  this.updatePursuerShadow(motion.pursuer,time,motion.reduced);
  this.updateShadows(camera,flash,light,{right,up,forward});
  this.postprocessing.resize(this.canvas.width,this.canvas.height);
  const lab=this.megaActive?(this.megaLab??MEGA_LAB_DEFAULT):null,mode=lab?.mode??0;
  this.emyCoatTexture.setFilter(lab?.filter??0);
  // Coat diagnostics no longer bypass the global compositor.
  const processing=this.postprocessing.beginWorld();
  this.megaPostActive=!!processing;
  if(processing||this.postprocessing.error)this.restorePostprocessingState();
  this.program=this.programs[quality];Object.assign(this,this.locations[quality]);gl.useProgram(this.program);
  gl.uniform1i(this.uniform.uAtlas,0);gl.uniform1i(this.uniform.uLightDepth,1);gl.uniform1i(this.uniform.uMaterials,2);gl.uniform1i(this.uniform.uLoisFace,4);
  gl.uniform1i(this.uniform.uFascia,5);gl.uniform1f(this.uniform.uFasciaReady,Number(this.pursuerTexture.ready));
  gl.uniform1i(this.uniform.uPursuerSkin,6);gl.uniform1f(this.uniform.uPursuerSkinReady,Number(this.pursuerTexture.skinReady));
  // Other passes must not be able to leave an unrelated texture in Emi's sampler.
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,this.emyCoatTexture.texture);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(this.uniform.uEmyCoat,7);
  gl.uniform1f(this.uniform.uMegaDiag,mode);gl.uniform4f(this.uniform.uMegaTune,lab?.exposure??1,lab?.flash??.65,lab?.lamp??.45,lab?.sheen??1);
  if(this.megaDiagPanel){
   const coat=this.emyCoatTexture,names=MEGA_MODES;
   const actual=coat.uploaded,atlas=actual?.url?.split('/').pop()??'sin atlas';
   const info=names[mode]+' | '+(coat.failed?'ERROR '+(coat.error??''):coat.ready?'GPU OK':'cargando')+' | '+atlas+' '+(actual?actual.width+'x'+actual.height:'')+' | '+this.canvas.width+'x'+this.canvas.height+' '+quality+' | post '+(processing?'ON':'OFF');
   if(this.megaDiagPanel.textContent!==info)this.megaDiagPanel.textContent=info;
  }
  this.updateTelevision(motion.television);
  const isLow=quality==='low';
  gl.uniform1f(this.uniform.uAtlasSize,isLow?ATLAS_SIZE:ATLAS_SIZE_MED);
  gl.uniform1f(this.uniform.uTileSize,isLow?TILE_SIZE:TILE_SIZE_MED);
  gl.uniform1f(this.uniform.uGutter,isLow?GUTTER:GUTTER_MED);
  gl.uniform1f(this.uniform.uInner,isLow?INNER:INNER_MED);
  gl.uniform1f(this.uniform.uMirrorPass,0);
  gl.uniform1f(this.uniform.uScanOutline,0);
  gl.uniform4f(this.uniform.uFocusShell,0,0,0,0);gl.uniform1f(this.uniform.uFocusAlpha,0);
  gl.uniform1f(this.uniform.uHeld,0);
  gl.uniform1f(this.uniform.uHasShadows,this.shadows.available?1:0);
  gl.uniform4fv(this.uniform.uLamps,this.lampUniforms);
  gl.uniform3f(this.uniform.uEye,camera.x,camera.y,camera.z);
  gl.uniform3f(this.uniform.uLightEye,light.x,light.y,light.z);
  gl.uniform3fv(this.uniform.uRight,right);gl.uniform3fv(this.uniform.uUp,up);gl.uniform3fv(this.uniform.uForward,forward);
  const projection=(motion.rcView?1.02:1.30)*(motion.captureProjection??1);
  this.lastProjection=projection;
  gl.uniform2f(this.uniform.uProjection,projection*this.canvas.height/this.canvas.width,projection);
  gl.uniform1f(this.uniform.uNear,motion.grasp ? .032 : .07);gl.uniform1f(this.uniform.uFar,45);
  gl.uniform1f(this.uniform.uWorldBrightness,normalizeBrightness(this.brightness)/100);gl.uniform1f(this.uniform.uFlash,beamPower);gl.uniform1f(this.uniform.uTime,time);gl.uniform1f(this.uniform.uHolidayMotion,motion.reduced?0:1);gl.uniform1f(this.uniform.uFridgeLight,this.fridgeLamp?.power?.on?1:0);gl.uniform1f(this.uniform.uHolidayPower,this.holidayPower&&!this.holidayPower.on||this.holidayPower&&!this.holidayPower.supply?.on?0:1);
  gl.uniform1f(this.uniform.uShot,motion.shotLight??0);
  gl.uniform1f(this.uniform.uRain,motion.weather?.rain??0);gl.uniform1f(this.uniform.uDawn,motion.weather?.dawn??0);gl.uniform1f(this.uniform.uAltarPulse,motion.altarPulse??0);
  gl.uniform3fv(this.uniform.uPursuerKey,motion.pursuerKey||[0,0,0]);
  gl.uniform1f(this.uniform.uOcclude,this.quality==='low'?0:1);
  gl.clearColor(...(motion.weather?.sky??NIGHT_SKY),1);
  gl.stencilMask(0xff);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
  // Closed doors are useful depth occluders too. All these surfaces are opaque.
  if(this.dynamicCount){this.bind(this.dynamicVbo,this.dynamicIbo);gl.drawElements(gl.TRIANGLES,this.dynamicCount,gl.UNSIGNED_SHORT,0);}
  this.bind(this.vbo,this.ibo);
  // Main camera only: never suppress simulation, dynamic actors, the mirror
  // or the independent shadow passes. Keep the original triangle order.
  const runs=visibleStaticRuns(this.staticBatches,this.count,camera,basis,projection*this.canvas.height/this.canvas.width,projection);
  this.staticDrawCalls=runs.length;this.staticSubmitted=0;
  for(const [start,end] of runs){this.staticSubmitted+=end-start;gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);}
  this.drawNoiseProps();
  if(this.noiseCount&&this.noiseContactIndices?.length){
   this.bind(this.noiseVbo,this.noiseIbo);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   let start=-1,end=-1;
   const flush=()=>{if(start>=0&&end>start)gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);start=end=-1;};
   for(const i of this.noiseContactIndices){const p=this.noiseRenderParts[i],r=this.noiseRanges[i];if(p.box.y<=-50||p.broken||p.carryHidden||p.concealed){flush();continue;}if(end!==r.indexStart){flush();start=r.indexStart;}end=r.indexEnd;}flush();
   gl.depthMask(true);gl.disable(gl.BLEND);
  }
  if(motion.pursuer?.active){
   if(motion.pursuerLight!==undefined)gl.uniform1f(this.uniform.uShot,motion.pursuerLight);
   this.drawPursuer(motion.pursuer,false,motion.reduced);
   if(motion.grasp)this.drawCaptureGrasp(camera,basis,motion.pursuer,motion.grasp);
   if(motion.pursuerLight!==undefined)gl.uniform1f(this.uniform.uShot,motion.shotLight??0);
  }
  if(!motion.thirdPerson)this.drawMirror(camera,motion);else this.drawActor(motion.thirdPerson,motion);
  this.drawNoiseLiquids(camera);
  const processingWorld=this.postprocessing.active;
  if(this.postprocessing.active){this.postprocessing.renderContactShadows(this,camera,basis,projection,motion.grasp?.032:.07);this.restorePostprocessingState();}
  if(this.postprocessing.active){this.postprocessing.renderVolumetrics(this,camera,basis,projection,motion.grasp?.032:.07,beamPower,this.postprocessing.visualTime??time);this.restorePostprocessingState();}
  if(this.postprocessing.active){this.postprocessing.renderEmission(this,camera,basis,projection,motion.grasp?.032:.07);this.postprocessing.processWorld({camera,time,motion});this.postprocessing.bindWorld();this.restorePostprocessingState();}
  if(processingWorld&&!this.postprocessing.active&&!motion.postprocessingFallback){this.restorePostprocessingState();this.postprocessing.endFrame();return this.render(camera,flash,time,showHand,{...motion,postprocessingFallback:true});}
  if(motion.scanOutline&&motion.pursuer?.active){
   this.drawScanOutline(motion.pursuer,motion.reduced);
   if(import.meta.env.DEV)this.scanFrame={sequence:(this.scanFrame?.sequence||0)+1,camera:{x:camera.x,y:camera.y,z:camera.z,yaw:camera.yaw,pitch:camera.pitch},actor:{x:motion.pursuer.x,y:motion.pursuer.y,z:motion.pursuer.z}};
  }
  // Capture the actual world image before drawing the held phone/paws.
  // This avoids photographing the device itself or compositing HUD elements.
  if((motion.onWorldFrame||this.postprocessing.captureRequest)&&this.postprocessing.active){this.postprocessing.present();this.postprocessing.bindWorld();this.restorePostprocessingState();}
  this.postprocessing.captureFrame(this.canvas);
  motion.onWorldFrame?.(this.canvas);
  this.drawInteractionOutline(motion.interactionOutline,time,motion.reduced);
  gl.uniform1f(this.uniform.uHeld,1);
  if(motion.introHands)this.drawClimbingHands(motion.introHands);
  if(showHand)this.drawFirstPerson(camera,right,up,forward,time,flash,motion);
  if(this.postprocessing.active){this.postprocessing.present();this.restorePostprocessingState();}
  this.postprocessing.endFrame();
  if(processingWorld&&!this.postprocessing.active&&!motion.postprocessingFallback)return this.render(camera,flash,time,showHand,{...motion,postprocessingFallback:true});
 }
 destroy({keepCanvas=false}={}){
  this.megaDiagPanel?.remove();
  if(this.destroyed)return;
  this.destroyed=true;
  const gl=this.gl;
  this.postprocessing.dispose();
  this.loisFaceTexture.destroy();this.pursuerTexture.destroy();this.emyCoatTexture.destroy();this.disposeArtwork();this.shadows.destroy();
  for(const buffer of [...this.mirrorBuffers,...this.shadowMeshes.map(mesh=>mesh.indices),
   this.pursuerShadowCaster?.vertices,this.vbo,this.ibo,this.dynamicVbo,this.dynamicIbo,this.noiseVbo,this.noiseIbo,this.handVbo,this.handIbo,this.pursuerVbo,this.pursuerIbo,this.tentacleVbo,this.tentacleIbo]){
   if(buffer)gl.deleteBuffer(buffer);
  }
  for(const texture of [this.texture,this.tvTexture,...this.materialTextures])gl.deleteTexture(texture);
  for(const program of Object.values(this.programs))gl.deleteProgram(program);
  if(!keepCanvas){
   // Permanent teardown: release the GPU context before the next world
   // creates its own renderer. Never lose the context during a live rebuild.
   this.canvas.width=1;this.canvas.height=1;
   try{gl.getExtension('WEBGL_lose_context')?.loseContext();}catch{/* Browser may already have released it. */}
  }
 }
}
