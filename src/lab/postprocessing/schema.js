export const EFFECTS={
 grading:{label:'Color',cost:'Bajo',params:{exposure:[0,-2,2,.05],brightness:[0,-.25,.25,.01],contrast:[1,.5,1.5,.01],saturation:[1,0,2,.01],temperature:[0,-1,1,.01],tint:[0,-1,1,.01],coolShadows:[0,0,1,.01],warmLights:[0,0,1,.01],gamma:[1,.6,1.6,.01]}}
};
export function defaults(){return {version:1,enabled:false,presetId:'A00',quality:'medium',effects:Object.fromEntries(Object.entries(EFFECTS).map(([id,e])=>[id,{enabled:false,params:Object.fromEntries(Object.entries(e.params).map(([k,p])=>[k,p[0]]))}])),dynamic:{enabled:false},accessibility:{reducedMotion:false,reducedFlashes:false,reducedDistortion:false},customPresets:[]};}
export function parameter(id,key,value){const p=EFFECTS[id]?.params[key];if(!p||typeof value!=='number'||!Number.isFinite(value))throw Error('Parámetro gráfico inválido');return Math.max(p[1],Math.min(p[2],value));}
