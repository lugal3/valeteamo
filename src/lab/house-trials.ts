import {progressStops} from './rescue-progress.js';
import {trialEmyStage} from './trial-checkpoint.js';

export type HouseTrial={
 milestone?:number;
 /** Isolated preview scenes may intentionally omit Emy's companion entrance. */
 emy?:'following'|'waiting'|'trunk';
 title:string;
 description:string;
 objective:string;
 checkpoint?:'mirror'|'ground';
 pose?:{x:number;floor:0|1;z:number;yaw:number;pitch:number};
 puzzleEntry?:'drawer'|'lock'|'rescue';
 events?:'arrival'|'evaded'|'wake'|'car';
 crouched?:true;
 note?:true;
 score?:true;
 circuit?:string;
 battery?:number;
 v5?:'matcha'|'altar'|'look'|'defeat';
};

const nextActions=[
 'Envía a Emy al conducto abierto.', 'Usa la llave con lazo en el dormitorio.',
 'Escucha la llegada y busca refugio.', 'Usa el código de la nota para abrir la caja.',
 'Recoge la partitura de la caja abierta.', 'Coloca la partitura y toca el piano.',
 'Recoge la llave roja que liberó el piano.', 'Baja al sótano y busca la llave maestra.',
 'Libera a Louis y acompáñalo a la cocina.', 'Prepara la trampa y conduce el auto RC.',
 'Usa la llave maestra en la salida.', 'Cruza la salida abierta con Louis para reproducir el final.'
];
type StopId=`hito-${number}`;
export const milestoneIds=progressStops.map((_,i):StopId=>`hito-${i+1}`);
const milestoneTrials=Object.fromEntries(progressStops.map(({percent,label},i)=>[milestoneIds[i],{
 title:`${percent}% · ${label}`,description:nextActions[i],objective:nextActions[i],checkpoint:'ground',milestone:i+1,emy:trialEmyStage(i+1)
}])) as Record<StopId,HouseTrial>;
const legacyTrials={

 mirror:{
  title:'Espejo',
  description:'En el baño, frente al espejo y con la linterna encendida. Mira el reflejo y abre Emotes para probar los bailes.',
  objective:'Mira el reflejo y prueba los emotes',
  checkpoint:'mirror'
 },
 drawer:{
  title:'Cajón y pistas',
  description:'Abre el cajón del escritorio, recoge el destornillador, desatornilla la rejilla alta y vuelve a interactuar para enviar a Emy. Espera a que vuelva con la llave con lazo.',
  objective:'Busca el destornillador y envía a Emy',checkpoint:'ground',
  pose:{x:1.8,floor:0,z:2.95,yaw:2.36,pitch:.02}
 },
 safe:{
  title:'Nota y caja fuerte',
  description:'En el dormitorio, frente a la hoja invertida y con la caja cerrada. Recoge la nota, llévala al espejo y vuelve a introducir la combinación.',
  objective:'Recoge la nota y llévala al espejo',
  pose:{x:2.78,floor:1,z:1.76,yaw:1.85,pitch:-.58},puzzleEntry:'rescue'
 },
 'mirror-note':{
  title:'Leer la nota en el espejo',
  description:'En el baño iluminado y con la nota equipada. Mira el espejo hasta revelar las cifras y revisa la hoja resuelta en la mochila.',
  objective:'Mira la nota en el espejo',
  checkpoint:'mirror',note:true,circuit:'bano'
 },
 bedroom:{
  title:'Dormitorio y rescate',
  description:'Frente al dormitorio cerrado, con la llave con lazo. Usa la llave y prueba cómo empieza el encuentro al abrir la puerta.',
  objective:'Usa la llave con lazo en el dormitorio',
  pose:{x:5.74,floor:1,z:2.4,yaw:-Math.PI/2,pitch:-.18},puzzleEntry:'lock',events:'arrival'
 },
 arrival:{
  title:'Llegada del secuestrador',
  description:'En el dormitorio, cerca del armario. Tras la llegada tendrás diez segundos para esconderte. Si te descubre, puedes repetir el encuentro.',
  objective:'Escucha la llegada y prepara el escondite',
  pose:{x:2.39,floor:1,z:3.85,yaw:-Math.PI/2,pitch:-.46},puzzleEntry:'rescue',events:'arrival'
 },
 car:{
  title:'Auto del secuestrador',
  description:'Mira desde el jardín cómo el auto gira, entra y se estaciona frente a la casa. Al terminar puedes caminar a su alrededor.',
  objective:'Acércate al auto estacionado',
  pose:{x:8.1,floor:0,z:14.05,yaw:Math.atan2(2.05,2.60),pitch:-.23},events:'car',emy:'waiting'
 },
 wardrobe:{
  title:'Levantarse y entrar al armario',
  description:'Kitty empieza agachada en el dormitorio. Pulsa E o Usar para verla levantarse, caminar al armario y cerrar las puertas desde dentro.',
  objective:'Usa el armario para esconderte',
  pose:{x:3.15,floor:1,z:3.85,yaw:-Math.PI/2,pitch:0},crouched:true,circuit:'dormitorio'
 },
 wake:{
  title:'Despertar del secuestrador',
  description:'El secuestrador duerme en el dormitorio. Sal por la puerta abierta. El mensaje de Luis lo despierta y verás cómo se incorpora antes de bajar.',
  objective:'Sal del dormitorio para activar el mensaje de Luis',
  pose:{x:3.86,floor:1,z:2.4,yaw:Math.PI/2,pitch:0},puzzleEntry:'rescue',events:'wake',circuit:'dormitorio'
 },
 battery:{
  title:'Cambio automático de pila',
  description:'La linterna empieza encendida con menos del 1 % y una pila de repuesto. Espera unos segundos y observa el cambio y la carga en la mochila.',
  objective:'Espera el cambio automático de pila',
  pose:{x:6.15,floor:0,z:8.1,yaw:Math.PI,pitch:0},battery:.84
 },
 power:{
  title:'Interruptor general',
  description:'Frente al tablero, con la corriente activa. Córtala, prueba un interruptor de habitación y vuelve al tablero para restablecerla.',
  objective:'Usa el tablero para cortar la corriente',
  pose:{x:9.4,floor:0,z:9.18,yaw:Math.PI,pitch:-.13}
 },
 piano:{
  title:'Piano del descansillo',
  description:'Kitty ya recogió las dos hojas. Toca las notas destacadas antes de que se agote la línea y recoge la llave roja tras el recital.',
  objective:'Siéntate al piano y toca la partitura',
  pose:{x:6.9,floor:1,z:10.4,yaw:-Math.PI/2,pitch:-.33},circuit:'distribuidor',score:true
 },
 basement:{
  title:'Trampilla y rescate',
  description:'En la cocina con la llave roja y la persecución superada. Mueve el tapete, abre la trampilla y baja por el túnel para liberar a Louis.',
  objective:'Mueve el tapete y abre la trampilla con la llave roja',checkpoint:'ground',
  pose:{x:9.75,floor:0,z:3.34,yaw:-Math.PI/2,pitch:-.89},puzzleEntry:'rescue',circuit:'cocina',events:'evaded'
 },
 'v5-matcha':{title:'V5 · Golpe de matcha',description:'Inicia el contraataque real, observa el impulso, caída y recuperación. Reinicia la prueba para repetirlo.',objective:'Observa el golpe y la recuperación',pose:{x:6.15,floor:0,z:8.1,yaw:Math.PI,pitch:0},circuit:'salon',v5:'matcha'},
 'v5-altar':{title:'V5 · Secreto del altar',description:'Investiga los dos recortes y reproduce el disco. Emy mantiene su comportamiento real.',objective:'Descubre el recuerdo opcional',v5:'altar'},
 'v5-look':{title:'V5 · Atmósfera y Mega Emy',description:'Compara Onírico y Terror psicológico desde Pausa. Incluye Mega Emy y el compositor real.',objective:'Compara los perfiles gráficos',circuit:'salon',v5:'look'},
 'v5-defeat':{title:'V5 · Final de derrota',description:'Reproduce la captura definitiva sin escribir en tus partidas reales.',objective:'Comprueba el final alternativo',pose:{x:6.15,floor:0,z:8.1,yaw:Math.PI,pitch:0},circuit:'salon',v5:'defeat'},
 television:{
  title:'Televisor y mando',
  description:'En la sala de estar, mirando el mando sobre la mesa. Enciende la tele y sal de la sala para comprobar que se apaga.',
  objective:'Enciende la tele con el mando',
  pose:{x:2.94,floor:0,z:8.56,yaw:-.87,pitch:-.69},circuit:'salon'
 }
} as const satisfies Record<string,HouseTrial>;

export type HouseTrialId=keyof typeof legacyTrials | StopId;
export const HOUSE_TRIALS:Record<HouseTrialId,HouseTrial>={...legacyTrials,...milestoneTrials};
