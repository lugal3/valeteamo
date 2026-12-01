// Same atlas treatment for the house lighting and the phone's studio light.
export const megaEmiPigment=`
float megaEye(vec4 coat,vec3 channels){
 return (1.0-smoothstep(.80,.98,coat.a))*smoothstep(.005,.22,channels.b);
}
vec3 megaAlbedo(vec4 coat,vec3 channels,float eye){
 float Y=dot(coat.rgb,vec3(.299,.587,.114));
 float lid=smoothstep(-.08,.09,channels.g);
 float seam=1.0-smoothstep(.02,.18,abs(channels.g));
 vec3 lidColor=mix(vec3(.514,.459,.431),vec3(.710,.647,.608),Y);
 return mix(coat.rgb,lidColor,eye*lid)*(1.0-.10*seam*eye);
}
// Approved unlit atlas appearance, with only the actual moving lid overlaid.
// No fur recolouring or room light multiplier; open eye pigments remain intact.
vec3 megaApprovedRGB(vec4 coat,vec3 channels){
 float eye=megaEye(coat,channels);
 float lid=eye*smoothstep(-.08,.09,channels.g);
 float Y=dot(coat.rgb,vec3(.299,.587,.114));
 vec3 lidColor=mix(vec3(.514,.459,.431),vec3(.710,.647,.608),Y);
 return mix(coat.rgb,lidColor,lid);
}`;
// Art 20.45 is emitted only by Mega Emi. All light terms use room coordinates.
export const megaEmiMaterial=`
 if(neuralEmy()&&vArt>20.4){
  vec4 coat=texture2D(uEmyCoat,vUV);
  if(uMegaDiag>1.5&&uMegaDiag<2.5){gl_FragColor=vec4(coat.rgb,1.0);return;}
  if(uMegaDiag>5.5&&uMegaDiag<6.5){gl_FragColor=vec4(normalize(vNormal)*.5+.5,1.0);return;}
  if(uMegaDiag>7.5){gl_FragColor=vec4(megaApprovedRGB(coat,vColor),1.0);return;}
  if(uMegaDiag>6.5){gl_FragColor=vec4(vUV,0.0,1.0);return;}
  bool diagnosticMate=uMegaDiag>2.5&&uMegaDiag<4.5;
  float eye=diagnosticMate?0.0:megaEye(coat,vColor);
  vec3 viewDir=normalize(uEye-vWorld);
  if(uMirrorPass>.5)viewDir.x=-viewDir.x;
  float incident=clamp(beam+warmth+uShot,0.0,1.0);
  float grazing=1.0-clamp(dot(surfaceNormal,viewDir),0.0,1.0);
  float nap=.45+.55*abs(dot(normalize(vTangent+vec3(.0001)),viewDir));
  float sheen=.022*grazing*grazing*nap*incident*(1.0-eye)*uMegaTune.w;
  // vColor.g is signed distance from the moving upper lid in eye space.
  float lid=smoothstep(-.08,.09,vColor.g);
  vec3 albedo=diagnosticMate?vec3(.72):megaAlbedo(coat,vColor,eye);
  if(diagnosticMate)sheen=0.0;
  // Compress only bright diffuse exposure, preserving pigment ratios and darkness.
  vec3 gain=(lighting/(1.0+.18*lighting)+vec3(sheen))*uMegaTune.x;
  float peak=max(max(gain.r,gain.g),gain.b);
  if(peak>.85)gain*=(.85+.17*(1.0-exp(-(peak-.85)/.17)))/peak;
  vec3 diffuse=albedo*gain;
  float exposed=eye*(1.0-lid);
  float glint=0.0;
  if(exposed>.002){
   glint=beam*pow(max(0.0,dot(surfaceNormal,normalize(viewDir-direction+vec3(.0001)))),74.0);
   if(strongestLamp>.001){
    vec3 toLamp=normalize(eyeLamp-world+vec3(.0001));
    glint+=strongestLamp*pow(max(0.0,dot(surfaceNormal,normalize(toLamp+viewDir+vec3(.0001)))),68.0);
   }
  }
  float tapetum=smoothstep(1.0,1.55,vColor.b)*.008*beam*max(0.0,dot(surfaceNormal,-direction));
  vec3 spec=exposed*(vec3(.98,.96,.90)*glint*.22+vec3(.64,.69,.49)*tapetum);
  gl_FragColor=vec4(clamp(diffuse+spec,0.0,1.0),1.0);return;
 }`;
