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
  vec3 diffuse=coat.rgb*(lighting/(1.0+.18*lighting)+vec3(sheen));
  gl_FragColor=vec4(clamp(diffuse,0.0,1.0),1.0);return;
 }`;
