import {FullscreenPass} from './passes.js';
import {RenderTarget} from './targets.js';
const HEADER=`precision highp float;varying vec2 vUV;uniform sampler2D uSource,uDepth;uniform vec2 uSize,uProjection;uniform float uNear,uFar;
float depth(vec2 uv){float d=texture2D(uDepth,clamp(uv,0.,1.)).r;return uNear*uFar/(uFar-d*(uFar-uNear));}
vec3 position(vec2 uv){float z=depth(uv);return vec3((uv*2.-1.)*z/uProjection,z);}
`;
const AO=HEADER+`uniform float uIntensity,uRadius,uDistance,uSamples;
void main(){float z=depth(vUV);vec3 P=position(vUV);vec2 t=1./uSize;
vec3 dx=position(vUV+vec2(t.x,0.))-P,dy=position(vUV+vec2(0.,t.y))-P;vec3 N=normalize(cross(dx,dy));if(N.z>0.)N=-N;
float occlusion=0.;float count=0.;for(int i=0;i<16;i++){if(float(i)>=uSamples)break;float a=float(i)*2.399963;float r=uRadius*(.25+.75*sqrt((float(i)+.5)/uSamples));vec2 uv=vUV+vec2(cos(a),sin(a))*r*uProjection/max(.1,z)*.5;vec3 delta=position(uv)-P;float distance=length(delta);float weight=1.-smoothstep(uRadius*.2,uRadius,distance);occlusion+=max(0.,dot(N,delta/max(.001,distance))-.07)*weight;count+=1.;}
float ao=1.-occlusion/max(1.,count)*uIntensity*2.*(1.-smoothstep(uDistance*.7,uDistance,z));if(z>uFar*.99)ao=1.;gl_FragColor=vec4(vec3(clamp(ao,.15,1.)),1.);}`;
export const AO_COMBINE=HEADER+`uniform sampler2D uAO;uniform vec2 uAOSize;
void main(){float z=depth(vUV),sum=0.,weight=0.;for(int i=0;i<5;i++){vec2 o=vec2(0.);if(i==1)o.x=1.;if(i==2)o.x=-1.;if(i==3)o.y=1.;if(i==4)o.y=-1.;vec2 uv=vUV+o/uAOSize;float w=exp(-abs(depth(uv)-z)*20./max(1.,z));sum+=texture2D(uAO,uv).r*w;weight+=w;}gl_FragColor=vec4(texture2D(uSource,vUV).rgb*sum/max(.001,weight),1.);}`;
export const DOF=HEADER+`uniform float uFocus,uIntensity,uAperture,uSamples,uProtect;
void main(){float z=depth(vUV);float coc=min(8.,abs(z-uFocus)/max(.1,z)*uAperture*uIntensity);if(z<1.2||uProtect>.5)coc*=.15;vec3 sum=texture2D(uSource,vUV).rgb;float weight=1.;for(int i=0;i<16;i++){if(float(i)>=uSamples)break;float a=float(i)*2.399963;vec2 uv=clamp(vUV+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/uSamples)*coc/uSize,0.,1.);float sampleZ=depth(uv);float w=sampleZ<z-.2?.05:1.;sum+=texture2D(uSource,uv).rgb*w;weight+=w;}gl_FragColor=vec4(sum/weight,1.);}`;
export class DepthEffects{
 constructor(gl,caps){this.gl=gl;this.caps=caps;this.pass=new FullscreenPass(gl,AO,caps.maxAttributes);}
 render(world,params,projection,near,scale=.5){const gl=this.gl,w=Math.max(1,Math.round(world.width*scale*params.resolution)),h=Math.max(1,Math.round(world.height*scale*params.resolution));if(this.target?.width!==w||this.target?.height!==h){this.target?.dispose();this.target=new RenderTarget(gl,w,h);}
 this.pass.draw(world.texture,this.target,w,h,(gl,p)=>{depthUniforms(gl,p,world,projection,near);gl.uniform1f(p.uniform('uIntensity'),params.intensity);gl.uniform1f(p.uniform('uRadius'),params.radius);gl.uniform1f(p.uniform('uDistance'),params.distance);gl.uniform1f(p.uniform('uSamples'),params.samples);});return this.target;
 }
 dispose(){this.target?.dispose();this.pass.dispose();}
}
export function depthUniforms(gl,p,world,projection,near){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,world.depthTexture);gl.uniform1i(p.uniform('uDepth'),1);gl.uniform2f(p.uniform('uSize'),world.width,world.height);gl.uniform2f(p.uniform('uProjection'),projection*world.height/world.width,projection);gl.uniform1f(p.uniform('uNear'),near);gl.uniform1f(p.uniform('uFar'),45);}
// Möller–Trumbore against the actual rendered triangles, including non-interactive walls.
export function focusRay(renderer,camera,forward){let nearest=45;
 for(const [vertices,indices] of [[renderer.worldVertices,renderer.worldIndices],[renderer.dynamicVertices,renderer.dynamicMesh?.indices]]){if(!vertices||!indices)continue;
  for(let i=0;i<indices.length;i+=3){const a=indices[i]*16,b=indices[i+1]*16,c=indices[i+2]*16;const ex=vertices[b]-vertices[a],ey=vertices[b+1]-vertices[a+1],ez=vertices[b+2]-vertices[a+2],fx=vertices[c]-vertices[a],fy=vertices[c+1]-vertices[a+1],fz=vertices[c+2]-vertices[a+2];const px=forward[1]*fz-forward[2]*fy,py=forward[2]*fx-forward[0]*fz,pz=forward[0]*fy-forward[1]*fx;const det=ex*px+ey*py+ez*pz;if(Math.abs(det)<.000001)continue;const tx=camera.x-vertices[a],ty=camera.y-vertices[a+1],tz=camera.z-vertices[a+2],u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;const qx=ty*ez-tz*ey,qy=tz*ex-tx*ez,qz=tx*ey-ty*ex;const v=(forward[0]*qx+forward[1]*qy+forward[2]*qz)/det;if(v<0||u+v>1)continue;const distance=(fx*qx+fy*qy+fz*qz)/det;if(distance>.07&&distance<nearest)nearest=distance;}
 }return nearest;}
