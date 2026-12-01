// Art 20.45 is emitted only by Mega Emi. All light terms use room coordinates.
export const megaEmiMaterial=`
 if(neuralEmy()&&vArt>20.4){
  vec4 coat=texture2D(uEmyCoat,vUV);
  float eye=1.0-smoothstep(.80,.98,coat.a);
  vec3 viewDir=normalize(uEye-vWorld);
  if(uMirrorPass>.5)viewDir.x=-viewDir.x;
  float incident=clamp(beam+warmth+uShot,0.0,1.0);
  float grazing=1.0-clamp(dot(surfaceNormal,viewDir),0.0,1.0);
  float nap=.45+.55*abs(dot(normalize(vTangent+vec3(.0001)),viewDir));
  float sheen=.045*grazing*grazing*nap*incident*(1.0-eye);
  // vColor.g is signed distance from the moving upper lid in eye space.
  float lid=smoothstep(-.08,.09,vColor.g);
  float seam=1.0-smoothstep(.02,.18,abs(vColor.g));
  float pigment=dot(coat.rgb,vec3(.299,.587,.114));
  vec3 lidColor=mix(vec3(.255,.247,.244),vec3(.52,.50,.48),pigment);
  vec3 albedo=mix(coat.rgb,lidColor,eye*lid);
  albedo*=1.0-.18*seam*eye;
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
  float tapetum=vColor.b*.012*beam*max(0.0,dot(surfaceNormal,-direction));
  vec3 spec=exposed*(vec3(.98,.96,.90)*glint*.28+vec3(.64,.69,.49)*tapetum);
  gl_FragColor=vec4(clamp(diffuse+spec,0.0,1.0),1.0);return;
 }`;
