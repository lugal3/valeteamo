export const EFFECTS={
 volumetric:{label:'Haces volumétricos geométricos',cost:'Alto',params:{intensity:[.4,0,1,.01],density:[.5,0,2,.05],reach:[6,1,12,.25],scatter:[.5,0,1,.01],quality:[.5,.17,1,.01],dust:[0,0,1,1],dustDensity:[.3,0,1,.01]}},
 ao:{label:'SSAO',cost:'Alto',requires:'depthTexture',params:{intensity:[.7,0,2,.05],radius:[.4,.05,2,.05],distance:[15,2,45,1],samples:[8,4,16,1],resolution:[1,.25,1,.25]}},
 dof:{label:'Profundidad de campo',cost:'Alto',requires:'depthTexture',params:{focus:[4,.3,45,.1],intensity:[.4,0,1,.01],aperture:[6,0,12,.1],auto:[1,0,1,1]}},
 bloom:{label:'Bloom emisivo',cost:'Medio',params:{intensity:[.3,0,1,.01],threshold:[.55,0,1,.01],radius:[1,.25,4,.05],softness:[.15,.01,.5,.01]}},
 vignette:{label:'Viñeta',cost:'Bajo',params:{intensity:[.2,0,.8,.01],radius:[.65,.1,1.5,.01],softness:[.4,.01,1,.01],red:[0,0,1,.01],green:[0,0,1,.01],blue:[0,0,1,.01],danger:[0,0,1,.01]}},
 grain:{label:'Grano',cost:'Bajo',params:{intensity:[.035,0,.15,.005],size:[1,1,6,.1],speed:[12,0,30,1],chromatic:[0,0,1,1]}},
 aberration:{label:'Aberración',cost:'Bajo',params:{intensity:[.3,0,1,.01],separation:[2,0,4,.1],edges:[2,1,6,.1],danger:[0,0,1,.01]}},
 sharpen:{label:'Nitidez',cost:'Medio',params:{intensity:[.2,0,1,.01],radius:[1,.5,3,.1]}},
 fxaa:{label:'FXAA',cost:'Medio',params:{sensitivity:[.12,.02,.3,.01]}},
 motion:{label:'Desenfoque de cámara',cost:'Medio',params:{intensity:[.2,0,1,.01],samples:[5,2,12,1],maxDisplacement:[8,0,16,.5]}},
 dither:{label:'Dithering',cost:'Bajo',params:{intensity:[.02,0,.1,.001],size:[1,1,6,1]}},
 pixel:{label:'Pixelación',cost:'Bajo',params:{resolution:[320,80,1920,8],intensity:[1,0,1,.01],size:[1,1,8,1]}},
 analog:{label:'Distorsión analógica',cost:'Bajo',params:{intensity:[.2,0,1,.01],frequency:[30,1,100,1],wave:[.2,0,1,.01],speed:[1,0,5,.1]}},
 tone:{label:'Negros y altas luces',cost:'Bajo',params:{black:[0,-.15,.15,.005],highlights:[.1,0,1,.01],intensity:[1,0,1,.01]}},
 grading:{label:'Color',cost:'Bajo',params:{exposure:[0,-2,2,.05],brightness:[0,-.25,.25,.01],contrast:[1,.5,1.5,.01],saturation:[1,0,2,.01],temperature:[0,-1,1,.01],tint:[0,-1,1,.01],coolShadows:[0,0,1,.01],warmLights:[0,0,1,.01],gamma:[1,.6,1.6,.01]}}
};
export function defaults(){return {version:1,enabled:false,presetId:'A00',quality:'medium',effects:Object.fromEntries(Object.entries(EFFECTS).map(([id,e])=>[id,{enabled:false,params:Object.fromEntries(Object.entries(e.params).map(([k,p])=>[k,p[0]]))}])),dynamic:{enabled:false},accessibility:{reducedMotion:false,reducedFlashes:false,reducedDistortion:false},customPresets:[]};}
export function parameter(id,key,value){const p=EFFECTS[id]?.params[key];if(!p||typeof value!=='number'||!Number.isFinite(value))throw Error('Parámetro gráfico inválido');return Math.max(p[1],Math.min(p[2],value));}
