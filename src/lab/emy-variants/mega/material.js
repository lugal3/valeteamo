// Same atlas treatment for the house lighting and the phone's studio light.
export const megaEmiPigment=`
float megaEye(vec4 coat,vec3 channels){
 return (1.0-smoothstep(.80,.98,coat.a))*smoothstep(.005,.22,channels.b);
}
vec3 megaAlbedo(vec4 coat,vec3 channels,float eye){
 float Y=dot(coat.rgb,vec3(.299,.587,.114));
 float silver=channels.r*(1.0-eye)*smoothstep(.12,.48,Y)*(1.0-smoothstep(.80,.99,Y));
 vec3 fur=coat.rgb+vec3(.021,.024,.026)*silver;
 float lid=smoothstep(-.08,.09,channels.g);
 float seam=1.0-smoothstep(.02,.18,abs(channels.g));
 vec3 lidColor=mix(vec3(.255,.247,.244),vec3(.52,.50,.48),Y);
 return mix(fur,lidColor,eye*lid)*(1.0-.18*seam*eye);
}`;
// Art 20.45 is emitted only by Mega Emi. All light terms use room coordinates.
export const megaEmiMaterial=`
 if(neuralEmy()&&vArt>20.4){
  vec4 coat=texture2D(uEmyCoat,vUV);
  float eye=megaEye(coat,vColor);
  vec3 viewDir=normalize(uEye-vWorld);
  if(uMirrorPass>.5)viewDir.x=-viewDir.x;
  float incident=clamp(beam+warmth+uShot,0.0,1.0);
  float grazing=1.0-clamp(dot(surfaceNormal,viewDir),0.0,1.0);
  float nap=.45+.55*abs(dot(normalize(vTangent+vec3(.0001)),viewDir));
  float sheen=.045*grazing*grazing*nap*incident*(1.0-eye);
  // vColor.g is signed distance from the moving upper lid in eye space.
  float lid=smoothstep(-.08,.09,vColor.g);
  vec3 albedo=megaAlbedo(coat,vColor,eye);
  vec3 diffuse=albedo*(lighting/(1.0+.18*lighting)+vec3(sheen));
  float exposed=eye*(1.0-lid);
  float glint=0.0;
  if(exposed>.002){
   glint=beam*pow(max(0.0,dot(surfaceNormal,normalize(viewDir-direction+vec3(.0001)))),74.0);
   if(strongestLamp>.001){
    vec3 toLamp=normalize(eyeLamp-world+vec3(.0001));
    glint+=strongestLamp*pow(max(0.0,dot(surfaceNormal,normalize(toLamp+viewDir+vec3(.0001)))),68.0);
   }
  }
  float tapetum=smoothstep(1.0,1.55,vColor.b)*.012*beam*max(0.0,dot(surfaceNormal,-direction));
  vec3 spec=exposed*(vec3(.98,.96,.90)*glint*.28+vec3(.64,.69,.49)*tapetum);
  gl_FragColor=vec4(clamp(diffuse+spec,0.0,1.0),1.0);return;
 }`;
