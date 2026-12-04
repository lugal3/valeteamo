import {requestTestAccess} from '../test-access.js';
import {canUseFreePaw} from './prop-grip.js';
import {seatApproach,beginSeat,leaveSeat,advanceSeat,seatCamera} from './seating.js';
import {captureEnvironment,restoreEnvironment,rememberEnvironmentalProps} from './environment-checkpoint.js';
import {EmyPreview} from './emy-gallery-preview.js';
import {ORIGINAL_EMY,loadEmyVariant,replaceEmyVisuals} from './emy-model-selector.js';
import {createCampaignLook} from './postprocessing/campaign-look.js';
import {threatAudioState,nearbyScoreThreat} from './threat-audio.js';
import {canSaveOnPause} from './pause-save.js';
import {safeSavedPose} from './safe-save-pose.js';
import {bumpBookShelves,advanceBookShelves} from './shelf-books.js';
import {chooseTrialContact} from './v5-trial-fixtures.js';
import {createInputSession,EMPTY_PAD} from '../adaptive-input.js';
 import {createHouseMenu,createMenuRepeat} from './gamepad-menu.js';
import {trialCheckpoint,trialStartPose,trialEmyStage} from './trial-checkpoint.js';
import {removeVentCover,advanceVentCover,poseVentCover} from './study-vent.js';
import {HouseEvents} from './story-events.js';
import {createFieldManual,manualListHTML} from './field-manual.js';
import {safeBedroomHide,poseArrivingPursuer,finishArrivingPursuer} from './field-arrival.js';
import './field-manual.css';
import {startLoisReaction} from './lois-ps2-reactions.js';
import {createLoisDialogue,loisDialogueContext,canTalkToLois} from './lois-dialogue.js';
import {createHouseThoughts,hasObjectThought,objectThought} from './house-thoughts.js';
import {createIntruderSpeech} from './intruder-speech.js';
import './lois-dialogue.css';
const loisPortrait=new URL('./assets/lois-option-a-reference.jpg',import.meta.url).href;
import {HouseMessages} from './hud-messages.js';
import {interactionIcon,feedbackIcon,createHaptics} from './hud-feedback.js';
import {PLUSH_NAMES,holidayPowered,beginGift,advanceGift,collectPlush,collectedPlushes} from './holiday-collectibles.js';
import {hopPose} from './animations/hop.js';
import {captureHouseCheckpoint,restoreHouseCheckpoint} from './house-checkpoint.js';
import {PhoneUI} from './phone-ui.js';
import {FloorSounds,floorSurface} from './floor-sounds.js';
import {EMOTES} from './animations/emotes.js';
import {Pursuer,createRCRecoveryProbe} from './pursuer.js';
import {createFrameSampler} from './frame-sampler.js';
 import {createHouseBudget,houseFrameLimit} from './frame-budget.js';
import {difficultyProfile,validDifficulty} from './difficulty.js';
import {STARTING_LIVES,LIFE_NOTICE_SECONDS,captureLoss,lifeSlots} from './capture-lives.js';
import {captureFrame,capturePath,captureTiming,captureBasis} from './capture-shot.js';
import {movementKey,releasedPointer,hasControlTouch,advanceHudDrag,createHudClickGuard} from './movement-input.js';
import {CharacterAnimator} from './animator.js';
import {BATH_MIRROR} from './mirror.js';
import {MirrorSafePuzzle,SAFE_CODE,MIRROR_HINT} from './mirror-safe.js';
import {HIDE_SECONDS,hideExitDelta,hiddenPose,hidingExit,hidingFrame,hidePeekSupported,hideLookBounds,advanceHidePeek,hiddenCamera} from './hiding.js';
import {STAND_SECONDS,wardrobeWalk} from './animations/wardrobe-entry.js';
import {CAR_ARRIVAL_SECONDS,arrivalCarCamera,poseArrivalCar} from './arrival-car.js';
import {BED_EXIT} from './pursuer-model.js';
import {createHouse,HEIGHT,HOUSE,blocked,groundHeight,lineBlocked,setDoor,setDrawer,poseFurniture,roomAt} from './world.js';
import {HouseRenderer,pickupGeometry} from './renderer.js';
import {inspectionMesh,inspectionHTML,mountInspection} from './object-inspection.js';
import {HouseSound,MIX_CHANNELS,mixLimit} from './sound.js';
import {multiplierLabel} from './audio-mastering.js';
import {applyLookDelta,deviceLookMultiplier,followLook,readCameraSettings,writeCameraSettings,DEFAULT_CAMERA_SETTINGS,SENSITIVITY_MIN,SENSITIVITY_MAX,SENSITIVITY_STEP,BRIGHTNESS_MIN,BRIGHTNESS_MAX,BRIGHTNESS_DEFAULT,BRIGHTNESS_STEP,normalizeBrightness} from './camera-controls.js';
import {WINDOW_SHOT_SECONDS,WINDOW_LANDING,windowIntroCamera,windowIntroState,windowIntroLighting,shouldPlayWindowIntro,WINDOW_ESTABLISH_SECONDS,windowEstablishCamera,windowSequenceCamera} from './window-intro.js';
import {navigate,getStairDirection} from './navigation.js';
import {KITTY_SPEED,advanceMoveIntent,advanceMoveSpeed,advanceCameraFloor,advanceEye,isOnStairs} from './locomotion-feel.js';
import {interactionTarget} from './interactions.js';
import {circuitPowered,housePowered,toggleCircuit,toggleHousePower,updatePowerLever} from './house-lights.js';
import {inHatch,poseHatch,poseHatchRug} from './basement.js';
import {posePianoCompartment,posePianoReward,setPianoScore,poseTrunk} from './house-additions.js';
import {PIANO_KEYS,pianoKeyboard} from './piano-recital.js';
import {PianoSession} from './piano-session.js';
import {HouseTelevision} from './television.js';
import {updateWallClock} from './wall-clock.js';
import {animateFurniture,updateFurniture,sweepClear} from './furniture-motion.js';
import {BATTERY_SWAP_SECONDS} from './viewmodel.js';
import {rescueProgress} from './rescue-progress.js';
import {poseEscapeAmbush,poseEmyLastChance,createRescueObjectives,updateEmySenses} from './emy-rescue.js';
import {EMY_RESCUE_BEATS,planEmyRescueShot,sampleEmergencyRescue,sampleRescuedKitty} from './emy-emergency-shot.js';
import {createPose} from './character-rig.js';
import {collectCinematicCues} from './cinematic-cues.js';
import {FINALE_BEATS,finaleStage,finaleThreat,finaleWeather,finaleEmyGoal,finaleLouisGoal,reunionView,finaleLighting,facadeLookbackView,FACADE_LOOKBACK_SECONDS} from './escape-finale.js';
import {createAltarVisit,advanceAltarVisit,activateAltarRecord} from './louis-altar.js';
import {altarSecret,inspectAltarSecret,playAltarSecret,ALTAR_REWARD} from './altar-secret.js';
import {rcControlHint,throwableHint,threatAccessibility,hopOffset,HOP_DURATION,HOP_COOLDOWN,advanceHop} from './hud-context.js';
import {updateUpstairsEmy,petEmy,poseEmy} from './emy-cat.js';
import {createEmyAbilities,advanceEmyAbilities,activateEmyScan,createEmyNameCue,advanceEmyNameCue,roomChoices,roomDestinations,isEmyRoomLocked,emyFloorList} from './emy-abilities.js';
import {defaultMiniatureView,changeMiniatureView,miniatureSVG,miniatureMarkers} from './emy-miniature.js';
import {installNoiseProps,rememberPropOrigins,grabNoiseProp,holdNoiseProp,releaseNoiseProp,kickNoiseProp,canKickNoiseProp,stepNoiseProps,fridgePlacement,storeNoiseProp,surfacePlacement,placeOnSurface,floorGlassPlacement,placeGlassOnFloor,animatePropPlacement} from './noise-props.js';
import {MATCHA_HIT,MATCHA_LAND,MATCHA_WAKE,MATCHA_PUNCH_SECONDS,matchaPunchRemaining} from './matcha-knockout.js';
import {NEWSPAPER_ID,NEWSPAPER_TITLE,newspaperHTML} from './upstairs-reading.js';
import {createMatchaPower,activateMatchaPower,tryMatchaCounter,advanceMatchaPower,snapshotMatchaPower,matchaClock,matchaGameplayActive,MATCHA_SECONDS,checkpointConsumedMatcha,checkpointLandedMatcha} from './matcha-power.js';
import {matchaAction,hasRecipe,addScoop,addMilk,scoopsOf,matchaWaterLimit,canFillVessel,clearMatcha,MATCHA_NOTE_ID,matchaGuidance} from './matcha-recipe.js';
import {installPreparationVisuals,hidePreparationVisuals,beginPreparation,advancePreparation,preparationPose,samplePreparationVisuals,cancelPreparation} from './matcha-preparation.js';
import {resolveHeldAction,isDrinkVessel,advanceDrinkGesture,resetDrinkGesture,drinkingPose} from './held-interactions.js';
import {installKitchenWater,advanceKitchenWater,faucetPlacement,placeGlassAtTap,faucetSoundProfile,heldFaucetTarget,heldFaucetPose} from './kitchen-water.js';
import {installPropContactShadows,advancePropContactShadows} from './prop-contact-shadows.js';
import {installCurtains,toggleCurtain,advanceCurtains,curtainPeek} from './house-curtains.js';
import {installMovableFrames,framePlacement,beginFrameMount,advanceMovableFrames} from './movable-frames.js';
import {installPortableHoliday,holidayPlacement,beginHolidayMount,advancePortableHoliday,canOpenPortableGift} from './portable-holiday.js';
import {previewEmyDistract,sendEmyDistract,commandEmyStay,rejoinEmyInPerson,requestRibbonKey,EMY_ENTRANCE_SECONDS,createEmyCompanion,beginEmyEntrance,emyEntranceCamera,sendEmyToTrunk,emyOccupiesHatch,updateEmyCompanion,snapshotEmyCompanion,restoreEmyCompanion,initializeTrialEmy,noticeEnvironmentalEvent} from './emy-companion.js';
import {createRC,syncRCObject,deployRC,driveRC,beepRC,updateRC,stopRC,crashRC,recoverRC,rcCamera,advanceRCCamera,rcSignalStrength,rcCameraVibration,rcDeploymentView,canTrapPursuer,canAutoTrapPursuer} from './rc-car.js';
import {createLouisEscape,updateLouisEscape,freeLouis,louisCamera,louisRescueHands,LOUIS_UNTIE_SECONDS} from './louis-escape.js';
import {createLoisShotDirector,advanceLoisShot,finishLoisShot} from './lois-ps2-cinematics.js';
import {createHousePuzzle,puzzleEvent,canOpenBedroom,canRescue,PUZZLE_HINTS,housePuzzleHint} from '../demo/house-puzzles.js';
import './lab.css'; // Required for #lab3d stacking, fixed fullscreen layout, canvas sizing and HUD.
import './house.css';
import './emy-skills.css';
import './capture-shot.css';
const FLASH_DRAIN=.24,FLASH_LOW=15,SPARE_CHARGE=55;
const SPRINT_SECONDS=4;
const CHECKPOINT_INTERACTIONS=new Set(['battery','drawer','door','flashlight','hatch','key','note','rc-car','rug','power-switch']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canStand=(state,world)=>!blocked(world.boxes,state.x,state.y,state.z,.2,1.69);
function cameraOf(s){
 if(s.poseCamera)return s.poseCamera;
 if(s.seated)return seatCamera(s);
 if(s.hidden){const o=s.hidden;return hiddenCamera(o,s.yaw,s.pitch,s.hidePeek||0,s.hideBreath||0,s.reduceBob);}
 const eye=s.lying?1.02:s.eye;
 return {x:s.x,y:(s.cameraGround??s.y)+eye+(!s.crouched&&!s.lying&&!s.reduceBob?Math.sin(s.bob)*.024*(s.walkWeight||0):0),z:s.z,yaw:s.yaw,pitch:s.pitch};
}
function closestObject(world,state,previous=null){
 if(state.hidden||state.lying||state.poseCamera||state.seated)return null;
 return interactionTarget(world,cameraOf(state),previous);
}
const ctxRoom=state=>getStairDirection(state)==='Escaleras'?'Escaleras':roomAt(state.x,state.z,state.y);
export async function prepareCampaignEmy(){try{return await loadEmyVariant('mega');}catch(error){console.warn('Mega Emi no disponible al iniciar',error);return ORIGINAL_EMY;}}
export function launchHouse(onExit,checkpoint='ground',config={}){
 const demo=config.demo===true;
 const campaignPause=config.campaignHandoff===true&&!config.trial;
 const exitLabel=config.trial?'Volver a pruebas':campaignPause?'Guardar y regresar a la galaxia':'Salir de la casa';
 const scenario=config.trial?config.scenario:null;
 const checkpointStore=demo&&!config.trial&&checkpoint==='ground'?config.checkpointStore:null;
 const animator=new CharacterAnimator();
 const root=document.createElement('div');root.id='lab3d';root.innerHTML=`
 <canvas id="lab-canvas" tabindex="-1" aria-label="Escenario tridimensional interactivo de la casa"></canvas>
 <div id="house-interest" class="house-interest" aria-hidden="true" hidden><i>✧</i><span>OBJETIVO</span></div>\n <div class="house-screw-glows" aria-hidden="true"><i class="house-vent-screw-glow" data-screw="0" hidden>✧</i><i class="house-vent-screw-glow" data-screw="1" hidden>✧</i><i class="house-vent-screw-glow" data-screw="2" hidden>✧</i><i class="house-vent-screw-glow" data-screw="3" hidden>✧</i></div>
 <div id="torch-outline" class="torch-silhouette" hidden><svg viewBox="0 0 40 20" aria-hidden="true"><path d="M3 6h10l7-4h6v16h-6l-7-4H3z" fill="none" stroke="#c4f3ff" stroke-width="2" transform="rotate(-20 16 10)"/></svg></div>
 <div class="lab-vignette" aria-hidden="true"></div>
 <div id="lab-capture" hidden>
  <div class="capture-dark"></div>
  <div id="capture-loss" hidden><h2>Te atraparon</h2><p></p></div>
  <div id="capture-caption" class="capture-caption" role="status"></div>
 </div>
 <div id="house-plush-toast" hidden role="status" aria-live="polite"><div class="plush-reward-art" aria-hidden="true"><i></i><b>♡</b></div><small>RECUERDO ENCONTRADO</small><strong></strong><span></span></div>
 <div id="matcha-power" class="matcha-power" hidden role="timer" aria-label="Inmunidad matcha"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h13l-1.6 10q-5 4-9.8 0Z" fill="#b9da94"/><ellipse cx="10.5" cy="7" rx="6.5" ry="2.4" fill="#77ad46"/><path d="M17 9q7-1 4 5l-5 1M9 3q-2-2 1-3" fill="none" stroke="#d9f5af" stroke-width="1.5" stroke-linecap="round"/></svg><span aria-hidden="true" class="matcha-power-track"><i></i></span><strong>07:00</strong></div>
 <div id="matcha-burst" class="matcha-burst" hidden aria-hidden="true"><i style="--i:0;--a:0deg">✦</i><i style="--i:1;--a:30deg">✦</i><i style="--i:2;--a:60deg">✦</i><i style="--i:3;--a:90deg">✦</i><i style="--i:4;--a:120deg">✦</i><i style="--i:5;--a:150deg">✦</i><i style="--i:6;--a:180deg">✦</i><i style="--i:7;--a:210deg">✦</i><i style="--i:8;--a:240deg">✦</i><i style="--i:9;--a:270deg">✦</i><i style="--i:10;--a:300deg">✦</i><i style="--i:11;--a:330deg">✦</i></div>
 <div id="house-lives" hidden role="status"><div class="life-slots" aria-hidden="true"></div><strong></strong></div>
 <div class="lab-window-intro lab-hidden" id="lab-window-intro" aria-label="Entrada cinematográfica por la ventana">
   <div class="lab-intro-top"></div>
   <div class="lab-intro-caption" id="lab-intro-caption">Una ventana entreabierta…</div>
   <button data-act="pause" aria-label="Pausar entrada">Ⅱ Pausa</button>
   <button data-act="skip-intro" aria-label="Saltar la animación de entrada">Saltar intro ↗</button>
   <div class="lab-intro-bottom"></div>
 </div>
 <div class="lab-cross" aria-hidden="true">+</div>
 <div class="house-emy-wave" id="house-emy-wave" hidden aria-hidden="true"></div>
 <div id="house-emy-name" class="house-emy-name" aria-hidden="true" hidden>Emy ♡</div>
 <div class="house-emy-menu" id="house-emy-menu" hidden role="dialog" aria-modal="true" aria-label="Acciones de Emy">
  <div class="pad-emy-portrait" aria-hidden="true"><small>Emy ♡</small></div><header><strong>Emy ♡</strong><span>Tu pequeña compañera</span><button data-act="emy:close" class="emy-close" aria-label="Cerrar acciones de Emy">✕</button></header>
  <button class="emy-card pet" data-act="emy:pet"><i aria-hidden="true">♡</i><b>Acariciar</b><span>Dale un poquito de cariño ♡</span></button>
  <button class="emy-card stay" id="house-emy-stay" data-act="emy:stay" aria-pressed="false"><i id="house-emy-stay-icon" aria-hidden="true">Ⅱ</i><b id="house-emy-stay-title">Quédate aquí</b><span id="house-emy-stay-copy">Emy esperará en este lugar</span></button>
  <button class="emy-card scan" data-act="emy:scan"><i aria-hidden="true">◎</i><b>Escaneo</b><span>Detecta amenazas cercanas</span><small id="house-emy-scan-cd" hidden></small></button>
  <button class="emy-card distract" data-act="emy:map"><i aria-hidden="true">♫</i><b>Distracción</b><span>Envía a Emy a hacer ruido</span><small id="house-emy-distract-cd" hidden></small></button>
 </div>
 <div class="house-emy-map" id="house-emy-map" hidden role="dialog" aria-modal="true" aria-label="Mapa de distracción de Emy">
  <header class="house-emy-map-header">
   <div><span class="house-emy-map-kicker">EMY · PLAN DE DISTRACCIÓN</span><strong>Elige dónde hacer ruido</strong></div>
   <div class="emy-map-nav"><button data-act="emy:map:back" aria-label="Volver a acciones de Emy">←</button><button data-act="emy:close" aria-label="Cerrar plano de la casa">✕</button></div>
  </header>
  <div class="house-emy-floor-switch" role="tablist" aria-label="Seleccionar vista de la casa">
   <button id="house-emy-tab--1" role="tab" aria-controls="house-emy-map-rooms" aria-selected="true" data-act="emy:floor:-1">Exterior</button>
   <button id="house-emy-tab-0" role="tab" aria-controls="house-emy-map-rooms" aria-selected="false" data-act="emy:floor:0">01 · PLANTA BAJA <small>6 lugares</small></button>
   <button id="house-emy-tab-1" role="tab" aria-controls="house-emy-map-rooms" aria-selected="false" data-act="emy:floor:1">02 · PLANTA ALTA <small>4 lugares</small></button>
  </div>
  <p class="house-emy-intro">Arrastra para girar e inclinar · Pellizca o usa +/− · Elige un piso y una habitación</p>
  <div class="house-emy-map-rooms" id="house-emy-map-rooms" role="tabpanel" aria-labelledby="house-emy-tab-0"></div>
  <footer class="house-emy-map-footer">
   <p id="house-emy-map-status" role="status" aria-live="polite">Selecciona una habitación para enviar a Emy.</p>
   <button id="house-emy-map-send" data-act="emy:send" disabled>Enviar a Emy <span aria-hidden="true">➜</span></button>
  </footer>
 </div>
 <div id="house-mouse-status" class="house-mouse-status" hidden>Esc o R · Liberar ratón</div>
 <div class="lab-top">
   <details class="lab-camera-settings" id="lab-camera-settings"><summary aria-label="Ajustes de la casa">⚙</summary><div class="lab-camera-panel">
     <div class="house-menu-actions">
       <button data-act="pause">Pausa</button>
       <button id="house-lock-mouse" data-act="mouse" hidden>Capturar ratón</button>
       <button data-act="${config.trial?'tests-access':'exit'}" class="lab-exit">← ${config.trial?'Pruebas':'Volver'}</button>
       ${!config.trial&&config.onTests?'<button data-act="tests-access">⚙ Menú de pruebas</button>':''}
     </div>
     <label>Velocidad de giro <input data-setting="sensitivity" aria-label="Sensibilidad de giro" type="range" min="${SENSITIVITY_MIN}" max="${SENSITIVITY_MAX}" step="${SENSITIVITY_STEP}" value="${DEFAULT_CAMERA_SETTINGS.sensitivity}"></label>
     <label>Brillo <output data-brightness-value aria-live="polite">${BRIGHTNESS_DEFAULT}%</output><input data-setting="brightness" aria-label="Brillo de la casa" type="range" min="${BRIGHTNESS_MIN}" max="${BRIGHTNESS_MAX}" step="${BRIGHTNESS_STEP}" value="${BRIGHTNESS_DEFAULT}"></label>
     <label class="lab-invert-label"><input data-setting="invertX" type="checkbox"> Invertir giro horizontal</label>
     <label>Calidad de imagen <select data-setting="quality" aria-label="Calidad gráfica"><option value="fixed">Detalles (calidad fija · hasta 60 FPS)</option><option value="medium">Detalles (auto · hasta 60 FPS)</option><option value="low">Modo fluido (hasta 60 FPS)</option></select></label>
     <label class="lab-preference"><input data-setting="showFPS" type="checkbox"> Mostrar FPS durante el juego</label>
     <label class="lab-preference"><input data-setting="bob" type="checkbox" checked> Balanceo al caminar</label>
     <label class="lab-preference"><input data-setting="motion" type="checkbox"> Reducir movimiento</label>
     <label class="lab-preference"><input data-setting="captions" type="checkbox" checked> Subtítulos de sonidos</label>
     <label class="lab-preference"><input data-setting="hints" type="checkbox"> Mostrar instrucciones de objetivo</label>
     <label class="lab-preference"><input data-setting="threatText" type="checkbox"> Mostrar avisos del perseguidor</label>
     <label class="lab-preference"><input data-setting="haptics" type="checkbox" checked> Vibración (si el dispositivo la admite)</label>
     <label class="lab-preference"><input data-setting="immersive" type="checkbox" checked> HUD discreto</label>
     <label>Dificultad <select data-setting="difficulty" aria-label="Dificultad"><option value="easy">Fácil · Emy te protege</option><option value="story">Historia · recomendada</option><option value="normal">Equilibrado</option><option value="tense">Tensión</option></select></label>
     <label class="lab-preference"><input data-setting="adaptive" type="checkbox" checked> Ayuda adaptable tras perder vidas</label>
     <details class="house-mixer"><summary>Audio · mezclador maestro</summary>
       <label class="lab-preference"><input data-setting="mute" type="checkbox"> Silenciar la casa</label>
       <label>Perfil <select data-setting="audioProfile" aria-label="Perfil de audio"><option value="balanced">Equilibrado</option><option value="cinema">Cinematográfico</option><option value="clear">Alta claridad</option></select></label>
       <div class="mixer-row"><label><span>Amplificación global <output data-level="boost"></output></span><input data-setting="boost" type="range" min="0" max="4" step=".05" aria-label="Amplificación global"></label><button data-act="audio:master" aria-label="Probar amplificación">▶</button></div>
       <small>1× = sin amplificación extra. Aumenta gradualmente; protección digital no equivale a protección auditiva.</small>
       ${MIX_CHANNELS.map(([key,label,preview])=>`<div class="mixer-row"><label><span>${label} <output data-level="${key}"></output></span><input data-setting="${key}" type="range" min="0" max="${mixLimit(key)}" step=".01" aria-label="${label}"></label><button data-act="audio:${preview||key}" aria-label="Probar ${label}">▶</button></div>`).join('')}
       <div class="mixer-row"><button data-act="audio:danger-alert">Probar alerta</button><button data-act="audio:capture-reveal">Probar susto</button></div><div class="mixer-meter" aria-label="Medición de salida digital"><meter min="-60" max="0" low="-30" high="-6" optimum="-12" value="-60"></meter><small class="mixer-meter-readout">Salida: — dBFS · pulsa probar</small></div><button data-act="audio-reset">Restablecer mezcla</button><button data-act="copy-mix">Copiar mezcla y mediciones</button>
       <textarea class="mixer-export" aria-label="Valores de la mezcla" readonly hidden></textarea>
       <small class="mixer-status" role="status"></small>
     </details>
     <button data-act="reset">${scenario?'Reiniciar prueba':'Reiniciar casa'}</button>
     <button data-act="bag">Inventario · pilas y notas</button>
      <button data-act="hud">Editar controles / hotbar</button>
     ${!config.trial?'':'<details><summary>Diagnóstico</summary><div id="lab-metrics"></div><label><input type="checkbox" data-setting="perf"> Medir rendimiento durante la prueba</label><small>Muestra hasta 600 fotogramas activos. CPU = envío de trabajo, no tiempo GPU.</small><button data-act="perf-copy">Copiar informe</button></details>'}
     <details class="lab-settings-note"><summary>Controles</summary><p>WASD para caminar, Mayús para correr y C para agacharte y Espacio para saltar. Arrastra para mirar o pulsa R para capturar el ratón. E interactúa, F usa el objeto equipado, I abre el inventario (también disponible en Ajustes) y Esc libera el ratón o pausa.</p><p>En pantalla táctil, mueve el joystick izquierdo y arrastra a la derecha para mirar. Puedes hacer ambos gestos a la vez.</p></details>
   </div></details>
 </div>
 <output id="house-fps" class="house-fps" hidden aria-live="off" aria-label="Fotogramas por segundo"></output>
 ${config.trial?'<output id="house-perf" class="house-perf" hidden aria-live="off"></output>':''}
 <div class="lab-focus" id="lab-focus" role="status" aria-live="polite"></div>
 <div id="intruder-speech" class="intruder-speech" hidden role="status" aria-live="polite"><strong>DESCONOCIDO</strong><span aria-hidden="true"></span><i class="lois-sr"></i></div>
 <div id="kitty-dialog" class="kitty-dialog" hidden role="status" aria-live="polite"><strong>Kitty</strong><span></span></div>
 <i id="matcha-glint" class="matcha-glint" hidden aria-hidden="true">✧</i>
 <div id="matcha-impact" class="matcha-impact" hidden aria-hidden="true"><i></i><strong>¡PUM!</strong><span>✦</span></div>
 <span id="matcha-ko-marker" class="matcha-ko-marker" hidden aria-hidden="true">z<span>z</span> ✦</span>
 <div class="house-messages" id="house-messages" hidden>
  <div class="lab-objective" id="lab-objective">Explora la casa</div>
  <div class="lab-toast" id="lab-toast" role="status" aria-live="polite"></div>
 </div>
 <div class="house-charge" id="house-charge" role="meter" aria-label="Batería de la linterna" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" hidden><span class="house-charge-cell" aria-hidden="true"><i id="lab-charge"></i></span><strong id="lab-charge-text" aria-hidden="true">100%</strong></div>
 <div class="house-stamina" id="house-stamina" role="meter" aria-label="Estamina" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" hidden><i aria-hidden="true"></i></div>
 <div class="lab-joystick" id="lab-joystick" aria-label="Joystick izquierdo, arrastrar para caminar"><div class="lab-stick-ring"><div id="lab-stick" class="lab-stick-thumb">♡</div></div></div>
 <div class="lab-look" id="lab-look" aria-label="Arrastrar para mirar"></div>
 <div class="lab-buttons">
  <button data-act="interact" id="lab-interact" aria-keyshortcuts="E" hidden disabled><span class="house-action-icon" aria-hidden="true">${feedbackIcon("examine")}</span><kbd aria-hidden="true">E</kbd><small>Interactuar</small></button>
  <button id="lab-charge-throw" aria-label="Mantener para cargar lanzamiento" hidden>↗<small>Cargar</small></button>
  <button data-act="noise:kick" id="lab-kick" aria-label="Patear objeto" hidden>↗<small>Patear</small></button>
  <button data-act="emotes" aria-label="Elegir emote" aria-controls="house-emotes" aria-expanded="false" hidden>☺<small>Emotes</small></button>
  
  <button data-act="flash" id="house-light">☼<small>Luz</small></button>
  <button data-act="phone" class="phone-expand" id="house-use-phone" aria-label="Usar teléfono" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/></svg><small>Usar</small></button>
  <button data-act="hop" id="lab-hop" aria-label="Saltar" aria-keyshortcuts="Space" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-5 5 5-5 5 5M5 21h14"/></svg><small>Saltar</small></button>
  <button data-act="crouch" id="lab-crouch" aria-label="Agacharse" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="m13 8-3 4 5 2-2 3h5m-8-5-4 5M7 21h10m-7-12-3 2"/></svg><small>Agachar</small></button>
 </div>
 <div id="throw-charge" hidden style="position:absolute;left:50%;top:57%;transform:translateX(-50%);pointer-events:none;text-align:center;color:white;text-shadow:0 1px 3px #000"><small>Potencia</small><div><progress id="throw-charge-meter" max="100" value="0" aria-label="Potencia de lanzamiento"></progress></div></div>
 <div class="pad-context-hints" id="pad-context-hints" hidden><div id="pad-use-hint"><kbd>△</kbd><span></span></div><div id="pad-message-hint" hidden><kbd>→</kbd><span></span></div><div id="pad-kick-hint" hidden><kbd>R3</kbd><span>Patear objeto</span></div><div id="pad-emote-hint" hidden><kbd>↑</kbd><span>Gestos frente al espejo</span></div></div>
 <div class="house-emotes" id="house-emotes" hidden role="group" aria-label="Emotes"><span>En el espejo · moverte cancela</span>${EMOTES.map(e=>`<button data-act="emote:${e.id}">${e.key} · ${e.label}</button>`).join('')}<button data-act="emote:stop">Detener</button></div>
 <div class="house-rc-hud" id="house-rc-hud" hidden role="group" aria-label="Tablet de control RC">
  <div class="house-rc-display"><strong>Kitty RC <span class="rc-live-dot" aria-hidden="true">●</span><span class="pad-rc-record" aria-hidden="true"><i></i> REC</span></strong><div class="pad-rc-signal" aria-hidden="true"><i></i><i></i><i></i><i></i></div><span class="house-rc-keys">W/S acelerar · A/D girar</span><output id="house-rc-status" aria-live="off">Señal conectada</output><small id="house-rc-hint" class="house-control-hint"></small></div>
  <div class="house-rc-actions"><button data-act="rc:noise" aria-keyshortcuts="Q" aria-label="Tocar bocina del auto RC para atraer al secuestrador">📣 Bocina <kbd>Q</kbd></button><button data-act="rc:trap" id="rc-trap-button" aria-keyshortcuts="T" hidden>Cerrar escotilla <kbd>T</kbd></button><button data-act="rc:stop" aria-keyshortcuts="X Escape">Guardar <kbd>Esc</kbd></button></div>
 </div>
 <div class="house-rc-caption" id="house-rc-caption" hidden role="status"></div>
 <button id="lois-talk" class="lois-talk" data-act="lois:talk" aria-keyshortcuts="L" hidden>Hablar con Louis · L</button>
 <section id="lois-chat" class="lois-chat" role="region" aria-label="Conversación con Louis" hidden><div class="lois-chat-portrait" aria-hidden="true"><img class="lois-chat-face" src="${loisPortrait}" alt=""><span class="lois-kitty-mark">♡</span></div><div class="lois-chat-copy"><strong id="lois-chat-speaker"></strong><p id="lois-chat-text"></p><span id="lois-chat-live" class="lois-sr" aria-live="polite"></span><div class="lois-chat-meta"><span id="lois-chat-count"></span><span id="lois-chat-hint"></span></div></div><div class="lois-chat-actions"><button id="lois-chat-next" data-act="lois:next">Continuar ▸</button><button data-act="lois:close">Cerrar</button></div></section>
 <div id="lab-turn" class="lab-turn"><div><span>↻</span><h2>Gira tu teléfono</h2><p>La casa se explora en horizontal. Tu lugar se conserva y el mundo queda en pausa.</p><button data-act="exit">${exitLabel}</button></div></div>
 <div id="lab-dialog" class="lab-dialog lab-hidden"></div>`;
 const handoff=config.campaignHandoff===true?document.createElement('div'):null;
 let handoffTimer=0,handoffFinishing=false,handoffPainted=false;
 if(handoff){handoff.className='house-campaign-handoff';handoff.setAttribute('aria-hidden','true');root.append(handoff);}
 document.body.appendChild(root);
 const events=new HouseEvents({pursuit:config.entry!=='rescue',twoActs:true,arrivalLead:CAR_ARRIVAL_SECONDS}),floorSounds=new FloorSounds();let pursuer=null,equipment='flashlight',equipmentAge=1,encounterCheckpoint=null,thirdView=null;
 const mirrorSafe=new MirrorSafePuzzle(),television=new HouseTelevision();
 let previousToolTarget=null,autoUseTarget=null,keyTurn=null;
 let inspection=null;
 let safeInput='',activeSafe=null,noteLift=0,noteHold=0,notePresentation=false,capturePhoto=false,piano=null,phoneTurn=0;
 const objectives=createRescueObjectives();
 // Real campaign and explicit LP entries share the same tutorial triggers.
 const tutorialEnabled=demo&&config.fieldTutorials===true;
 const pendingTutorials=[];
 let phoneIntroPending=false,phoneIntroAge=0,windowPeek=null;
 function queueTutorial(id){if(tutorialEnabled&&!manual.seen.includes(id)&&manual.active!==id&&!pendingTutorials.includes(id))pendingTutorials.push(id);}
 const manual=createFieldManual(root,{touch:()=>padSession.mode==='touch',gamepad:()=>padSession.mode==='gamepad',onSeen:()=>{if(phone.app==='manual')phone.last='';if(lastSafeCheckpoint){lastSafeCheckpoint={...lastSafeCheckpoint,tutorials:manual.seen};persistCheckpoint(lastSafeCheckpoint);}},onClose:()=>{resetInput();last=performance.now();if(!isSuspended())sound.resume();}});
 function tutorial(id,replay=false){if((!tutorialEnabled&&!replay)||(replay&&events.phase==='hide'))return false;if(!manual.show(id,replay))return false;releaseMouse();resetInput();sound.pause();return true;}
 const countdown=document.createElement('div');countdown.className='field-countdown';countdown.hidden=true;countdown.innerHTML='<small>⚠ ESCÓNDETE</small><strong>10 s</strong><i></i>';root.append(countdown);
 const saveNotice=document.createElement('div');saveNotice.className='house-save-notice';saveNotice.hidden=true;saveNotice.setAttribute('role','status');saveNotice.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="7" cy="11" rx="3.7" ry="4.6" transform="rotate(-22 7 11)"/><ellipse cx="14" cy="6" rx="3.6" ry="4.7"/><ellipse cx="22" cy="8" rx="3.6" ry="4.7" transform="rotate(16 22 8)"/><ellipse cx="27" cy="15" rx="3.3" ry="4.2" transform="rotate(26 27 15)"/><path d="M6 24Q6 19 12 15Q17 11 22 16Q28 20 26 25Q24 30 17 27Q11 30 7 27Z"/></svg><span>Progreso guardado</span>';root.append(saveNotice);
 let saveNoticeLeft=0,recoveryFadeLeft=0;
 const recoveryVeil=document.createElement('div');recoveryVeil.className='house-recovery-veil';recoveryVeil.hidden=true;recoveryVeil.setAttribute('aria-hidden','true');root.append(recoveryVeil);
 function startRecoveryFade(){recoveryFadeLeft=reducedMotion.matches?0:.58;recoveryVeil.hidden=recoveryFadeLeft===0;recoveryVeil.style.opacity='1';}
 const peekButton=document.createElement('button');peekButton.type='button';peekButton.className='house-hide-peek';peekButton.hidden=true;peekButton.setAttribute('aria-keyshortcuts','V');peekButton.setAttribute('aria-label','Mantener para asomarse');peekButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12Q12 1 22 12 12 23 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Asomarse</span><kbd>V</kbd>';root.querySelector('.lab-buttons').append(peekButton);
 let peekPointer=null,peekHeld=false,padPeekHeld=false,rcStaticLeft=0,pursuerCreakLeft=3.6;
 const rcStatic=document.createElement('div');rcStatic.className='house-rc-static';rcStatic.hidden=true;rcStatic.innerHTML='<i></i><strong>SEÑAL INTERRUMPIDA</strong>';rcStatic.setAttribute('role','status');root.append(rcStatic);
 const endPeek=()=>{const p=peekPointer;peekPointer=null;peekHeld=false;padPeekHeld=false;if(p!==null)releaseCapture(peekButton,p);};
 peekButton.addEventListener('pointerdown',e=>{if(e.button!==0||peekButton.hidden||isPaused())return;e.preventDefault();peekPointer=e.pointerId;peekHeld=true;capture(peekButton,e.pointerId);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])peekButton.addEventListener(event,e=>{if(e.pointerId===peekPointer)endPeek();});
 let chatSaveStamp='',chatSaveCount=-1,chatSaveUnread=-1,chatSaveTyping=false;
 function persistPhoneChat(){
  if(!checkpointStore||!lastSafeCheckpoint||!ready)return;
  const count=events.messages.length,unread=phone.unreadCount,typing=events.typing;
  if(count===chatSaveCount&&unread===chatSaveUnread&&typing===chatSaveTyping)return;
  chatSaveCount=count;chatSaveUnread=unread;chatSaveTyping=typing;
  const chat=phone.snapshotChat(events),stamp=JSON.stringify(chat);
  if(stamp===chatSaveStamp)return;chatSaveStamp=stamp;
  lastSafeCheckpoint={...lastSafeCheckpoint,chat};checkpointStore.save(lastSafeCheckpoint);
 }
 function persistCheckpoint(value){
  if(!checkpointStore)return 'unavailable';
  const result=checkpointStore.saveResult?checkpointStore.saveResult(value):checkpointStore.save(value)?'written':'unavailable';
  if(result==='written'&&value)saveNoticeLeft=1.65;
  return result;
 }
 const guides=['wardrobe','underbed','mirror-note','mirror-safe','dormitorio'].map(id=>{const n=document.createElement('div');n.className='field-guide';n.hidden=true;n.dataset.target=id;n.innerHTML='<i>✧</i><span></span>';root.append(n);return n;});
 const loisDialogue=createLoisDialogue(),houseThoughts=createHouseThoughts(),intruderSpeech=createIntruderSpeech();
 let rc=null,louis=null,loisShotDirector=null,rcTrap={armed:false,closed:false},finalCutscene=null;
 let altarVisit=createAltarVisit(),secretAltar=altarSecret();
 let emyAbilities=createEmyAbilities(),emyNameCue=createEmyNameCue(),emyMenuOpen=false,emyMapFloor=-1,emyMapSelected='',miniatureView=defaultMiniatureView(),noiseProps=[],heldNoise=null,propRelease=null,petAction=0;
 let resumed=false,lastSafeCheckpoint=null,captureShot=null,captureCount=0,lifeNoticeLeft=0;
 let emergencyEvidence=[];
 let equipmentBeforeNote='empty',batterySwap=null;
 const canUseHotbar=()=>ready&&!heldNoise&&matchaPunch<=0&&!matchaPrep&&!isSuspended()&&!cinematic&&!emyShot&&events.phase!=='arrival'&&events.phase!=='failed'&&events.phase!=='safe'&&rc?.mode!=='driving'&&rc?.mode!=='deploying';
 // Isolated visual/physics fixtures retain their authored look; narrative entry and encounter checkpoints follow the story.
  const campaignLook=(config.campaignHandoff===true||!!config.defaultEmy&&!scenario||!!scenario&&(scenario.events==='arrival'||scenario.events==='wake'||scenario.events==='evaded'||!!scenario.milestone))&&scenario?.v5!=='look'?createCampaignLook():null;
 let selectedEmy=config.defaultEmy??ORIGINAL_EMY;
 const phone=new PhoneUI(root,(kind,toggle=true)=>equip(kind,toggle),()=>resetInput(),{postprocessing:()=>renderer?.postprocessing,megaRenderer:()=>renderer,canEquip:canUseHotbar,canUse:()=>canUseHotbar()&&!notePresentation&&events.phase!=='hide',onEdit:()=>{releaseMouse();resetInput();if(isSuspended())sound.pause();else sound.resume();},onPhoto:()=>{if(!isPaused()&&phone.open&&phone.app==='camera')capturePhoto=true;},onMap:()=>openHouseMap(true),onAppChange:app=>{capturePhoto=false;resetInput();if(app&&tutorialEnabled&&!manual.seen.includes('phone')&&!manual.seen.includes('phone-chat')&&!phoneIntroPending&&events.phase!=='hide')queueTutorial('phone');},onEmyModel:selectEmyModel,onManual:id=>tutorial(id,true),manualHTML:()=>manualListHTML(manual.seen),onHint:()=>phone.objective,onMusic:enabled=>sound.setPhoneMusic(enabled)});phone.emyModel=phone.emyDraft=selectedEmy.id;phone.equip(equipment);
 const danger=document.createElement('div');danger.className='house-danger';danger.hidden=true;danger.setAttribute('role','status');root.querySelector('#house-messages').append(danger);
 const enableSound=document.createElement('button');enableSound.className='house-enable-sound';enableSound.textContent='Activar sonido';enableSound.hidden=true;root.querySelector('.house-mixer').before(enableSound);
 enableSound.addEventListener('click',async()=>{
  sound.set('muted',false);root.querySelectorAll('[data-setting="mute"]').forEach(el=>el.checked=false);
  if(await sound.start()&&active&&isSuspended()&&!captureRunning())sound.pause();
 });
 const nodes=new Map();
 const $=id=>{let node=nodes.get(id);if(!node||!root.contains(node)){node=root.querySelector('#'+id);if(node)nodes.set(id,node);else nodes.delete(id);}return node;},canvas=$('lab-canvas'),dialog=$('lab-dialog'),captureLayer=$('lab-capture'),captureCaption=$('capture-caption');
 const hudMessages=new HouseMessages(root);
 phone.onPresentationChange=()=>hudMessages.layout(phone.rect,phone.open);
 const controller=new AbortController(),signal=controller.signal;
 let plushNoticeLeft=0;
 let rcViewSmoothed=null,hopAge=HOP_COOLDOWN,hopCancelled=false,previousEquipment=null,lastHapticThreat=false,lastHapticPhase='';
 let renderer,world,emyCompanion=null,emyShot=null,bathCircuit,puzzle=createHousePuzzle(config.entry),sound=new HouseSound(),s,raf=0,last=0,lastPaint=0,fps=0,elapsed=0,lookPointer=null,stickPointer=null;
 if(typeof config.initialMuted==='boolean')sound.settings.muted=config.initialMuted;
 let qaRenderedFrames=0,qaGraphicsError=null,firstFrameMarked=false;
 let active=true,ready=false,hasFocus=true,focus=null,lookLast={x:0,y:0},paused=false,modal='',intro=true,contextLost=false,stickPointerType=null,lookPointerType=null;
 let lookCapture=null,lookOrigin=null,lookGesture=null;
 const hudClickGuard=createHudClickGuard();
 let lookTarget={yaw:Math.PI,pitch:0},cinematic=null,poseTransition=null,handAction=0,clickAction=0,switchAction=0,switchTarget=null,throwChargeStart=null,throwChargeSource=null,throwPower=1,chargePointer=null,lastInteraction=-Infinity,lastInteractionTarget=null,audioPreview=false;
 const handDrift={x:0,y:0,vx:0,vy:0};
 const motionMedia=window.matchMedia('(prefers-reduced-motion: reduce)');
 const keys=new Set(),joystick={x:0,z:0,sprint:false},velocity={forward:0,side:0,speed:KITTY_SPEED.walk};
 const cameraSettings=(()=>{try{return readCameraSettings(window.localStorage)}catch{return {...DEFAULT_CAMERA_SETTINGS}}})();
 const qualityMode=cameraSettings.qualityMode??(config.campaignHandoff&&!config.trial?'medium':'fixed');
 const options={...cameraSettings,brightness:normalizeBrightness(cameraSettings.brightness),bob:cameraSettings.bob??!motionMedia.matches,quality:qualityMode==='low'?'low':'medium',qualityMode,difficulty:scenario?.v5==='defeat'?'normal':cameraSettings.difficulty??(scenario?'normal':'story'),adaptive:cameraSettings.adaptive!==false};
 const reducedMotion={get matches(){return motionMedia.matches||options.motion===true;}};
 const haptics=createHaptics({vibrate:(pattern,profile)=>padSession.mode==='gamepad'?padSession.rumble(pattern,profile):navigator.vibrate?.(pattern)??false,now:()=>performance.now(),enabled:()=>options.haptics!==false&&!document.hidden&&hasFocus});
 const saveCamera=()=>{try{writeCameraSettings(window.localStorage,options)}catch{}};
 const points={ground:'Planta baja',upstairs:'Planta alta',sound:'Iluminación / sonido',interactions:'Interacciones',mirror:'Espejo del baño'};
 let kittyLine=null,lastMatchaHint='',matchaPrep=null,matchaVisuals=null,matchaPower=createMatchaPower(),matchaSaveBucket=-1,matchaLandingSaved=false,matchaPunch=0;
 const say=(text,seconds=2.4)=>{
  if(typeof text==='string'&&text.startsWith('Kitty: ')){
   const line=text.slice(7);if(kittyLine?.text!==line||kittyLine?.narrative)kittyLine={text:line,remaining:seconds};
   return;
  }
  hudMessages.say(text,seconds);
 };
 function updateKittyDialog(dt,blocked){
  const node=$('kitty-dialog');
  if(!blocked&&kittyLine){kittyLine.remaining-=Math.max(0,dt);if(kittyLine.remaining<=0)kittyLine=null;}
  node.hidden=blocked||!kittyLine;
  if(!node.hidden){if(node.lastElementChild.textContent!==kittyLine.text)node.lastElementChild.textContent=kittyLine.text;node.dataset.tone=events.phase==='explore'?'warm':'night';}
 }
 const caption=text=>{if(options.captions!==false)hudMessages.describeSound(text);};
 const isPortrait=()=>window.innerHeight>window.innerWidth;
 const captureRunning=()=>captureShot&&hasFocus&&!document.hidden&&!isPortrait()&&!contextLost;
 const isSuspended=()=>!ready||!!manual.active||paused||emyMenuOpen||!!modal||!!captureShot||phone.editing||phone.emyFull||$('lab-camera-settings').open||isPortrait()||document.hidden||!hasFocus||contextLost;
 const wakeShot=()=>events.phase==='lockdown'&&pursuer?.mode==='rising';
 const isPaused=()=>isSuspended()||!!cinematic||!!emyShot||!!poseTransition||events.phase==='car-preview'||wakeShot();
 const flashlightBeam=()=>!heldNoise&&s.flashlight&&batterySwap===null&&equipment==='flashlight'&&!s.hidden&&!s.lying&&!animator.performing&&!phone.open&&events.phase!=='arrival';
 const torchMarker=$('torch-outline');
 const desktop=window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
 let padState=EMPTY_PAD;
 const houseMenu=createHouseMenu(),snakePad=createMenuRepeat(),pianoPad=createMenuRepeat();
 const padSession=createInputSession(root,mode=>{houseMenu.clear();snakePad.reset();resetInput();if(mode!=='keyboard')releaseMouse();syncPointerMode();});
 const remoteInUse=()=>['driving','deploying'].includes(rc?.mode);
 const canLook=()=>matchaPunch<=0&&!matchaPrep&&!isPaused()&&!finalCutscene?.gardenView&&(!finalCutscene||finalCutscene.playable)&&(!phone.open||phone.canWalk)&&events.phase!=='arrival'&&!remoteInUse();
 const canHop=()=>!s.seated&&canLook()&&!phone.open&&!finalCutscene&&!loisShotDirector&&!s.hidden&&!s.lying&&!s.crouched&&!animator.performing&&$('house-emotes').hidden&&
  !['safe','failed','rc-rescue','ending'].includes(events.phase)&&!isOnStairs(s,getStairDirection,inHatch)&&
  !(world.hatch.open&&inHatch(s.x,s.z,.14))&&!blocked(world.boxes,s.x,s.y,s.z,.2,1.83);
 const mouseLocked=()=>document.pointerLockElement===canvas;
 function releaseMouse(){if(mouseLocked())document.exitPointerLock();}
 function lockMouse(){
  if(!desktop.matches||!canvas.requestPointerLock||!ready||cinematic||emyShot||phone.open||phone.editing||paused||modal||poseTransition||wakeShot()||isPortrait()||!hasFocus||contextLost||remoteInUse()||events.phase==='arrival')return;
  $('lab-camera-settings').open=false;resetInput();
  try{const request=canvas.requestPointerLock();request?.catch(()=>say('El navegador no permitió capturar el ratón'));}catch{say('El navegador no permitió capturar el ratón');}
 }
 function cancelEmote(options){animator.cancelEmote(options);sound.stopEmote();}
 function equip(kind,toggle=false,automatic=false){
  if(heldNoise)return;
  const inventory=s.inventory;
  if(notePresentation&&kind!=='flashlight')return;
  if(kind==='master-key'&&!inventory.masterKey||kind==='screwdriver'&&(!inventory.screwdriver||world.studyVent.unlatched)||kind==='rc'&&!inventory.rc||kind==='flashlight'&&!inventory.torch||kind==='key'&&!inventory.key||kind==='red-key'&&!inventory.redKey||kind==='paper'&&!inventory.notes.length&&!inventory.pendingNote)return;
  const next=toggle&&equipment===kind?'empty':kind;
  if(next===equipment)return;
  cancelEmote();previousEquipment=automatic||reducedMotion.matches?null:equipment;equipment=next;equipmentAge=0;phone.equip(notePresentation?'empty':equipment);syncEquipmentControls();if(!automatic)resetInput();
 }
 function releaseCapture(element,pointer){try{if(pointer!==null&&element?.hasPointerCapture(pointer))element.releasePointerCapture(pointer);}catch{}}
 function capture(element,pointer){try{element.setPointerCapture?.(pointer);}catch{}}
 function cancelThrowCharge(){
  const oldChargePointer=chargePointer;chargePointer=null;
  throwChargeStart=null;throwChargeSource=null;throwPower=1;
  releaseCapture($('lab-charge-throw'),oldChargePointer);
 }
 function resetInput(){
  if(poseTransition&&!poseTransition.entering)hideExitDelta(poseTransition,performance.now(),true);
  cancelThrowCharge();
  endPeek();
  keys.clear();joystick.x=joystick.z=0;joystick.sprint=false;velocity.forward=velocity.side=0;velocity.speed=KITTY_SPEED.walk;
  endLook({pointerId:lookPointer,type:'reset'});
  const pairs=[[$('lab-joystick'),stickPointer]];
  stickPointer=null;stickPointerType=null;
  for(const [element,pointer] of pairs)releaseCapture(element,pointer);
  if($('lab-stick'))$('lab-stick').style.transform='translate(0,0)';
  if(s){lookTarget={yaw:s.yaw,pitch:s.pitch};s.sprinting=false;}
 }
 function closePiano(){
  if(!piano)return;
  pianoPad.reset();piano.close();piano=null;s.poseCamera=null;
  dialog.classList.remove('house-piano-dialog');
 }
 function closeInspection(){inspection?.dispose();inspection=null;dialog.classList.remove('house-inspection-dialog');}
 const modalClose=()=>{closeInspection();closePiano();modal='';activeSafe=null;safeInput='';dialog.classList.add('lab-hidden');dialog.innerHTML='';resetInput();if(!isSuspended())sound.resume();};
 function showModal(title,body,actions=[['Cerrar','close']]){
  closeInspection();closePiano();
  modal=title;dialog.classList.remove('lab-hidden');
  $('house-messages').hidden=true;
  dialog.innerHTML=`<section class="lab-paper${title==='Pausa'?' pad-pause-panel':''}" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}"><div class="lab-paper-mark">✿ ♡ ✿</div><h2>${escapeHTML(title)}</h2><div class="lab-paper-body">${body}</div><div class="lab-paper-actions">${actions.map(([label,act])=>`<button data-act="${escapeHTML(act)}">${escapeHTML(label)}</button>`).join('')}</div></section>`;
  releaseMouse();resetInput();sound.pause();dialog.querySelector('button')?.focus({preventScroll:true});
 }
 function showTrialStart(){
  showModal(scenario.title,`<p>${escapeHTML(scenario.description)}</p>`,[['Iniciar prueba','start'],[exitLabel,'exit']]);
 }
 async function selectEmyModel(id){
  const usable=()=>active&&ready&&phone.open&&phone.app==='emy'&&canUseHotbar()&&!finalCutscene&&!poseTransition&&!captureShot&&!contextLost;
  if(!usable())throw Error('Emy no está disponible en esta escena');
  const originalWorld=world,originalRenderer=renderer,variant=await loadEmyVariant(id);
  await originalRenderer.emyCoatTexture.prepare(variant.url);
  if(!usable()||world!==originalWorld||renderer!==originalRenderer)throw Error('La escena cambió durante la carga');
  const undo=replaceEmyVisuals(world,variant);
  try{rebuild({strictEmy:true});selectedEmy=variant;}
  catch(error){undo();rebuild({strictEmy:true});throw error;}
 }
 function rebuild({strictEmy=false}={}){
  const apply=()=>{
   // Keep both feline actors in the dynamic buffer for the reveal sequences.
   renderer.rebuild([...world.boxes.filter(box=>(!box.hiddenGeometry||box.emySpec)&&(!box.source?.taken||box.dynamic)),...pickupGeometry(world.objects)]);
   renderer.setNoiseProps(noiseProps);
   renderer.updateVisibility();
  };
  try{apply();}catch(error){
   if(strictEmy||!world.emy.emyVariant?.model)throw error;
   const undo=replaceEmyVisuals(world,ORIGINAL_EMY);
   try{apply();}catch(fallbackError){undo();throw fallbackError;}
   selectedEmy=ORIGINAL_EMY;phone.emyModel='original';phone.emyStatus='Se restauró el modelo original.';phone.last='';
   console.warn('Emy: fallback after scene rebuild',error);
  }
 }
 function saveAltarDiscovery(){
  // Update only the optional discovery on the last safe checkpoint.
  if(lastSafeCheckpoint){lastSafeCheckpoint={...lastSafeCheckpoint,altarSecret:altarSecret(secretAltar)};persistCheckpoint(lastSafeCheckpoint);}
 }
 function saveCheckpoint(exact=false){
  if(!demo||emyShot||pursuer.caught||events.phase==='failed'||events.phase==='hide'||finalCutscene)return;
  lastSafeCheckpoint=captureHouseCheckpoint({world,s,puzzle,events,mirrorSafe,rc,rcTrap,batterySwap,pursuer,emy:emyCompanion&&snapshotEmyCompanion(emyCompanion)});
  if(exact&&!s.hidden&&!s.lying&&!s.crouched&&!pursuer.active&&events.phase==='explore')lastSafeCheckpoint.pose=safeSavedPose(s,(x,z,y)=>groundHeight(x,z,y,world.hatch?.amount===1),(x,y,z)=>blocked(world.boxes,x,y,z,.23,1.72));
  lastSafeCheckpoint.altarSecret=altarSecret(secretAltar);
  lastSafeCheckpoint.environment=captureEnvironment(world,noiseProps);
  lastSafeCheckpoint.matchaPower=snapshotMatchaPower(matchaPower);
  lastSafeCheckpoint.tutorials=manual.seen;lastSafeCheckpoint.chat=phone.snapshotChat(events);
  if(lastSafeCheckpoint.hide&&lastSafeCheckpoint.hide===pursuer.witnessed)lastSafeCheckpoint.hide=undefined;
  return persistCheckpoint(lastSafeCheckpoint);
 }
 function finishWindowIntro(){
  poseFurniture(world.entryWindow,1);sound.setTension(.55);
  cinematic=null;root.classList.remove('lab-intro-active');$('lab-window-intro').classList.add('lab-hidden');
  Object.assign(s,WINDOW_LANDING);s.cameraGround=s.y;s.eye=WINDOW_LANDING.eye;s.bob=0;
  resetInput();
  if(ready&&!isPaused())sound.resume();
  saveCheckpoint();
  last=performance.now();tutorial('movement');say(s.inventory.torch?'Kitty entra con cuidado por la ventana…':'Hay una linterna sobre el mueble del descansillo, arriba.',4);
 }
 function beginWindowIntro(){
  resetInput();
  poseFurniture(world.entryWindow,0);sound.setTension(.32);
  cinematic={elapsed:0,establishAge:0,cues:new Set()};root.classList.add('lab-intro-active');$('lab-window-intro').classList.remove('lab-hidden');
  $('lab-intro-caption').textContent='La puerta principal y una sola ventana sin tablas…';
 }
 function beginEmyShot(door){
  if(!emyCompanion||emyCompanion.stage!=='waiting')return false;
  const opening=animateFurniture(door,true,{player:s,reducedMotion:reducedMotion.matches});
  if(!opening.started)return false;
  beginEmyEntrance(emyCompanion);
  emyShot={elapsed:0,camera:cameraOf(s),door,jumped:false};
  phone.close();releaseMouse();resetInput();renderer.updateVisibility();play('door-open',door,.6);
  say('Kitty se gira al oír un ruido detrás de la ventana…',4);
  return true;
 }
 function finishEmyShot(){
  const door=emyShot?.door;emyShot=null;
  if(!door)return;
  if(door.motion)updateFurniture(world.objects,.1,s,doorActors());
  resetInput();saveCheckpoint();say('¡Es Emy! Ha entrado de un salto y ahora te acompaña.',4);
 }
 function syncEmyInteraction(){
  const cat=world.emy,target=world.emyInteraction;
  Object.assign(target,{x:cat.x,y:cat.y+.38,z:cat.z,interactable:!cat.hidden&&(!emyCompanion||['following','stay','distract','distract-recover'].includes(emyCompanion.stage))&&cat.reaction<=0});
 }
 function reset(saved){
  matchaPower=createMatchaPower(saved?.matchaPower);matchaSaveBucket=-1;matchaLandingSaved=false;matchaPunch=0;$('matcha-ko-marker').hidden=true;$('matcha-impact').hidden=true;
  cancelThrowCharge();sound.faucet(0);sound.stopPolishLoops();sound.rcMotor(0);sound.carEngine(null);
  closeInspection();recoveryFadeLeft=0;recoveryVeil.hidden=true;saveNoticeLeft=0;saveNotice.hidden=true;endPeek();rcStaticLeft=0;pursuerCreakLeft=3.6;rcStatic.hidden=true;peekButton.hidden=true;manual.clear();manual.restore(saved?.tutorials,!!saved);pendingTutorials.length=0;phoneIntroPending=false;phoneIntroAge=0;windowPeek=null;countdown.hidden=true;for(const node of guides)node.hidden=true;
  perfSampler.reset();perfAt=0;clearFPS();visualBudget.pause();altarVisit=createAltarVisit();secretAltar=altarSecret(saved?.altarSecret);
  const seed=!saved&&scenario?.milestone;
  if(seed)saved=trialCheckpoint(seed);
  previousToolTarget=null;autoUseTarget=null;keyTurn=null;
  lifeNoticeLeft=0;$('house-lives').hidden=true;plushNoticeLeft=0;$('house-plush-toast').hidden=true;
  television.sync(false,false);notePresentation=false;
  loisDialogue.reset();houseThoughts.interrupt();intruderSpeech.clear();$('intruder-speech').hidden=true;$('lois-chat').hidden=true;$('lois-talk').hidden=true;
  louis=null;loisShotDirector=null;rcTrap={armed:false,closed:false};finalCutscene=null;
  mapReadOnly=false;mapPreview=null;mapReveal=false;emyMenuOpen=false;emyAbilities=createEmyAbilities();emyNameCue=createEmyNameCue();$('house-emy-name').hidden=true;heldNoise=null;propRelease=null;petAction=0;hopAge=HOP_COOLDOWN;hopCancelled=false;previousEquipment=null;lastHapticThreat=false;lastHapticPhase='';haptics.stop();clearMiniatureInput();
  $('house-emy-menu').hidden=true;$('house-emy-map').hidden=true;$('house-emy-wave').hidden=true;
  releaseMouse();events.reset();mirrorSafe.reset();hudMessages.reset();kittyLine=null;lastMatchaHint='';cancelPreparation(matchaPrep);matchaPrep=null;hidePreparationVisuals(matchaVisuals);$('kitty-dialog').hidden=true;$('matcha-glint').hidden=true;phone.close();sound.setPhoneMusic(false);phone.musicPlaying=false;phone.hint='';phoneTurn=0;encounterCheckpoint=null;danger.hidden=true;
   root.querySelector('[data-act=emotes]').setAttribute('aria-expanded','false');
  batterySwap=null;equipmentBeforeNote='empty';
  animator.reset();sound.stopEmote();floorSounds.reset();if(phone.editing)void phone.layoutAction('done');$('house-emotes').hidden=true;cinematic=null;emyShot=null;poseTransition=null;paused=false;lastInteraction=-Infinity;lastInteractionTarget=null;handAction=0;clickAction=0;switchAction=0;switchTarget=null;noteLift=0;noteHold=0;capturePhoto=false;
  sound.setTension(.55);
  root.classList.remove('lab-intro-active');$('lab-window-intro').classList.add('lab-hidden');$('lab-camera-settings').open=false;
  world=createHouse(checkpoint);
  // The entry window lands behind the sofa in the living room.
  if(config.campaignHandoff===true&&!Array.isArray(saved?.lights)){
   const firstRoom=world.lights.circuits.find(c=>c.id==='salon');
   if(firstRoom&&!firstRoom.on)toggleCircuit(firstRoom);
  }
  if(selectedEmy.id!=='original'){
   try{replaceEmyVisuals(world,selectedEmy);}catch(error){console.warn('Restaurando Emy original',error);selectedEmy=ORIGINAL_EMY;phone.emyModel='original';phone.emyStatus='Se restauró el modelo original.';phone.last='';}
  }
  noiseProps=installNoiseProps(world);installMovableFrames(world,noiseProps);installPortableHoliday(world,noiseProps);rememberPropOrigins(noiseProps);installKitchenWater(world,noiseProps);matchaVisuals=installPreparationVisuals(noiseProps,world);installCurtains(world,noiseProps);installPropContactShadows(world,noiseProps);
  puzzle=createHousePuzzle(scenario?.puzzleEntry??config.entry);pursuer=new Pursuer(world);sound.setThreat(false);
  // Every story trial uses the real companion controller, not the older
  // autonomous upstairs cat. Non-story lab previews keep their old behavior.
  emyCompanion=demo&&(checkpoint==='ground'||!!scenario)?createEmyCompanion(world.emy,{waiting:!scenario}):null;
  world.objects.find(o=>o.id==='emy-vent').interactable=!!emyCompanion&&!puzzle.key;
  if(emyCompanion){
   const drawer=world.objects.find(o=>o.id==='drawer'),key=world.objects.find(o=>o.id==='key');
   const tool=world.studyVent.tool;
   drawer.contents=[{object:tool,origin:{x:tool.x,z:tool.z}}];
   Object.assign(key,{x:world.studyVent.x,y:world.studyVent.entrance.y+.105,z:world.studyVent.entrance.z-world.studyVent.depth,concealed:false,interactable:false});
  }
  rc=createRC(world.objects.find(o=>o.id==='rc-car'));
  bathCircuit=world.lights.circuits.find(circuit=>circuit.id==='bano');
  poseFurniture(world.entryWindow,1);handDrift.x=handDrift.y=handDrift.vx=handDrift.vy=0;
  if(demo){
   const key=world.objects.find(o=>o.id==='key');key.taken=puzzle.key;
   setDrawer(world.objects.find(o=>o.id==='drawer'),puzzle.drawer);
   world.objects.find(o=>o.id==='note-hall').text=emyCompanion?'Vi un lazo rosa entre las rejillas del conducto del estudio. Solo cabría una gatita.':PUZZLE_HINTS.note;
   world.objects.find(o=>o.id==='picture-stain').text='En el barniz se refleja la hoja del dormitorio. Las cifras se leen al derecho en el reflejo.';
   const door=world.objects.find(o=>o.id==='dormitorio');if(puzzle.door){setDoor(door,true);door.locked=false;}
  }
  const p=world.spawn;
  const torchAvailable=!demo||checkpoint!=='ground'||['drawer','lock','rescue'].includes(config.entry);
  equipment=torchAvailable?'flashlight':'empty';
  s={lives:STARTING_LIVES,emyRescueUsed:false,x:p.x,z:p.z,y:p.y,cameraGround:p.y,yaw:p.yaw,pitch:0,eye:1.63,crouched:false,hidden:null,lying:false,bob:0,
    flashlight:torchAvailable&&demo,battery:100,stamina:SPRINT_SECONDS,sprinting:false,exhausted:false,recoveryDelay:0,reduceBob:!options.bob||reducedMotion.matches,inventory:{notes:[],batteries:p.items?.batteries??Number(demo),key:demo?puzzle.key&&!puzzle.door:!!p.items?.key,redKey:false,masterKey:false,torch:torchAvailable,rc:false},distanceSteps:0};
  world.landingTorch=world.objects.find(o=>o.id==='media-flashlight');
  world.landingTorch.taken=torchAvailable;
  if(scenario){
   if(scenario.pose){
    const {floor,...pose}=scenario.pose;
    Object.assign(s,pose,{y:floor*HEIGHT});
   }
   s.battery=scenario.battery??100;
   if(scenario.crouched){s.crouched=true;s.eye=1.03;}
   if(scenario.circuit)toggleCircuit(world.lights.circuits.find(circuit=>circuit.id===scenario.circuit));
   if(scenario.note){
    const note=world.objects.find(o=>o.id==='mirror-note');
    note.taken=true;mirrorSafe.collect();
    s.inventory.pendingNote={id:note.id,label:note.label,text:note.text};
    equipmentBeforeNote=equipment;equipment='paper';
   }
   if(scenario.score){
    const sheet=world.pianoSheet;
    sheet.taken=true;s.inventory.notes.push({id:sheet.id,label:sheet.label,text:sheet.text});
   }
   if(scenario.events==='evaded'){
    events.phase='evaded';s.inventory.redKey=true;
    world.objects.find(o=>o.id==='red-key').taken=true;
   }
   if(scenario.events==='wake'){
    events.phase='sleep';events.notified=true;events.time=.75;pursuer.sleep();poseArrivalCar(world.car,1);
    encounterCheckpoint={x:2.39,y:HEIGHT,z:3.85,yaw:-Math.PI/2,pitch:-.46};
   }
   if(scenario.events==='car')events.phase='car-preview';
  }
  const restored=restoreHouseCheckpoint(saved,{world,s,puzzle,events,mirrorSafe,rc,rcTrap,pursuer});
   if(restored)restoreEnvironment(saved.environment,world,noiseProps,{poseFurniture,toggleCurtain});
   stepNoiseProps(noiseProps,0,world,null,null);advanceMovableFrames(world,noiseProps,0);advancePortableHoliday(world,noiseProps,0);advanceKitchenWater(world,noiseProps,0,true);advancePropContactShadows(world,noiseProps);
   rememberEnvironmentalProps(noiseProps);
  pursuer.setDifficulty(difficultyProfile(options.difficulty,options.adaptive,s.lives,s.emyRescueUsed));
  if(world.studyVent.unlatched||puzzle.key)world.studyVent.tool.taken=true;
  if(puzzle.key){world.studyVent.interactable=false;world.studyVent.unlatched=true;poseVentCover(world.studyVent,1);}
  resumed=!!restored;
  if(restored)({louis,equipment,encounterCheckpoint}=restored);
  if(restored&&saved.stage==='explore'&&!s.hidden){const pose=safeSavedPose(saved.pose,(x,z,y)=>groundHeight(x,z,y,world.hatch?.amount===1),(x,y,z)=>blocked(world.boxes,x,y,z,.23,1.72));if(pose)Object.assign(s,pose);}
  // The environment can change collision geometry after the narrative pose
  // was chosen. Validate the final standing spawn before camera/companion setup.
  if(restored&&!s.hidden){const clear=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&Math.abs(groundHeight(p.x,p.z,p.y,world.hatch?.amount===1)-p.y)<=.035&&!blocked(world.boxes,p.x,p.y,p.z,.20,1.69);
   if(!clear(s)){const anchors=[s.y>HEIGHT*.52?world.spawns.upstairs:world.spawns.interactions,world.spawns.ground,world.spawns.upstairs,WINDOW_LANDING];
    const pose=anchors.find(clear);if(pose)Object.assign(s,{x:pose.x,y:pose.y,z:pose.z,yaw:pose.yaw??0,pitch:0,crouched:false,eye:1.63});
   }
  }
  if(seed){
   const start=trialStartPose(seed);
   if(start&&!blocked(world.boxes,start.x,start.y,start.z,.2,1.69))Object.assign(s,start);
  }
  // Restored checkpoints and isolated trial teleports must never smooth the
  // camera up from the old floor through a ceiling.
  if(scenario?.v5==='altar'&&!restored){
   const target=world.objects.find(o=>o.id==='louis-altar');
   if(target){const y=Math.round((target.y-1.42)/HEIGHT)*HEIGHT;for(const d of [1.15,1.4,1.7,2]){const x=target.x,z=target.z+d;if(Math.abs(groundHeight(x,z,y,world.hatch?.amount===1)-y)<.07&&!blocked(world.boxes,x,y,z,.23,1.72)){Object.assign(s,{x,y,z,yaw:Math.PI,pitch:0});break;}}}
  }
  s.cameraGround=s.y;
  if(emyCompanion){
   if(scenario&&(seed||!restored)){
    const stage=scenario.emy??(scenario.events==='car'?'waiting':trialEmyStage(scenario.milestone));
    // Place Emy AFTER restoring the player's milestone and final spawn pose.
    // The hatch-opening withdrawal and finale are not bypassed.
    if(!initializeTrialEmy(emyCompanion,world,s,stage)){
     const anchor=s.y>HEIGHT*.52?world.spawns.upstairs:world.spawns.interactions;
     initializeTrialEmy(emyCompanion,world,anchor,stage);
    }
   }else if(restored){
    const legacyExplored=!saved?.emy&&(saved.stage!=='explore'||saved.drawer||saved.picked?.length);
    const catSave=saved.version===1&&saved.emy?.stage?.startsWith('trunk')&&world.hatch.locked?{stage:'following'}:saved.emy;
    restoreEmyCompanion(emyCompanion,world.hatch.locked?(catSave??(legacyExplored?{stage:'following'}:null)):{stage:'trunk'},events.phase);
    // A trial retry restores Kitty at a checkpoint, not necessarily where
    // the cat was last walking. Rejoin only a saved following companion.
    if(scenario&&emyCompanion.stage==='following'&&!s.hidden)initializeTrialEmy(emyCompanion,world,s,'following');
   }
  }
  syncEmyInteraction();
  // Capture the actual initialized companion, not the pre-restore default.
  // Preserve the original checkpoint's narrative and life fields on retries.
  const emy=emyCompanion&&snapshotEmyCompanion(emyCompanion);
  lastSafeCheckpoint=restored?{...saved,emy}:captureHouseCheckpoint({world,s,puzzle,events,mirrorSafe,rc,rcTrap,batterySwap,pursuer,emy});
   lastSafeCheckpoint.altarSecret=altarSecret(secretAltar);
  lastSafeCheckpoint.environment=captureEnvironment(world,noiseProps);
  lastSafeCheckpoint.matchaPower=snapshotMatchaPower(matchaPower);
  lastSafeCheckpoint.tutorials=manual.seen;
  phone.restoreChat(events,saved?.chat);chatSaveStamp=JSON.stringify(phone.snapshotChat(events));chatSaveCount=events.messages.length;chatSaveUnread=phone.unreadCount;chatSaveTyping=events.typing;
  if(tutorialEnabled&&!scenario&&events.phase==='explore'&&puzzle.key&&!puzzle.door&&events.notified&&!manual.seen.includes('phone-chat'))phoneIntroPending=true;
  lastSafeCheckpoint.chat=phone.snapshotChat(events);
  sound.setThreat(false);sound.setStoryPhase(events.phase);
  sound.setThreat(nearbyScoreThreat(s,pursuer,false));
  campaignLook?.reset();campaignLook?.sync(events.phase,renderer.postprocessing);
   sound.setHideQuiet(false);
  if(scenario?.v5==='look'){renderer.postprocessing.persistEnabled=false;renderer.postprocessing.applyPreset('A05');}
  if(secretAltar.unlocked&&!s.inventory.notes.some(n=>n.id===ALTAR_REWARD.id))s.inventory.notes.push({...ALTAR_REWARD});
  phone.setInventory(s.inventory);phone.equip(equipment);
  focus=null;lookTarget={yaw:s.yaw,pitch:s.pitch};modalClose();keys.clear();rebuild();
  if(resumed)say('Progreso de la casa recuperado');
  else if(!scenario)say('Escenario reiniciado · '+(points[checkpoint]||'planta baja'));
 }
 const listener=()=>cameraOf(s);
 const play=(name,o=null,level=1,shotView=null)=>{
  if(name==='door-close'&&o?.wardrobeLeaves)name='closet-close';
  if(name==='footstep'){const room=ctxRoom(s);name=s.x<0||s.x>HOUSE.width||s.z<0||s.z>HOUSE.depth?(Math.abs(s.x-5.9)<.9?'stone':'grass'):room==='Baño'||room==='Cocina y comedor'?'tile':'wood';}
  const loc=shotView??listener(),source=o?{x:o.x,y:o.y,z:o.z,material:o.material,surface:o.surface,breaking:o.breaking}:null;
  const occluded=source?lineBlocked(world.boxes,loc,source,o?.kind==='door'?'door-'+o.id:''):false;
  const sourceRoom=o?roomAt(o.x,o.z,o.y):ctxRoom(s),listenerRoom=ctxRoom(s);
  sound.effect(name,source,{...loc,yaw:shotView?.yaw??s.yaw,room:listenerRoom,feetY:s.y},occluded,{level,actor:o===pursuer?'pursuer':!o?'kitty':null,otherRoom:sourceRoom!==listenerRoom});
  if(name==='pickup')haptics.pulse(['key','screwdriver','rc-car'].includes(o?.kind)||o===world.emy?'key':'pickup');
  if(name==='cat')caption(o===world.emy||o?.kind==='emy-cat'?'Maullido de Emy':'Maullido junto a la salida');
  if(name==='cat-purr')caption('Ronroneo de Emy');
  if(name==='floor-groan')caption('Cruje el suelo');
 };
 function toggleFlash(){if(s.hidden||s.lying||batterySwap!==null)return;
  sound.resume();
  if(!s.flashlight&&s.battery<=0){
   if(startBatterySwap())s.flashlight=true;
   else say('Sin carga · busca una pila o un interruptor.');
   return;
  }
  s.flashlight=!s.flashlight;play('light');say(s.flashlight?'Linterna encendida':'Linterna apagada');
  handAction=1;clickAction=1;
 }
 function crouch(){if(s.seated){leaveSeat(s.seated);return;}if(s.hidden||s.lying)return;
  cancelEmote({immediate:true});
  if(s.crouched&&!canStand(s,world)){say('No hay espacio suficiente para levantarte');return;}
  s.crouched=!s.crouched;play('click');say(s.crouched?'Agachada':'De pie');
 }
 function beginHiding(object,entering){
  endPeek();s.hidePeek=0;s.hideBreath=0;
  cancelEmote({immediate:true});
  if(entering&&object.requiresCrouch&&!s.crouched){say('Agáchate para entrar al escondite');return;}
  const from=cameraOf(s),inside={...object.hideCamera},outside=hidingExit(world,object,s.y,s);
  if(!outside){say('Deja libre el espacio delante del escondite');return;}
  const transition={object,entering,from,inside,outside,elapsed:0,entryElapsed:0,lastExitTick:performance.now()};
  const distance=Math.hypot(outside.x-from.x,outside.z-from.z);
  if(entering&&events.phase!=='hide'&&object.wardrobeLeaves&&canStand(s,world)&&!reducedMotion.matches&&(s.crouched||events.phase==='hide'||scenario?.crouched)){
   const camera={x:3.95,y:s.y+1.55,z:2.30};
   const pathClear=[.25,.5,.75,1].every(t=>!blocked(world.boxes,from.x+(outside.x-from.x)*t,s.y,from.z+(outside.z-from.z)*t,.18,1.65));
   if(pathClear&&!lineBlocked(world.boxes,camera,{...from,y:s.y+.92})&&!lineBlocked(world.boxes,camera,{...outside,y:s.y+.92})){
    transition.walk={from,to:outside,ground:s.y,stand:s.crouched?STAND_SECONDS:0,walk:Math.max(.48,distance/.97),camera};
   }
  }
  resetInput();poseTransition=transition;
  if(reducedMotion.matches)poseTransition.entryElapsed=HIDE_SECONDS;
  if(transition.walk){updateHiding();return;}
  play(object.wardrobeLeaves?'door-open':'cloth',object,.65);updateHiding();
 }
 function updateHiding(){
  if(!poseTransition)return;
  const transition=poseTransition;
  const suspended=!!(manual.active||paused||modal||$('lab-camera-settings').open||isPortrait()||document.hidden||!hasFocus||contextLost);
  // isPaused() includes poseTransition itself; use the actual suspension
  // reasons, not that aggregate. The exit clock is reset on input/lifecycle
  // boundaries, and never advances while genuinely suspended.
  const delta=hideExitDelta(transition,performance.now(),suspended);
  if(suspended)return;
  // Kitty's wardrobe animation is authoritative. Emy may be downstairs,
  // distracting, stuck or joining the closet, but none of those states may
  // stall the player's entrance or prolong exposure to the pursuer.
  transition.elapsed+=delta;
  if(transition.walk){
   const action=wardrobeWalk(transition.elapsed,transition.walk);
   s.x=action.x;s.z=action.z;
   if(action.standing===1){s.crouched=false;s.eye=1.63;}
   if(transition.elapsed<transition.walk.stand+transition.walk.walk)return;
   transition.from={...transition.outside,y:s.y+1.63};
   if(!transition.approached){transition.approached=true;play('door-open',transition.object,.65);}
  }
  transition.entryElapsed=Math.min(HIDE_SECONDS,transition.entryElapsed+delta);
  const frame=hidingFrame({...transition,progress:transition.entryElapsed/HIDE_SECONDS,wardrobe:!!transition.object.wardrobeLeaves});
  s.poseCamera=frame.camera;if(transition.object.wardrobeLeaves)poseFurniture(transition.object,frame.doorAmount);
  if(transition.object.lid){const t=transition.entryElapsed/HIDE_SECONDS;poseTrunk(transition.object.lid,Math.sin(t*Math.PI));}
  if(transition.entryElapsed>=HIDE_SECONDS){
   if(transition.object.wardrobeLeaves)play('door-close',transition.object,.65);
   const {x,z,crouched,eye}=transition.outside;
   Object.assign(s,{x,z,crouched,eye});
   if(transition.entering){s.hidden=hiddenPose(transition.object,transition.outside);s.yaw=transition.inside.yaw;s.pitch=transition.inside.pitch;sound.setTension(.85);say(transition.object.wardrobeLeaves?'Dentro del armario · mira por las rendijas · E o Salir':'Escondida · E o Salir',4);}
   else{s.hidden=null;s.yaw=frame.camera.yaw;s.pitch=0;sound.setTension(.55);say('Has salido con cuidado');}
   // A completed hide transition is a new interaction state. Do not carry
   // the entry debounce or pre-transition camera aim into the exit control.
   lookTarget.yaw=s.yaw;lookTarget.pitch=s.pitch;
   lastInteraction=-Infinity;lastInteractionTarget=null;
   s.poseCamera=null;poseTransition=null;resetInput();saveCheckpoint();if(!isPaused())sound.resume();
  }
 }
 function exitPose(){
  const pose=s.hidden||s.lying;if(!pose)return;
  if(s.hidden){const object=world.objects.find(o=>o.id===s.hidden.objectId);if(object){beginHiding(object,false);return;}}
  const position={x:pose.returnX,z:pose.returnZ};
  let free=null;
  for(const [dx,dz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35],[.5,.5]]){
   const x=position.x+dx,z=position.z+dz;
   if(!blocked(world.boxes,x,s.y,z,.2,1.65)){free={x,z};break;}
  }
  if(!free){say('No hay espacio libre para salir');return;}
  s.x=free.x;s.z=free.z;s.hidden=null;s.lying=false;s.pitch=0;s.eye=s.crouched?1.03:1.63;
  play('hide');say('Has salido');
 }
 function toolFor(target){
  if(!target)return;
  const bag=s.inventory;
  if(target.kind==='vent'&&!target.unlatched&&bag.screwdriver)return 'screwdriver';
  if(target.kind==='hatch'&&target.locked&&bag.redKey)return 'red-key';
  if(target.id==='dormitorio'&&target.locked&&bag.key)return 'key';
  if(target.id==='entrada'&&target.sealed&&events.phase==='escape'&&bag.masterKey)return 'master-key';
  if(target.kind==='piano'&&world.pianoSheet.taken&&!target.scorePlaced)return 'paper';
 }
 let portraitViewer=null,portraitModel=null,portraitFailed=false,portraitLast=0;
 function disposePortrait(){portraitViewer?.destroy();portraitViewer=null;portraitModel=null;portraitFailed=false;root.querySelector('.pad-emy-portrait canvas')?.remove();}
 function syncPortrait(now){
  const visible=padSession.mode==='gamepad'&&emyMenuOpen&&!$('house-emy-menu').hidden&&!manual.active&&!document.hidden&&hasFocus;
  if(!visible){if(portraitViewer||portraitFailed)disposePortrait();return;}
  if(portraitFailed)return;
  if(!portraitViewer){try{const host=root.querySelector('.pad-emy-portrait'),portrait=document.createElement('canvas');host.prepend(portrait);portraitViewer=new EmyPreview(portrait,status=>{const node=root.querySelector('.pad-emy-portrait');if(node)node.dataset.loading=String(!!status);});portraitViewer.yaw=.28;portraitViewer.pitch=-.08;}catch{portraitFailed=true;return;}}
  if(portraitModel!==selectedEmy.id){portraitModel=selectedEmy.id;void portraitViewer.select(portraitModel);}
  if(!reducedMotion.matches&&now-portraitLast>=80){portraitLast=now;portraitViewer.yaw=.28+Math.sin(now*.0013)*.12;portraitViewer.pitch=-.08+Math.sin(now*.0017)*.035;portraitViewer.request();}
 }
 function refreshEmyMenu(){
  for(const [act,id,left] of [['emy:scan','house-emy-scan-cd',emyAbilities.scanCooldown],['emy:map','house-emy-distract-cd',emyAbilities.distractCooldown]]){
   const badge=$(id),button=badge.closest('button');
   button.disabled=left>0;badge.hidden=left<=0;badge.textContent=left>0?Math.ceil(left)+' s':'';
  }
  const stage=emyCompanion?.stage,staying=['stay','distract','distract-recover'].includes(stage),busy=['distract','distract-recover'].includes(stage),stay=$('house-emy-stay');
  if(emyCompanion?.stage!=='following'){
   const distract=$('house-emy-distract-cd');distract.closest('button').disabled=true;
   distract.hidden=false;distract.textContent=emyAbilities.distractCooldown>0?Math.ceil(emyAbilities.distractCooldown)+' s':staying?'Sígueme primero':'No disponible';
  }
  $('house-emy-stay-icon').textContent=staying?'↪':'Ⅱ';
  $('house-emy-stay-title').textContent=staying?'Sígueme':'Quédate aquí';
  $('house-emy-stay-copy').textContent=busy?'Interrumpe la orden; conserva la recarga':staying?'Vuelve a acompañar a Kitty':'Emy esperará en este lugar';
  stay.setAttribute('aria-pressed',String(staying));stay.disabled=!['following','stay','distract','distract-recover'].includes(stage);
  $('house-emy-menu').querySelector('[data-act="emy:pet"]').disabled=busy;
  if(busy)$('house-emy-scan-cd').closest('button').disabled=true;
 }
 function closeEmyMenu(){
  const backToPhone=mapReadOnly;mapReadOnly=false;mapPreview=null;mapReveal=false;
  emyMenuOpen=false;$('house-emy-menu').hidden=true;$('house-emy-map').hidden=true;disposePortrait();clearMiniatureInput();
  resetInput();if(!isSuspended())sound.resume();
  if(backToPhone&&ready&&!isSuspended()&&!s.hidden&&equipment==='phone'){phone.show('home');return;}
  // Return focus to the game action instead of retaining a hidden dialog card.
  if(ready&&!isSuspended())requestAnimationFrame(()=>{
   if(!active||isSuspended()||emyMenuOpen)return;
   const action=$('lab-interact');(action.hidden||action.disabled?canvas:action).focus({preventScroll:true});
  });
 }
 function showPlush(item){
  const toast=$('house-plush-toast'),count=collectedPlushes(world.holiday).length;
  toast.dataset.variant=String(item.index);toast.querySelector('strong').textContent=PLUSH_NAMES[item.index];toast.querySelector('span').textContent=count+' de 3 coleccionables';
  toast.hidden=false;plushNoticeLeft=1.75;if(item.kind==='collectible')rebuild();else renderer.updateVisibility();play('pickup',item);haptics.pulse('puzzle');saveCheckpoint();queueTutorial('collectibles');
 }
 function canPetEmy(target,requireFocus=true){
  const cat=world?.emy;
  if(!s||!cat)return false;
  return (!requireFocus||target?.kind==='emy-cat')&&canLook()&&!phone.open&&!heldNoise&&!s.hidden&&!s.lying&&!s.seated&&!finalCutscene&&!poseTransition&&!['arrival','hide'].includes(events.phase)&&batterySwap===null&&!notePresentation&&!keyTurn&&!!cat&&!cat.hidden&&!cat.dodge&&!(cat.alarm>.55)&&!(emyAbilities.scan>0)&&(!emyCompanion||['following','stay'].includes(emyCompanion.stage))&&Math.abs(s.y-cat.y)<.45&&Math.hypot(s.x-cat.x,s.z-cat.z)<1.35;
 }
 function beginEmyPet(){
  if(!canPetEmy(null,false)){say('Acércate a Emy cuando esté tranquila.');return false;}
  if(petAction>0||world.emy.reaction>0||!petEmy(world.emy))return false;
  cancelEmote({immediate:true});petAction=1;
  const cat=world.emy,requestAt=performance.now();
  const purr=()=>{if(active&&world.emy===cat&&petAction>0&&performance.now()-requestAt<1200&&canPetEmy(null,false)&&!sound.settings.muted)play('cat-purr',cat,1.25);};
  // Emy menu suspends the AudioContext. Do not lose the purr while the
  // close action resumes it asynchronously, or play it after danger.
  if(sound.context?.state==='running'&&!sound.paused)purr();
  else if(!sound.settings.muted)void sound.resume().then(ok=>{if(ok)purr();});
  say('Emy ronronea ♡',3);return true;
 }
 function operateLightSwitch(o){
  const now=performance.now();if(lastInteractionTarget===o.id&&now-lastInteraction<260)return;
  lastInteractionTarget=o.id;lastInteraction=now;handAction=1;switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};
  if(o.kind==='light-switch'){
   const on=toggleCircuit(o.circuit);play('click',o);say(on===null?'Sin corriente · revisa el interruptor general':on?'Luz encendida':'Luz apagada');
  }else{
   const on=toggleHousePower(o);play(on?'latch':'power-cut',o,.85);
   if(!on){world.television.power.on=false;television.sync(false,false);}
   say(on?'Corriente restablecida':'Corriente cortada');
  }
 }
 function currentHeldAction(target,cam=cameraOf(s)){
 const prop=heldNoise;if(!prop)return null;
 if(matchaPrep)return {kind:'matcha-busy',label:matchaPrep.kind==='matcha-scoop'?'Añadiendo matcha…':'Echando leche…'};
 if(prop.drinking||prop.drinkLower>0)return {kind:'matcha-busy',label:'Bebiendo…'};
 if(events.phase!=='hide'&&prop.portableFrame&&target?.id===MATCHA_NOTE_ID&&!target.taken&&!target.concealed&&target.interactable)return {kind:'matcha-note',target,label:'Leer receta secreta'};
  const secret=events.phase!=='hide'&&matchaAction(world,prop,cam,hasRecipe(s));if(secret)return secret;
 const boardAssist=hasRecipe(s)&&isDrinkVessel(prop),at=surfacePlacement(world,prop,cam,boardAssist),board=world.boxes.find(b=>b.id==='matcha-board-counter');
 return resolveHeldAction({prop,target,freePaw:canUseFreePaw(prop),allowed:events.phase!=='hide',
  tap:heldFaucetTarget(world,prop,cam),
  mount:!!(framePlacement(world,prop,cam)||holidayPlacement(world,prop,cam)),
  store:!!fridgePlacement(world,prop,cam),
  surface:!!(faucetPlacement(world,prop,cam)||at),
  board:!!(hasRecipe(s)&&isDrinkVessel(prop)&&board&&at&&Math.abs(at.x-board.x)<board.w/2&&Math.abs(at.z-board.z)<board.d/2&&at.y>board.y),
  floor:!!floorGlassPlacement(world,prop,cam)});
 }
 function showObjectThought(id){
  if(!hasObjectThought(id))return false;
  const unsafe=isPaused()||!!finalCutscene||!!loisDialogue.active||phone.open||!!s.hidden||!!s.lying||remoteInUse()||!!captureShot||lifeNoticeLeft>0||notePresentation||!!matchaPrep||!!matchaActive||!danger.hidden||!$('intruder-speech').hidden||pursuer.available&&['chase','investigate','trail-search','noise-investigate'].includes(pursuer.mode);
  const blocked=unsafe||!!kittyLine&&!kittyLine.narrative&&!kittyLine.inspection;
  const line=objectThought(id,{room:roomAt(s.x,s.z,s.y),phase:events.phase,blocked});
  if(line)kittyLine=line;
  return true;
 }
 function interact(){
   if(s.seated){leaveSeat(s.seated);return;}
  if(loisDialogue.active){runAction('lois:next');return;}
  if(!canLook()||phone.open||finalCutscene)return;
  // Throw is a distinct action from pickup: do not swallow an intentional
  // press of the newly enabled action button during the pickup debounce.
  if(heldNoise&&!s.hidden&&!s.lying){
   const action=currentHeldAction(closestObject(world,s,focus));
   if(action.kind==='matcha-busy')return;
   if(action.kind==='matcha-note'){cancelThrowCharge();collectMatchaNote(action.target);return;}
   if(action.kind==='switch'){cancelThrowCharge();operateLightSwitch(action.target);return;}
   if(action.kind==='matcha-scoop'||action.kind==='matcha-full'||action.kind==='matcha-milk'){
    cancelThrowCharge();const now=performance.now();if(lastInteractionTarget===action.target.id&&now-lastInteraction<420)return;
    lastInteraction=now;lastInteractionTarget=action.target.id;
    if(action.kind==='matcha-full'){say(heldNoise.waterAmount>=matchaWaterLimit(heldNoise)-.005?'Kitty: Ya son tres cucharadas. Ahora falta la leche.':'Kitty: Ya son tres cucharadas. Ahora toca el agua.');return;}
    matchaPrep=beginPreparation(action.kind,heldNoise,action.target);
    if(matchaPrep){handAction=1;play('cloth',action.target,.25);resetInput();}
    return;
   }
   if(action.kind==='tap'){
    cancelThrowCharge();const o=action.target,now=performance.now();
    if(lastInteractionTarget===o.id&&now-lastInteraction<260)return;
    lastInteractionTarget=o.id;lastInteraction=now;
    if(o.on&&canFillVessel(heldNoise)){say('Kitty: Voy a llenar '+(heldNoise.form==='cup'?'la taza.':'el vaso.'));return;}
    o.on=!o.on;handAction=1;switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};play('click',o);
    say(o.on?'Llave de agua abierta':'Llave de agua cerrada');return;
   }
   if(action.kind==='place'){runAction('noise:drop');return;}
   if(action.kind==='examine'){if(!showObjectThought(heldNoise.id))showModal(heldNoise.pictureLabel,`<p>${escapeHTML(heldNoise.text)}</p>`);return;}
   runAction('noise:throw');return;
  }
  const now=performance.now();
  if(s.hidden||s.lying){if(now-lastInteraction<260)return;lastInteraction=now;handAction=1;exitPose();return;}
  const o=closestObject(world,s,focus);if(!o){if(loisTalkTarget()){runAction('lois:talk');return;}say('Acércate a un objeto y míralo para interactuar');return;}
  // Rapid presses on the same target are debounced, not a different object.
  if(lastInteractionTarget===o.id&&now-lastInteraction<260)return;
  lastInteraction=now;lastInteractionTarget=o.id;handAction=1;
  if(events.phase==='hide'&&!['door','hide'].includes(o.kind)){say('¡Busca el armario o agáchate bajo la cama!',2);return;}
  const tool=toolFor(o);
  if(tool&&tool!==equipment)equip(tool);
  if(o.kind==='vent'){
   if(!o.unlatched&&equipment!=='screwdriver'){say(s.inventory.screwdriver?'Equipa el destornillador para quitar los tornillos.':'La rejilla tiene cuatro tornillos. Revisa el cajón del escritorio.');return;}
   if(removeVentCover(o,reducedMotion.matches,equipment)){
    // Once the tool is committed to the grate, it is no longer selectable
    // in the hotbar. Persist the same unlocked state in either motion mode.
    equip('empty');s.inventory.screwdriver=false;phone.setInventory(s.inventory);
    play('latch',o);saveCheckpoint();return;
   }
   if(o.coverAmount<1)return;
   if(emyCompanion?.stage!=='following'){say('Por aquí cabe Emy. Vuelve con ella.');return;}
   const key=world.objects.find(o=>o.id==='key');
   if(requestRibbonKey(emyCompanion,o,key)){o.interactable=false;play('cat',world.emy,.55);}
   return;
  }
  if(o.kind==='seat'){
    if(!canLook()||s.hidden||s.lying||heldNoise||phone.open||finalCutscene||cinematic||poseTransition||emyShot||events.phase==='hide'||batterySwap!==null||keyTurn||!seatApproach(world,s,o.seat)){say('Acércate al frente del sofá para sentarte.');return;}
    if(pursuer.available&&(pursuer.mode==='chase'||Math.abs(pursuer.y-s.y)<.5&&Math.hypot(pursuer.x-s.x,pursuer.z-s.z)<2.8)){say('No es seguro sentarse ahora.');return;}
    cancelEmote({immediate:true});resetInput();s.seated=beginSeat(s,o.seat);play('cloth',o,.45);return;
   }
   if(o.kind==='emy-cat'){
   if(Math.hypot(s.x-o.x,s.z-o.z)>1.45||Math.abs(s.y-world.emy.y)>1.5){say('Acércate un poco a Emy');return;}
   emyMenuOpen=true;releaseMouse();resetInput();sound.pause();$('house-emy-menu').hidden=false;
   $('house-emy-map').hidden=true;$('house-emy-name').hidden=true;refreshEmyMenu();
   $('house-emy-menu').querySelector('button.emy-card:not(:disabled)')?.focus({preventScroll:true});
   if(events.phase!=='hide')tutorial('emy');
   return;
  }else if(o.kind==='noise-prop'){
   if(batterySwap!==null){say('Termina de cambiar la pila antes de recoger el objeto.');return;}
   rememberEnvironmentalProps([o]);
    if(grabNoiseProp(o)){propRelease=null;heldNoise=o;previousToolTarget=null;autoUseTarget=null;cancelEmote({immediate:true});play('pickup',o);if(o.portableFrame){say('Cuadro retirado. Puedes examinarlo, dejarlo o volver a colgarlo.',3);showObjectThought(o.id);}else{say(o.label.replace('Recoger','Recogiste')+'. '+throwableHint(padSession.mode),3);tutorial('throw');}}
   return;
  }else if(o.kind==='holiday-switch'){
   if(!housePowered(world.lights.power)){say('Sin corriente · revisa el interruptor general');return;}
   o.tree.on=!o.tree.on;play('click',o);saveCheckpoint();return;
  }else if(o.kind==='gift'){
   if(beginGift(world.holiday,reducedMotion.matches)){play('cloth',o);handAction=1;}return;
  }else if(o.kind==='collectible'){
   if(collectPlush(world.holiday,o))showPlush(o);return;
  }else if(o.kind==='light-switch'){
   const on=toggleCircuit(o.circuit);switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};play('click',o);
   say(on===null?'Sin corriente · revisa el interruptor general':on?'Luz encendida':'Luz apagada');
  }else if(o.kind==='power-switch'){
   const on=toggleHousePower(o);switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};play(on?'latch':'power-cut',o,.85);
   if(!on){world.television.power.on=false;television.sync(false,false);}
   say(on?'Corriente restablecida':'Corriente cortada');
  }else if(o.kind==='rug'){
   if(o.hatch.amount>0||o.hatch.open){say('Cierra la trampilla antes de volver a cubrirla');return;}
   o.aside=!o.aside;o.hatch.concealed=true;play('cloth',o);
  }else if(o.kind==='hatch'){
   if(rcTrap.closed){say('El pestillo tiembla. Es hora de salir.');return;}
   if(o.amount!==Number(o.open))return;
   if(puzzle.rescued&&louis?.phase==='hidden'&&o.open&&!rcTrap.armed){
    rcTrap.armed=true;saveCheckpoint();say('Trampa preparada. Atrae al secuestrador al fondo del túnel. La escotilla se cerrará cuando alcance el auto.',7);play('latch',o);return;
   }
   if(rcTrap.armed&&!rcTrap.closed){say('La trampa está preparada. Lleva el auto al fondo del túnel y deja que el secuestrador lo alcance.',5);return;}
   if(s.y<-.04||inHatch(s.x,s.z,.14)){say('Apártate del borde para mover la trampilla');return;}
   if(o.locked){
    if(!s.inventory.redKey){play('latch',o);say('Candado rojo · busca la llave en el compartimento del piano',4);return;}
    keyTurn={kind:'red-key',time:0};o.locked=false;s.inventory.redKey=false;if(equipment==='red-key')equip('empty');phone.setInventory(s.inventory);
    for(const chain of o.chains)chain.hiddenGeometry=true;
    renderer.updateVisibility();play('latch',o);
   }
   o.open=!o.open;
   if(o.open&&emyCompanion&&!emyCompanion.stage.startsWith('trunk')&&sendEmyToTrunk(emyCompanion))caption('Emy busca refugio en el estudio mientras Kitty baja.');
   if(reducedMotion.matches&&(!o.open||!emyOccupiesHatch(emyCompanion)))poseHatch(o,Number(o.open));
   play(o.open?'door-open':'door-close',o,.85);
  }else if(o.kind==='curtain'){
    if(toggleCurtain(o,reducedMotion.matches)){
     switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};
     play('curtain-slide',o,.50);
     noticeEnvironmentalEvent(emyCompanion,world,{x:o.x,y:o.y,z:o.z,floor:s.y},'curtain');
     windowPeek=o.open&&!reducedMotion.matches?{curtain:o,age:0,x:s.x,z:s.z,yaw:s.yaw,pitch:s.pitch}:null;
     if(o.open)say('La ventana está tapiada con tablas.',2.2);else say('Cortina cerrada',1.2);
    }return;
   }else if(o.kind==='tap'){
   o.on=!o.on;handAction=1;switchAction=1;switchTarget={x:o.x,y:o.y,z:o.z};if(o.water&&!o.flow)o.water.y=o.on?1.01:-100;play('click',o);say(o.on?'Llave de agua abierta':'Llave de agua cerrada');
  }else if(o.kind==='door'||o.kind==='cupboard'){
   if(o.id==='salon'&&!o.open&&emyCompanion?.stage==='waiting'&&beginEmyShot(o))return;
   if(o.id==='entrada'&&o.sealed&&events.phase==='escape'){
    if(!s.inventory.masterKey){say('Necesitas la llave maestra que cuelga junto a Louis.',5);play('latch',o);return;}
    const opened=animateFurniture(o,true,{player:s,reducedMotion:reducedMotion.matches});
    if(!opened.started)return;
    keyTurn={kind:'master-key',time:0};o.sealed=false;
    // Let the trap buy time. Its latch gives way as Kitty unlocks the exit.
    world.hatch.open=true;poseHatch(world.hatch,1);play('latch',world.hatch);
    for(const box of world.boxes)if(box.id.startsWith('entry-padlock'))box.hiddenGeometry=true;
    renderer.updateVisibility();play('unlock',o);saveCheckpoint();say('La llave maestra abrió la salida.');
    return;
   }
   if(demo&&o.id==='dormitorio'&&!canOpenBedroom(puzzle)){say(housePuzzleHint(puzzle,'bedroom'),4);play('latch',o);return;}
   if(o.sealed||o.locked&&!s.inventory.key){say(o.sealed?'Cerró la puerta con un candado. Busca otra salida.':'La puerta tiene un pequeño candado. Busca una llave.');play('latch',o);return;}
    const opening=o.motion?o.motion.target===0:!o.open;
    if(o.id==='fridge'&&!opening&&world.noiseProps?.some(p=>p.fridgeSlot&&p.placementMotion)){say('Espera a que el objeto quede apoyado.');return;}
    const result=animateFurniture(o,opening,{player:s,reducedMotion:reducedMotion.matches,actors:doorActors(true)});
    if(!result.started){if(result.reason==='blocked'&&o.kind==='cupboard')say('Aparta los objetos o deja espacio frente al mueble.',2);return;}
    if(o.id==='dormitorio'&&opening&&o.locked){keyTurn={kind:'key',time:0};o.locked=false;s.inventory.key=false;if(equipment==='key')equip('empty');phone.setInventory(s.inventory);}
    if(demo&&o.id==='dormitorio'&&opening&&result.complete)puzzle=puzzleEvent(puzzle,'door');
    play(o.kind==='cupboard'?(opening?'fridge-open':'fridge-close'):opening?'door-open':'door-close',o);
    say(o.kind==='cupboard'?(opening?'Refrigerador abierto':'Refrigerador cerrado'):(opening?'Abriendo puerta…':'Cerrando puerta…'));
  }else if(o.kind==='drawer'){
   const keyDrawer=demo&&o.id==='drawer';
    const opening=o.motion?o.motion.target===0:!o.open;
    const result=animateFurniture(o,opening,{player:s,reducedMotion:reducedMotion.matches,actors:doorActors(true)});
    if(!result.started){if(result.reason==='blocked')say('Deja un poco de espacio delante del cajón.');return;}
    if(keyDrawer&&opening){puzzle=puzzleEvent(puzzle,'drawer');world.objects.find(k=>k.id==='key').taken=puzzle.key;say(puzzle.key?'Ya guardaste la llave en la mochila.':emyCompanion?'Los arañazos llegan hasta la rejilla del conducto.':'Abriendo el cajón… una llave con un lazo.',3);}
    else if(o.id==='landing-cabinet'&&opening&&!s.inventory.torch)say('Hay una linterna sobre el mueble.');
    else say(opening?'Abriendo cajón…':'Cerrando cajón…');
    play(opening?'drawer-open':'drawer-close',o);
  }else if(o.kind==='battery'){o.taken=true;s.inventory.batteries++;renderer.updateVisibility();play('pickup',o);say('Pila guardada en la mochila');}
  else if(o.kind==='screwdriver'){o.taken=true;s.inventory.screwdriver=true;phone.setInventory(s.inventory);equip('screwdriver');renderer.updateVisibility();play('pickup',o);saveCheckpoint();return;}
  else if(o.kind==='flashlight'){o.taken=true;s.inventory.torch=true;s.flashlight=true;phone.setInventory(s.inventory);equip('flashlight');renderer.updateVisibility();play('pickup',o);say('Linterna guardada');}
  else if(o.kind==='key'){
   if(o.master){o.taken=true;s.inventory.masterKey=true;phone.setInventory(s.inventory);renderer.updateVisibility();play('pickup',o);say('Llave maestra guardada');saveCheckpoint();return;}
   o.taken=true;if(o.red)s.inventory.redKey=true;else{s.inventory.key=true;if(demo)puzzle=puzzleEvent(puzzle,'key');}phone.setInventory(s.inventory);renderer.updateVisibility();play('pickup',o);say(o.label+' obtenida');
  }
  else if(o.kind==='note'){
   if(o.id===MATCHA_NOTE_ID){collectMatchaNote(o);return;}
   o.taken=true;
   const note={id:o.id,label:o.label,text:o.text};
   if(o.mirrored){
    mirrorSafe.collect();
    s.inventory.pendingNote=note;
    equipmentBeforeNote=equipment==='paper'?'empty':equipment;
    equip('paper');
    say('Nota equipada · puedes observarla en tu mano',4);
   }else{
    s.inventory.notes.push(note);
    if(demo&&o.id==='note-hall')puzzle=puzzleEvent(puzzle,'note');
    showNote(o);
   }
   phone.setInventory(s.inventory);renderer.updateVisibility();play('note',o);
  }
  else if(o.kind==='rc-car'){
   if(demo&&(!scenario||scenario.milestone)&&rc.mode==='packed'&&!['rc-setup','escape'].includes(events.phase)){say('Podrás usar el auto cuando Louis esté a salvo detrás del mesón.');return;}
   if(rc.mode==='packed'||recoverRC(rc)){
    rc.mode='packed';o.taken=true;o.interactable=false;syncRCObject(rc);s.inventory.rc=true;
    phone.setInventory(s.inventory);equip('rc');rebuild();play('pickup',o);
    say('Auto de carreras rosa y tablet guardados como un solo objeto. Pulsa USAR.',4);tutorial('rc');
   }
  }
  else if(o.kind==='piano')openPiano(o);
  else if(o.kind==='safe')showSafe(o);
  else if(o.kind==='television'){
   if(!housePowered(world.lights.power)){say('La tele no tiene corriente');return;}
   o.power.on=!o.power.on;
   television.sync(o.power.on,true);
   play(o.power.on?'tv-static':'click',world.television);
  }
  else if(o.id==='record-player'){
   if(roomAt(s.x,s.z,s.y)!=='Sala de música')return;
   if(!altarVisit.inside)advanceAltarVisit(altarVisit,{inside:true,near:true,dt:0});
   if(activateAltarRecord(altarVisit)){
    play('altar-record',o,1.1);caption('La aguja raspa el vinilo. Una melodía desafinada se repite.');
    if(demo&&playAltarSecret(secretAltar)){
     s.inventory.notes.push({...ALTAR_REWARD});phone.setInventory(s.inventory);saveAltarDiscovery();
     haptics.pulse('puzzle');showModal(ALTAR_REWARD.label,`<p>${escapeHTML(ALTAR_REWARD.text)}</p><p>✧ Secreto descubierto · recuerdo añadido a la mochila.</p>`);
    }else if(secretAltar.unlocked)say('Kitty: Ya soy socia oficial de este club tan raro.',4);
     else{say('La misma parte, una y otra vez…',4);showObjectThought(o.id);}
   }else{say('La aguja sigue en el mismo surco.',2);showObjectThought(o.id);}
   return;
  }
  else if(o.kind==='picture'||o.kind==='inspect'){
   if(demo&&inspectAltarSecret(secretAltar,o.id))saveAltarDiscovery();
   play('click',o);if(!showObjectThought(o.id))showModal(o.label,`<p>${escapeHTML(o.text)}</p>`);
  }else if(o.kind==='rescue'){
   if(demo&&!s.inventory.masterKey){say('La llave de la salida cuelga al lado de Louis. Llévala contigo.',4);return;}
   if(demo&&!canRescue(puzzle)){say(housePuzzleHint(puzzle,'rescue'),4);return;}
   if(demo&&config.entry!=='rescue'&&events.phase!=='evaded'){say('Primero despista al perseguidor para que puedan salir.',4);return;}
   puzzle=puzzleEvent(puzzle,'rescue');o.taken=true;
   if(demo){
    // The waiting captive is ALREADY the rigged Photo-A companion.
    // Reuse that actor instead of spawning a second Louis during untying:
    // both phases draw the same face texture, rig and body mesh.
    const captive=world.objects.find(item=>item.id==='captive-louis');
    const rescued=createLouisEscape(world);
    louis=captive?Object.assign(captive,rescued):rescued;
    loisShotDirector=createLoisShotDirector();
    if(!captive)world.objects.push(louis);
    events.phase='rc-rescue';sound.setThreat(false);
    phone.close();resetInput();rebuild();play('cloth',o);play('pickup',o);
    say('Kitty se arrodilla junto a Louis para soltar las cuerdas. Mantén silencio…',4);
   }else{
    // Non-demo rescue still hides the captive, without leaving a ghost actor.
    const captive=world.objects.find(item=>item.id==='captive-louis');
    if(captive)captive.taken=true;
    for(const box of world.boxes)if(box.id.startsWith('captive-rope-'))box.hiddenGeometry=true;
    rebuild();phone.close();resetInput();pursuer.reset();sound.setThreat(false);
    if(!events.complete())events.phase='safe';
    play('cloth',o);play('pickup',o);
    showModal('¡Louis está a salvo!', '<p>Kitty le suelta las manos. Louis murmura: «Sabía que ibas a venir».</p>',[[config.onRescue?'Terminar el juego':exitLabel,config.onRescue?'finish':'exit']]);
   }
  }
  else if(o.kind==='bed'){
   s.lying={returnX:o.returnX,returnZ:o.returnZ};s.x=o.x;s.z=o.z-.25;s.pitch=-.08;
   play('bed',o);say('Te has acostado. Pulsa USAR para levantarte.');
  }else if(o.kind==='hide'){
   beginHiding(o,true);
  }
  if(CHECKPOINT_INTERACTIONS.has(o.kind))saveCheckpoint();
 }
 function ownedInspectionObjects(){
  const inv=s.inventory;
  return world.objects.filter(o=>o.kind==='key'?(o.master?inv.masterKey:o.red?inv.redKey:inv.key):
   o.kind==='battery'?inv.batteries>0&&o.taken&&o===world.objects.find(v=>v.kind==='battery'&&v.taken):
   o.kind==='flashlight'?inv.torch:o.kind==='screwdriver'?inv.screwdriver:o.kind==='rc-car'?inv.rc&&rc.mode==='packed':false);
 }
 function openInspection(object,body='',back='bag'){
  if(!object||events.phase==='hide'||captureShot||finalCutscene)return;
  const mesh=inspectionMesh(object);
  if(!mesh){showModal(object.label,body,[[back==='bag'?'Volver a la mochila':'Cerrar',back]]);return;}
  if(!isPaused())play('inspect-cloth',null,.4);
  showModal(object.label,'<div class="inspect-layout">'+inspectionHTML(!desktop.matches)+(body?'<div class="inspect-reading">'+body+'</div>':'')+'</div>',[[back==='bag'?'Volver a la mochila':'Cerrar',back]]);
  dialog.classList.add('house-inspection-dialog');
  inspection=mountInspection(dialog,mesh);
 }
 function collectMatchaNote(o){
  if(!o||o.taken||o.concealed||hasRecipe(s))return;
  o.taken=true;o.interactable=false;o.concealed=true;o.box.y=-100;
  s.inventory.notes.push({id:o.id,label:o.label,text:o.text});phone.setInventory(s.inventory);renderer.updateVisibility();play('note',o);
  saveCheckpoint();say('Kitty: ¿Matcha secreto? Voy a buscar los ingredientes en la cocina.',4);showNote(o);
 }
 function showNote(note,back='close'){
  if(note.id===NEWSPAPER_ID){showModal(NEWSPAPER_TITLE,newspaperHTML(),[[back==='bag'?'Volver a la mochila':'Cerrar',back]]);dialog.querySelector('.lab-paper').classList.add('newspaper-modal');return;}
  const original=world.objects.find(o=>o.id===note.id);
  if(original?.mirrored){showMirrorNote(back);return;}
  openInspection({...original,id:note.id,kind:'note',label:note.label},`<p class="house-note-sheet">${escapeHTML(note.text)}</p>`,back);
 }
 function placePianoScore(){
  const {piano:instrument,pianoSheet}=world;
  if(instrument.scorePlaced||!pianoSheet.taken||
   roomAt(s.x,s.z,s.y)!==roomAt(instrument.x,instrument.z,instrument.y)||
   Math.hypot(s.x-instrument.x,s.z-instrument.z)>1.95)return;
  equip('paper');setPianoScore(instrument,true);
  sound.preparePiano();
  play('cloth',instrument);say('Kitty colocó la partitura en el atril.');
 }
 function openPiano(object){
  if(!['explore','evaded','escape'].includes(events.phase)){say('Ahora no conviene hacer ruido.');return;}
  placePianoScore();
  showModal('Piano antiguo',`<div class="piano-sheet-ui"><div class="piano-title">${object.scorePlaced?'Mia &amp; Sebastian’s Theme':'Piano libre'} <span class="piano-page-label"></span></div>
   <div class="piano-score" role="img" aria-label="Partitura"></div><div class="piano-time" aria-hidden="true"><i></i></div>
   <div class="piano-keys">${pianoKeyboard()}</div><div class="piano-qte" aria-label="Reto de ritmo"><div class="piano-qte-top"><strong>Sigue el ritmo</strong><span data-qte-count></span></div><div class="piano-qte-notes" data-qte-notes></div><div class="piano-qte-timing"><i data-qte-window></i><b data-qte-cursor></b></div><div class="piano-qte-status" data-qte-status></div><small>✕ ○ □ △ · Pulsa al entrar en la zona rosa · OPTIONS para levantarte</small></div><div class="piano-pad-help"><span><kbd>← →</kbd> Elegir nota</span><span><kbd>↑ ↓</kbd> Saltar 3 notas</span><span><kbd>L1 / R1</kbd> Cambiar nota</span><span><kbd>✕</kbd> Tocar</span><span><kbd>○</kbd> Levantarse</span></div></div><output class="piano-result" aria-live="polite"></output>`,
   [['Levantarse','close']]);
  piano=new PianoSession(object,dialog,sound,saveCheckpoint);
  sound.preparePiano();
  s.poseCamera=object.seat;dialog.classList.add('house-piano-dialog');
 }
 function pianoRunning(){return !paused&&hasFocus&&!document.hidden&&!isPortrait()&&!contextLost&&!$('lab-camera-settings').open;}
 function playPiano(index){
  if(piano&&pianoRunning()&&!piano.isQte())piano.press(index,performance.now());
 }
 function showMirrorNote(back='close'){
  showModal('Nota con escritura extraña',`<div class="house-note-sheet mirror-note-paper"><span class="mirror-note-writing" aria-hidden="true">${SAFE_CODE}</span><span class="mirror-note-description">Cuatro cifras escritas al revés.</span></div>${mirrorSafe.revealed?`<p class="mirror-note-reading">Lectura del espejo: <strong>${SAFE_CODE}</strong></p>`:'<p>Las marcas parecen tener sentido desde otro punto de vista.</p>'}`,[['Volver',back]]);
  dialog.querySelector('.lab-paper').classList.add('mirror-note-modal');
 }
 function showSafe(object){
  if(mirrorSafe.opened){
   // Unlocking is permanent, even if an actor obstructed the door and the
   // furniture controller returned it to the closed position.
   if(object.amount<.98||object.motion){
    if(object.motion){
     if(object.motion.blockedFor>=.65&&object.motion.target===0){
      const result=animateFurniture(object,true,{player:s,reducedMotion:reducedMotion.matches,actors:doorActors(true)});
      if(result.started){play('safe-open',object);say('Abriendo la caja…');return;}
     }
     say('Espera a que la puerta quede libre.');return;
    }
    const result=animateFurniture(object,true,{player:s,reducedMotion:reducedMotion.matches,actors:doorActors(true)});
    if(result.started){play('safe-open',object);say('Abriendo la caja…');}
    else say('Deja un poco de espacio delante de la caja.');
    return;
   }
   showModal('Dentro de la caja fuerte',world.pianoSheet.taken?'<p>La caja está vacía.</p>':'<p>Dentro hay una partitura doblada.</p>');return;
  }
  if(object.motion){say('La caja se está abriendo…');return;}
  activeSafe=object;safeInput='';
  showModal('Caja fuerte','<p class="safe-instruction">Introduce la combinación de cuatro cifras.</p><output id="safe-code" class="safe-code" aria-label="Combinación introducida" aria-live="polite">· · · ·</output><div class="safe-keypad" role="group" aria-label="Teclado de la caja fuerte">'+[1,2,3,4,5,6,7,8,9,'clear',0,'back'].map(n=>`<button data-act="safe:${n}"${n==='back'?' aria-label="Borrar última cifra"':n==='clear'?' aria-label="Borrar combinación"':''}>${n==='clear'?'C':n==='back'?'⌫':n}</button>`).join('')+'</div><p id="safe-feedback" class="safe-feedback" role="status"></p>',[['Abrir caja','safe:submit'],['Cerrar','close']]);
  dialog.querySelector('.lab-paper').classList.add('safe-paper');
 }
 function safeAction(action){
  if(modal!=='Caja fuerte'||!activeSafe)return;
  const feedback=$('safe-feedback'),uiSound=(kind,digit=0)=>sound.safeKeypad(kind,digit,()=>active&&!contextLost&&hasFocus&&!document.hidden&&(modal==='Caja fuerte'||kind==='success'));
  if(action==='submit'){
   if(safeInput.length!==4){uiSound('error');feedback.textContent='Faltan cifras: la combinación tiene cuatro.';return;}
   if(demo&&(!scenario||scenario.milestone)&&!mirrorSafe.revealed){uiSound('error');feedback.textContent='Primero descifra la nota frente al espejo del baño.';return;}
   const object=activeSafe,result=mirrorSafe.submit(safeInput,()=>animateFurniture(object,true,{player:s,reducedMotion:reducedMotion.matches,actors:doorActors(true)}).started);
   if(result==='wrong'){uiSound('error');safeInput='';feedback.textContent='La combinación no coincide. Puedes volver a intentarlo.';play('latch',object);}
   if(result==='blocked'){uiSound('error');feedback.textContent='Deja un poco de espacio delante de la caja para abrirla.';return;}
   if(result==='opened'){
    if(demo)puzzle=puzzleEvent(puzzle,'symbol');
     syncSafeContents();saveCheckpoint();
    modalClose();uiSound('success');play('keys',object);play('safe-open',object);say('Caja abierta · recoge la partitura',4);return;
   }
  }else{feedback.textContent='';if(action==='clear'){safeInput='';uiSound('erase');}else if(action==='back'){safeInput=safeInput.slice(0,-1);uiSound('erase');}else if(/^\d$/.test(action)&&safeInput.length<4){safeInput+=action;uiSound('digit',Number(action));}}
  $('safe-code').textContent=(safeInput+'····').slice(0,4).split('').join(' ');
 }
 function bag(){
  const notes=s.inventory.notes.map(n=>`<button class="lab-note" data-act="read" data-id="${escapeHTML(n.id)}">✉ ${escapeHTML(n.label)} ↗</button>`).join('')||'<p>Aún no hay notas guardadas.</p>';
  const inspectItems=ownedInspectionObjects().map(o=>`<button class="lab-note" data-act="inspect-item" data-id="${escapeHTML(o.id)}">Examinar · ${escapeHTML(o.label)}</button>`).join('');
  const actions=[['Cerrar mochila','close']];
  const charge=Math.ceil(s.battery);
  if(!heldNoise&&charge<100&&s.inventory.batteries>0)actions.unshift(['Usar pila (hasta +'+SPARE_CHARGE+'%)','recharge']);
  showModal('Mi mochila',`<p><b>Recuerdos:</b> ${collectedPlushes(world.holiday).length} de 3 peluches</p><p><b>Auto RC:</b> ${s.inventory.rc?'Auto y tablet listos':'Sin recoger'}</p><p><b>⚿ Llave:</b> ${s.inventory.key?'Llave con lazo · abre el dormitorio':'Sin llave con lazo'}</p>${s.inventory.masterKey?'<p><b>Llave maestra</b> · Abre la puerta principal</p>':''}<p><b>Linterna:</b> ${charge}% · <b>Pilas de repuesto:</b> ${s.inventory.batteries}</p><div class="lab-note-list">${notes}${inspectItems}</div>`,actions);
 }
 function startBatterySwap(){
  if(heldNoise){say('Lanza primero el objeto que llevas.');return false;}
  if(batterySwap!==null||!s.inventory.torch||s.inventory.batteries<1||Math.ceil(s.battery)>=100||s.hidden||s.lying)return false;
  s.inventory.batteries--;
  batterySwap=0;
  play('click');say('Cambiando pila…');
  return true;
 }
 function recharge(){
  if(!startBatterySwap())return;
  modalClose();
  equip('flashlight');
 }
 function updateBatterySwap(dt){
  if(batterySwap===null||isPaused()||phone.open||events.phase==='arrival')return;
  const before=batterySwap;
  batterySwap+=dt;
  if(before<BATTERY_SWAP_SECONDS*.68&&batterySwap>=BATTERY_SWAP_SECONDS*.68)play('click');
  if(batterySwap<BATTERY_SWAP_SECONDS)return;
  s.battery=Math.min(100,s.battery+SPARE_CHARGE);
  batterySwap=null;
  saveCheckpoint();
  play('light');say('Pila cambiada · '+Math.ceil(s.battery)+'%');
 }
 function drainFlashlight(dt){
  const before=s.battery;
  s.battery=Math.max(0,before-dt*FLASH_DRAIN);
  if(!s.battery&&!startBatterySwap()){s.flashlight=false;play('light');say('La linterna se apagó · busca una pila o un interruptor.',5);}
  else if(before>FLASH_LOW&&s.battery<=FLASH_LOW)say('Batería baja · quedan '+FLASH_LOW+'%',4);
 }
 function saveForPause(){
  if(!checkpointStore)return 'unavailable';
  const stable=canSaveOnPause({ready,phase:events.phase,cinematic,emyShot,poseTransition,captureShot,finalCutscene,matchaPrep,matchaPunch,loisShotDirector,remote:remoteInUse(),held:heldNoise||propRelease,threat:pursuer.mode==='chase',caught:pursuer.caught});
  const result=stable?saveCheckpoint(true):undefined;
  if(result==='written'||result==='unchanged')return 'saved';
  if(result==='conflict'||result==='finished')return 'conflict';
  const status=checkpointStore.checkpointStatus?.()??'unavailable';
  return result==='unavailable'&&status==='saved'?'previous':status;
 }
 let backgroundPause=false;
 function openPause(){
  if(!ready||contextLost||handoffFinishing||manual.active||captureShot||modal&&modal!=='Pausa')return false;
  if(modal==='Pausa')return true;
  paused=true;haptics.stop();releaseMouse();if(emyMenuOpen)closeEmyMenu();phone.close();$('lab-camera-settings').open=false;
  const saveStatus=saveForPause();
  const saveMessage={saved:'Se conserva el último punto seguro de esta partida.',previous:'No se pudo guardar este avance. Puedes continuar desde el punto seguro anterior.',conflict:'La partida cambió en otra sesión. Este avance no se guardó.',none:'Esta partida aún no tiene un punto seguro guardado.',unavailable:'El guardado no está disponible en esta sesión.'};
  const brightnessControl=`<label class="pause-brightness">Brillo <output data-brightness-value aria-live="polite">${options.brightness}%</output><input data-setting="brightness" aria-label="Brillo de la casa" type="range" min="${BRIGHTNESS_MIN}" max="${BRIGHTNESS_MAX}" step="${BRIGHTNESS_STEP}" value="${options.brightness}"></label>`;
  sound.pause();showModal('Pausa',(campaignPause?
   '<div class="campaign-pause-copy"><small>VALETEAMO · LA CASA</small><p>Tu aventura está en pausa.</p><p>'+ saveMessage[saveStatus]+'</p></div>':
   '<p>El tiempo de la casa y sus sonidos se han detenido.</p>')+brightnessControl,
   [['Continuar','resume'],...(scenario?.v5==='look'?[['Onírico A05','v5-look-a05'],['Terror A02','v5-look-a02']]:[]),...(scenario?.v5?[['Reiniciar prueba','reset']]:[]),...(campaignPause?[['Controles y ajustes','pause-settings']]:[]),['Calibrar mando','pad-calibrate'],[exitLabel,campaignPause?'pause-exit':'exit']]);
  return true;
 }
 function togglePause(){if(modal==='Pausa'){paused=false;modalClose();resumeHouseAudio();return;}openPause();}
 function resumeFromBackground(){
  if(backgroundPause){if(openPause())backgroundPause=false;else if(!ready||contextLost||handoffFinishing)backgroundPause=false;}
  resumeHouseAudio();
 }
 const inBathroom=()=>roomAt(s.x,s.z,s.y)==='Baño';
 function useEquipment(){
  if(heldNoise){say('Lanza primero el objeto que llevas.');return;}
  if((s.hidden||s.lying)&&equipment!=='phone')return;
  if(equipment==='rc'){
   if(!deployRC(rc,s,world)){say('Necesitas un suelo libre para colocar el auto.');return;}
   cancelEmote({immediate:true});releaseMouse();resetInput();
   equipment='rc-tablet';equipmentAge=0;phone.equip('rc');
   rebuild();play('cloth');
   return;
  }
  if(equipment==='phone'&&!noteLift){releaseMouse();cancelEmote();phone.show(phone.unreadCount?'messages':phone.postprocessingPreview&&!phone.postprocessingPreview.hidden?'postprocessing':'home');resetInput();}
  if(equipment==='paper'){const note=s.inventory.pendingNote??s.inventory.notes.at(-1);if(note?.id==='mirror-note')showMirrorNote();else if(note)showNote(note);}
  if(equipment==='flashlight')toggleFlash();
 }
 async function previewAudio(kind){
  const mixer=root.querySelector('.house-mixer');
  if(!await sound.start()||!active)return;
  if(!$('lab-camera-settings').open||!mixer.open){if(isSuspended())sound.pause();return;}
  audioPreview=true;
  sound.stopEmote();
  sound.recordings?.setMood(kind==='music'?'tension':kind==='ambient'?'ambient':sound.threat?'tension':'ambient');
  if(kind==='capture-reveal')sound.captureCue(kind);
  else if(kind==='danger-alert')sound.playDangerAlert();
  else if(kind==='six-seven')sound.emote(kind,EMOTES.find(emote=>emote.id===kind).duration);
  else if(kind==='notification')sound.sequence(kind);
  else if(kind!=='ambient'&&kind!=='music')play(kind==='master'||kind==='effects'?'door-open':kind);
 }
 async function copyMix(){
  const field=root.querySelector('.mixer-export'),status=root.querySelector('.mixer-status');
  field.value=JSON.stringify({settings:sound.settings,output:sound.meter(),recordings:Object.fromEntries(sound.recordings?.calibration??[])},null,2);
  try{await navigator.clipboard.writeText(field.value);field.hidden=true;status.textContent='Mezcla copiada.';}
  catch{field.hidden=false;field.select();status.textContent='Copia los valores seleccionados.';}
 }
 function drawEmyMiniature(){
  const host=$('house-emy-miniature');if(!host||$('house-emy-map').hidden)return;
  const lockedIds=Object.keys(mapUnavailable);
  const markers=miniatureMarkers({x:s.x,y:s.y,z:s.z},{x:world.emy.x,y:world.emy.y,z:world.emy.z,hidden:world.emy.hidden},
   pursuer.snapshot(),!mapReadOnly&&emyAbilities.scan>0&&pursuer.available&&renderer.lastScanOutline);
  host.innerHTML=miniatureSVG(world,miniatureView,{floor:emyMapFloor,selectedId:emyMapSelected,lockedIds,markers,route:mapPreview,readOnly:mapReadOnly,reveal:reducedMotion.matches?false:mapReveal});mapReveal=false;
  const legend=$('house-emy-mini-legend');
  if(legend){
   const ids=new Set([...host.querySelectorAll('[data-marker]')].map(el=>el.dataset.marker));
   const entries=[['kitty','K','Kitty'],['emy','E','Emy'],['threat','!','Amenaza']].filter(([id])=>ids.has(id));
   const html=entries.map(([id,symbol,label])=>'<span class="mini-legend-item '+id+'"><b>'+symbol+'</b> '+label+'</span>').join('');
   if(legend.dataset.markers!==html){legend.dataset.markers=html;legend.innerHTML=html||'Toca o desliza la lista ↓';}
  }
 }
 const mapPointers=new Map();let mapDragged=false,mapSuppressUntil=0,mapRedraw=0,mapUnavailable={},mapRejected={},mapValidation=new Map(),mapPreview=null,mapReadOnly=false,mapReveal=false,mapTouchTap=null;
 function scheduleMiniature(){if(!mapRedraw)mapRedraw=requestAnimationFrame(()=>{mapRedraw=0;drawEmyMiniature();});}
 function clearMiniatureInput(){
  const ids=[...mapPointers.keys()];mapPointers.clear();mapTouchTap=null;
  for(const id of ids)releaseCapture(mapPanel,id);
  if(mapRedraw)cancelAnimationFrame(mapRedraw);mapRedraw=0;mapDragged=false;
 }
 const mapPanel=$('house-emy-map');
 mapPanel.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#house-emy-miniature')||e.button!==0||mapPanel.hidden)return;
  if(mapPointers.size>=2)return;
  if(!mapPointers.size){mapDragged=false;mapSuppressUntil=0;}
  const room=e.target.closest('[data-act^="emy:room:"]')?.dataset.act??null;
  mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,room,touch:e.pointerType==='touch'});
  // Stationary touch stays on the SVG. Transfer capture only when dragging
  // or pinching, before redrawing. Safari may cancel early transfers.
  if(mapPointers.size===2){mapDragged=true;for(const id of mapPointers.keys())capture(mapPanel,id);}
 },{signal,passive:false});
 window.addEventListener('pointermove',e=>{
  const p=mapPointers.get(e.pointerId);if(!p||mapPanel.hidden)return;
  if(e.pointerType==='mouse'&&!(e.buttons&1)){mapPointers.delete(e.pointerId);releaseCapture(mapPanel,e.pointerId);return;}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(!mapDragged&&Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<5)return;
  mapDragged=true;capture(mapPanel,e.pointerId);
  const other=[...mapPointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
  if(other){
   const before=Math.hypot(p.x-other.x,p.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
   // Ignore the singular distance when fingers cross; incremental ratios
   // keep zoom smooth and allow reversing immediately at either zoom limit.
   if(before>=12&&after>=12)miniatureView=changeMiniatureView(miniatureView,{zoom:after/before});
  }else miniatureView=changeMiniatureView(miniatureView,{yaw:dx*.009,pitch:-dy*.007});
  p.x=e.clientX;p.y=e.clientY;scheduleMiniature();e.preventDefault();
 },{signal,passive:false});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{
  // Safari/Chrome emit lostpointercapture from the original SVG child
  // when ownership transfers to the dialog. That is NOT the gesture end.
  if(type==='lostpointercapture'&&e.target!==mapPanel)return;
  const p=mapPointers.get(e.pointerId);if(!p)return;
  if(type==='lostpointercapture'&&p.touch&&!mapDragged)return;
  mapPointers.delete(e.pointerId);
  if(type!=='pointerup'||mapDragged){mapSuppressUntil=performance.now()+320;return;}
  if(p.touch){
   // The miniature is redrawn and its polygons can change between down/up.
   // Resolve the original room for a stationary tap, never a different room
   // under the release point. runAction still validates floor and availability.
   if(p.room&&Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<5){
    runAction(p.room);
   }
   // A touch click, if the browser still generates one, must never select
   // twice or select a different room after the SVG has been replaced.
   mapSuppressUntil=performance.now()+320;
  }
 },{signal,capture:true});
 // Some touch implementations lose pointer capture when the miniature's
 // SVG is redrawn. Keep a separate, single-touch tap fallback for the map.
 // A pinch, drag, cancel, or already handled pointerup never activates a room.
 window.addEventListener('touchstart',e=>{
  if(mapPanel.hidden)return;
  if(e.touches.length!==1){mapTouchTap=null;return;}
  const t=e.changedTouches[0],target=t?.target?.closest?.('#house-emy-miniature [data-act^="emy:room:"]')??(t?document.elementFromPoint(t.clientX,t.clientY)?.closest('#house-emy-miniature [data-act^="emy:room:"]'):null);
  if(target&&!mapPointers.size){mapDragged=false;mapSuppressUntil=0;}
  mapTouchTap=target?{id:t.identifier,room:target.dataset.act,x:t.clientX,y:t.clientY}:null;
 },{signal,passive:true,capture:true});
 window.addEventListener('touchmove',e=>{
  if(!mapTouchTap)return;
  const t=Array.from(e.touches).find(t=>t.identifier===mapTouchTap.id);
  if(e.touches.length!==1||!t||Math.hypot(t.clientX-mapTouchTap.x,t.clientY-mapTouchTap.y)>=5)mapTouchTap=null;
 },{signal,passive:true,capture:true});
 window.addEventListener('touchcancel',()=>{mapTouchTap=null;},{signal,passive:true,capture:true});
 window.addEventListener('touchend',e=>{
  const tap=mapTouchTap;mapTouchTap=null;
  if(!tap||mapPanel.hidden||mapDragged||performance.now()<mapSuppressUntil)return;
  const t=Array.from(e.changedTouches).find(t=>t.identifier===tap.id);
  if(!t||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>=5)return;
  // If touchend arrives first, clear the pointer owner before dispatching;
  // the subsequent pointerup and compatibility click must not repeat it.
  clearMiniatureInput();runAction(tap.room);mapSuppressUntil=performance.now()+320;
 },{signal,passive:true,capture:true});
 mapPanel.addEventListener('wheel',e=>{
  if(!e.target.closest('#house-emy-miniature'))return;
  e.preventDefault();miniatureView=changeMiniatureView(miniatureView,{zoom:Math.exp(-e.deltaY*.0015)});drawEmyMiniature();
 },{signal,passive:false});
 function renderEmyMap(){
  const all=roomChoices(world.rooms),selected=all.find(r=>r.id===emyMapSelected)||null;
  // The house is paused during this dialog, so walkability can be reused
  // for the current visit instead of rescanning collision boxes per selection.
  if(!mapValidation.has(emyMapFloor)){
   const unavailable={};
   for(const r of all.filter(r=>r.floor===emyMapFloor)){
    if(!mapReadOnly&&r.id==='music')unavailable[r.id]='Emy se niega a entrar';
    else if(isEmyRoomLocked(world,r))unavailable[r.id]='🔒 Puerta cerrada';
    else if(!roomDestinations(world,r).length)unavailable[r.id]='Sin espacio libre';
   }
   mapValidation.set(emyMapFloor,unavailable);
  }
  mapUnavailable={...mapValidation.get(emyMapFloor),...mapRejected};
  const lockedIds=Object.keys(mapUnavailable);
  const options={selectedId:emyMapSelected,lockedIds,disabledReasons:mapUnavailable};
  mapPanel.dataset.mode=mapReadOnly?'browse':'command';
  mapPanel.setAttribute('aria-label',mapReadOnly?'Mapas · casa de Kitty':'Mapa de distracción de Emy');
  mapPanel.querySelector('.house-emy-map-kicker').textContent=mapReadOnly?'MAPAS · CASA':'EMY · PLAN DE DISTRACCIÓN';
  mapPanel.querySelector('.house-emy-map-header strong').textContent=mapReadOnly?'Explora la casa':'Elige dónde hacer ruido';
  mapPanel.querySelector('[data-act="emy:map:back"]').setAttribute('aria-label',mapReadOnly?'Volver al teléfono':'Volver a acciones de Emy');
  for(const floor of [-1,0,1]){
   const tab=$('house-emy-tab-'+floor);
   tab.setAttribute('aria-selected',String(emyMapFloor===floor));
   tab.tabIndex=0; // Both floors remain reachable by keyboard and touch.
  }
  $('house-emy-map-rooms').setAttribute('aria-labelledby','house-emy-tab-'+emyMapFloor);
  const floorName=emyMapFloor<0?'EXTERIOR':emyMapFloor===0?'PLANTA BAJA':'PLANTA ALTA';
  const roomsHost=$('house-emy-map-rooms');
  const previousList=roomsHost.querySelector('.house-emy-destination-list');
  const sameFloor=roomsHost.dataset.floor===String(emyMapFloor),scroll=sameFloor?previousList?.scrollTop||0:0;
  mapReveal=!sameFloor&&emyMapFloor>=0?(roomsHost.dataset.floor==='-1'?'roof':'floor'):false;
  roomsHost.dataset.floor=String(emyMapFloor);
  roomsHost.innerHTML=
   '<div class="house-emy-map-layout">'+
    '<section class="house-emy-map-board" aria-label="Vista superior de '+floorName+'">'+
     '<div class="house-emy-map-board-title"><strong>'+floorName+'</strong><span>Arrastra · Pellizca / rueda</span></div>'+
     '<div id="house-emy-miniature" class="house-emy-plan mini-3d"></div>'+
     '<div class="mini-tools" role="group" aria-label="Control de la miniatura">'+
     [['left','↶','Girar izquierda'],['right','↷','Girar derecha'],['up','↑','Inclinar arriba'],['down','↓','Inclinar abajo'],['plus','+','Acercar'],['minus','−','Alejar'],['reset','⌂','Restablecer vista']].map(([id,label,desc])=>'<button data-act="emy:view:'+id+'" aria-label="'+desc+'">'+label+'</button>').join('')+'</div>'+
    '</section>'+
    '<section class="house-emy-destination-panel" aria-label="Habitaciones de '+floorName+'">'+
     '<div class="house-emy-destination-head"><strong>Habitaciones y zonas</strong><small id="house-emy-mini-legend">Toca o desliza la lista ↓</small></div>'+
     (emyMapFloor<0?'<div class="mini-exterior-copy"><b>La casa de Kitty</b><p>Arrastra con un dedo para girar y pellizca con dos para acercar o alejar. Selecciona una planta para retirar la cubierta'+(mapReadOnly?'.': ' y elegir dónde enviar a Emy.')+'</p></div>':
      mapReadOnly?'<div class="house-emy-destination-list mini-readonly-list">'+all.filter(r=>r.floor===emyMapFloor).map(r=>'<div class="mini-readonly-room">'+escapeHTML(r.label)+'</div>').join('')+'</div>':
      '<div class="house-emy-destination-list">'+emyFloorList(world.rooms,emyMapFloor,options)+'</div>')+
    '</section>'+
   '</div>';
  drawEmyMiniature();
  const destinationList=roomsHost.querySelector('.house-emy-destination-list');if(destinationList)destinationList.scrollTop=scroll;
  $('house-emy-map-send').hidden=mapReadOnly;
  $('house-emy-map-send').disabled=mapReadOnly||!selected||!mapPreview||!!mapUnavailable[selected.id];
  const status=$('house-emy-map-status');
  if(mapReadOnly)status.textContent='Mapa de consulta · Verde: abierta · Ocre: cerrada · Rosa: bloqueada';
  else if(selected&&mapPreview)status.textContent='Destino: '+selected.label+' · '+(selected.floor?'planta alta':'planta baja')+' · aprox. '+mapPreview.seconds+' s'+
    (mapPreview.waypoints.some(p=>p.y<HEIGHT*.5)&&mapPreview.waypoints.some(p=>p.y>=HEIGHT*.5)?' · Ver ambos pisos':'')+' · 25 s de distracción';
  else status.textContent=emyMapFloor<0?'¿A qué piso quieres enviar a Emy?':'Selecciona una habitación en este piso.';
 }
 function openHouseMap(readOnly=false){
  if(readOnly){
   if(!phone.open||!canUseHotbar()||s.hidden||s.lying)return;
   phone.close();emyMenuOpen=true;releaseMouse();resetInput();sound.pause();
  }
  mapReadOnly=readOnly;mapPreview=null;mapReveal=false;
  emyMapFloor=-1;miniatureView=defaultMiniatureView();clearMiniatureInput();mapRejected={};mapValidation.clear();mapSuppressUntil=0;
  emyMapSelected='';$('house-emy-menu').hidden=true;$('house-emy-map').hidden=false;
  $('house-emy-map-rooms').dataset.floor='';
  renderEmyMap();$('house-emy-tab--1').focus({preventScroll:true});
 }
 function loisTalkTarget(){
 if(!ready||isPaused()||phone.open||remoteInUse()||loisShotDirector||finalCutscene&&!finalCutscene.playable||heldNoise)return null;
 // Optional conversations never lock the escape when the threat returns.
 if(pursuer?.active&&pursuer.mode==='chase'&&!finalCutscene)return null;
 const actor=louis||world.objects.find(o=>o.id==='captive-louis'&&!o.taken),context=loisDialogueContext(actor,events.phase,!!finalCutscene?.playable);
 return canTalkToLois(actor,s,context,target=>!lineBlocked(world.boxes,cameraOf(s),target))?{actor,context}:null;
}
function syncLoisDialogue(delta=0){
 const candidate=loisTalkTarget(),panel=$('lois-chat');
 if(loisDialogue.active&&(!candidate||candidate.actor!==loisDialogue.active.actor||candidate.context!==loisDialogue.active.context))loisDialogue.close();
 if(loisDialogue.active)loisDialogue.tick(delta*1000,tone=>sound.dialogueChirp(tone));
 const q=loisDialogue.active,talk=$('lois-talk'),mode=padSession.mode;talk.hidden=!candidate||!!q;panel.hidden=!q;
 const talkLabel=mode==='gamepad'?'Hablar con Louis · ↓':mode==='keyboard'?'Hablar con Louis · L':'Hablar con Louis';if(talk.textContent!==talkLabel)talk.textContent=talkLabel;
 if(!q)return;
 panel.dataset.speaking=String(q.actor.dialogueSpeaking===true);
 panel.dataset.speaker=q.line.speaker;panel.dataset.tone=q.context==='garden'?'warm':'night';
 $('lois-chat-speaker').textContent=q.line.speaker;
 const count=(q.index+1)+' / '+q.lines.length,hint=mode==='gamepad'?'□ / ✕ avanzar · ○ cerrar':mode==='keyboard'?'E / Enter avanzar · Esc cerrar':'Toca para continuar';
 if($('lois-chat-count').textContent!==count)$('lois-chat-count').textContent=count;
 if($('lois-chat-hint').textContent!==hint)$('lois-chat-hint').textContent=hint;
 const text=q.glyphs.slice(0,q.shown).join('');if($('lois-chat-text').textContent!==text)$('lois-chat-text').textContent=text;
 if($('lois-chat-live').textContent!==q.line.text)$('lois-chat-live').textContent=q.line.text;
 const label=q.shown<q.glyphs.length?'Mostrar texto':q.index===q.lines.length-1?'Terminar ▸':'Continuar ▸';if($('lois-chat-next').textContent!==label)$('lois-chat-next').textContent=label;
}
// Shared, idempotent transition for an actual RC capture and the manual fallback.
function closeRCTrap(signal='manual'){
 if(events.phase!=='rc-setup'||rcTrap.closed||louis?.phase!=='hidden'||rc?.mode!=='driving'||!canTrapPursuer(pursuer,world.hatch,rcTrap.armed))return false;
 if(signal!=='manual'&&!canAutoTrapPursuer(pursuer,world.hatch,rcTrap,rc,events.phase,signal))return false;
 // Do not seal Kitty herself in the tunnel or close the leaf across her.
 if(s.y<-.04||inHatch(s.x,s.z,.14))return false;
 rcTrap.closed=true;rcTrap.armed=false;
 world.hatch.open=false;
 if(reducedMotion.matches)poseHatch(world.hatch,0);
 // Otherwise the existing world update animates poseHatch to zero.
 pursuer.mode='trapped';pursuer.path=[];pursuer.speed=0;
 stopRC(rc);equipment='rc';phone.equip('rc');
 const entrance=world.objects.find(o=>o.id==='entrada');entrance.sealed=true;entrance.locked=false;setDoor(entrance,false);
 for(const box of world.boxes)if(box.id.startsWith('entry-padlock'))box.hiddenGeometry=false;
 freeLouis(louis);events.phase='escape';sound.setThreat(false);resetInput();rebuild();saveCheckpoint();
 play('hatch-close',world.hatch);haptics.pulse('rc-trap');intruderSpeech.trigger('trap');
 say(s.inventory.masterKey?'¡Atrapado! Abre la puerta principal con la llave maestra y sal con Louis.':'¡Atrapado! La llave maestra abre la puerta principal.',8);
 return true;
}
function runAction(act,node){
 if(handoffFinishing)return;
 if(act==='tests-access'){
  if(!config.trial&&!config.onTests)return;
  releaseMouse();resetInput();sound.pause();
  void requestTestAccess().then(ok=>{if(!active)return;if(ok){if(campaignPause&&ready)saveForPause();try{stop();}finally{(config.onTests||onExit)();}}else resumeHouseAudio();});return;
 }
 if(act==='pad-calibrate'){releaseMouse();resetInput();padSession.calibrate();return;}
 if(act.startsWith('lois:')){
  if(act==='lois:close'){loisDialogue.close();syncLoisDialogue();return;}
  if(act==='lois:next'){if(!loisTalkTarget())loisDialogue.close();else loisDialogue.next();syncLoisDialogue();return;}
  const target=loisTalkTarget();if(target&&loisDialogue.open(target.actor,target.context)){releaseMouse();resetInput();syncLoisDialogue();$('lois-chat-next').focus({preventScroll:true});}return;
 }
  if(manual.active)return;
  if(act.startsWith('emy:')){
   if(act==='emy:close'){
    closeEmyMenu();return;
   }
   if(!emyMenuOpen||!world||!s)return;
   if(mapReadOnly&&!['emy:map:back'].includes(act)&&!act.startsWith('emy:view:')&&!act.startsWith('emy:floor:'))return;
   if(act==='emy:stay'){
     const staying=['stay','distract','distract-recover'].includes(emyCompanion?.stage);
     const wasDistracting=emyCompanion?.stage==='distract';
     const ok=staying?rejoinEmyInPerson(emyCompanion,world,s):commandEmyStay(emyCompanion);
     if(!ok){say('Acércate a Emy para cambiar su orden.');return;}
     if(wasDistracting)pursuer.endEmyDistraction();
     closeEmyMenu();
     say(staying?'Emy vuelve a seguir a Kitty.':'Emy se quedará aquí hasta que le indiques que te siga.',3);
     resetInput();return;
    }
    if(act==='emy:pet'){
    if(emyCompanion&& !['following','stay'].includes(emyCompanion.stage))return;
    closeEmyMenu();
    if(world.emy.alarm>.55){say('Emy está alerta. Busca un lugar tranquilo primero.');return;}
    beginEmyPet();
    return;
   }
   if(act==='emy:scan'){
    if(emyCompanion&& !['following','stay'].includes(emyCompanion.stage))return;
    if(emyAbilities.scanCooldown>0){say('Emy necesita descansar '+Math.ceil(emyAbilities.scanCooldown)+' s.');return;}
    closeEmyMenu();
    if(activateEmyScan(emyAbilities)){
     play('cat',world.emy,.9);
     say(pursuer.available?'Escaneo activo · sigue la silueta luminosa del secuestrador.':'Emy maúlla, pero todavía no hay amenazas activas.',4);
    }return;
   }
   if(act==='emy:map'){
    if(emyAbilities.distractCooldown>0){say('Emy necesita descansar '+Math.ceil(emyAbilities.distractCooldown)+' s.');return;}
    if(emyCompanion?.stage!=='following'){say('Indica primero a Emy que te siga.');return;}
    openHouseMap(false);return;
   }
   if(act==='emy:map:back'){
    if(mapReadOnly){closeEmyMenu();return;}
    mapPreview=null;emyMapSelected='';$('house-emy-map').hidden=true;$('house-emy-menu').hidden=false;clearMiniatureInput();refreshEmyMenu();
    $('house-emy-menu').querySelector('[data-act="emy:map"]').focus({preventScroll:true});return;
   }
   if(act.startsWith('emy:view:')){
    const delta={left:{yaw:-.3},right:{yaw:.3},up:{pitch:.15},down:{pitch:-.15},plus:{zoom:1.13},minus:{zoom:1/1.13}}[act.slice(9)];
    miniatureView=delta?changeMiniatureView(miniatureView,delta):defaultMiniatureView();drawEmyMiniature();return;
   }
   if(['emy:floor:-1','emy:floor:0','emy:floor:1'].includes(act)){
    emyMapFloor=Number(act.slice(10));clearMiniatureInput();
    renderEmyMap();
    $('house-emy-tab-'+emyMapFloor).focus({preventScroll:true});
    return;
   }
   if(act.startsWith('emy:room:')){
    const id=act.slice('emy:room:'.length);
    const room=roomChoices(world.rooms).find(r=>r.id===id&&r.floor===emyMapFloor);
    if(!room||mapUnavailable[room.id]||performance.now()<mapSuppressUntil&&node?.closest('#house-emy-miniature'))return;
    mapPreview=null;
    for(const goal of roomDestinations(world,room)){mapPreview=previewEmyDistract(emyCompanion,world,goal);if(mapPreview)break;}
    if(!mapPreview){mapRejected[room.id]='Ruta bloqueada';emyMapSelected='';renderEmyMap();$('house-emy-map-status').textContent='Emy no puede llegar a '+room.label+'. Abre el paso o elige otro lugar.';return;}
    emyMapSelected=room.id;renderEmyMap();
    $('house-emy-map-send').focus({preventScroll:true});
    return;
   }
   if(act==='emy:send'){
    const room=roomChoices(world.rooms).find(r=>r.id===emyMapSelected);
    if(!room||mapUnavailable[room.id]||isEmyRoomLocked(world,room)||emyAbilities.distractCooldown>0)return;
    if(!mapPreview)return;
    if(!sendEmyDistract(emyCompanion,world,mapPreview.goal)){
     mapPreview=null;mapRejected[room.id]='Ruta bloqueada';emyMapSelected='';renderEmyMap();
     $('house-emy-map-status').textContent='Emy no puede llegar a '+room.label+' con las puertas actuales. Abre el paso o elige otro destino.';
     return;
    }
    emyAbilities.distractCooldown=55;
    emyMapSelected='';closeEmyMenu();
    play('cat',world.emy,.6);say('Emy va hacia '+room.label+' (planta '+(room.floor?'alta':'baja')+'). Hará ruido durante 25 segundos al llegar.',5);
    resetInput();return;
   }
   return;
  }
  if(emyMenuOpen&&act!=='exit')return;
  if(act==='noise:kick'){
    if(heldNoise||!canLook()||s.hidden||s.lying||finalCutscene)return;
    const target=closestObject(world,s,focus);
    if(target?.kind==='noise-prop')rememberEnvironmentalProps([target]);
    if(target?.kind==='noise-prop'&&Math.hypot(target.x-s.x,target.z-s.z)<1.35&&Math.abs(target.floor-s.y)<.3&&kickNoiseProp(target,cameraOf(s))){handAction=1;play('cloth',target,.35);}
    return;
   }
   if(act.startsWith('noise:')){
   if(matchaPrep||heldNoise?.drinking||heldNoise?.drinkLower>0||!['noise:throw','noise:drop'].includes(act)||!heldNoise||!canLook()||finalCutscene||s.hidden||s.lying)return;
   if(switchAction>0){switchAction=0;switchTarget=null;handAction=0;}
   if(petAction>0)petAction=0;
   const prop=heldNoise;
   const camera=cameraOf(s),from={x:prop.x,y:prop.y,z:prop.z,yaw:prop.box.yaw||0,roll:prop.box.roll||0,pitch:prop.box.pitch||0};
    const mounted=act==='noise:drop'&&(beginFrameMount(world,prop,camera,reducedMotion.matches)||beginHolidayMount(world,prop,camera,reducedMotion.matches));
    const stored=act==='noise:drop'&&!mounted&&storeNoiseProp(world,prop,camera);
    const placed=act==='noise:drop'&&!mounted&&!stored&&placeGlassAtTap(world,prop,camera);
    const onSurface=act==='noise:drop'&&!mounted&&!stored&&!placed&&placeOnSurface(world,prop,camera,hasRecipe(s)&&isDrinkVessel(prop));
    const onFloor=act==='noise:drop'&&!mounted&&!stored&&!placed&&!onSurface&&placeGlassOnFloor(world,prop,camera);
    if(!mounted&&!stored&&!placed&&!onSurface&&!onFloor){
     if(prop.pickupLift||prop.frameLift||prop.mountLift)holdNoiseProp(prop,camera,0,0,true,world);
     if(!releaseNoiseProp(prop,camera,act==='noise:throw',throwPower,world)){say('Necesitas un poco más de espacio',1.5);return;}
    }
   if(stored||placed||onSurface||onFloor)animatePropPlacement(prop,from,reducedMotion.matches);
   propRelease=reducedMotion.matches?null:{prop,box:{...from,w:prop.box.w,h:prop.box.h,d:prop.box.d},age:0,placing:!!(mounted||stored||placed||onSurface||onFloor)};
   resetDrinkGesture(prop);heldNoise=null;cancelThrowCharge();lastInteraction=performance.now();lastInteractionTarget=prop.id;handAction=1;
   play('cloth',prop,.5);say(mounted?(prop.portableFrame?'Cuadro colocado':prop.holidayMount?.kind==='gift'?'Regalo devuelto al árbol':'Adorno colocado'):stored?'Objeto guardado':placed?'Vaso bajo la llave':onFloor?'Vaso colocado con cuidado':onSurface?'Objeto colocado':act==='noise:throw'?'¡Objeto lanzado!':'Objeto soltado',2);return;
  }
  if((events.phase==='safe'||events.phase==='failed')&&!['retry-arrival','retry-ending','exit','reset','finish'].includes(act))return;
  if(act==='retry-arrival'){
   if(scenario?.events==='wake'){ready=false;intro=true;reset();showTrialStart();return;}
   cancelThrowCharge();sound.faucet(0);sound.stopPolishLoops();sound.rcMotor(0);sound.carEngine(null);
   if(heldNoise?.environmentRest){
    rememberEnvironmentalProps([heldNoise]);
    restoreEnvironment({version:1,props:[heldNoise.environmentRest]},world,[heldNoise],{partial:true});
    heldNoise=null;
   }
   cancelPreparation(matchaPrep);matchaPrep=null;hidePreparationVisuals(matchaVisuals);
   propRelease=null;switchAction=0;switchTarget=null;handAction=0;
   advanceMovableFrames(world,noiseProps,0);advancePortableHoliday(world,noiseProps,0);
   paused=false;modalClose();Object.assign(s,encounterCheckpoint);s.hidden=null;s.lying=false;s.seated=null;s.crouched=false;s.eye=1.63;s.poseCamera=null;poseTransition=null;petAction=0;
   pursuer.reset();poseFurniture(world.objects.find(o=>o.id==='wardrobe'),0);
   if(world.objects.find(o=>o.id==='entrada').sealed){
    events.phase='hunt';events.remaining=28;pursuer.resumeSearch();pursuer.cooldown();saveCheckpoint();resetInput();return;
   }
   events.retry();
   poseArrivalCar(world.car,0);
   world.objects.find(o=>o.id==='entrada').sealed=false;for(const box of world.boxes)if(box.id.startsWith('entry-padlock'))box.hiddenGeometry=true;
   world.entryWindow.latch.hiddenGeometry=true;poseFurniture(world.entryWindow,1);rebuild();sound.setThreat(true);resetInput();return;
  }
  if(act==='pause-exit'){saveForPause();try{stop();}finally{onExit();}return;}
  if(act==='exit'){if(campaignPause&&ready)saveForPause();try{stop();}finally{onExit();}return;}
  if(act==='finish'){
    if(!handoff||reducedMotion.matches){config.onRescue?.(sound.settings.muted);return;}
    handoffFinishing=true;releaseMouse();resetInput();handoff.classList.add('is-ending');
    sound.pause();handoffTimer=window.setTimeout(()=>{if(active)config.onRescue?.(sound.settings.muted);},420);return;
   }
  if(act.startsWith('rc:')&&(rc?.mode!=='driving'||isPaused()))return;
  if(act==='rc:stop'){
   if(stopRC(rc)){equipment='rc';equipmentAge=0;phone.equip('rc');resetInput();say('Tablet guardada · el autito queda en el suelo. Pulsa USAR para conducir de nuevo.',4);}
   return;
  }
  if(act==='rc:noise'){
   if(beepRC(rc)){
    if(events.phase==='rc-setup'&&!pursuer.active)pursuer.start();
    // The player hears the horn via the RC tablet even when Kitty is far away;
    // the pursuer still follows the actual RC coordinates from beepRC().
    play('rc-horn',null,1.10);
    say('¡Bocina RC! El secuestrador puede oírla y venir a investigar.',3);
   }return;
  }
  if(act==='rc:trap'){
   if(!closeRCTrap())say('Espera a que el secuestrador entre por completo al túnel y aléjate de la trampilla.');
   return;
  }
  if(act==='mouse'){phone.close();lockMouse();return;}
  if(act.startsWith('piano:')){playPiano(Number(act.slice(6)));return;}
  if(act==='skip-intro'){if(cinematic)finishWindowIntro();return;}
  if(scenario?.v5==='look'&&['v5-look-a05','v5-look-a02'].includes(act)){renderer.postprocessing.applyPreset(act.endsWith('a05')?'A05':'A02');paused=false;modalClose();resumeHouseAudio();return;}
  if(act==='pause'){togglePause();return;}
  if(act==='resume'){backgroundPause=false;paused=false;modalClose();resumeHouseAudio();return;}
  if(act==='pause-settings'&&modal==='Pausa'){paused=false;modalClose();phone.show('settings');resetInput();if(phone.open)sound.pause();else openPause();return;}
  if((!ready||cinematic||contextLost)&&act!=='start')return;
  if(act==='close'){paused=false;modalClose();if(!isPaused())sound.resume();return;}
  if(act==='start'){intro=false;modalClose();ready=true;
   void sound.start().then(ok=>{if(!active)return;if(isPaused()&&!cinematic)sound.pause();if(!ok)say('Activa el sonido en Ajustes');});
   const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
    if(!resumed&&!scenario){
     if(shouldPlayWindowIntro({demo,trial:config.trial,checkpoint,reducedMotion:reduce}))beginWindowIntro();
     else if(demo&&checkpoint==='ground')finishWindowIntro();
    }
   if(scenario?.v5==='matcha'||scenario?.v5==='defeat'){
    const contact=chooseTrialContact(s,p=>Math.abs(groundHeight(p.x,p.z,p.y,world.hatch?.amount===1)-p.y)<.07&&!blocked(world.boxes,p.x,p.y,p.z,.36,2.24));
    if(contact){Object.assign(pursuer,contact,{mode:'chase',facing:contact.yaw,caught:true});events.phase='patrol';lookTarget.yaw=s.yaw=Math.atan2(contact.x-s.x,contact.z-s.z);if(scenario.v5==='matcha'){activateMatchaPower(matchaPower);beginMatchaCounter();}else{s.lives=1;s.emyRescueUsed=true;beginCapture();}}else say('No hay espacio libre para iniciar esta prueba. Reiníciala desde Ajustes.',5);
   }
   try{screen.orientation?.lock?.('landscape').catch(()=>{});}catch{}return;}
  if(act==='recharge'){recharge();return;}
  if(act.startsWith('safe:')){safeAction(act.slice(5));return;}
  if(act==='inspect-item'){if(modal==='Mi mochila'){const object=ownedInspectionObjects().find(o=>o.id===node?.dataset.id);if(object)openInspection(object);}return;}
  if(act==='read'){const note=s.inventory.notes.find(n=>n.id===node.dataset.id);if(note?.id==='mirror-note')showMirrorNote('bag');else if(note?.id===ALTAR_REWARD.id)showModal(note.label,`<p>${escapeHTML(note.text)}</p>`,[['Volver a la mochila','bag']]);else if(note)showNote(note,'bag');return;}
  if(act==='bag'){
   if(events.phase==='hide')return;
   if(remoteInUse()||captureShot||finalCutscene||poseTransition||modal&&!node?.closest('#lab-dialog'))return;
   phone.close();$('lab-camera-settings').open=false;bag();return;
  }
  if(act==='retry-ending'&&lastSafeCheckpoint){const saved=lastSafeCheckpoint;reset(saved);if(pursuer.active)pursuer.cooldown();saveCheckpoint();sound.resume();return;}
  if(act==='reset'){
   phone.close();
   if(scenario){ready=false;intro=true;}
    checkpointStore?.save(null);
   reset();
   if(scenario)showTrialStart();
   else if(ready&&!isPaused())sound.resume();
   return;
  }
  if(act==='hud'&&ready&&!cinematic){$('lab-camera-settings').open=false;phone.edit();return;}
  if(act==='copy-mix'){void copyMix();return;}
  if(act==='audio-reset'){sound.resetMix();syncMixer();return;}
  if(act==='perf-copy'&&config.trial){const report=JSON.stringify(perfReport(),null,2);if(navigator.clipboard?.writeText)void navigator.clipboard.writeText(report).then(()=>say('Informe de rendimiento copiado')).catch(()=>window.prompt('Copia el informe',report));else window.prompt('Copia el informe',report);return;}
  if(act.startsWith('audio:')){void previewAudio(act.slice(6));return;}
  if(isPaused()||finalCutscene)return;
  if(rc?.mode==='driving'||rc?.mode==='deploying')return;
  if(events.phase==='arrival'||events.phase==='safe'||events.phase==='failed')return;
  if(act==='emotes'){
   if(heldNoise)return;
   const enabled=inBathroom()&&!notePresentation&&!noteLift;
   const opening=enabled&&$('house-emotes').hidden;
   // En escritorio, pointer lock monopoliza el mouse. Soltarlo al abrir
   // permite clicks reales sobre los botones HTML del selector de emotes.
   if(opening)releaseMouse();
   resetInput();
   $('house-emotes').hidden=!opening;
   root.querySelector('[data-act=emotes]').setAttribute('aria-expanded',String(opening));
   if(opening)$('house-emotes').querySelector('button')?.focus({preventScroll:true});
   return;
  }
  if(act.startsWith('emote:')&&!heldNoise&&inBathroom()&&!notePresentation&&!noteLift){
   const id=act.slice(6);$('house-emotes').hidden=true;
   root.querySelector('[data-act=emotes]').setAttribute('aria-expanded','false');
   if(id==='stop'){cancelEmote();equipmentAge=0;return;}
   if(s.hidden||s.lying||s.crouched){say('Ponte de pie para hacer un emote.');return;}
   const emote=EMOTES.find(e=>e.id===id);
   if(emote&&animator.startEmote(id)){sound.emote(id,emote.duration);resetInput();}
   return;
  }
  if(act==='interact'&&!phone.open&&!finalCutscene){cancelEmote();interact();}
  if(act==='crouch')crouch();
  if(act==='hop'&&canHop()&&hopAge>=HOP_COOLDOWN){switchAction=0;switchTarget=null;petAction=0;hopAge=0;hopCancelled=false;}
  if(act==='flash'&&heldNoise){runAction('noise:drop');return;}
  if(act==='flash'&&equipment==='phone'){useEquipment();return;}
  if(act==='flash'&&canLook()&&!s.hidden&&!s.lying&&!finalCutscene&&events.phase!=='hide'){
   const gift=closestObject(world,s,focus);
   if(canPetEmy(gift)){beginEmyPet();return;}
    if(canOpenPortableGift(world,gift)){if(beginGift(world.holiday,reducedMotion.matches)){play('cloth',gift);handAction=1;}return;}
  }
  if(act==='flash'||act==='phone')useEquipment();
 }
 // Keep the button and its text node stable while the renderer runs.
 // Avoid invalidating pointer hit targets and layout on every animation frame.
 function syncEquipmentControls(heldAction=null){
  const light=$('house-light'),use=$('house-use-phone');
  const giftAction=!!s&&!heldNoise&&!s.hidden&&!s.lying&&!s.seated&&canLook()&&!phone.open&&events.phase!=='hide'&&canOpenPortableGift(world,focus);
  const petAvailable=canPetEmy(focus);
  const lightHidden=heldNoise?heldAction?.kind==='place'||heldAction?.kind==='matcha-busy':!giftAction&&!petAvailable&&(equipment!=='flashlight'||!!s.hidden||!!s.lying);
  const lightCaption=heldNoise?'Dejar':petAvailable?'Acariciar':giftAction?'Abrir regalo':'Luz';
  if(!heldNoise&&light.querySelector('small').textContent!==lightCaption)light.querySelector('small').textContent=lightCaption;
  if(!heldNoise){const aria=petAvailable?'Acariciar a Emy':giftAction?'Abrir regalo':'Linterna';if(light.getAttribute('aria-label')!==aria)light.setAttribute('aria-label',aria);}
  const useHidden=!!heldNoise||!['phone','paper','rc'].includes(equipment)||notePresentation||!!noteLift||(equipment!=='phone'&&(!!s.hidden||!!s.lying));
  const label=equipment==='rc'?'Usar auto RC':equipment==='paper'?'Observar nota':'Usar teléfono';
  const caption=equipment==='paper'?'Observar':'Usar';
  root.classList.toggle('lab-flash-off',!s.flashlight||!!heldNoise);
  if(light.hidden!==lightHidden)light.hidden=lightHidden;
  if(use.hidden!==useHidden)use.hidden=useHidden;
  if(use.getAttribute('aria-label')!==label)use.setAttribute('aria-label',label);
  const text=use.querySelector('small');
  if(text.textContent!==caption)text.textContent=caption;
 }
 function updateControls(){
  const target=closestObject(world,s,focus);focus=target;
  phone.nav.hidden=!!cinematic||!!captureShot||!!finalCutscene||wakeShot()||!!poseTransition||events.phase==='arrival'||events.phase==='car-preview';
  if(!heldNoise&&!isPaused()&&!phone.open&&!s.hidden&&!remoteInUse()&&events.phase!=='arrival'){
   const tool=toolFor(target);
   if(tool&&previousToolTarget!==target&&equipment!==tool)equip(tool,false,true);
   previousToolTarget=tool?target:null;
   const nearLock=tool&&['door','hatch'].includes(target.kind)&&Math.hypot(s.x-target.x,s.z-target.z)<1.45;
   if(!nearLock)autoUseTarget=null;
   else if(autoUseTarget!==target&&equipment===tool&&equipmentAge>.32&&performance.now()-lastInteraction>=260){
    autoUseTarget=target;
    interact();
   }
  }
  root.classList.toggle('house-carrying-noise',!!heldNoise);
  for(const button of phone.visibleSlots())if(button.disabled!==!!heldNoise)button.disabled=!!heldNoise;
  const heldAction=heldNoise&&!s.hidden&&!s.lying?currentHeldAction(target):null;
  syncEquipmentControls(heldAction);
  const canEmote=!s.seated&&!heldNoise&&inBathroom()&&!notePresentation&&!noteLift;
  const emoteButton=root.querySelector('[data-act=emotes]');if(emoteButton.hidden===canEmote)emoteButton.hidden=!canEmote;
  if(!canEmote){if(!$('house-emotes').hidden)$('house-emotes').hidden=true;
   if(emoteButton.getAttribute('aria-expanded')!=='false')emoteButton.setAttribute('aria-expanded','false');}
  let objective=scenario?.objective??(config.entry==='mirror'?'Mira el reflejo':demo?(puzzle.rescued?'Louis está a salvo':!puzzle.key?'Recoge la llave del estudio':!puzzle.door?'Sube y abre el dormitorio':'Busca la trampilla de la cocina'):'Explora la casa');
  if(events.phase==='explore'&&demo&&!s.inventory.torch)objective='Busca la linterna en el descansillo';
  if(events.phase==='resting')objective='Espera a que termine la ronda';
  if(events.phase==='sleep')objective='Está dormido. Investiga el dormitorio antes de salir.';
  if(events.phase==='lockdown')objective='Busca cobertura';
  if(events.phase==='evaded')objective=s.y<-.18&&!puzzle.rescued?'Sigue el túnel hasta Louis':'Busca la trampilla bajo el tapete';
  if(events.phase==='escape')objective=world.objects.find(o=>o.id==='entrada').sealed?
   s.inventory.masterKey?'Abre la puerta con la llave maestra':'Recoge la llave maestra junto a Louis':
   world.greyCat.called?'Sigue a la gata gris':'Sal al jardín con Louis';
  const context={world,puzzle,mirrorSafe,events,s,rcTrap,louis};
  if(phone.open&&phone.app==='progress')phone.progress=rescueProgress(context);
  if(demo&&(!scenario||scenario.milestone)){
   const active=objectives.update(context);
   if(active)objective=active.name;
  }
  $('lab-objective').hidden=!!finalCutscene||!!emyCompanion&&!scenario&&emyCompanion.stage==='following';
  phone.objective=objective;phone.notes=s.inventory.notes;
  if($('lab-objective').textContent!==objective)$('lab-objective').textContent=objective;
  const meter=$('house-charge'),charge=Math.ceil(s.battery);
  const hideMeters=isSuspended()||!!cinematic||events.phase==='arrival'||phone.open;
  meter.hidden=hideMeters||!s.inventory.torch;
  if(meter.getAttribute('aria-valuenow')!==String(charge)){
   meter.setAttribute('aria-valuenow',charge);meter.dataset.level=charge<=FLASH_LOW?'low':'normal';
   $('lab-charge').style.width=charge+'%';$('lab-charge-text').textContent=charge+'%';
  }
  const stamina=$('house-stamina'),reserve=Math.ceil(100*s.stamina/SPRINT_SECONDS);
  stamina.hidden=hideMeters||(!s.sprinting&&reserve>=100)||!!s.hidden||!!s.lying;
  if(stamina.getAttribute('aria-valuenow')!==String(reserve)){
   stamina.setAttribute('aria-valuenow',reserve);stamina.firstElementChild.style.width=reserve+'%';
  }
  root.classList.toggle('house-sprinting',s.sprinting&&!stamina.hidden);
  const interactButton=$('lab-interact');
  const showAction=!isSuspended()&&!cinematic&&!emyShot&&!phone.open&&!remoteInUse()&&!finalCutscene&&!wakeShot()&&!['arrival','car-preview','safe','failed'].includes(events.phase);
  const throwing=!!heldNoise&&!s.hidden&&!s.lying;
  $('lab-charge-throw').hidden=!showAction||!throwing||padSession.mode!=='touch';
  const charging=showAction&&throwing&&throwChargeStart!==null;
  $('throw-charge').hidden=!charging;
  if(charging)$('throw-charge-meter').value=Math.round(100*Math.min(1,(performance.now()-throwChargeStart)/850));
  const canKick=showAction&&!poseTransition&&!heldNoise&&!s.hidden&&!s.lying&&target?.kind==='noise-prop'&&canKickNoiseProp(target)&&Math.abs(target.floor-s.y)<.3&&Math.hypot(target.x-s.x,target.z-s.z)<1.35;
  $('lab-kick').hidden=!canKick||padSession.mode==='gamepad';
  $('pad-kick-hint').hidden=!canKick;
  const hatchMoving=target?.kind==='hatch'&&target.amount!==Number(target.open);
  const ventMoving=target?.kind==='vent'&&target.unlatched&&target.coverAmount<1;
  const canInteract=showAction&&!poseTransition&&matchaPunch<=0&&!matchaPrep&&!heldNoise?.drinking&&!(heldNoise?.drinkLower>0)&&(throwing||s.hidden||s.lying||s.seated||!!target&&!target.motion&&!hatchMoving&&!ventMoving);
  interactButton.hidden=!showAction;
  interactButton.disabled=!canInteract;
  const vent=world.studyVent;
  const catAction=emyShot||vent.unlatched&&vent.coverAmount<1||['leap-in','crawl','leap-out'].includes(emyCompanion?.fetch?.phase);
  root.classList.toggle('house-emy-action',!!catAction&&!isSuspended()&&!phone.open);
  root.querySelector('.lab-cross').classList.toggle('lab-target',canInteract);
  const canMount=throwing&&(!!framePlacement(world,heldNoise,cameraOf(s))||!!holidayPlacement(world,heldNoise,cameraOf(s)));
  const mountLabel=heldNoise?.portableFrame?'Colgar cuadro':heldNoise?.holidayMount?.kind==='gift'?'Guardar regalo':'Colgar adorno';
  const giftAction=!throwing&&events.phase!=='hide'&&canOpenPortableGift(world,target);
  const canStore=throwing&&!canMount&&!!fridgePlacement(world,heldNoise,cameraOf(s));
  const canPlaceGlass=throwing&&!!faucetPlacement(world,heldNoise,cameraOf(s));
  const canPlaceSurface=throwing&&!canMount&&!canStore&&!canPlaceGlass&&!!surfacePlacement(world,heldNoise,cameraOf(s),hasRecipe(s)&&isDrinkVessel(heldNoise));
  const canPlaceFloor=throwing&&!canMount&&!canStore&&!canPlaceGlass&&!canPlaceSurface&&!!floorGlassPlacement(world,heldNoise,cameraOf(s));
  if(throwing){const label=canMount?mountLabel:canStore?'Guardar objeto':canPlaceGlass?'Colocar vaso':canPlaceSurface?'Colocar objeto':canPlaceFloor?'Dejar vaso':'Dejar objeto';const light=$('house-light');if(light.getAttribute('aria-label')!==label)light.setAttribute('aria-label',label);const small=light.querySelector('small');const short=canMount?'Colgar':canStore?'Guardar':canPlaceGlass||canPlaceSurface?'Colocar':'Dejar';if(small.textContent!==short)small.textContent=short;}
  
  let action=s.seated?'Levantarse':throwing?(heldAction.kind==='switch'?interactionLabel(heldAction.target):heldAction.label):s.hidden||s.lying?interactionLabel(null):target?.kind==='emy-cat'?'Acciones de Emy':target?.kind==='noise-prop'?target.label:interactionLabel(target);
  if(poseTransition)action=poseTransition.entering?'Entrando…':'Saliendo…';
  else if(!throwing&&!s.hidden&&!s.lying&&(target?.motion||hatchMoving))action=target.state==='opening'||hatchMoving&&target.open?'Abriendo…':'Cerrando…';
  const actionLabel=interactButton.querySelector('small');
  if(actionLabel.textContent!==action)actionLabel.textContent=action;
  const actionIcon=interactionIcon(heldAction?.target||target,{throwing:throwing&&heldAction?.kind==='throw',hidden:!!s.hidden,lying:!!s.lying});
  if(interactButton.dataset.icon!==actionIcon){interactButton.dataset.icon=actionIcon;interactButton.querySelector('.house-action-icon').innerHTML=feedbackIcon(actionIcon);}
  root.classList.toggle('house-immersive',options.immersive!==false&&!scenario);
  root.classList.toggle('house-action-ready',canInteract);
   const padHints=$('pad-context-hints'),useHint=$('pad-use-hint'),emoteHint=$('pad-emote-hint');
   const hintVisible=padSession.mode==='gamepad'&&showAction&&!poseTransition&&$('house-emotes').hidden;
   const useLabel=throwing?(['place','matcha-busy'].includes(heldAction?.kind)?'':canPlaceGlass?'Apoyar recipiente':canPlaceFloor?'Dejar con cuidado':canPlaceSurface?'Colocar objeto':'Dejar objeto'):canPetEmy(target)?'Acariciar a Emy':giftAction?'Abrir regalo':equipment==='phone'&&!noteLift?(phone.unreadCount?'Leer mensajes':phone.postprocessingPreview&&!phone.postprocessingPreview.hidden?'Volver a postprocesado':'Abrir teléfono'):!s.hidden&&!s.lying?(equipment==='flashlight'&&batterySwap===null?(s.flashlight?'Apagar linterna':'Encender linterna'):equipment==='paper'&&!noteLift?'Leer nota':equipment==='rc'?'Usar auto RC':''):'';
   const messageHint=$('pad-message-hint'),unread=phone.unreadCount;
   const showMessageHint=unread>0&&canUseHotbar()&&!notePresentation&&!s.hidden&&!s.lying&&!s.seated&&events.phase!=='hide';
   messageHint.hidden=!showMessageHint;
   const messageLabel=unread+' '+(unread===1?'mensaje':'mensajes')+' de Amigos :)';
   if(messageHint.lastElementChild.textContent!==messageLabel)messageHint.lastElementChild.textContent=messageLabel;
   padHints.hidden=!hintVisible||(!useLabel&&!canEmote&&!canKick&&!showMessageHint);
   useHint.hidden=!useLabel;emoteHint.hidden=!canEmote;
   if(useHint.lastElementChild.textContent!==useLabel)useHint.lastElementChild.textContent=useLabel;
  const focusLabel='';
  if($('lab-focus').textContent!==focusLabel)$('lab-focus').textContent=focusLabel;
  const remote=rc?.mode==='driving';
  const deploying=rc?.mode==='deploying';
  $('house-rc-hud').hidden=!remote;
  if(!remote)rcViewSmoothed=null;
  if(remote){
   const strength=rcSignalStrength(rc,s);rc.signal=strength;
   const bars=Math.max(0,Math.min(4,Math.ceil(strength*4)));
   const signalMeter=$('house-rc-hud').querySelector('.pad-rc-signal');if(signalMeter.dataset.bars!==String(bars))signalMeter.dataset.bars=String(bars);
   const status=(rc.noise>0?'📣 Señuelo · '+Math.ceil(rc.noise)+' s · ':'')+'Señal '+Math.round(strength*100)+'% · '+Math.round(Math.abs(rc.velocity)*10)/10+' m/s'+(rc.assist?' · Asistencia de túnel':'');
   if($('house-rc-status').dataset.bars!==String(bars))$('house-rc-status').dataset.bars=String(bars);
   if($('house-rc-status').textContent!==status)$('house-rc-status').textContent=status;
   const help=padSession.mode==='gamepad'?'L · Conducir  ✕ · Bocina'+(canTrapPursuer(pursuer,world.hatch,rcTrap.armed)?'  △ · Escotilla':'')+'  ○ · Guardar':rcControlHint(padSession.mode==='touch',rc.noise,canTrapPursuer(pursuer,world.hatch,rcTrap.armed));
   if($('house-rc-hint').textContent!==help)$('house-rc-hint').textContent=help;
   $('rc-trap-button').hidden=!canTrapPursuer(pursuer,world.hatch,rcTrap.armed);
   interactButton.hidden=true;
  }
  const announce=deploying||louis&&(['untying','climb','hide'].includes(louis.phase)||(louis.phase==='hidden'&&louis.age<1.6))||!!finalCutscene;
  $('house-rc-caption').hidden=!announce;
  if(announce){const rcCaption=finalCutscene?(finalCutscene.gardenView?'':finalCutscene.playable?'¡Sigue a Emy hacia el jardín con Louis!':finalCutscene.elapsed<.36?'¿Qué ha sido ese ruido?':finalCutscene.elapsed<1.45?'¡Louis!':finalCutscene.elapsed<2.36?'¡Emy!':'¡Ahora, al jardín!'):louis?.phase==='untying'?'Kitty desata las cuerdas mientras Louis espera en silencio…':louis?.phase==='hidden'?'Louis se agacha tras la barra americana y mira alrededor…':louis&&['climb','hide'].includes(louis.phase)?'Louis sube del sótano y busca refugio tras la barra americana…':rc.elapsed<.53?'Colocando el autito…':'Conectando la tablet…';if($('house-rc-caption').textContent!==rcCaption)$('house-rc-caption').textContent=rcCaption;}
  root.classList.toggle('house-finale-shot',!!finalCutscene&&!finalCutscene.playable);
  root.classList.toggle('house-finale-run',!!finalCutscene&&finalCutscene.playable&&!finalCutscene.gardenView);
  root.classList.toggle('house-finale-reunion',!!finalCutscene?.gardenView);
  root.classList.toggle('house-rc-deploying',deploying);
  root.classList.toggle('house-rc-driving',remote);
  interactButton.classList.toggle('lab-available',canInteract);
  $('lab-hop').hidden=!showAction;
  $('lab-hop').disabled=!canHop()||hopAge<HOP_COOLDOWN;
  $('lab-crouch').classList.toggle('lab-available',s.crouched);
  const crouchButton=$('lab-crouch'),crouchPressed=String(s.crouched),crouchLabel=s.crouched?'Levantarse':'Agacharse',crouchCaption=s.crouched?'Levantar':'Agachar';
  if(crouchButton.getAttribute('aria-pressed')!==crouchPressed)crouchButton.setAttribute('aria-pressed',crouchPressed);
  if(crouchButton.getAttribute('aria-label')!==crouchLabel)crouchButton.setAttribute('aria-label',crouchLabel);
  const crouchText=crouchButton.querySelector('small');
  if(crouchText.textContent!==crouchCaption)crouchText.textContent=crouchCaption;
  if(config.trial&&$('lab-camera-settings').open)$('lab-metrics').textContent=`${fps} FPS · ${ctxRoom(s)} · altura ${s.y.toFixed(1)} m · rumbo ${Math.round((s.yaw*180/Math.PI%360+360)%360)}°`;
 }
 function interactionLabel(target){
  if(s.hidden)return 'Salir del escondite';
  if(s.lying||s.seated)return 'Levantarse';
  if(!target)return 'Interactuar';
  if(target===world.pianoSheet)return 'Recoger partitura';
  switch(target.kind){
   case 'door':return target.id==='entrada'&&target.sealed&&events.phase==='escape'?'Abrir con llave maestra':target.open?'Cerrar puerta':'Abrir puerta';
   case 'screwdriver':return 'Recoger destornillador';
   case 'vent':return !target.unlatched?(s.inventory.screwdriver?'Desatornillar rejilla':'Examinar tornillos'):target.coverAmount<1?'Retirando la tapa…':'Enviar a Emy al conducto';
   case 'drawer':return target.open?'Cerrar cajón':'Abrir cajón';
   case 'key':return target.master?'Recoger llave maestra':'Recoger llave';
   case 'note':return target.id===NEWSPAPER_ID?'Leer periódico':'Leer nota';
   case 'rescue':return 'Liberar a Louis';
   case 'hide':return target.requiresCrouch&&!s.crouched?'Agáchate primero':target.label;
   case 'battery':return 'Recoger pila';
   case 'flashlight':return 'Recoger linterna';
   case 'piano':return target.solved?'Practicar pieza completa':'Tocar el piano';
   case 'rc-car':return 'Recoger auto RC';
   case 'television':return target.power.on?'Apagar tele':'Encender tele';
   case 'power-switch':return target.power.on?'Cortar corriente':'Restablecer corriente';
   case 'rug':return target.aside?'Volver a cubrir':'Apartar tapete';
   case 'hatch':return target.open?'Cerrar trampilla':target.locked?'Abrir candado':'Abrir trampilla';
   case 'curtain':return target.open?'Cerrar cortina':'Apartar cortina';
   case 'tap':return target.on?'Cerrar llave':'Abrir llave';
   case 'cupboard':return target.open?'Cerrar mueble':'Abrir mueble';
   case 'safe':return mirrorSafe.opened?'Ver contenido':'Introducir código';
   case 'holiday-switch':return !housePowered(world.lights.power)?'Árbol sin corriente':holidayPowered(world.holiday)?'Apagar árbol':'Encender árbol';
   case 'gift':return 'Abrir regalo';
   case 'collectible':return 'Recoger peluche';
   case 'light-switch':return !housePowered(world.lights.power)?'Sin corriente':target.circuit.on?'Apagar luz':'Encender luz';
   default:return target.label||'Examinar';
  }
 }
 let mapPadLast=0,viewerPadLast=0;
 function pollHousePad(){
  const pad=padSession.poll();padState=EMPTY_PAD;
  if(padSession.calibrating||padSession.mode!=='gamepad'||!hasFocus||document.hidden||isPortrait()||handoffFinishing||contextLost){if(throwChargeSource==='pad')cancelThrowCharge();houseMenu.clear();snakePad.reset();if(padPeekHeld)endPeek();return;}
  if(manual.active){houseMenu.clear();if(pad.pressed[0]||pad.pressed[1])manual.close();return;}
  if(pad.pressed[9]&&modal==='Pausa'){togglePause();return;}
  if(campaignPause&&pad.pressed[9]&&!modal&&!captureShot&&ready){openPause();return;}
  if(loisDialogue.active){houseMenu.clear();if(pad.pressed[0]||pad.pressed[2])runAction('lois:next');if(pad.pressed[1])runAction('lois:close');return;}
  if(piano&&pianoRunning()){
    houseMenu.clear();piano.setControllerMode(true);
    if(piano.isQte()){
     if(pad.pressed[9]){modalClose();return;}
     const hits=[0,1,2,3].filter(i=>pad.pressed[i]);
     if(hits.length)piano.pressQte(hits.length===1?hits[0]:-1,performance.now());return;
    }
    if(pad.pressed[1]||pad.pressed[9]){modalClose();return;}
    if(!['free','intro','practice'].includes(piano.mode)){
     pianoPad.reset();piano.keys.forEach(key=>key.removeAttribute('data-pad-selected'));
     if(piano.mode==='complete'&&pad.pressed[0])modalClose();return;
    }
    if(piano.padNote==null)piano.padNote=piano.mode==='free'?0:piano.score[piano.index][1];
    const dir=pianoPad.step(pad,performance.now());
    const offset=pad.pressed[4]?-1:pad.pressed[5]?1:dir==='left'?-1:dir==='right'?1:dir==='up'?-3:dir==='down'?3:0;
    piano.padNote=(piano.padNote+offset+piano.keys.length)%piano.keys.length;
    const key=piano.keys[piano.padNote];
    for(const candidate of piano.keys){if(candidate===key)candidate.setAttribute('data-pad-selected','true');else candidate.removeAttribute('data-pad-selected');}
    if(document.activeElement!==key)key.focus({preventScroll:true});
    if(pad.pressed[0])playPiano(piano.padNote);return;
   }
   pianoPad.reset();
   if(phone.open&&phone.app==='emy'&&!modal&&!emyMenuOpen){
   if(phone.emyViewer){const now=performance.now(),ms=Math.min(65,Math.max(0,now-viewerPadLast));viewerPadLast=now;const zoom=Number(!!pad.buttons?.[7])-Number(!!pad.buttons?.[6]);if(Math.abs(pad.aimX)>.08||Math.abs(pad.aimY)>.08)phone.emyViewer.orbitBy(pad.aimX*ms*.0022,pad.aimY*ms*.0017);if(zoom)phone.emyViewer.adjustZoom(Math.exp(zoom*ms*.0015));}
   if(phone.emyFull){if(pad.pressed[1]){houseMenu.clear();phone.fullEmy(false);return;}if(pad.pressed[3])phone.emyViewer?.reset();houseMenu.step(phone.emyPanel,pad,{page:'emy-full',preferred:'[data-emy-preview=back]'});return;}
  }
  if(phone.open&&phone.app==='postprocessing'&&renderer?.postprocessing){renderer.postprocessing.temporaryOriginal=document.activeElement?.id==='pp-hold-original'&&!!pad.buttons?.[0];}
  if(phone.open&&phone.app==='snake'&&!modal&&!emyMenuOpen){
   houseMenu.clear();
   const dir=snakePad.step(pad,performance.now());
   if(dir)phone.key('Arrow'+dir[0].toUpperCase()+dir.slice(1));
   if(pad.pressed[1]){snakePad.reset();phone.setApp('home');resetInput();}
   else if(pad.pressed[0]&&phone.dead)phone.setApp('snake');return;
  }
  snakePad.reset();
  const emotesOpen=!$('house-emotes').hidden;
  if(modal||intro||emyMenuOpen||phone.open||phone.editing||$('lab-camera-settings').open||emotesOpen){
   const scope=modal||intro?dialog:emyMenuOpen?($('house-emy-map').hidden?$('house-emy-menu'):$('house-emy-map')):phone.editing?phone.host.querySelector(phone.preview?'.hud-preview-tools':'.hud-editor'):phone.open?phone.host.querySelector('.phone-screen'):emotesOpen?$('house-emotes'):$('lab-camera-settings');
   if(modal==='Caja fuerte'&&activeSafe){
    if(pad.pressed[2]){runAction('safe:back');return;}
    if(pad.pressed[3]){runAction('safe:submit');return;}
   }
   if(phone.open&&!modal&&!emyMenuOpen&&!phone.editing&&phone.app==='home'&&(pad.pressed[4]||pad.pressed[5])){phone.changePage((phone.homePage+(pad.pressed[4]?-1:1)+2)%2);houseMenu.clear();return;}
   if(scope===$('house-emy-map')){
    if(pad.pressed[4]||pad.pressed[5]){const floor=((emyMapFloor+1+(pad.pressed[4]?-1:1)+3)%3)-1;emyMapSelected='';mapPreview=null;runAction('emy:floor:'+floor);houseMenu.clear();return;}
    const now=performance.now(),elapsed=Math.min(65,Math.max(0,now-mapPadLast));
    if(elapsed>=32){mapPadLast=now;const zoom=Number(!!pad.buttons?.[7])-Number(!!pad.buttons?.[6]);if(Math.abs(pad.aimX)>.08||Math.abs(pad.aimY)>.08||zoom){miniatureView=changeMiniatureView(miniatureView,{yaw:pad.aimX*elapsed*.0025,pitch:-pad.aimY*elapsed*.0016,zoom:Math.exp(zoom*elapsed*.0017)});scheduleMiniature();}}
   }
   if(modal===NEWSPAPER_TITLE){const body=dialog.querySelector('.lab-paper-body');if(body&&Math.abs(pad.aimY)>.15)body.scrollTop+=pad.aimY*14;}
   const page=modal||intro?String(modal||'intro'):emyMenuOpen?String(emyMapFloor):phone.editing?'editor':phone.open?phone.app+':'+phone.homePage:'';
   if(pad.pressed[1]){
    houseMenu.clear();
    if(modal&&!intro&&events.phase!=='safe'&&events.phase!=='failed'){paused=false;modalClose();}
    else if(emyMenuOpen){if(!$('house-emy-map').hidden)runAction('emy:map:back');else closeEmyMenu();}
    else if(phone.editing)void phone.layoutAction('done');
    else if(phone.open&&phone.app==='postprocessing'&&phone.postprocessingApp?.panel.querySelector('.pp-keyboard:not([hidden])')){phone.postprocessingApp.panel.querySelector('.pp-keyboard').hidden=true;phone.postprocessingApp.panel.querySelector('#pp-name')?.blur();resetInput();}
    else if(phone.open){if(phone.app==='home')phone.close();else if(phone.app==='photos'&&phone.selectedPhoto)phone.setApp('photos');else phone.setApp('home');resetInput();}
    else if(emotesOpen)runAction('emotes');
    else if($('lab-camera-settings').open){$('lab-camera-settings').open=false;resetInput();}
    return;
   }
   const preferred=scope===$('house-emy-menu')?'.emy-card':scope===$('house-emy-map')?'[aria-selected=true]':phone.open&&!emyMenuOpen&&!modal?'main button,#lab-camera-settings input,#lab-camera-settings select':'';
   if(houseMenu.step(scope,pad,{page,preferred})){play('click',null,.12);if(options.haptics!==false)padSession.rumble([18]);}return;
  }
  houseMenu.clear();
  if(cinematic){if(pad.pressed[9])runAction('pause');return;}
  if(isPaused()||finalCutscene&&!finalCutscene.playable)return;
  if(pad.pressed[9]){togglePause();return;}
  if(rc?.mode==='driving'){padState=pad;if(pad.pressed[0])runAction('rc:noise');if(pad.pressed[3]&&canTrapPursuer(pursuer,world.hatch,rcTrap.armed))runAction('rc:trap');if(pad.pressed[1])runAction('rc:stop');return;}
  padState=pad;
  if(hidePeekSupported(s.hidden)){padPeekHeld=!!pad.buttons?.[6];peekHeld=padPeekHeld;}else if(padPeekHeld)endPeek();
  if(pad.pressed[2]){if(!$('lois-talk').hidden&&!root.classList.contains('house-action-ready'))runAction('lois:talk');else runAction('interact');return;}
  if(pad.pressed[13]&&!$('lois-talk').hidden){runAction('lois:talk');return;}
  if(pad.pressed[1]){runAction('crouch');return;}
  if(pad.pressed[0]){runAction('hop');return;}
  if(pad.pressed[15]&&phone.unreadCount&&canUseHotbar()&&!notePresentation&&!s.hidden&&!s.lying&&!s.seated&&events.phase!=='hide'){
   releaseMouse();equip('phone',false);phone.show('messages');resetInput();return;
  }
  if(pad.pressed[3]){runAction('flash');return;}
  if(heldNoise&&!matchaPrep&&!heldNoise.drinking&&!heldNoise.drinkLower&&pad.pressed[7]&&throwChargeStart===null){throwChargeStart=performance.now();throwChargeSource='pad';}
  if(throwChargeStart!==null&&throwChargeSource==='pad'){
   if(!heldNoise){throwChargeStart=null;throwChargeSource=null;throwPower=1;}
   else if(!pad.buttons?.[7]){throwPower=.45+.65*Math.min(1,(performance.now()-throwChargeStart)/850);throwChargeStart=null;throwChargeSource=null;runAction('noise:throw');throwPower=1;return;}
  }
   if(pad.pressed[11]){runAction('noise:kick');return;}
  if(pad.pressed[8]){runAction('bag');return;}
  if(pad.pressed[12]&&!root.querySelector('[data-act=emotes]').hidden){runAction('emotes');return;}
  if(pad.pressed[4]||pad.pressed[5]){
   const slots=phone.padSlots();
   const i=slots.findIndex(b=>b.dataset.equip===equipment);
   if(canUseHotbar()&&!remoteInUse()&&!notePresentation){const dir=pad.pressed[4]?-1:1;const index=i<0?(dir>0?0:slots.length-1):(i+dir+slots.length)%slots.length;equip(slots[index].dataset.equip);phone.revealEquipment(dir);}
  }
 }
 function doorActors(includeProps=world.objects.some(o=>o.motion&&o.kind!=='door')){
  const others=[];
  if(pursuer&&(pursuer.available??pursuer.active))others.push({x:pursuer.x,y:pursuer.y,z:pursuer.z,radius:.19,bodyHeight:1.72});
  if(world?.emy&&!world.emy.hidden)others.push({x:world.emy.x,y:world.emy.y,z:world.emy.z,radius:.24,bodyHeight:.72});
  if(louis)others.push({x:louis.x,y:louis.y,z:louis.z,radius:.20,bodyHeight:1.70});
  if(rc&&['driving','parked','disabled','deploying'].includes(rc.mode))others.push({x:rc.x,y:rc.y,z:rc.z,radius:.22,bodyHeight:.38});
  // Loose objects protect drawers and cupboard leaves, but cannot block
  // a story door, NPC route or already reserved refrigerator shelf.
  if(includeProps)for(const p of noiseProps)if(!p.held&&!p.flight&&!p.broken&&!p.hung&&!p.mounted&&!p.concealed&&!p.fridgeSlot&&!p.frameSecretOf&&!p.mountMotion&&!p.holidayMotion){
   const at=p.placementMotion?.to||p.box;
   if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||!Number.isFinite(at.z))continue;
   others.push({environmentProp:p.placementMotion?{...p,box:{...p.box,...at}}:p});
  }
  return others;
 }
 function syncSafeContents(){
  if(!mirrorSafe.opened||world.pianoSheet.taken)return;
  const safe=world.objects.find(o=>o.id==='mirror-safe');
  const visible=!!safe&&safe.amount>=.98&&(!safe.motion||safe.motion.target===1);
  const sheet=world.pianoSheet;
  if(sheet.concealed===!visible&&sheet.interactable===visible)return;
  sheet.concealed=!visible;sheet.interactable=visible;renderer.updateVisibility();
 }
 function tick(dt){
  if(isPaused()||finalCutscene&&!finalCutscene.playable)return;
  const safe=mirrorSafe.opened?world.objects.find(o=>o.id==='mirror-safe'):null;
  const safeClosing=!!safe?.motion&&safe.motion.target===0;
  updateFurniture(world.objects,dt,s,doorActors());
  if(safeClosing&&!safe.motion&&safe.amount===0)play('safe-close',safe,.8);
  syncSafeContents();
  const gifted=advanceGift(world.holiday,dt);if(gifted)showPlush(gifted);
  const wasUntying=louis?.phase==='untying',previousUntie=louis?.age||0;
  const louisCue=updateLouisEscape(louis,dt,s,finalCutscene?.playable?finaleLouisGoal(s):null);
  if(wasUntying)for(const cue of collectCinematicCues('untie',previousUntie,louisCue==='untied'?LOUIS_UNTIE_SECONDS:louis.age,louis.untieCues)){
   play(cue.sound,louis,cue.level);if(cue.caption)caption(cue.caption);
  }
  if(louisCue==='untied'){
   for(const box of world.boxes)if(box.id.startsWith('captive-rope-'))box.hiddenGeometry=true;
   rebuild();play('cloth',louis);say('¡Las cuerdas cedieron! Louis sube con cuidado hacia la cocina.',5);
  }
  if(louisCue==='hidden'){
   events.phase='rc-setup';saveCheckpoint();say('Louis se escondió tras la barra de la cocina. Prepara la trampa en la escotilla.',6);
  }
  if(louis&&(['untying','climb','hide'].includes(louis.phase)||(louis.phase==='hidden'&&louis.age<1.6)))return;
  if(rc){
   updateRC(rc,dt);
   if(rc.mode==='driving'){
    const steer=Number(keys.has('d')||keys.has('ArrowRight'))-Number(keys.has('a')||keys.has('ArrowLeft'))+joystick.x+padState.moveX;
    const throttle=Number(keys.has('w')||keys.has('ArrowUp'))-Number(keys.has('s')||keys.has('ArrowDown'))-joystick.z-padState.moveY;
    driveRC(rc,world,{steer,throttle},dt);return;
   }
   if(rc.mode==='deploying')return;
  }
  updatePowerLever(world.lights.meter,reducedMotion.matches?1:dt);
  const hatch=world.hatch,hatchTarget=Number(hatch.open);
  if(hatch.amount!==hatchTarget&&(!hatch.open||!emyOccupiesHatch(emyCompanion))){
   poseHatch(hatch,reducedMotion.matches?hatchTarget:clamp(hatch.amount+Math.sign(hatchTarget-hatch.amount)*dt/.64,0,1));
  }
  const rug=world.hatchRug,rugTarget=Number(rug.aside);
  if(rug.amount!==rugTarget)poseHatchRug(rug,reducedMotion.matches?rugTarget:clamp(rug.amount+Math.sign(rugTarget-rug.amount)*dt/.44,0,1));
  if(demo&&puzzle.key&&!puzzle.door&&world.objects.find(o=>o.id==='dormitorio').open)puzzle=puzzleEvent(puzzle,'door');
  handAction=Math.max(0,handAction-dt*3.5);
  clickAction=Math.max(0,clickAction-dt*6.0);
  switchAction=Math.max(0,switchAction-dt*2.8);
  if(!switchAction||s.hidden||s.lying||s.seated||phone.open||cinematic||remoteInUse()||propRelease||keyTurn||notePresentation||batterySwap!==null){switchAction=0;switchTarget=null;}
  if(propRelease&&(propRelease.age+=dt)>(propRelease.placing?.52:.19))propRelease=null;
   petAction=canPetEmy(null,false)?Math.max(0,petAction-dt/1.4):0;
  const turn=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
  lookTarget.yaw+=(turn+padState.aimX*deviceLookMultiplier('gamepad'))*dt*1.65;
  lookTarget.pitch=clamp(lookTarget.pitch+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0)-padState.aimY*deviceLookMultiplier('gamepad'))*dt*1.12,-1.10,1.10);
  if(s.hidden){const limits=hideLookBounds(s.hidden,peekHeld||s.hidePeek>.1);lookTarget.yaw=clamp(lookTarget.yaw,s.hidden.yaw-limits.yaw,s.hidden.yaw+limits.yaw);lookTarget.pitch=clamp(lookTarget.pitch,-limits.pitch,limits.pitch);}
  const follow=followLook(s,lookTarget,dt,20);s.yaw=follow.yaw;s.pitch=follow.pitch;
  const targetDriftX=clamp(-(lookTarget.yaw-s.yaw)*.04,-.03,.03);
  const targetDriftY=clamp(-(lookTarget.pitch-s.pitch)*.03,-.02,.02);
  const springK=110,dampingC=16;
  const ax=(targetDriftX-handDrift.x)*springK-handDrift.vx*dampingC;
  const ay=(targetDriftY-handDrift.y)*springK-handDrift.vy*dampingC;
  handDrift.vx+=ax*dt;handDrift.x=clamp(handDrift.x+handDrift.vx*dt,-.04,.04);
  handDrift.vy+=ay*dt;handDrift.y=clamp(handDrift.y+handDrift.vy*dt,-.03,.03);
  let forward=Number(keys.has('w'))-Number(keys.has('s'))-joystick.z-padState.moveY;
  let side=Number(keys.has('d'))-Number(keys.has('a'))+joystick.x+padState.moveX;
  if(matchaPunch>0||matchaPrep||s.hidden||s.lying||phone.open&&!phone.canWalk||events.phase==='arrival'||events.phase==='safe'||events.phase==='failed'){forward=side=0;}
  if(s.seated){
    const seat=s.seated,wasApproaching=seat.phase==='approach';
    if(Math.hypot(forward,side)>.15||pursuer.active&&Math.abs(pursuer.y-s.y)<.5&&Math.hypot(pursuer.x-s.x,pursuer.z-s.z)<2.8)leaveSeat(seat);
    s.seated=advanceSeat(seat,s,dt,reducedMotion.matches);
    if(wasApproaching){lookTarget.yaw=s.yaw;lookTarget.pitch=s.pitch;}
    if(s.seated){forward=side=0;}
   }
   const length=Math.hypot(forward,side);if(length>1){forward/=length;side/=length;}
  if(stickPointer===null)drawStick(side,-forward);
  // Movement intent is analogue and frame-rate independent. The room geometry,
  // stairs and collision checks still run through the original swept navigator.
  const movementLocked=!!(s.seated||finalCutscene?.gardenView||s.hidden||s.lying||phone.open&&!phone.canWalk||events.phase==='arrival'||events.phase==='safe'||events.phase==='failed');
  const intent=movementLocked?{forward:0,side:0}:advanceMoveIntent(velocity,forward,side,dt);
  velocity.forward=intent.forward;velocity.side=intent.side;
  const wantsSprint=!!padState.buttons[10]||joystick.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight');
  if(!wantsSprint)s.exhausted=false;
  const steepSteps=isOnStairs(s,getStairDirection,inHatch);
  const sprint=!phone.open&&wantsSprint&&length>.08&&!steepSteps&&!s.crouched&&!s.exhausted&&s.stamina>0;
  const targetSpeed=s.crouched?KITTY_SPEED.crouch:steepSteps?KITTY_SPEED.stairs:sprint?KITTY_SPEED.run:KITTY_SPEED.walk;
  velocity.speed=advanceMoveSpeed(velocity.speed,targetSpeed,dt);
  // Entering stairs or a crawlspace is safety-critical: clamp immediately.
  // Leaving them can accelerate smoothly without a dangerous speed burst.
  if(steepSteps||s.crouched)velocity.speed=Math.min(velocity.speed,targetSpeed);
  const dx=(Math.sin(s.yaw)*intent.forward+Math.cos(s.yaw)*intent.side)*velocity.speed*dt;
  const dz=(Math.cos(s.yaw)*intent.forward-Math.sin(s.yaw)*intent.side)*velocity.speed*dt;
  const body=s.crouched?1.04:1.64;
  const moved=movementLocked?0:navigate(s,world,dx,dz,body);
  if(!movementLocked)for(const cue of bumpBookShelves(world,s,dx,dz,sprint,velocity.speed,dt)){play('clatter',cue,.78);pursuer?.hearNoise({x:cue.x,y:s.y,z:cue.z},1.1);caption(cue.fall?'La estantería se vuelca.':'Los libros se desploman.');}
  s.cameraGround=reducedMotion.matches?s.y:advanceCameraFloor(s.cameraGround,s.y,dt);
  if(events.phase==='escape'&&!world.objects.find(o=>o.id==='entrada').sealed&&louis?.phase==='follow'&&s.z>12.35&&s.x>4.6&&s.x<7.2){
   const ground=0,walk=2.70;
   finalCutscene={elapsed:0,cues:new Set(),camera:cameraOf(s),playable:false,runAge:0,
    kitty:{from:{x:s.x,z:s.z},to:{x:5.56,z:14.05},ground,walk,stand:0},
    louis:{from:{x:louis.x,y:louis.y,z:louis.z,yaw:louis.yaw,crouch:louis.crouch},to:{x:6.23,z:13.95},ground,walk,stand:0},
    louisStride:louis.walk,louisAge:louis.age};
   world.emy.hidden=true;for(const {box} of world.emy.parts)box.hiddenGeometry=true;
   renderer.updateVisibility();events.phase='ending';phone.close();releaseMouse();resetInput();
   louis.exitRouteActive=false;louis.concealed=false;louis.speed=0;
  }
  s.sprinting=sprint&&moved>.002;
  if(s.sprinting){
   s.stamina=Math.max(0,s.stamina-dt);s.recoveryDelay=.60;
   if(s.stamina===0)s.exhausted=true;
  }else{
   s.recoveryDelay=Math.max(0,s.recoveryDelay-dt);
   if(!s.recoveryDelay)s.stamina=Math.min(SPRINT_SECONDS,s.stamina+dt*.9);
  }
  if(!s.seated)s.eye=advanceEye(s.eye,s.crouched,dt);
  if(moved>.0001)s.bob+=moved*(s.crouched?5:8);
  for(const cue of floorSounds.advance(dt,s,moved,world))play(cue.kind,cue.origin?{...cue.origin,y:cue.origin.y+.25}:null,cue.level);
 }
 const visualBudget=createHouseBudget();visualBudget.select(options.qualityMode);
 const perfSampler=createFrameSampler(),fpsSampler=createFrameSampler(60);let perfEnabled=false,perfAt=0,idleWarm=null,fpsAt=0,fpsWasActive=false;
 const fpsNode=$('house-fps');
 function clearFPS(){fpsSampler.reset();fpsAt=0;fpsWasActive=false;fpsNode.hidden=true;fpsNode.textContent='';}
 const perfReport=()=>({...perfSampler.report(),quality:options.quality,qualityMode:options.qualityMode,qualityAuto:visualBudget.state().auto,staticSubmitted:renderer.staticSubmitted??0,staticDrawCalls:renderer.staticDrawCalls??0,pursuerPoseEvaluations:renderer.pursuerPoseEvaluations??0,renderScale:renderer.adaptiveScale,renderWidth:canvas.width,renderHeight:canvas.height,targetFPS:60,room:ctxRoom(s),vertices:renderer.vertexCount,triangles:renderer.triangleCount,shadowPasses:renderer.shadowPasses??0,reflectionUploads:renderer.reflectedUploads??0,reflectionBytes:renderer.reflectedBytes??0,dynamicUploads:renderer.dynamicUploads??0,dynamicUploadBytes:renderer.dynamicUploadBytes??0});
 function warmPursuer(){
  if(!demo||config.trial||!renderer||idleWarm!==null||typeof window.requestIdleCallback!=='function')return;
  // Optional idle work only; no timers forcing a heavy task during a frame.
  // Use the existing mesh/atlas, not a second GPU texture or shadow buffer.
  if(isPaused()||phone.open||remoteInUse()||pursuer.mode==='chase'||pursuer.caught)return;
  const target=renderer;
  const name=!target.pursuerMeshes?.patrol?'patrol':!target.pursuerShadowMesh&&target.shadows.available?'shadow':!target.pursuerMeshes?.capture&&(events.phase==='rc-setup'||events.phase==='escape')?'capture':!target.lowMaterialsPrepared&&options.qualityMode==='medium'?'low-materials':null;
  if(!name)return;
  idleWarm=window.requestIdleCallback(deadline=>{
   idleWarm=null;
   if(!active||contextLost||document.hidden||target!==renderer||isPaused()||phone.open||remoteInUse()||pursuer.mode==='chase'||pursuer.caught||deadline.timeRemaining()<14)return;
   if(name==='shadow')target.preparePursuerShadowMesh();
   else if(name==='low-materials')target.prepareLowMaterials();
   else target.preparePursuerMesh(name);
  });
 }
 function showLives(lives){
  const notice=$('house-lives');
  notice.querySelector('.life-slots').innerHTML=lifeSlots(lives);
  notice.querySelector('strong').textContent=options.difficulty==='easy'&&lives>0?'Emy te protege · vidas conservadas':lives===1?(s.emyRescueUsed?'¡Última vida! Emy te salvó':'Te queda una vida'):lives===0?'0 vidas · Emy, ¡ayuda!':'Te quedan '+lives+' vidas';
  notice.hidden=false;lifeNoticeLeft=LIFE_NOTICE_SECONDS;
 }
 function beginMatchaCounter(){
  if(!tryMatchaCounter(matchaPower,pursuer,s))return false;
  // A counter never consumes or renews the effect. Keep the live timer,
  // and persist its current value and the next stable landing separately.
  matchaLandingSaved=false;
  if(lastSafeCheckpoint){lastSafeCheckpoint={...lastSafeCheckpoint,matchaPower:snapshotMatchaPower(matchaPower)};persistCheckpoint(lastSafeCheckpoint);}
  cancelPreparation(matchaPrep);matchaPrep=null;hidePreparationVisuals(matchaVisuals);cancelThrowCharge();resetDrinkGesture(heldNoise);switchAction=0;switchTarget=null;
  phone.close();
  if(rc?.mode==='driving'&&stopRC(rc)){equipment='rc';equipmentAge=0;phone.equip('rc');}
  resetInput();matchaPunch=MATCHA_PUNCH_SECONDS;handAction=1;
  if(!s.hidden&&!s.lying){const aim=Math.atan2(pursuer.x-s.x,pursuer.z-s.z);lookTarget.yaw=s.yaw+Math.atan2(Math.sin(aim-s.yaw),Math.cos(aim-s.yaw));lookTarget.pitch=clamp(Math.atan2(pursuer.y+1.4-(s.cameraGround??s.y)-s.eye,Math.max(.4,Math.hypot(pursuer.x-s.x,pursuer.z-s.z))),-.65,.65);}
  sound.setThreat(false);play('cloth',pursuer,.7);
  say('Kitty: ¡Mi matcha no se negocia!',2.6);haptics.pulse('puzzle');
  return true;
 }
 function beginCapture(){
  if(captureShot)return;
  // Real capture interception, before captureLoss or the Emy rescue.
  if(matchaPower.remaining>0&&['patrol','hunt','evaded','rc-setup'].includes(events.phase)&&pursuer.caught&&beginMatchaCounter())return;
  countdown.hidden=true;for(const node of guides)node.hidden=true;
  haptics.pulse('capture');
  // Save the debit immediately so reloading during the cinematic cannot undo it.
  const safeBeforeCapture=lastSafeCheckpoint;
  const loss=captureLoss(s.lives,lastSafeCheckpoint,pursuer.witnessed,s.emyRescueUsed,options.difficulty==='easy');
  const retrySave=campaignPause&&loss.ending&&safeBeforeCapture?{...safeBeforeCapture,lives:1,emyRescueUsed:true,hide:undefined}:null;
  const endingStatus=loss.ending?config.onEnding?.('captured'):undefined;
  s.lives=loss.lives;s.emyRescueUsed=loss.emyRescueUsed;lastSafeCheckpoint=loss.checkpoint??retrySave;
  checkpointStore?.save(lastSafeCheckpoint);
  const from=cameraOf(s);
  const hiding=world.objects.find(object=>object.id===(s.hidden?.objectId||poseTransition?.object.id));
  if(hiding?.wardrobeLeaves){poseFurniture(hiding,1);renderer.updateVisibility();}
  captureShot={from,loss,endingStatus,actor:pursuer.snapshot(),elapsed:0,timing:captureTiming(captureCount++),
   constrain:capturePath(world.boxes,from),lamp:flashlightBeam(),
   kitty:{x:s.x,y:s.y,z:s.z,yaw:s.yaw},attacker:{...pursuer.snapshot()}};
  if(loss.emyRescue){captureShot.stage=planEmyRescueShot(world,captureShot.kitty,captureShot.attacker,from,world.emy);captureShot.kittyPose=createPose();if(!captureShot.stage.realStart){world.emy.hidden=true;for(const {box} of world.emy.parts)box.hiddenGeometry=true;renderer.updateVisibility();}}
  phone.close();releaseMouse();resetInput();sound.stopEmote();
  $('house-emotes').hidden=true;
  $('lab-camera-settings').open=false;
  sound.carEngine(null);sound.rcMotor(0);sound.stopPolishLoops();
  $('capture-loss').hidden=true;captureLayer.style.removeProperty('--capture-dark');
  captureLayer.hidden=false;root.classList.add('house-capture-active');
  captureCaption.textContent=options.captions!==false?(loss.emyRescue?'[Emy escucha el peligro y corre hacia Kitty]':'[El secuestrador te agarra]'):'';
  sound.setCaptureQuiet(!loss.emyRescue);
  if(!loss.emyRescue)sound.captureCue('capture-grab');
  // The old life card covered Emy at ground level. Show it only after
  // the rescue has handed back control, not over the actual performance.
  else{lifeNoticeLeft=0;$('house-lives').hidden=true;}
 }
 function renderEmyLastChance(delta){
  const shot=captureShot,previous=shot.elapsed;
  if(captureRunning())shot.elapsed+=delta;
  const B=EMY_RESCUE_BEATS,t=shot.elapsed,reduced=reducedMotion.matches,pose=sampleEmergencyRescue(t,shot.stage);
  if(poseEmyLastChance(shot,world.emy,pursuer,reduced))renderer.updateVisibility();
  const crossed=at=>previous<at&&t>=at;
  if(crossed(B.enter)){play('cat',world.emy,1.15);if(options.captions!==false)captureCaption.textContent='[Emy corre hacia Kitty]';}
  if(crossed(B.launch)&&options.captions!==false)captureCaption.textContent='[¡Emy salta!]';
  if(crossed(B.impact)){play('cloth',pursuer,.95);haptics.pulse('capture');if(options.captions!==false)captureCaption.textContent='[El secuestrador retrocede y suelta a Kitty]';}
  if(crossed(B.impact+.08)&&!shot.stage.compact)play('scratch',world.emy,.64);
  if(crossed(B.land)){play('footstep',world.emy,.45);if(options.captions!==false)captureCaption.textContent='[Emy se queda junto a Kitty]';}
  if(crossed(B.relief)){play('cat',world.emy,.45);if(options.captions!==false)captureCaption.textContent='[Kitty está a salvo]';}
  const fade=shot.stage.compact?1:Math.max(0,1-(t-(shot.stage.realStart?0:B.enter))/.26,(t-(B.end-.25))/.25);
  captureLayer.style.setProperty('--capture-edge',String(.17+.08*pose.foe.hit));
  captureLayer.style.setProperty('--capture-dark',String(Math.min(1,fade)));
  const camera=shot.stage.camera,dx=pose.focus.x-camera.x,dz=pose.focus.z-camera.z;
  const view=shot.stage.compact?{...shot.from}:{...camera,yaw:Math.atan2(dx,dz),pitch:Math.atan2(pose.focus.y-camera.y,Math.max(.1,Math.hypot(dx,dz)))};
  try{
   renderer.render(view,0,elapsed+t,false,{
    reduced,shotLight:.70,captureProjection:shot.stage.viewMode==='third'?.82:1,pursuer:{...pursuer.snapshot(),rescueGrip:pose.foe.grip,rescueImpact:pose.foe.hit,rescueSide:shot.stage.side,rescueStep:pose.foe.step,rescueDistance:pose.foe.retreatDistance},
    ...(shot.stage.viewMode==='third'?{thirdPerson:pose.kitty,actorPose:sampleRescuedKitty(t,shot.kittyPose),feetY:pose.kitty.y,actorTime:t,equipment:'empty'}:{}),television});
   if(import.meta.env.DEV&&shot.qaTimes){
    while(shot.qaTimes.length&&t>=shot.qaTimes[0]){
     const target=shot.qaTimes.shift();
     emergencyEvidence.push({target,elapsed:t,kind:shot.stage.kind,visibility:shot.stage.visibility,pose,lifeNoticeHidden:$('house-lives').hidden,caption:captureCaption.textContent,frame:canvas.toDataURL('image/png')});
    }
   }
  }catch(error){interruptGraphics('Error en el rescate de Emy',String(error.message||error));return;}
  if(t<B.end)return;
  const restore=shot.loss.checkpoint,chat=phone.snapshotChat(events);
  captureShot=null;captureLayer.hidden=true;$('capture-loss').hidden=true;
  root.classList.remove('house-capture-active');
  sound.setCaptureQuiet(false);
  reset(restore);phone.restoreChat(events,chat);
  if(pursuer.active)pursuer.cooldown();
  saveCheckpoint();showLives(shot.loss.lives);startRecoveryFade();queueTutorial('lives');
  say(shot.loss.easy?'¡Emy te ha salvado! Conservas tus vidas.':'¡Emy te ha salvado! Te regaló una última oportunidad. Escapa con Louis.',6);
  last=performance.now();
 }
 function renderCapture(delta){
  if(captureShot?.loss.emyRescue){renderEmyLastChance(delta);return;}
  const shot=captureShot,previous=shot.elapsed,timing=shot.timing;
  if(captureRunning())shot.elapsed+=delta;
  if(shot.elapsed>=timing.end){
   const {lives,checkpoint:restore}=shot.loss;
   const defeat=$('capture-loss');
   if(defeat.hidden){
    defeat.querySelector('p').textContent=lives?'Volverás al último punto seguro.':'Final alternativo · esta vez Emy ya no pudo salvarte.';
    defeat.hidden=false;captureLayer.style.setProperty('--capture-dark','1');
    captureCaption.textContent='';
    if(!lives)showLives(0);
   }
   if(shot.elapsed<timing.end+(lives?1.35:LIFE_NOTICE_SECONDS))return;
   captureShot=null;captureLayer.hidden=true;defeat.hidden=true;root.classList.remove('house-capture-active');
   sound.setCaptureQuiet(false);
   if(lives){
    const chat=phone.snapshotChat(events);
    reset(restore);phone.restoreChat(events,chat);
    if(['patrol','hunt'].includes(events.phase))pursuer.cooldown();
    saveCheckpoint();showLives(lives);startRecoveryFade();queueTutorial('lives');
   }else{
    // Genuine second ending; do NOT auto-restart or erase the story decision.
    events.phase='failed';s.emyRescueUsed=true;
    if(!campaignPause)checkpointStore?.save(null);
    showModal('Final 2 · La casa se queda en silencio',
     `<div class="ending-discovery"><span aria-hidden="true">✦ ♡ ✦</span><strong>${shot.endingStatus==='known'?'Final alternativo redescubierto':shot.endingStatus==='unsaved'?'Final alternativo descubierto':shot.endingStatus==='new'?'¡Nuevo final desbloqueado!': 'Final alternativo · Una pesadilla'}</strong><small>${shot.endingStatus==='new'||shot.endingStatus==='known'?'Disponible en el álbum de esta partida.':shot.endingStatus==='unsaved'?'No se pudo guardar en el álbum.':'Vista del desenlace alternativo.'}</small></div><p>Kitty agotó sus oportunidades. Esta vez no pudo rescatar a Louis, pero descubriste otra parte de la historia.</p><p>Puedes volver a intentarlo y descubrir un desenlace diferente.</p>`,
     [...(campaignPause&&lastSafeCheckpoint?[['Reintentar desde el punto seguro','retry-ending']]:[]),['Volver a intentarlo desde el principio','reset'],['Salir','exit']]);
   }
   last=performance.now();
   return;
  }
  const reduced=reducedMotion.matches;
  const shotFrame=captureFrame(shot.from,shot.actor,shot.elapsed,reduced,timing,shot.constrain);
  const style=captureLayer.style;
  style.setProperty('--capture-edge',.49+shotFrame.peripheral);
  style.setProperty('--capture-falloff',`${92-38*shotFrame.peripheral}%`);
  style.setProperty('--capture-dark',shotFrame.dark);
  const crossed=time=>previous<time&&shot.elapsed>=time;
  if(timing.pulses.some(crossed))sound.captureCue('capture-pulse');
  if(crossed(timing.breath)){
   sound.captureCue('capture-breath',timing.firstSide*.49);
   if(options.captions!==false)captureCaption.textContent='[Respira muy cerca]';
  }
  if(crossed(timing.tear))sound.captureCue('capture-tear',.32);
  if(crossed(timing.reveal)){
   sound.captureCue('capture-reveal',.12);
   if(options.captions!==false)captureCaption.textContent='[Alarido]';
  }
  if(crossed(timing.grab)){
   sound.captureCue('capture-snare',timing.firstSide*.42);
   sound.setCaptureQuiet(true,true);
   if(options.captions!==false)captureCaption.textContent='[Las patas se cierran sobre ti]';
  }
  if(crossed(timing.lock))sound.captureCue('capture-tug',-timing.firstSide*.38);
  if(crossed(timing.bite)){
   sound.captureCue('capture-bite');
   captureCaption.textContent='';
  }
  if(crossed(timing.swallow))sound.captureCue('capture-swallow');
  if(shotFrame.dark===1)return;
  try{
   renderer.render(shotFrame.camera,shot.lamp?shotFrame.lamp:0,elapsed+shot.elapsed,false,{shotLight:shotFrame.roomLight,
    pursuerLight:shotFrame.light,pursuerKey:shotFrame.key,captureProjection:shotFrame.projection,
    reduced,pursuer:shotFrame.actor,grasp:shotFrame.grasp,television});
  }catch(e){interruptGraphics('Error de renderizado',String(e.message||e));}
 }
 function updateStory(delta){
  if(!demo||isSuspended()||cinematic||emyShot||finalCutscene)return;
  if(events.phase==='car-preview'){
   events.time+=delta;poseArrivalCar(world.car,clamp(events.time/CAR_ARRIVAL_SECONDS,0,1));
   if(world.car.progress===1){events.phase='explore';say('Auto estacionado');}
   return;
  }
  if(scenario&&!scenario.milestone&&scenario.events!=='arrival'&&scenario.events!=='wake'&&!(scenario.v5==='matcha'&&['matcha-ko','matcha-retreat'].includes(pursuer.mode)))return;
  const finalPhase=['rc-rescue','rc-setup','escape','ending'].includes(events.phase);
  if(config.entry==='rescue'&&!finalPhase)return;
  const power=world.lights.power;
  // The first message teaches the real phone only while Kitty is safe.
  if(phoneIntroPending){
   if(events.phase!=='explore'||puzzle.door||pursuer.active){phoneIntroPending=false;queueTutorial('threat');}
   else if(canUseHotbar()&&!notePresentation&&!s.hidden&&!s.lying&&!s.seated&&!keyTurn&&batterySwap===null&&!loisShotDirector&&!poseTransition){
    if(equipment!=='phone'){releaseMouse();equip('phone',false);resetInput();phoneIntroAge=0;}
    phoneIntroAge+=delta;
    if(phone.open||reducedMotion.matches||phoneIntroAge>=.28){
     if(phone.open)phone.setApp('messages');else phone.show('messages');
     if(phone.open&&phone.app==='messages'){
      phoneIntroPending=false;
      const queued=pendingTutorials.indexOf('phone');if(queued>=0)pendingTutorials.splice(queued,1);
      tutorial('phone-chat');queueTutorial('threat');return;
     }
    }
   }
  }
  const change=finalPhase?null:events.observe(puzzle);
  if(change==='message'){
   sound.sequence('notification');
   if(tutorialEnabled&&!scenario&&!manual.seen.includes('phone-chat')){phoneIntroPending=true;phoneIntroAge=0;}
   else tutorial('threat');
   return;
  }
  if(change==='arrival'){
   campaignLook?.sync('arrival',renderer.postprocessing);
   sound.setStoryPhase('arrival');sound.setThreat(false);
   cancelEmote();$('house-emotes').hidden=true;
   phone.close();resetInput();encounterCheckpoint={x:s.x,y:s.y,z:s.z,yaw:s.yaw,pitch:s.pitch};
   poseArrivalCar(world.car,0);
   thirdView=null;for(const [dx,dz]of [[1.4,1.4],[-1.4,1.4],[0,1.8],[0,-1.8]]){const camera={x:s.x+dx,y:s.y+1.8,z:s.z+dz};if(!blocked(world.boxes,camera.x,camera.y-.1,camera.z,.1,.2)&&!lineBlocked(world.boxes,camera,{x:s.x,y:s.y+1.2,z:s.z})){thirdView={...camera,yaw:Math.atan2(-dx,-dz),pitch:-.2};break;}}
   setDoor(world.objects.find(o=>o.id==='entrada'),false);
  }
  if(pursuer.active&&!['hide','rc-rescue'].includes(events.phase)){
   pursuerCreakLeft=Math.max(0,pursuerCreakLeft-delta);
   const decoy=rc?.mode==='driving'&&(rc.noise>0||pursuer.canSee({x:rc.x,y:rc.y,z:rc.z,hidden:false,crouched:true,flashlight:false}))
    ?{active:true,noisy:rc.noise>0,x:rc.x,y:rc.y,z:rc.z,crouched:true,flashlight:false,hidden:false}:null;
   const hiding=s.hidden?world.objects.find(o=>o.id===s.hidden.objectId):poseTransition?.object;
   const previousMode=pursuer.mode;
   const deferredDoorSounds=[];
   const pursuitSignals=pursuer.update(Math.min(.055,delta),{x:s.x,y:s.y,z:s.z,reducedMotion:s.reduceBob,crouched:s.crouched,flashlight:flashlightBeam(),dark:!housePowered(power),hidden:!!s.hidden&&!poseTransition,entering:!!poseTransition?.entering,hideId:hiding?.id,hideExit:hiding?{x:poseTransition?.outside.x??s.hidden?.returnX??hiding.returnX,y:s.y,z:poseTransition?.outside.z??s.hidden?.returnZ??hiding.returnZ}:null},door=>{if(door.id!=='entrada'&&!door.sealed&&!door.locked&&!door.motion){const result=animateFurniture(door,true,{player:s,reducedMotion:reducedMotion.matches});if(result.started){deferredDoorSounds.push(door);return true;}}},decoy);
   // Priority: start the loud chase warning BEFORE any footstep, door, UI or capture cue.
   if(pursuitSignals.includes('spotted')){sound.playDangerAlert();phone.close();}
   for(const door of deferredDoorSounds)play('door-open',door);
   for(const signal of pursuitSignals){
    if(signal==='cut-power'&&power.on){toggleHousePower(world.lights.meter);play('power-cut',world.lights.meter);saveCheckpoint();}
    if(signal==='caught'&&matchaPower.remaining>0&&beginMatchaCounter())return;
     if(signal==='caught'&&['evaded','rc-setup'].includes(events.phase)){events.phase='failed';beginCapture();return;}
    if(signal==='step'){
     const surface=floorSurface(pursuer,world);play(surface==='stair'?'stair':surface,pursuer,.8);
     if(pursuerCreakLeft<=0&&['wood','stair'].includes(surface)&&Math.hypot(pursuer.x-s.x,pursuer.z-s.z)<7&&Math.abs(pursuer.y-s.y)<HEIGHT+.2){
      play('house-creak',pursuer,.42);pursuerCreakLeft=5.2+(pursuer.visited%3)*.7;
     }
    }
    if(signal==='matcha-hit'){intruderSpeech.trigger('matcha');play('matcha-punch',pursuer,1);caption('¡PUM!');haptics.pulse('matcha-hit');}
     if(signal==='matcha-flight')play('matcha-flight',pursuer,.58);
     if(signal==='matcha-wall'){play('matcha-wall',pursuer,.95);caption('¡PLOF!');haptics.pulse('matcha-wall');}
     if(signal==='matcha-rebound')play('matcha-rebound',pursuer,.52);
     if(signal==='matcha-ground'){play('matcha-ground',pursuer,.82);haptics.pulse('matcha-ground');caption('El secuestrador quedó fuera de combate');saveCheckpoint();}
     if(signal==='matcha-snore')play('matcha-snore',{x:pursuer.x+Math.sin(pursuer.matchaFallYaw)*.8,y:pursuer.y+.35,z:pursuer.z+Math.cos(pursuer.matchaFallYaw)*.8},.65);
     if(signal==='matcha-stir')play('cloth',pursuer,.48);
     if(signal==='matcha-recovered')saveCheckpoint();
     if(signal==='matcha-wake'){play('matcha-wake',pursuer,.36);say('Kitty: Parece que ha decidido irse…',2.5);saveCheckpoint();}
     if(signal==='stood')play('wood',pursuer,.9);
    if(signal==='rc-hit'){
     if(closeRCTrap(signal))continue;
     rcStaticLeft=.85;play('rc-signal-loss',null,.85);play('rc-damage',null,.70);
     const pos=crashRC(rc,world,createRCRecoveryProbe(world,s));s.inventory.rc=rc.mode==='packed';equipment='empty';
     // Both recovery branches restore a packed kit after reload. Never persist
     // an inaccessible remote placement or an intermediate pursuit pose.
     if(lastSafeCheckpoint?.stage==='rc-setup'&&!lastSafeCheckpoint.rcOwned){
      lastSafeCheckpoint={...lastSafeCheckpoint,rcOwned:true};
      persistCheckpoint(lastSafeCheckpoint);
     }
     phone.setInventory(s.inventory);phone.equip('empty');resetInput();rebuild();
     play('alert',pursuer,1.1);haptics.pulse('rc-crash');
     say(pos?'El secuestrador golpeó el auto. Se perdió la señal; búscalo en '+roomAt(pos.x,pos.z,pos.y)+' ('+(pos.y>HEIGHT*.5?'planta alta':'planta baja')+').':'Se perdió la señal. El auto volvió a tu mochila. Equípalo para usarlo de nuevo.',7);
    }
    if(signal==='investigate'||signal==='spotted'||signal==='lost'){
     const near=Math.hypot(pursuer.x-s.x,pursuer.z-s.z)<8&&Math.abs(pursuer.y-s.y)<1.0;
     if(near)intruderSpeech.trigger(signal==='investigate'&&decoy?.noisy?'rc':signal);
    }
    if(signal==='investigate'&&options.threatText===true)say('Notó movimiento. Busca cobertura.',2.5);
    if(signal==='spotted'&&options.threatText===true)say('Te vio. Gira una esquina para perderlo.',3);
    if(signal==='lost'&&options.threatText===true)say('Perdió de vista a Kitty y revisará la última zona. Sigue escondida.',3);
    if(signal==='at-entry'){
     const door=world.objects.find(o=>o.id==='entrada');
     if(!door.sealed&&roomAt(s.x,s.z,s.y)!=='Jardín y vecindario'&&sweepClear(door,door.amount,0,s)){
      setDoor(door,false);door.sealed=true;for(const box of world.boxes)if(box.id.startsWith('entry-padlock'))box.hiddenGeometry=false;rebuild();
      play('door-close',door);play('latch',door);say('Cerró la puerta principal con un candado.',3);
     }
    }
   }
   if(pursuer.mode!==previousMode&&(pursuer.mode==='patrol-rest'||previousMode==='matcha-retreat'&&pursuer.mode==='cooldown'))saveCheckpoint();
  }
  // Do not let the scripted patrol/rest transition overwrite the KO or retreat.
  if(scenario?.v5==='matcha'||['matcha-ko','matcha-retreat'].includes(pursuer.mode))return;
  const wasHide=events.phase==='hide';
  if(wasHide){pursuerCreakLeft=Math.max(0,pursuerCreakLeft-delta);const oldWalk=pursuer.walk;if(events.remaining>3&&events.remaining-delta<=3){haptics.pulse('arrival');play('alert',null,.32);}poseArrivingPursuer(pursuer,Math.max(0,events.remaining-delta));if(Math.floor(pursuer.walk/.65)>Math.floor(oldWalk/.65)){play(pursuer.y>.1&&pursuer.y<HEIGHT-.1?'stair':'wood',pursuer,.85);if(pursuerCreakLeft<=0){play('house-creak',pursuer,.42);pursuerCreakLeft=5.2;}}}
  for(const cue of events.advance(delta,wasHide?safeBedroomHide(s.hidden,poseTransition):!!s.hidden&&!poseTransition,{caught:pursuer.caught,clear:pursuer.lost>4&&pursuer.awareness<.1&&!pursuer.witnessed,visited:pursuer.visited,
   sleeping:pursuer.mode==='sleeping',leftBedroom:!poseTransition&&roomAt(s.x,s.z,s.y)!=='Dormitorio',entranceLocked:world.objects.find(o=>o.id==='entrada').sealed})){
   if(cue==='keys')sound.sequence('keys');if(cue==='knock')sound.sequence('trying');
   if(cue==='hide'){intruderSpeech.trigger('arrival');setDoor(world.objects.find(o=>o.id==='entrada'),false);poseFurniture(world.entryWindow,0);world.entryWindow.latch.hiddenGeometry=false;rebuild();play('latch',world.entryWindow.box);resetInput();phone.close();say('Cerró la ventana. ¡Escóndete en el armario o bajo la cama!',4);pursuer.reset();poseArrivingPursuer(pursuer,10);tutorial('hide');}
   if(cue==='patrol'){intruderSpeech.trigger('patrol');if(wasHide)finishArrivingPursuer(pursuer);else pursuer.start();saveCheckpoint();queueTutorial('stealth');if(options.threatText===true)say('Está en la planta alta. Espera en silencio.',4);}
   if(cue==='resting')pursuer.goToBed();
   if(cue==='sleep'){sound.setThreat(false);saveCheckpoint();say('Se durmió. Investiga el dormitorio antes de salir.',5);}
   if(cue==='hint-message'&&!phone.open){sound.sequence('notification');caption('Notificación del teléfono');}
   if(cue==='wake-message'){sound.sequence('notification',true);caption('Notificación del teléfono');say('Nuevo mensaje de Luis',1.2);}
   if(cue==='wake'){
    phone.close();resetInput();pursuer.wake();sound.setThreat(true);intruderSpeech.trigger('wake');
    if(options.threatText===true)say('¡El mensaje lo despertó!',3);
   }
   if(cue==='hunt'){pursuer.resumeSearch();saveCheckpoint();queueTutorial('stealth');}
   if(cue==='evaded'){pursuer.settleUpstairs();sound.setThreat(false);sound.sequence('notification');saveCheckpoint();if(options.threatText===true)say('Se alejó. Ya puedes examinar la nota del dormitorio con calma.',5);}
   if(cue==='failed'&&wasHide){finishArrivingPursuer(pursuer);pursuer.caught=true;beginCapture();return;}
   if(cue==='failed'&&pursuer.caught){beginCapture();return;}
   if(cue==='safe'||cue==='failed'){phone.close();resetInput();play('alert',pursuer,.55);showModal(cue==='safe'?'Estás a salvo':'Te descubrieron',cue==='safe'?'<p>Te quedas en silencio.</p>':'<p>El perseguidor te alcanzó o vio dónde te escondías.</p><p>Retomas desde el último momento seguro con la llave y las pistas.</p>',cue==='safe'?[[exitLabel,'exit']]:[['Reintentar','retry-arrival'],['Salir','exit']]);}
  }
  if(events.phase==='arrival')poseArrivalCar(world.car,clamp(events.time/CAR_ARRIVAL_SECONDS,0,1));
 }
 let audioMeterAt=0;
 const qualitySampleActive=()=>ready&&!isPaused()&&!phone.open&&!piano&&!finalCutscene&&!captureShot&&!loisShotDirector&&!remoteInUse()&&!matchaPunch&&!matchaPrep&&events.phase!=='arrival'&&events.phase!=='hide';
 function frame(now){
  const frameCpuStart=perfEnabled?performance.now():0;
  if(audioPreview&&now-audioMeterAt>125){audioMeterAt=now;const m=sound.meter();const meter=root.querySelector('.mixer-meter meter'),label=root.querySelector('.mixer-meter-readout');if(m&&meter&&label){meter.value=Math.max(-60,m.peakDb);label.textContent='Pico '+m.peakDb.toFixed(1)+' dBFS · RMS '+m.rmsDb.toFixed(1)+' · compresión '+m.reduction.toFixed(1)+' dB';}}
  if(!active||contextLost)return;raf=requestAnimationFrame(frame);
  // The start card covers a static preview. Keep enough frames for resize
  // and recovery, but leave the main thread free for the actual Start click.
  // Once started, preserve the existing gameplay/paused rendering budgets.
  const idle=!ready||isSuspended()&&!captureShot&&!piano||paused||!!modal&&!piano||$('lab-camera-settings').open||isPortrait()||document.hidden||!hasFocus;
  const targetFPS=houseFrameLimit({ready,paused:idle,pianoPractice:!!piano&&piano.mode!=='performance'});
  if(idle||!qualitySampleActive())visualBudget.pause();
  const limit=1000/targetFPS;
  if(now-lastPaint<limit-2)return;
  const frameElapsed=Math.max(0,(now-last)/1000||0),shotDelta=Math.min(.1,frameElapsed),dt=Math.min(.055,shotDelta);last=now;lastPaint=now;
  if(!s||!renderer)return;
  if(backgroundPause&&!document.hidden&&hasFocus&&openPause())backgroundPause=false;
  pollHousePad();syncPortrait(now);
  if(recoveryFadeLeft>0&&!isSuspended())recoveryFadeLeft=Math.max(0,recoveryFadeLeft-shotDelta);
  if(recoveryFadeLeft>0&&!reducedMotion.matches){recoveryVeil.hidden=false;recoveryVeil.style.opacity=String((recoveryFadeLeft/.58)**1.5);}else recoveryVeil.hidden=true;
  if(saveNoticeLeft>0&&!isSuspended()&&!cinematic&&!finalCutscene)saveNoticeLeft=Math.max(0,saveNoticeLeft-shotDelta);
  saveNotice.hidden=saveNoticeLeft<=0||isSuspended()||!!cinematic||!!finalCutscene;
  if(pendingTutorials.length&&!manual.active&&!isSuspended()&&!cinematic&&!emyShot&&!poseTransition&&events.phase!=='arrival'&&events.phase!=='hide'&&!finalCutscene&&!(pendingTutorials[0]==='threat'&&phone.open)){tutorial(pendingTutorials.shift());}
  const measuring=perfEnabled&&!isSuspended()&&!captureShot;
  const showFPS=options.showFPS===true&&!isPaused()&&!phone.open&&(!finalCutscene||finalCutscene.playable);
  if(!showFPS&&fpsWasActive)clearFPS();
  const cpuStart=measuring?frameCpuStart:0;
  if(perfEnabled&&!measuring)perfSampler.pause();
  if(!isSuspended()&&!pursuer.caught)warmPursuer();
  if(hopAge<HOP_COOLDOWN){
   const hop=advanceHop(hopAge,hopCancelled,isSuspended()?0:shotDelta,canHop());
   if(!hop.cancelled&&hopAge<HOP_DURATION&&hop.age>=HOP_DURATION){haptics.pulse('landing');play('land',null,.18);}
   hopAge=hop.age;hopCancelled=hop.cancelled;
  }
  updateHiding();
  const canPeek=hidePeekSupported(s.hidden)&&!isPaused()&&!phone.open&&!finalCutscene;
  peekButton.hidden=!canPeek;if(!canPeek)endPeek();
  if(s.hidden){const near=pursuer.available&&!['sleeping','dormant'].includes(pursuer.mode)&&Math.abs(pursuer.y-s.y)<1&&Math.hypot(pursuer.x-s.x,pursuer.z-s.z)<4.5;
   if(!isPaused()){s.hidePeek=advanceHidePeek(s.hidePeek||0,canPeek&&peekHeld,shotDelta,reducedMotion.matches);s.hideBreath=(s.hideBreath||0)+shotDelta*(near?3.5:1.75);}
   sound.sampleLoop('breathing',!isPaused()&&!phone.open?(near?'kitty-breath-fear':'kitty-breath-calm'):null,near?.085:.045);
  }else{s.hidePeek=0;s.hideBreath=0;sound.sampleLoop('breathing',null);}
  peekButton.setAttribute('aria-pressed',String(peekHeld));
  root.classList.toggle('pad-can-peek',canPeek);
  if(rcStaticLeft>0&&!isSuspended())rcStaticLeft=Math.max(0,rcStaticLeft-shotDelta);
  rcStatic.hidden=rcStaticLeft<=0||isSuspended()||!!captureShot||!!finalCutscene;
  if(plushNoticeLeft>0&&!isSuspended()){plushNoticeLeft=Math.max(0,plushNoticeLeft-shotDelta);if(!plushNoticeLeft)$('house-plush-toast').hidden=true;}
  if(lifeNoticeLeft>0&&!captureShot){
   if(!isSuspended())lifeNoticeLeft=Math.max(0,lifeNoticeLeft-shotDelta);
   if(!lifeNoticeLeft)$('house-lives').hidden=true;
  }
  // Let Kitty get her bearings after respawning before resuming the patrol.
  // The ten-second hiding countdown follows elapsed active time, not render FPS.
  const matchaActiveTime=matchaGameplayActive({suspended:isSuspended(),cinematic:!!cinematic,emyShot:!!emyShot,finalCutscene:!!finalCutscene,phase:events.phase});
   if(advanceMatchaPower(matchaPower,frameElapsed,matchaActiveTime)){say('Kitty: Se acabó la cafeína…',3);}
   
   const powerHud=$('matcha-power'),burst=$('matcha-burst');powerHud.hidden=matchaPower.remaining<=0||!matchaActiveTime||phone.open;burst.hidden=matchaPower.burst<=0||!matchaActiveTime;
   if(!powerHud.hidden){const clock=matchaClock(matchaPower.remaining);if(powerHud.lastElementChild.textContent!==clock)powerHud.lastElementChild.textContent=clock;const low=String(matchaPower.remaining<=15);if(powerHud.dataset.low!==low)powerHud.dataset.low=low;const fill=Math.ceil(matchaPower.remaining/MATCHA_SECONDS*100)+'%';if(powerHud.style.getPropertyValue('--matcha-left')!==fill)powerHud.style.setProperty('--matcha-left',fill);}
   if(matchaPower.used&&lastSafeCheckpoint){
    const bucket=Math.ceil(matchaPower.remaining/5);
    const landed=!matchaLandingSaved?checkpointLandedMatcha(lastSafeCheckpoint,pursuer,events.phase,MATCHA_LAND):null;
    if(landed||bucket!==matchaSaveBucket){
     if(landed)matchaLandingSaved=true;
     matchaSaveBucket=bucket;
     lastSafeCheckpoint={...(landed||lastSafeCheckpoint),matchaPower:snapshotMatchaPower(matchaPower)};
     checkpointStore?.save(lastSafeCheckpoint);
    }
   }
   if(!lifeNoticeLeft)updateStory(events.phase==='hide'&&!document.hidden&&hasFocus?Math.min(1,frameElapsed):shotDelta);
  matchaPunch=matchaPunchRemaining(pursuer);
  const impact=$('matcha-impact'),impactAge=pursuer.mode==='matcha-ko'?pursuer.matchaAge-MATCHA_HIT:-1;
  impact.hidden=impactAge<0||impactAge>.38||isSuspended();
  if(!impact.hidden)impact.style.setProperty('--impact-progress',String(Math.min(1,impactAge/.38)));
  if(captureShot){torchMarker.hidden=true;renderCapture(shotDelta);return;}
  if(!isSuspended()&&!finalCutscene){
   advanceVentCover(world.studyVent,shotDelta,reducedMotion.matches);
   if(world.studyVent.coverAmount===1&&s.inventory.screwdriver){
    s.inventory.screwdriver=false;
    if(equipment==='screwdriver')equip('empty');
    phone.setInventory(s.inventory);
   }
   if(emyShot||poseTransition)updateFurniture(world.objects,shotDelta,s,doorActors());
   const wasHidden=world.emy.hidden;
   if(emyCompanion){
    const enteringHide=poseTransition?.entering?{objectId:poseTransition.object.id,returnX:poseTransition.outside.x,returnZ:poseTransition.outside.z,openSeconds:Math.max(0,HIDE_SECONDS*.82-poseTransition.entryElapsed)}:null;
    updateEmySenses(emyCompanion,s,world,pursuer,objectives.active,shotDelta,flashlightBeam(),events.phase);
    const cue=updateEmyCompanion(emyCompanion,shotDelta,{world,player:s,enteringHide,reduced:reducedMotion.matches,finale:world.greyCat.active,threat:pursuer,distractCooldown:emyAbilities.distractCooldown,scriptedHide:events.phase==='hide',storyPhase:events.phase,optionalBusy:!!(emyAbilities.scan>0||emyMenuOpen||events.phase==='hide'||world.emy.dodge||finalCutscene)});
    // Optional companion foley never feeds the pursuer's hearing system.
    const cat=world.emy,job=emyCompanion.drink;
    if(job&&cat.phase==='drink'&&!cat.hidden&&!s.hidden&&!enteringHide&&cat.alarm<.20&&!finalCutscene&&!isPaused()){
     const lap=job.completedLaps||0;
     if(lap!==job.audioLap){job.audioLap=lap;if(lap>0)play('cat-lap',{x:cat.x,y:cat.y+.18,z:cat.z},.24);}
    }
    // Only Kitty's hiding transition owns the wardrobe leaves.
    if(cue==='scratch')play('scratch',world.emy,.8);
    if(cue==='distract-noise'){
     play('cat',world.emy,.95);caption('Emy está maullando para distraer al secuestrador');
     pursuer.hearNoise({x:world.emy.x,y:world.emy.y,z:world.emy.z},1.5,'emy');
    }
    if(emyCompanion.stage==='distract'&&emyCompanion.distraction?.arrived)pursuer.trackEmyDistraction(world.emy);
    if(cue==='distract-cover'){pursuer.endEmyDistraction();say('Emy se puso a cubierto.',3);}
    if(cue==='distract-done'){pursuer.endEmyDistraction();say(s.hidden||enteringHide?'Emy terminó y se mantiene a cubierto.':'Emy vuelve contigo.',4);}
    if(cue==='fetch-failed'){world.studyVent.interactable=true;renderer.updateVisibility();say('Emy no pudo llegar. Acércate al estudio y vuelve a pedirle ayuda.',4);}
    if(cue==='distract-failed'){pursuer.endEmyDistraction();emyAbilities.distractCooldown=0;say('Emy no logró llegar. Puedes intentarlo de nuevo.',4);}
    if(cue==='delivered'){
     world.objects.find(o=>o.id==='key').taken=true;
     puzzle={...puzzle,key:true};s.inventory.key=true;equip('key',false,true);handAction=1;
     phone.setInventory(s.inventory);renderer.updateVisibility();play('pickup',world.emy);say('Emy te entrega la llave con lazo.');saveCheckpoint();
    }
    if(cue==='jump'&&emyShot&&!emyShot.jumped){emyShot.jumped=true;play('cat',world.emy,.6);play('cloth',world.entryWindow.box,.45);}
    if(cue==='touchdown')play('land',world.emy,.45);
    if(cue==='landed'&&emyShot)finishEmyShot();
    if(cue==='entering-trunk'&&s.hidden?.objectId!=='hide-trunk')poseTrunk(world.objects.find(o=>o.id==='hide-trunk').lid,emyCompanion.lidAmount);
    if(cue==='trunk'){
     poseTrunk(world.objects.find(o=>o.id==='hide-trunk').lid,0);
     say('Emy se ocultó en el baúl. Se quedará allí en silencio.',4);saveCheckpoint();
    }
   }else updateUpstairsEmy(world.emy,shotDelta,{player:s,reduced:reducedMotion.matches,
    hidden:world.greyCat.active,blocked:(x,y,z,r,h)=>blocked(world.boxes,x,y,z,r,h)});
   syncEmyInteraction();
   const cat=world.emy;
    // Refresh only on opening; game time is paused during the dialog.
   if(wasHidden!==cat.hidden)renderer.updateVisibility();
  }

  if(!isPaused()){
   advanceEmyAbilities(emyAbilities,shotDelta);
   if(heldNoise){
    const prop=heldNoise,cam=cameraOf(s),allowed=canLook()&&!phone.open&&!cinematic&&!finalCutscene&&!s.hidden&&!s.lying&&!s.seated&&events.phase!=='hide'&&throwChargeStart===null;
    prop.floor=s.y;
    const drinking=prop.drinking||prop.drinkLower>0;
    const tap=allowed&&!matchaPrep&&!drinking&&heldFaucetTarget(world,prop,cam),fill=tap?.on&&canFillVessel(prop);
    const sip=advanceDrinkGesture(prop,cam.pitch,shotDelta,allowed&&!fill&&!matchaPrep);
    if(sip?.started){lookTarget.pitch=0;say('Kitty: Un sorbito…',1.5);play('cloth',prop,.22);}
     if(sip?.started)play('matcha-sip',null,.55);
    if(sip&&scoopsOf(prop)===3&&prop.matchaMilk===true)prop.matchaSipped=(prop.matchaSipped||0)+sip.consumed;
    if(sip?.finished){const magic=prop.matchaSipped>=.30&&hasRecipe(s);clearMatcha(prop);
     if(magic&&activateMatchaPower(matchaPower,true)){matchaSaveBucket=-1;say('Kitty: ¡¿Qué fue eso?! ¡Tengo un poder secreto!',4);sound.matchaActivation();haptics.pulse('puzzle');lastMatchaHint='';}
     else say('Kitty: ¡Qué rico!',1.5);
     if(magic&&saveCheckpoint()===undefined&&lastSafeCheckpoint){
      lastSafeCheckpoint=checkpointConsumedMatcha(lastSafeCheckpoint,prop.id,matchaPower);
      persistCheckpoint(lastSafeCheckpoint);
     }
    }
    const pose=matchaPrep?preparationPose(matchaPrep,cam):fill?heldFaucetPose(tap,prop,cam):sip?drinkingPose(cam,sip,prop,reducedMotion.matches):null;
    holdNoiseProp(prop,cam,reducedMotion.matches||throwChargeStart===null?0:Math.min(1,(performance.now()-throwChargeStart)/850),shotDelta,reducedMotion.matches,world,pose);
   }
   if(matchaPrep){
     const a=matchaPrep,progress=advancePreparation(a,shotDelta),paw=samplePreparationVisuals(matchaVisuals,a,cameraOf(s),reducedMotion.matches);
     if(paw){switchAction=.7;switchTarget=paw;}
      for(const cue of progress.cues||[])play(cue,a.target,.45);
     if(progress.done){cancelPreparation(a);matchaPrep=null;hidePreparationVisuals(matchaVisuals);switchAction=0;switchTarget=null;
      if(progress.success){say(a.kind==='matcha-scoop'?'Kitty: '+scoopsOf(a.held)+'/3 cucharadas.':'Kitty: ¡Ya está! Ahora a probarlo.');play('cloth',a.target,.25);saveCheckpoint();}
       else if(a.kind==='matcha-milk'&&a.target.matchaMilkFraction>0){say('Kitty: Me falta un poco de leche.');saveCheckpoint();}
     }
    }
    for(const cue of advanceBookShelves(world,shotDelta,reducedMotion.matches)){play('clatter',cue,1.15);pursuer?.hearNoise({x:cue.x,y:cue.y,z:cue.z},1.6);haptics.pulse('shelf-fall');saveCheckpoint();}
    for(const noiseCue of stepNoiseProps(noiseProps,shotDelta,world,pursuer,world.emy)){
    if(noiseCue.kind==='stun'){haptics.pulse('prop-hit');play('clatter',noiseCue.at,noiseCue.level);say('¡Impacto! El secuestrador quedó aturdido unos segundos.',3);}
    else if(noiseCue.kind==='evade'){play('cat',world.emy,.6);say('¡Emy esquivó el objeto!',2.5);}
    else if(noiseCue.kind==='impact'){if(noiseCue.at.breaking&&Math.abs(noiseCue.at.y-s.y)<2.3&&Math.hypot(noiseCue.at.x-s.x,noiseCue.at.z-s.z)<4)haptics.pulse('glass-break');play('clatter',noiseCue.at,noiseCue.level);noticeEnvironmentalEvent(emyCompanion,world,noiseCue.at,noiseCue.at.breaking?'break':'impact');caption(noiseCue.at.breaking?'Se rompió un objeto.':'Un objeto cayó e hizo ruido.');}
   }
   const spillCues=advanceKitchenWater(world,noiseProps,shotDelta,reducedMotion.matches);
   if(spillCues)for(const cue of spillCues)play('water-spill',cue,cue.level);
   advanceCurtains(world,shotDelta,reducedMotion.matches);
   // Sparse deterministic wind taps, local to exposed windows; never AI noise.
   for(const curtain of world.objects){if(curtain.kind!=='curtain'||!curtain.open||curtain.amount<.95||Math.abs(curtain.y-s.y-1.6)>.8||Math.hypot(curtain.x-s.x,curtain.z-s.z)>2.7)continue;
    curtain.boardTapLeft=(curtain.boardTapLeft??8)-shotDelta;
    if(curtain.boardTapLeft<=0){curtain.boardTapLeft=12+(curtain.id.length%5);play('window-board',curtain,.22);}
   }
   advanceMovableFrames(world,noiseProps,shotDelta);
   advancePortableHoliday(world,noiseProps,shotDelta);
   advancePropContactShadows(world,noiseProps);
  }
  if(!isPaused()){
   const inside=roomAt(s.x,s.z,s.y)==='Sala de música';
   const near=inside||(Math.abs(s.y-3.15)<.45&&Math.hypot(s.x-9,s.z-3.6)<1.65);
   const altarCue=advanceAltarVisit(altarVisit,{inside,near,afraid:!!emyCompanion?.altarFear&&!world.emy.hidden,dt:shotDelta});
   if(altarCue.warn){play('altar-hiss',world.emy,.65);caption('Emy se eriza ante la sala de música');say('Emy no quiere entrar. Te esperará fuera.',4);}
  }
  updateBatterySwap(shotDelta);
  let view=cameraOf(s),hand=!s.hidden&&!s.lying&&!poseTransition&&!animator.performing&&(!phone.open||phone.canWalk),torch=flashlightBeam(),introHands=null,distance=0;
  if(mouseLocked()&&!canLook())releaseMouse();
  if(cinematic){
   const previousWindow=cinematic.elapsed;
   if(!isSuspended()){
    const remaining=Math.max(0,WINDOW_ESTABLISH_SECONDS-cinematic.establishAge);
    const prelude=Math.min(remaining,shotDelta);cinematic.establishAge+=prelude;
    cinematic.elapsed=Math.min(WINDOW_SHOT_SECONDS,cinematic.elapsed+shotDelta-prelude);
   }
   const progress=Math.min(1,cinematic.elapsed/WINDOW_SHOT_SECONDS);
   view=windowSequenceCamera(cinematic);hand=false;torch=false;
   const shot=windowIntroState(progress);poseFurniture(world.entryWindow,shot.windowAmount);introHands=shot.hands;
   if(!isSuspended())for(const cue of collectCinematicCues('window',previousWindow,cinematic.elapsed,cinematic.cues)){
    const source=cue.source==='window'?{x:2.2,y:1.05,z:12}:null;
    play(cue.sound,source,cue.level,view);if(cue.caption)caption(cue.caption);
   }
   $('lab-intro-caption').textContent=cinematic.establishAge<WINDOW_ESTABLISH_SECONDS?'La puerta principal y la única ventana sin tablas…':progress<.12?'La ventana del jardín…':progress<.19?'Deslizo el pestillo despacio…':progress<.35?'Abro la ventana con cuidado…':progress<.43?'Me apoyo en el marco…':progress<.53?'¡Uy!':progress<.62?'Un intento más…':progress<.86?'Con cuidado… sin hacer ruido.':'Ya estoy dentro.';
   if(progress>=1){finishWindowIntro();view=cameraOf(s);hand=true;}
  }else if(emyShot){
   emyShot.elapsed=emyCompanion.entranceAge;
   view=emyEntranceCamera(emyShot.camera,emyShot.elapsed/EMY_ENTRANCE_SECONDS,reducedMotion.matches,world.emy);
   hand=false;torch=false;
  }else{
   const beforeX=s.x,beforeZ=s.z;tick(dt);view=cameraOf(s);elapsed+=isPaused()?0:dt;
   const dx=s.x-beforeX,dz=s.z-beforeZ;distance=Math.hypot(dx,dz);const divisor=distance||1;
   const wasEmote=animator.emote;
   animator.advance(dt,{distance,forward:(dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw))/divisor,side:(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))/divisor,paused:isPaused(),reduced:reducedMotion.matches,equipment,emoteElapsed:sound.emoteElapsed,hopAge:hopCancelled?Infinity:hopAge});
   const leftBathroom=wasEmote&&!inBathroom();
   if(leftBathroom)animator.cancelEmote();
   if(wasEmote&&!animator.emote){
    equipmentAge=0;
    if(leftBathroom||distance>.001)sound.stopEmote();
   }
   s.walkWeight=animator.weight;view=cameraOf(s);
   if(flashlightBeam()&&!isPaused())drainFlashlight(shotDelta);
   torch=flashlightBeam();
  }
  const pet=world.emy;
  if(pet.reaction>0&&(distance>.012||s.sprinting||pursuer.mode==='chase'||pet.alarm>.55||s.hidden||remoteInUse()))pet.reaction=0;
  if(pet.reaction>0&&!pet.hidden&&!s.hidden&&!poseTransition&&!phone.open&&!emyShot&&!cinematic&&!piano&&!finalCutscene&&!isSuspended()&&Math.abs(s.y-pet.y)<.45&&Math.hypot(s.x-pet.x,s.z-pet.z)<1.5){
   const age=3.4-pet.reaction;
   const reach=Math.min(1,age/.34,pet.reaction/.34);
   const stroke=(1-Math.cos(age*Math.PI*2))*.5;
   // Render-only crouch and gentle downward glance. Movement, collision,
   // pursuer perception and the saved player pose remain unchanged.
   if(!reducedMotion.matches){
    const lowered=view.y-.44*reach,dx=pet.x-view.x,dz=pet.z-view.z;
    const aim=Math.atan2(pet.y+.48-lowered,Math.max(.25,Math.hypot(dx,dz)));
    const yaw=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(yaw-view.yaw),Math.cos(yaw-view.yaw));
    view={...view,y:lowered,yaw:view.yaw+turn*.32*reach,pitch:view.pitch+(aim-view.pitch)*.42*reach};
   }
   const startX=view.x+.18*Math.cos(view.yaw),startZ=view.z-.18*Math.sin(view.yaw);
   const contact=pet.landmarks.head;
   const along=contact[2]+.08-stroke*.15;
   introHands=[null,{x:startX+(pet.x+Math.sin(pet.yaw)*along-startX)*reach,
    y:view.y-.32+(pet.y+contact[1]+.12-view.y+.32)*reach,
    z:startZ+(pet.z+Math.cos(pet.yaw)*along-startZ)*reach,flex:-.25,curl:.18}];
   hand=false;
  }
  if(intro&&demo&&checkpoint==='ground'&&!scenario){view=windowEstablishCamera(0);hand=false;torch=false;}
  if(!isPaused())placePianoScore();
  const instrument=world.piano;
  if(instrument.solved&&instrument.compartmentAmount<1&&!paused)
   posePianoCompartment(instrument,reducedMotion.matches?1:Math.min(1,instrument.compartmentAmount+shotDelta/.48));
  let thirdPerson=null,actorTime,actorWalk,actorPiano,shotLight=cinematic?(cinematic.establishAge<WINDOW_ESTABLISH_SECONDS?.13*(1-Math.min(1,cinematic.establishAge/WINDOW_ESTABLISH_SECONDS)):windowIntroLighting(cinematic.elapsed/WINDOW_SHOT_SECONDS)):0,cinematicLight=null;
  if(piano){
   const standing=piano.advance(now,pianoRunning(),reducedMotion.matches);
   if(standing){
    const y=piano.object.floor;
    if(!blocked(world.boxes,standing.x,y,standing.z,.2,1.69)){
     Object.assign(s,{x:standing.x,y,z:standing.z,yaw:standing.yaw,pitch:standing.pitch,eye:1.63,crouched:false});
    }
    modalClose();
    focus=closestObject(world,s);
    view=cameraOf(s);
   }else{
    const pose=piano.pose(reducedMotion.matches);
    view=pose.view;hand=false;torch=false;shotLight=.40;
    if(pose.actor){
     thirdPerson=piano.object.seat;
     actorPiano={instrument:piano.object,hands:pose.hands};actorTime=piano.sourceTime;
    }else if(!pose.hideHands)introHands=pose.hands;
   }
  }
  if(louis&&(['untying','climb','hide'].includes(louis.phase)||(louis.phase==='hidden'&&louis.age<1.6))){
   if(!loisShotDirector)loisShotDirector=createLoisShotDirector();
   view=advanceLoisShot(loisShotDirector,louis.phase,louisCamera(louis),
    isSuspended()?0:shotDelta,reducedMotion.matches);
   hand=false;
   // Kitty's flashlight illuminates the otherwise unlit tunnel and Louis'
   // face throughout this framed scene; no global house lighting is altered.
   torch=true;
   if(louis.phase==='untying')introHands=louisRescueHands(louis,reducedMotion.matches);
  }else if(loisShotDirector){
   // Blend back into Kitty's normal camera after the kitchen hiding sequence.
   const exiting=finishLoisShot(loisShotDirector,view,isSuspended()?0:shotDelta,reducedMotion.matches);
   view=exiting.view;
   if(exiting.complete)loisShotDirector=null;
   else {hand=false;torch=true;}
  }
  let tabletLift;
  if(rc?.mode==='deploying'){
   const deployment=rcDeploymentView(rc,world,s,view,reducedMotion.matches);
   view=deployment.view;introHands=deployment.hands;tabletLift=deployment.tabletLift;
   hand=tabletLift!==null;torch=false;shotLight=s.y<0?.38:.16;
  }
  if(rc?.mode==='driving'){
   rcViewSmoothed=advanceRCCamera(rcViewSmoothed,rcCamera(rc,world),dt,reducedMotion.matches);
    view=rcCameraVibration(rcViewSmoothed,rc,reducedMotion.matches);hand=false;torch=true;shotLight=rc.y<0?.23:.08;
  }
  if(finalCutscene){
   const shot=finalCutscene;
   if(!shot.playable){
    const previousFinale=finalCutscene.elapsed;
    if(!isSuspended())finalCutscene.elapsed=Math.min(FINALE_BEATS.run,finalCutscene.elapsed+shotDelta);
    if(poseEscapeAmbush(finalCutscene,world.emy,pursuer,reducedMotion.matches))renderer.updateVisibility();
    const staged=finaleStage(shot,pursuer,reducedMotion.matches,world.emy);
    if(!isSuspended())for(const cue of collectCinematicCues('escape',previousFinale,finalCutscene.elapsed,finalCutscene.cues)){
     const source=cue.source==='pursuer'?pursuer:cue.source==='emy'?world.emy:null;
     play(cue.sound,source,cue.level,staged.view);if(cue.caption)caption(cue.caption);
    }
    Object.assign(louis,staged.louis);
    view=staged.view;shot.stage=staged.stage;shot.lastView={...view};
    hand=false;torch=false;cinematicLight=finaleLighting(shot.elapsed,reducedMotion.matches,captureBasis(view));shotLight=cinematicLight.room;
    if(shot.elapsed>=FINALE_BEATS.run&&!isSuspended()){
     // Put the controllable player at the exact last first-person camera.
     // The cinematic cannot complete the game: the player must walk out.
     Object.assign(s,{x:view.x,y:0,z:view.z,cameraGround:0,yaw:view.yaw,pitch:view.pitch,
      eye:1.63,crouched:false,hidden:null,lying:false,bob:0});
     shot.playable=true;shot.runAge=0;louis.exitRouteActive=false;
     pursuer.mode='trapped';pursuer.speed=0;world.emy.y=0;world.emy.alarm=0;world.emy.earTurn=0;world.emy.earFlatten=0;world.emy.darkEyes=false;
     resetInput();equip('empty',false,true);
     sound.setThreat(false);say('¡Sigue a Emy por el sendero! Louis va contigo.',5);
    }
   }else{
    shot.lastView={...view};
    // Emy guides the real escape. The existing swept navigator keeps the
    // cat on walkable ground. Do not resume her old trunk controller.
    if(!isSuspended()&&events.phase==='ending'){
     shot.runAge+=shotDelta;
     const cat=world.emy,goal=finaleEmyGoal(s);
     if(goal.rejoin&&!shot.gardenView){
      shot.gardenView={...view};shot.reunionTime=0;resetInput();
     }
     const dx=goal.x-cat.x,dz=goal.z-cat.z,d=Math.hypot(dx,dz);
     const step=d>.10?Math.min(d,Math.max(.34,Math.min(2.55,2.8*d))*dt):0;
     const moved=step?navigate(cat,world,dx/d*step,dz/d*step,.40):0;
     const settled=goal.rejoin&&Math.hypot(goal.x-cat.x,goal.z-cat.z)<.23;
      if(moved>.001){
       const heading=Math.atan2(dx,dz);
       cat.yaw+=clamp(Math.atan2(Math.sin(heading-cat.yaw),Math.cos(heading-cat.yaw)),-dt*6,dt*6);
      }
      else if(settled){
       const heading=Math.atan2(s.x-cat.x,s.z-cat.z);
       const angle=Math.atan2(Math.sin(heading-cat.yaw),Math.cos(heading-cat.yaw));
       cat.yaw+=clamp(angle,-dt*5,dt*5);
      }
      const mark=finaleLouisGoal(s);
      const facingKitty=Math.cos(louis.yaw-Math.atan2(s.x-louis.x,s.z-louis.z))>.92;
      const together=settled&&facingKitty&&Math.hypot(mark.x-louis.x,mark.z-louis.z)<.27;
      shot.rejoinAge=together?(shot.rejoinAge||0)+dt:0;
      shot.reunionBlend=clamp((shot.reunionBlend||0)+(settled?dt*2.4:-dt*4),0,1);
      if(shot.rejoinAge>=.28&&!shot.reunionHeard){shot.reunionHeard=true;play('cat-purr',cat,.48,view);if(!loisDialogue.active)startLoisReaction(louis,'relief');caption('Emy ronronea. Louis respira aliviado.');}
     cat.age+=dt;poseEmy(cat,{walking:moved>.001,mode:moved>.001?'walk':'idle',phase:cat.age,reduced:reducedMotion.matches,reunion:shot.reunionBlend});
     if(shot.gardenView&&shot.rejoinAge>=2.1&&!loisDialogue.active&&!shot.facadeLookFrom){
      shot.facadeLookFrom=reunionView(shot.gardenView,louis,world.emy,shot.reunionTime,reducedMotion.matches);shot.facadeLookAge=0;resetInput();
     }
     if(shot.facadeLookFrom){shot.facadeLookAge+=shotDelta;}
     if(shot.facadeLookFrom&&(reducedMotion.matches||shot.facadeLookAge>=FACADE_LOOKBACK_SECONDS)){
      events.phase='safe';resetInput();
      for(const cue of collectCinematicCues('escape',shot.elapsed,FINALE_BEATS.finish,shot.cues)){play(cue.sound,null,cue.level);caption(cue.caption);}
      showModal('Final 1 · ¡Kitty y Louis escaparon!',
       '<p>Emy se lanzó para proteger a Louis. Los tres cruzaron el jardín y dejaron la casa atrás.</p><p>Rescate completado · 100%</p>',
       [[config.onRescue?'Ver final':exitLabel,config.onRescue?'finish':'exit']]);
     }
    }
    if(shot.gardenView){
     if(!isSuspended())shot.reunionTime+=shotDelta;
     view=shot.facadeLookFrom?facadeLookbackView(shot.facadeLookFrom,shot.facadeLookAge,reducedMotion.matches):reunionView(shot.gardenView,louis,world.emy,shot.reunionTime,reducedMotion.matches);
     shot.lastView={...view};
     cinematicLight={projection:1-.16*(reducedMotion.matches?1:clamp(shot.reunionTime/1.05,0,1))};
    }
    // Keep a readable first-person exterior; dawn lighting is a separate phase.
    shotLight=.22;
   }
  }
  const carShot=events.phase==='car-preview'||events.phase==='arrival'&&events.time<CAR_ARRIVAL_SECONDS;
  if(carShot){
   view=arrivalCarCamera(world.car.progress);hand=false;torch=false;shotLight=.22;
  }else if(events.phase==='arrival'){
   hand=false;phone.close();
   const inside=events.time-CAR_ARRIVAL_SECONDS,timeSinceCut=inside-2.9;
   if(inside>=1.65&&inside<2.9){view={x:2.32,y:1.59,z:10.38,yaw:.03,pitch:-.055};poseFurniture(world.entryWindow,1-clamp((inside-1.78)/.7,0,1));}
   else if(timeSinceCut<0||!thirdView)view={x:6.8,y:1.63,z:10.15,yaw:Math.atan2(5.9-6.8,12-10.15),pitch:0};
   else {thirdPerson=cameraOf(s);view=thirdView;actorTime=timeSinceCut;}
   const door=world.objects.find(o=>o.id==='entrada');poseFurniture(door,reducedMotion.matches?0:.02+.015*Math.sin(inside*45));
  }else if(wakeShot()){
   const x=3.88,y=HEIGHT+1.70,z=2.44;
   view={x,y,z,yaw:Math.atan2(BED_EXIT.x-.40-x,BED_EXIT.z-.19-z),pitch:-.16};hand=false;torch=false;shotLight=.18;
  }else if(poseTransition?.walk&&poseTransition.elapsed>0&&poseTransition.entryElapsed<HIDE_SECONDS*.63){
   const {walk,elapsed,entryElapsed,inside,outside}=poseTransition;
   actorWalk=wardrobeWalk(elapsed,walk);
   if(entryElapsed){
    const progress=entryElapsed/HIDE_SECONDS,step=clamp((progress-.22)/.42,0,1);
    const travel=step*step*(3-2*step),reach=Math.sin(Math.PI*clamp(progress/.61,0,1));
    actorWalk={...actorWalk,x:outside.x+(inside.x-outside.x)*travel,z:outside.z+(inside.z-outside.z)*travel,
     distance:actorWalk.distance+Math.hypot(inside.x-outside.x,inside.z-outside.z)*travel,stride:Math.sin(step*Math.PI),reach};
   }
   thirdPerson=actorWalk;
   const camera=walk.camera,dx=actorWalk.x-camera.x,dz=actorWalk.z-camera.z;
   view={...camera,yaw:Math.atan2(dx,dz),pitch:Math.atan2(s.y+1.01-camera.y,Math.hypot(dx,dz))};torch=false;shotLight=.15;
  }
  if(windowPeek){
   const p=windowPeek;
   if(isPaused()||phone.open||remoteInUse()||thirdPerson||carShot||finalCutscene||s.hidden||pursuer.mode==='chase'||Math.hypot(s.x-p.x,s.z-p.z)>.035||Math.abs(Math.atan2(Math.sin(s.yaw-p.yaw),Math.cos(s.yaw-p.yaw)))>.12||Math.abs(s.pitch-p.pitch)>.12||reducedMotion.matches)windowPeek=null;
   else {p.age+=shotDelta;if(p.age>=.82)windowPeek=null;else {const peek=curtainPeek(view,p.curtain.window,p.age);if(!lineBlocked(world.boxes,view,peek))view=peek;}}
  }
  // Render-only hop: the collision body, focus, AI and save coordinates are unchanged.
  if(hopAge<HOP_COOLDOWN&&!hopCancelled&&!thirdPerson&&!carShot&&canHop())view={...view,y:view.y+hopOffset(hopAge,reducedMotion.matches)};
  sound.carEngine(carShot&&!isSuspended()?world.car.progress:null);
  sound.rcMotor(rc?.mode==='driving'&&!isPaused()?rc.velocity:0);
  const rcRolling=rc?.mode==='driving'&&!isPaused()&&rc.velocity>.08;
  sound.sampleLoop('rc-wheels',rcRolling?(floorSurface(rc,world)==='tile'?'rc-wheel-tile':'rc-wheel-wood'):null,rcRolling?.025+Math.min(.07,rc.velocity*.02):0,rcRolling?.72+Math.min(.7,rc.velocity*.22):1);
  root.classList.toggle('house-arrival',events.phase==='arrival'||events.phase==='car-preview'||wakeShot()||!!actorWalk);
  root.classList.toggle('house-cutaway',carShot||wakeShot()||!!actorWalk);
  const chasing=pursuer.available&&pursuer.mode==='chase',
   investigating=pursuer.available&&['investigate','trail-search','noise-investigate'].includes(pursuer.mode),
   resting=pursuer.mode==='patrol-rest';
  countdown.hidden=events.phase!=='hide'||!!manual.active; if(!countdown.hidden){const left=Math.ceil(events.remaining);const text=String(left).padStart(2,'0')+' s';if(countdown.querySelector('strong').textContent!==text)countdown.querySelector('strong').textContent=text;countdown.dataset.critical=String(left<=3);countdown.style.setProperty('--remaining',String(events.remaining/10));}
  danger.hidden=!['arrival','patrol','hunt'].includes(events.phase)&&!(events.phase==='evaded'&&(chasing||investigating));
  if(emyCompanion?.stage==='following'&&!scenario&&['patrol','hunt','evaded'].includes(events.phase)&&!chasing&&!investigating)danger.hidden=true;
  const threatLevel=chasing?'chase':investigating?'watch':'search';
  if(danger.dataset.level!==threatLevel)danger.dataset.level=threatLevel;
  const threatAria=threatAccessibility(threatLevel);if(danger.getAttribute('aria-label')!==threatAria)danger.setAttribute('aria-label',threatAria);
  const arrivalCaption=options.captions!==false&&events.time<CAR_ARRIVAL_SECONDS?'Se acerca un motor':'Alguien intenta entrar';
  const threatText=pursuer.mode==='matcha-ko'?'Está fuera de combate':pursuer.mode==='matcha-retreat'?'Está huyendo':events.phase==='hide'?'Escóndete · '+Math.ceil(events.remaining)+' s':
   events.phase==='arrival'?arrivalCaption:
   chasing?'Te persigue · rompe la línea de visión':
   pursuer.mode==='trail-search'?'Busca donde te vio por última vez':
   pursuer.mode==='noise-investigate'?'Investiga un ruido cercano':
   investigating?'Sospecha de Kitty · busca cobertura':
   resting?'Se detuvo a descansar':
   pursuer.mode==='cooldown'?'Se aleja · avanza con cuidado':
   s.hidden?'Sigue patrullando · espera a que se aleje':'Está patrullando';
  if(danger.textContent!==threatText)danger.textContent=threatText;
  root.classList.toggle('house-threat',!danger.hidden);
  root.classList.toggle('house-chase-tension',chasing&&!isSuspended());
  root.classList.toggle('house-watch-tension',investigating&&!isSuspended());
  // Phase controls the exploration score, even when the pursuer is dormant
  // or quarantined. Proximity controls danger independently of HUD warnings.
  sound.setStoryPhase(finalCutscene?'ending':events.phase);
  if(!isPaused())sound.setThreat(!finalCutscene&&nearbyScoreThreat(s,pursuer,sound.threat));
  if(pursuer.available&&!isPaused()&&!finalCutscene)sound.setTension(chasing?1:investigating?.76:s.hidden?.58:.33);
  if(!isSuspended()){
   if(events.phase==='arrival'&&lastHapticPhase!=='arrival')haptics.pulse('arrival');
   if(chasing&&!lastHapticThreat)haptics.pulse('chase');
   lastHapticPhase=events.phase;lastHapticThreat=chasing;
  }
  if(!isSuspended())equipmentAge+=shotDelta;
  const cameraMode=phone.open&&phone.app==='camera'&&!isPaused()&&!s.hidden;
  const turnTarget=Number(cameraMode);
  phoneTurn=reducedMotion.matches?turnTarget:phoneTurn+(turnTarget-phoneTurn)*Math.min(1,shotDelta*9);
  phone.update(events,isSuspended()?0:shotDelta);persistPhoneChat();enableSound.hidden=!sound.settings.muted&&!!sound.context&&(sound.paused||sound.context.state==='running');
  const mirrorLit=torch||circuitPowered(bathCircuit);
  if(!isPaused()){
   if(noteHold>0)noteHold=Math.max(0,noteHold-dt);
   const canReadNote=events.phase==='explore'||events.phase==='evaded';
   const showNote=inBathroom()&&mirrorSafe.collected&&(!mirrorSafe.revealed||noteHold>0)&&canReadNote;
   if(showNote!==notePresentation){
    notePresentation=showNote;phone.equip(showNote?'empty':equipment);equipmentAge=0;
    if(showNote)cancelEmote({immediate:true});
   }
   const wantsNote=mirrorLit&&notePresentation;
   noteLift=reducedMotion.matches?Number(wantsNote):clamp(noteLift+(wantsNote?1:-1)*dt*2.6,0,1);
  }
  const raisedNote=noteLift>0&&!phone.open&&!cinematic&&events.phase!=='arrival'&&!s.hidden;
  if(keyTurn&&!isPaused()){keyTurn.time+=shotDelta;if(keyTurn.time>=.52)keyTurn=null;}
  let visualEquipment=matchaPunch>0?'switch-paw':switchAction>0&&equipment==='empty'&&!heldNoise&&!propRelease&&!phone.open&&!keyTurn&&!raisedNote&&!notePresentation&&batterySwap===null&&!cinematic&&!remoteInUse()?'switch-paw':heldNoise?'empty':propRelease?'empty':keyTurn?keyTurn.kind:raisedNote||equipment==='paper'&&(s.inventory.pendingNote??s.inventory.notes.at(-1))?.id==='mirror-note'?'note':notePresentation?'empty':equipment,noteRaise=noteLift*noteLift*(3-2*noteLift);
  const normalEquip=!heldNoise&&!propRelease&&!keyTurn&&!raisedNote&&!notePresentation&&!phone.open&&batterySwap===null&&!remoteInUse()&&!cinematic;
  const lowering=matchaPunch<=0&&normalEquip&&previousEquipment!==null&&equipmentAge<.12&&!reducedMotion.matches;
  if(lowering)visualEquipment=previousEquipment;
  if(equipmentAge>=.12||!normalEquip)previousEquipment=null;
  const equipLift=raisedNote?-.52*(1-noteRaise):reducedMotion.matches?0:lowering?-.28*Math.min(1,equipmentAge/.12):-.25*Math.pow(1-Math.min(1,Math.max(0,equipmentAge-.12)/.26),2);
  const hopMotion=hopCancelled?null:hopPose(hopAge,reducedMotion.matches);
  if(hand&&visualEquipment==='empty'&&!heldNoise&&!propRelease&&hopMotion?.weight>0)visualEquipment='hop-hands';
  if(roomAt(s.x,s.z,s.y)!=='Sala de estar')world.television.power.on=false;
  television.sync(world.television.power.on&&housePowered(world.lights.power),!isPaused()&&!phone.open);
  if(updateWallClock(world.clock)&&!isPaused()&&Math.hypot(s.x-world.clock.x,s.y,s.z-world.clock.z)<4.5)play('clock-tick',world.clock,.55);
  const torchItem=world.landingTorch;
  torchMarker.hidden=true;
  if(torchItem&&!torchItem.taken&&!s.inventory.torch&&!phone.open&&!isPaused()&&!thirdPerson&&!remoteInUse()&&!s.hidden&&
   Math.hypot(torchItem.x-view.x,torchItem.y-view.y,torchItem.z-view.z)<3&&
   !lineBlocked(world.boxes,view,torchItem)){
   const dx=torchItem.x-view.x,dy=torchItem.y-view.y,dz=torchItem.z-view.z;
   const flat=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw);
   const depth=flat*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
   if(depth>.12){
    const scale=.65*canvas.clientHeight/depth;
    const x=canvas.clientWidth/2+(dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw))*scale;
    const y=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-flat*Math.sin(view.pitch))*scale;
    if(x>0&&x<canvas.clientWidth&&y>0&&y<canvas.clientHeight){
     torchMarker.hidden=false;Object.assign(torchMarker.style,{left:x+'px',top:y+'px',width:clamp(.3*scale,15,50)+'px'});
    }
   }
  }
  // A projected glow points at the real interaction object. In the study,
  // the objective graph goes DRAWER → SCREWDRIVER → FOUR VENT SCREWS.
  // Never make an inaccessible object look clickable: respect taken and
  // concealed states, camera facing and visibility through closed doors.
  const nameTag=$('house-emy-name'),catTarget=world.emyInteraction;
  const canShowName=!isPaused()&&!phone.open&&!heldNoise&&!finalCutscene&&!thirdPerson&&!carShot&&!loisShotDirector&&!remoteInUse();
  const lookingAtEmy=canShowName&&catTarget?.interactable&&Math.hypot(s.x-catTarget.x,s.z-catTarget.z)<=2.45&&closestObject(world,s,focus)===catTarget;
  const showName=advanceEmyNameCue(emyNameCue,shotDelta,!!lookingAtEmy,!isPaused(),canShowName);
  let nameVisible=false;
  if(showName){
   const dx=catTarget.x-view.x,dy=catTarget.y+.28-view.y,dz=catTarget.z-view.z;
   const fwd=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw);
   const depth=fwd*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
   if(depth>.15){const scale=.65*canvas.clientHeight/depth,px=canvas.clientWidth/2+side*scale,py=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-fwd*Math.sin(view.pitch))*scale;
    if(px>0&&px<canvas.clientWidth&&py>0&&py<canvas.clientHeight){nameVisible=true;nameTag.style.left=px+'px';nameTag.style.top=py+'px';}
   }
  }
  if(nameTag.hidden===nameVisible)nameTag.hidden=!nameVisible;
  const guideActive=!isPaused()&&!phone.open&&!cinematic&&!finalCutscene&&!s.hidden;
  const hidingNow=events.phase==='hide',investigateNow=events.phase==='sleep'&&roomAt(s.x,s.z,s.y)==='Dormitorio';
  let visibleRefuges=0;
  for(const node of guides){const id=node.dataset.target,o=world.objects.find(item=>item.id===id);node.hidden=true;if(!guideActive||!o)continue;
   const refuge=id==='wardrobe'||id==='underbed',note=id==='mirror-note',safe=id==='mirror-safe';
   if(refuge?!hidingNow:note?!investigateNow||o.taken:safe?!investigateNow||!mirrorSafe.collected||mirrorSafe.opened:!hidingNow)continue;
   if(id==='dormitorio')continue;
   const markerY=o.y+(id==='underbed'?.07:id==='mirror-note'?.07:.16);
   const dx=o.x-view.x,dy=markerY-view.y,dz=o.z-view.z,forward=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw),depth=forward*Math.cos(view.pitch)+dy*Math.sin(view.pitch),dist=Math.hypot(dx,dy,dz);
   if(depth<=.18||dist>6||lineBlocked(world.boxes,view,{x:o.x,y:markerY,z:o.z},safe?'safe-door':''))continue;
   const factor=.65*canvas.clientHeight/depth,px=canvas.clientWidth/2+side*factor,py=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-forward*Math.sin(view.pitch))*factor;
   if(px<24||px>canvas.clientWidth-24||py<18||py>canvas.clientHeight-18)continue;
   node.hidden=false;node.dataset.tone=refuge?'red':'gold';node.style.left=px+'px';node.style.top=py+'px';node.querySelector('i').textContent='✧';node.querySelector('span').textContent=id==='underbed'?(s.crouched?'ESCONDERSE':'AGÁCHATE'):'wardrobe'===id?'ESCONDERSE':note?'EXAMINAR NOTA':'CAJA FUERTE';if(refuge)visibleRefuges++;
  }
  if(guideActive&&hidingNow&&!visibleRefuges){const n=guides.find(node=>node.dataset.target==='dormitorio'),inside=roomAt(s.x,s.z,s.y)==='Dormitorio',targets=world.objects.filter(o=>inside?['wardrobe','underbed'].includes(o.id):o.id==='dormitorio').sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z)),o=targets[0];if(o){const angle=Math.atan2(o.x-view.x,o.z-view.z)-view.yaw,turn=Math.atan2(Math.sin(angle),Math.cos(angle));n.hidden=false;n.dataset.tone='red';n.style.left=(turn<-.18?46:turn>.18?canvas.clientWidth-46:canvas.clientWidth/2)+'px';n.style.top=canvas.clientHeight*.53+'px';n.querySelector('i').textContent=turn<-.18?'‹':turn>.18?'›':'↑';n.querySelector('span').textContent=inside?'REFUGIO':'DORMITORIO';}}
  // Show the actual contact feedback even in a constrained hiding pose.
  // Do not add a second physics impulse or alter the pursuer's position.
  if(matchaPunch>0&&!s.hidden&&!s.lying&&!cinematic&&!captureShot&&!remoteInUse())hand=true;
  const koMarker=$('matcha-ko-marker');koMarker.hidden=true;
  if(guideActive&&pursuer.mode==='matcha-ko'&&pursuer.matchaAge>=MATCHA_LAND&&pursuer.matchaAge<MATCHA_WAKE){
   const a=pursuer.matchaFallYaw||0,span=1.55*(pursuer.matchaFallLimit??1),at={x:pursuer.x+Math.sin(a)*span,y:pursuer.y+.53,z:pursuer.z+Math.cos(a)*span};
   const dx=at.x-view.x,dy=at.y-view.y,dz=at.z-view.z,forward=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw),depth=forward*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
   if(depth>.18&&Math.hypot(dx,dy,dz)<5&&!lineBlocked(world.boxes,view,at)){
    const f=.65*canvas.clientHeight/depth,x=canvas.clientWidth/2+side*f,y=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-forward*Math.sin(view.pitch))*f;
    if(x>20&&x<canvas.clientWidth-20&&y>20&&y<canvas.clientHeight-20){koMarker.hidden=false;koMarker.style.left=x+'px';koMarker.style.top=y+'px';}
   }
  }
  const matchaGlint=$('matcha-glint');
  const matchaActive=guideActive&&matchaPower.remaining<=0&&events.phase!=='hide'&&hasRecipe(s)&&!remoteInUse()&&!s.lying&&!s.seated;
  const hint=matchaActive?matchaGuidance(world,heldNoise,roomAt(s.x,s.z,s.y)):null;
  if(!hint)lastMatchaHint='';
  else if((!kittyLine||kittyLine.narrative||kittyLine.inspection)&&hint.key!==lastMatchaHint){lastMatchaHint=hint.key;say('Kitty: '+hint.text,3.6);}
  const at=hint?.target;matchaGlint.hidden=true;
  if(at){
   const markerY=at.y+.13,dx=at.x-view.x,dy=markerY-view.y,dz=at.z-view.z,forward=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw),depth=forward*Math.cos(view.pitch)+dy*Math.sin(view.pitch),dist=Math.hypot(dx,dy,dz);
   if(depth>.18&&dist<5&&!lineBlocked(world.boxes,view,{x:at.x,y:markerY,z:at.z},at.id==='fridge'?'fridge-door':'')){
    const factor=.65*canvas.clientHeight/depth,px=canvas.clientWidth/2+side*factor,py=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-forward*Math.sin(view.pitch))*factor;
    if(px>18&&px<canvas.clientWidth-18&&py>18&&py<canvas.clientHeight-18){matchaGlint.hidden=false;matchaGlint.style.left=px+'px';matchaGlint.style.top=py+'px';}
   }
  }
  const sparkle=$('house-interest');
  const candidate=!isPaused()&&!phone.open&&!cinematic&&!finalCutscene?
   (focus?.interactable&&!focus.taken&&!focus.concealed?focus:objectives.active?.target):null;
  if(!hidingNow&&!investigateNow&&candidate&&candidate.kind!=='emy-cat'&&!(candidate===torchItem&&!torchMarker.hidden)&&candidate.interactable!==false&&!candidate.taken&&!candidate.concealed&&
   Math.abs((candidate.floor??candidate.y??0)-s.y)<2.3){
   const dx=candidate.x-view.x,dy=(candidate.y??s.y)+.16-view.y,dz=candidate.z-view.z;
   const forward=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw);
   const depth=forward*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
   const dist=Math.hypot(dx,dy,dz);
   const hidden=lineBlocked(world.boxes,view,{x:candidate.x,y:candidate.y??0,z:candidate.z},candidate.kind==='door'?'door-'+candidate.id:'');
   if(depth>.18&&dist<6&&!hidden){
    const factor=.65*canvas.clientHeight/depth;
    const px=canvas.clientWidth/2+side*factor,py=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-forward*Math.sin(view.pitch))*factor;
    if(px>=0&&px<=canvas.clientWidth&&py>=0&&py<=canvas.clientHeight){
     sparkle.hidden=false;
     sparkle.style.left=px+'px';sparkle.style.top=py+'px';
     sparkle.style.setProperty('--interest-scale',String(clamp(1.35/dist,.65,.95)));
     sparkle.dataset.focused=String(candidate===focus&&dist<2.4);
     sparkle.querySelector('span').textContent=candidate.id==='screwdriver'?'DESTORNILLADOR':
      candidate.kind==='vent'?'TORNILLOS':candidate.kind==='drawer'?'ABRIR CAJÓN':'INTERACTUAR';
    }else sparkle.hidden=true;
   }else sparkle.hidden=true;
  }else sparkle.hidden=true;
  // After finding the screwdriver, highlight all four ACTUAL brass screws
  // on the vent mesh, rather than a guessed dot on the wall.
  const screws=world.studyVent.cover.filter(part=>part.box.id.startsWith('vent-cover-screw'));
  const pointScrews=!!s.inventory.screwdriver&&!world.studyVent.unlatched&&
   !isPaused()&&!phone.open&&Math.abs(s.y)<.7&&roomAt(s.x,s.z,s.y)==='Estudio';
  for(const [index,node] of [...root.querySelectorAll('.house-vent-screw-glow')].entries()){
   const screw=screws[index]?.box;
   if(!pointScrews||!screw){node.hidden=true;continue;}
   const dx=screw.x-view.x,dy=screw.y-view.y,dz=screw.z-view.z;
   const fwd=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw);
   const side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw);
   const depth=fwd*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
   const meters=Math.hypot(dx,dy,dz);
   if(depth<=.15||meters>3){node.hidden=true;continue;}
   const factor=.65*canvas.clientHeight/depth;
   const px=canvas.clientWidth/2+side*factor;
   const py=canvas.clientHeight/2-(dy*Math.cos(view.pitch)-fwd*Math.sin(view.pitch))*factor;
   node.hidden=px<0||px>canvas.clientWidth||py<0||py>canvas.clientHeight;
   if(!node.hidden){node.style.left=px+'px';node.style.top=py+'px';}
  }
  const outdoor=s.y<-.12?0:view.x<0||view.x>HOUSE.width||view.z<0||view.z>HOUSE.depth?1:Math.max(0,1-Math.min(view.x,HOUSE.width-view.x,view.z,HOUSE.depth-view.z)/1.5)*.22;
  sound.locate({room:roomAt(view.x,view.z,s.y),outdoor,hidden:!!s.hidden,powered:housePowered(world.lights.power)});
  sound.faucet(isPaused()?0:faucetSoundProfile(world,view));
  const audioState=threatAudioState(s,pursuer,{roomAt,hidden:!!s.hidden,paused:isPaused(),finale:!!finalCutscene});
  sound.setHideQuiet(audioState.quiet);
  sound.sampleLoop('heartbeat',audioState.heartbeat?'heartbeat':null,.52);
  const refrigerator=world.objects.find(o=>o.id==='fridge');
  const fridgeDistance=refrigerator?Math.hypot(s.x-refrigerator.x,s.y-refrigerator.y,s.z-refrigerator.z):Infinity;
  sound.sampleLoop('fridge',!isPaused()&&!audioState.quiet&&refrigerator?.amount>.08?'fridge-motor':null,.12/(1+fridgeDistance*fridgeDistance*.4));
  sound.sampleLoop('matcha-stir',!isPaused()&&matchaPrep?.kind==='matcha-scoop'?'matcha-stir':null,.14);
  try{
   const wave=$('house-emy-wave');
   if(emyAbilities.wave>0&&!world.emy.hidden){
    const dx=world.emy.x-view.x,dy=world.emy.y+.43-view.y,dz=world.emy.z-view.z;
    const forward=dx*Math.sin(view.yaw)+dz*Math.cos(view.yaw),side=dx*Math.cos(view.yaw)-dz*Math.sin(view.yaw);
    const depth=forward*Math.cos(view.pitch)+dy*Math.sin(view.pitch);
    if(depth>.15){
     const factor=.65*canvas.clientHeight/depth;
     const progress=1-emyAbilities.wave/1.1;
     const radius=reducedMotion.matches?64:Math.min(260,12+Math.pow(progress,.76)*Math.max(85,Math.min(245,factor*1.7)));
     wave.hidden=false;
     Object.assign(wave.style,{left:(canvas.clientWidth/2+side*factor)+'px',top:(canvas.clientHeight/2-(dy*Math.cos(view.pitch)-forward*Math.sin(view.pitch))*factor)+'px',width:Math.max(12,radius*2)+'px',height:Math.max(12,radius*2)+'px',opacity:String(Math.min(.72,emyAbilities.wave/1.1)*Math.min(1,.35+progress*8))});
    }else wave.hidden=true;
   }else wave.hidden=true;
   const takingPhoto=capturePhoto&&cameraMode;capturePhoto=false;
   const emyMemory=!phone.emyMemory&&!world.emy.hidden&&!reducedMotion.matches&&((emyShot&&emyShot.elapsed>1.25&&emyShot.elapsed<2.6)||(pet.reaction>1&&pet.reaction<2.4&&!phone.open&&!isSuspended()));
   const cameraFlash=takingPhoto&&phone.flash;
   campaignLook?.sync(events.phase,renderer.postprocessing);
   renderer.postprocessing.setContext({reducedMotion:s.reduceBob||reducedMotion.matches,qualityActive:qualitySampleActive(),threatProximity:pursuer.available&&!['matcha-ko','matcha-retreat'].includes(pursuer.mode)?Math.max(0,1-Math.hypot(pursuer.x-s.x,pursuer.z-s.z)/10):0,chasing:pursuer.available&&pursuer.mode==='chase',hiding:!!s.hidden,lifeLossPulse:lifeNoticeLeft>0?1:0,flashlightLow:s.flashlight&&s.battery<FLASH_LOW,basement:s.y<-.5,cinematic:!!(cinematic||captureShot||emyShot||poseTransition),emyScan:emyAbilities.scan>0,escaping:!!finalCutscene,romanticScene:['follow','garden'].includes(loisDialogue.active?.context),memory:phone.open&&phone.app==='heart'},Math.min(.1,(now-(renderer.postprocessing.contextTime??now))/1000));renderer.postprocessing.contextTime=now;
   renderer.render(view,cameraFlash?1.4:torch,elapsed,hand,{weather:finaleWeather(finalCutscene,s),altarPulse:altarVisit.pulse,phoneTurn,captureProjection:cameraMode ? .82 : cinematicLight?.projection??1,pursuerLight:cinematicLight?.pursuer,pursuerKey:cinematicLight?.key,onWorldFrame:cameraMode||emyMemory?frame=>{if(emyMemory)phone.rememberEmy(frame);if(takingPhoto){phone.takePhoto(frame);config.onAlbumPhoto?.('house-'+roomAt(s.x,s.z,s.y),roomAt(s.x,s.z,s.y),frame);play('click');}if(cameraMode)phone.updateCamera(frame,now);}:undefined,rcView:rc?.mode==='driving'&&!!rc,interactionOutline:padSession.mode==='gamepad'&&!isSuspended()&&!phone.open&&!cinematic&&!finalCutscene&&!s.hidden&&!s.lying&&!remoteInUse()&&!heldNoise&&root.classList.contains('house-action-ready')?focus:null,scanOutline:emyAbilities.scan>0&&pursuer.available,bob:s.bob,action:handAction,clickAction,switchAction,switchTarget,matchaPunch,petAction,petTarget:petAction>0?{x:world.emy.x,y:world.emy.y+.44,z:world.emy.z}:null,speed:animator.speed,acceleration:animator.acceleration,walkWeight:animator.weight,reduced:s.reduceBob,swayX:handDrift.x,swayY:handDrift.y,introHands,animator,feetY:s.y,crouched:s.crouched,equipment:visualEquipment,carryingProp:!!(heldNoise||propRelease)&&!cinematic&&!phone.open,propCharge:reducedMotion.matches||throwChargeStart===null?0:Math.min(1,(performance.now()-throwChargeStart)/850),heldProp:heldNoise?.held?heldNoise:propRelease?{...propRelease.prop,box:propRelease.placing?propRelease.prop.box:propRelease.box}:null,propRelease:propRelease?Math.max(0,Math.min(1,propRelease.placing?(propRelease.age-.29)/.23:propRelease.age/.19)):0,freeSwitchPaw:switchAction>0&&!propRelease&&(heldNoise?canUseFreePaw(heldNoise):equipment!=='empty')&&!phone.open&&!keyTurn&&!raisedNote&&!notePresentation&&batterySwap===null&&!cinematic&&!remoteInUse(),keyTurn:keyTurn?.time,noteRaise,batterySwap,tabletLift,equipLift,hop:hopMotion,equipGesture:normalEquip&&!reducedMotion.matches?Math.sin(Math.PI*Math.min(1,equipmentAge/.38)):0,bathDoorAmount:world.objects.find(o=>o.id==='bano').amount,thirdPerson,actorTime,actorWalk,actorPiano,shotLight:cameraFlash?Math.max(.58,shotLight||0):shotLight,pursuer:finalCutscene&&!finalCutscene.playable?finaleThreat(pursuer.snapshot(),finalCutscene.elapsed,reducedMotion.matches):pursuer.snapshot(),television});
   if(!firstFrameMarked){firstFrameMarked=true;performance.mark('valeteamo:3d:first-submit');if(config.campaignHandoff&&performance.getEntriesByName('valeteamo:3d:demand','mark').length)performance.measure('valeteamo:3d:demand-to-first-submit','valeteamo:3d:demand','valeteamo:3d:first-submit');}
   if(import.meta.env.DEV)qaRenderedFrames++;
   if(handoff&&!handoffPainted){handoffPainted=true;handoff.classList.add('is-painted');root.dataset.campaignFrame='ready';}
  }catch(e){interruptGraphics('Error de renderizado',String(e.message||e));return;}
  const mirrorDistance=Math.hypot(view.x-BATH_MIRROR.x,view.z-BATH_MIRROR.z);
  const readingMirror=mirrorLit&&inBathroom()&&renderer.mirrorDrawn&&mirrorDistance<3&&Math.abs(view.pitch-Math.atan2(BATH_MIRROR.y-view.y,mirrorDistance))<.57&&!phone.open;
  const mirrorCue=mirrorSafe.advance(shotDelta,{active:!isPaused()&&!phone.open,mirror:readingMirror&&noteLift>=.95});
  if(mirrorCue==='hint')say(MIRROR_HINT,6);
  if(mirrorCue==='revealed'){
   haptics.pulse('puzzle');
   noteHold=4;
   const note=s.inventory.pendingNote;
   if(note){
    s.inventory.notes.push({...note,label:'Nota del espejo · resuelta'});
    s.inventory.pendingNote=null;
    if(equipment==='paper'){
     equipment=equipmentBeforeNote;
     equipmentAge=0;
    }
    phone.setInventory(s.inventory);phone.equip('empty');
   }
   saveCheckpoint();
   play('pickup');
  }
  const intruderBlocked=isSuspended()||!!captureShot||!!finalCutscene||!!loisDialogue.active||phone.open||!!cinematic||['safe','failed'].includes(events.phase);
  const intruderLine=intruderSpeech.tick(shotDelta,intruderBlocked,i=>sound.intruderChirp(i));
  const intruderNode=$('intruder-speech');intruderNode.hidden=!intruderLine;
  if(intruderLine){const visible=intruderLine.text.slice(0,intruderLine.shown),body=intruderNode.querySelector('span'),live=intruderNode.querySelector('i');if(body.textContent!==visible)body.textContent=visible;if(live.textContent!==intruderLine.text)live.textContent=intruderLine.text;}
  const kittyBlocked=!!intruderLine||isPaused()||isSuspended()||!!cinematic||!!finalCutscene||phone.open||!!s.hidden||!!s.lying||events.phase==='hide'||remoteInUse()||!!loisDialogue.active;
  const narrativeUnsafe=kittyBlocked||chasing||investigating||!danger.hidden||!!captureShot||lifeNoticeLeft>0||notePresentation||!!heldNoise||!!matchaPrep||!!matchaActive;
  // Existing puzzle hints win over optional story thoughts. Never replay a
  // stale thought after a chase, modal, checkpoint restore or room change.
  const thoughtRoom=roomAt(s.x,s.z,s.y),thoughtPhase=events.phase;
  if(kittyLine?.narrative&&(narrativeUnsafe||kittyLine.room!==thoughtRoom||kittyLine.phase!==thoughtPhase))kittyLine=null;
   if(kittyLine?.inspection&&(kittyBlocked||chasing||investigating||!danger.hidden||!!captureShot||lifeNoticeLeft>0||notePresentation||!!matchaPrep||!!matchaActive||kittyLine.room!==thoughtRoom||kittyLine.phase!==thoughtPhase))kittyLine=null;
  if(demo&&!scenario){
   const thought=houseThoughts.step(shotDelta,{phase:thoughtPhase,room:thoughtRoom,emyFollowing:emyCompanion?.stage==='following',louisPhase:louis?.phase,blocked:narrativeUnsafe,danger:chasing||investigating,busy:!!kittyLine});
   if(thought)kittyLine={text:thought.text,remaining:thought.seconds,narrative:true,room:thoughtRoom,phase:thoughtPhase};
  }
  updateKittyDialog(shotDelta,kittyBlocked);
  hudMessages.update({dt:isPaused()?0:shotDelta,blocked:isSuspended()||!!cinematic,danger:danger.hidden||options.threatText!==true&&events.phase!=='hide'?'':danger.textContent,showObjective:!finalCutscene&&(options.hints===true||!!scenario),revelation:readingMirror&&mirrorSafe.collected&&mirrorSafe.revealed&&!mirrorSafe.opened?'En el espejo: '+SAFE_CODE+' · combinación de la caja fuerte':'',unread:phone.messageCount>phone.readCount,messageCount:phone.messageCount,phoneOpen:phone.open,dock:phone.rect});
  const sample=visualBudget.record(now,qualitySampleActive());
  if(sample){
   fps=Math.round(sample.fps);
   if(sample.changed){
    options.quality=sample.quality;renderer.quality=sample.quality;renderer.adaptiveScale=sample.scale;
    if(options.showFPS===true)say(sample.direction==='up'?'Recuperando calidad gráfica':sample.quality==='low'?'Modo fluido · hasta 60 FPS':'Ajustando resolución para mejorar fluidez',2.6);
   }
  }
  syncLoisDialogue(isSuspended()?0:shotDelta);
  updateControls();
  if(showFPS){
   fpsWasActive=true;fpsSampler.record(now,0);
   if(now-fpsAt>=1000){fpsAt=now;const m=fpsSampler.report();if(m.samples){fpsNode.textContent=Math.round(m.fps)+' FPS';fpsNode.hidden=false;}else{fpsNode.textContent='— FPS';fpsNode.hidden=false;}}
  }
  if(measuring){perfSampler.record(now,performance.now()-cpuStart);if(now-perfAt>=1000){perfAt=now;const m=perfReport();$('house-perf').textContent=m.samples?`${m.fps.toFixed(1)} FPS · 1% ${m.low1.toFixed(1)} · p95 ${m.p95.toFixed(1)} ms\nCPU p95 ${m.cpuP95.toFixed(1)} ms · >50 ms ${m.hitches} · sombras ${m.shadowPasses}\n${m.quality}${m.qualityAuto?' (auto)':''} · ${m.renderWidth}×${m.renderHeight} · ${m.room} · ${m.samples} frames`:'Midiendo…';}}
 }
 function interruptGraphics(title,message){
  if(import.meta.env.DEV){qaGraphicsError={title,message};console.error(title,message);}
  if(handoff)handoff.hidden=true;
  contextLost=true;haptics.stop();cancelAnimationFrame(raf);raf=0;
  if(emyMenuOpen)closeEmyMenu();
  phone.close();resetInput();
  captureLayer.hidden=true;
  renderer?.destroy({keepCanvas:true});
  showModal(title,`<p>${escapeHTML(message)}</p>`,[[exitLabel,'exit']]);
 }
 try{renderer=new HouseRenderer(canvas,options.quality);renderer.brightness=options.brightness;reset(checkpointStore?.checkpoint);}catch(e){
  // No gameplay controls exist in the fallback screen. Detach adaptive
  // input listeners before replacing the HUD so Exit cannot trigger them.
  padSession.destroy();
  root.innerHTML=`<section class="lab-error" role="alert"><h2>No se pudo abrir la casa 3D</h2><p>${escapeHTML(String(e.message||e))}</p><button data-act="exit">${exitLabel}</button></section>`;
  root.querySelector('[data-act="exit"]').addEventListener('click',()=>{stop();onExit();},{signal});
  return stop;
 }
 function pointerStick(e){if(!active||isPaused()||phone.open&&!phone.canWalk||events.phase==='arrival'||stickPointer!==null||e.button!==0)return;stickPointer=e.pointerId;stickPointerType=e.pointerType||'mouse';capture(e.currentTarget,e.pointerId);moveStick(e);e.preventDefault();}
 function drawStick(x,y){$('lab-stick').style.transform=`translate(${x*56}%,${y*56}%)`;}
 function moveStick(e){
  if(e.pointerId!==stickPointer)return;
  if(releasedPointer(e,stickPointerType)){endStick(e);return;}
  const r=$('lab-stick').parentElement.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const dx=e.clientX-cx,dy=e.clientY-cy,dist=Math.hypot(dx,dy);
  // A modest extra pull beyond the thumb's normal radius activates sprint;
  // hysteresis prevents flicker while steering near the edge on iPhone.
  joystick.sprint=stickPointerType==='touch'&&dist>r.width*(joystick.sprint?.47:.53);
  const radius=Math.max(28,r.width*.45),normalized=Math.min(1,dist/radius),deadzone=.11;
  const amount=normalized<=deadzone?0:(normalized-deadzone)/(1-deadzone);
  const curved=amount*amount*(3-2*amount);
  joystick.x=dist<.01?0:dx/dist*curved;joystick.z=dist<.01?0:dy/dist*curved;
  drawStick(dist<.01?0:dx/dist*normalized,dist<.01?0:dy/dist*normalized);
  e.preventDefault();
 }
 function endStick(e){if(e.pointerId!==stickPointer)return;const pointer=stickPointer;stickPointer=null;stickPointerType=null;joystick.x=0;joystick.z=0;joystick.sprint=false;releaseCapture($('lab-joystick'),pointer);$('lab-stick').style.transform='translate(0,0)';}
 // A HUD tap dispatches one button activation on release, even for a
 // non-primary touch. A drag can never become a tap again.
 function pointerLook(e){if(e.pointerType==='touch'||!canLook()||mouseLocked()||lookPointer!==null||e.button!==0)return;
  lookPointer=e.pointerId;lookPointerType=e.pointerType||'mouse';lookLast={x:e.clientX,y:e.clientY};lookCapture=e.currentTarget;capture(lookCapture,e.pointerId);e.preventDefault();}
 function beginTouchLook(e){
  if(e.pointerType!=='touch'||!canLook()||mouseLocked()||lookPointer!==null||e.button!==0||e.pointerId===stickPointer)return;
  const target=e.target;if(!(target instanceof Element)||!root.contains(target))return;
  if(target.closest('#lab-joystick,#lab-charge-throw,.house-hide-peek,.phone-shell,.hud-editor,.hud-preview-tools,.house-emotes,#lois-chat,[role="dialog"],input,select,textarea,summary,a'))return;
  if(phone.open&&!target.closest('#lab-look'))return;
  const button=target.closest('button');
  if(button&&!button.closest('.lab-buttons,.house-hotbar,.house-noise-controls,.phone-notice,#lois-talk'))return;
  const tap=button&&!button.disabled?button:null;
  lookPointer=e.pointerId;lookPointerType='touch';lookOrigin=target;
  lookLast={x:e.clientX,y:e.clientY};
  lookGesture={button:tap,x:e.clientX,y:e.clientY,dragged:!tap};
  // Guard at press time, even if pause/reset/lost capture ends the gesture.
  if(tap)hudClickGuard.claim(tap,e.pointerId);
  // Keep capture on the original button; a secondary finger may not produce
  // a browser click. Activate explicitly on release and suppress its duplicate.
  lookCapture=tap||look;capture(lookCapture,e.pointerId);
  if(e.cancelable)e.preventDefault();
  e.stopPropagation();
 }
 function moveLook(e){
  if(e.pointerId!==lookPointer)return;
  if(releasedPointer(e,lookPointerType)){endLook(e);return;}
  if(!canLook()){endLook({pointerId:e.pointerId,type:'reset'});return;}
  if(lookGesture&&!lookGesture.dragged){
   if(!advanceHudDrag(lookGesture,e.clientX,e.clientY))return;
   lookGesture.dragged=true;
  }
  const dx=e.clientX-lookLast.x,dy=e.clientY-lookLast.y;
  lookLast={x:e.clientX,y:e.clientY};
  aimLook(dx,dy,lookPointerType);if(e.cancelable)e.preventDefault();
 }
 function aimLook(dx,dy,device='mouse'){
  lookTarget=applyLookDelta(lookTarget,dx*deviceLookMultiplier(device),dy*deviceLookMultiplier(device),options.sensitivity,options.invertX);
  if(s.hidden){const limits=hideLookBounds(s.hidden,peekHeld||s.hidePeek>.1);lookTarget.yaw=clamp(lookTarget.yaw,s.hidden.yaw-limits.yaw,s.hidden.yaw+limits.yaw);lookTarget.pitch=clamp(lookTarget.pitch,-limits.pitch,limits.pitch);}
 }
 function endLook(e){
  if(lookPointer===null||e.pointerId!==lookPointer)return;
  if(lookGesture?.button&&e.type==='pointerup'&&Number.isFinite(e.clientX)&&advanceHudDrag(lookGesture,e.clientX,e.clientY)){
   if(!lookGesture.dragged)moveLook(e);
  }
  const button=lookGesture?.button;
  const tap=button&&!lookGesture.dragged&&e.type==='pointerup'&&canLook()&&root.contains(button)&&!button.disabled&&!button.hidden&&button.getClientRects().length>0;
  const pointer=lookPointer,owner=lookCapture;lookPointer=null;lookPointerType=null;lookCapture=lookOrigin=lookGesture=null;releaseCapture(owner,pointer);
  if(tap){if(e.cancelable)e.preventDefault();if(e.isTrusted)unlockSound();button.click();}
 }
 const stick=$('lab-joystick'),look=$('lab-look');
 function syncPointerMode(){
  root.classList.toggle('house-desktop',padSession.mode==='keyboard'&&desktop.matches);
  root.classList.toggle('house-keyboard',padSession.mode==='keyboard');
  root.classList.toggle('house-gamepad',padSession.mode==='gamepad');
   if(padSession.mode!=='gamepad'&&piano){pianoPad.reset();piano.setControllerMode(false);piano.padNote=null;piano.keys.forEach(key=>key.removeAttribute('data-pad-selected'));}
  $('lab-interact').querySelector('kbd').textContent=padSession.mode==='gamepad'?'□':'E';
  $('house-lock-mouse').hidden=padSession.mode!=='keyboard'||!canvas.requestPointerLock;
  const locked=mouseLocked();
  root.classList.toggle('house-mouse-locked',locked);
  $('house-mouse-status').hidden=!locked;
 }
 syncPointerMode();
 desktop.addEventListener('change',syncPointerMode,{signal});
 document.addEventListener('mousemove',e=>{if(mouseLocked()&&canLook())aimLook(e.movementX,e.movementY);},{signal});
 document.addEventListener('pointerlockchange',()=>{syncPointerMode();resetInput();if(!canLook())releaseMouse();},{signal});
 if(stick&&look){
  stick.addEventListener('pointerdown',pointerStick,{signal});stick.addEventListener('pointermove',moveStick,{signal});
  stick.addEventListener('pointerup',endStick,{signal});stick.addEventListener('pointercancel',endStick,{signal});
  look.addEventListener('pointerdown',pointerLook,{signal});look.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')moveLook(e);},{signal});
  // Clear old suppression BEFORE classifying a new press. The touch owner
  // may immediately claim it again; other input modes use the usual click.
  root.addEventListener('pointerdown',e=>{if(e.button===0)hudClickGuard.press(e.target instanceof Element?e.target.closest('button'):null,e.pointerId);},{signal,capture:true});
  root.addEventListener('pointerdown',beginTouchLook,{signal,capture:true});
  root.addEventListener('lostpointercapture',e=>{if(e.target===lookCapture)endLook(e);},{signal,capture:true});
  root.addEventListener('click',e=>{if(hudClickGuard.blocks(e.target instanceof Element?e.target.closest('button'):null,e)){e.preventDefault();e.stopImmediatePropagation();}},{signal,capture:true});
  look.addEventListener('pointerup',endLook,{signal});look.addEventListener('pointercancel',endLook,{signal});look.addEventListener('lostpointercapture',endLook,{signal});
  stick.addEventListener('lostpointercapture',endStick,{signal});
  // Capture-phase fallback also receives releases outside the original control.
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{if(e.pointerId===peekPointer)endPeek();endStick(e);endLook(e);},{signal,capture:true});
  window.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer&&releasedPointer(e,stickPointerType))endStick(e);if(e.pointerId===lookPointer){if(releasedPointer(e,lookPointerType))endLook(e);else if(lookPointerType==='touch')moveLook(e);}},{signal,capture:true,passive:false});
  window.addEventListener('mouseup',e=>{if(e.button!==0)return;if(stickPointerType==='mouse')endStick({pointerId:stickPointer});if(lookPointerType==='mouse')endLook({pointerId:lookPointer});},{signal,capture:true});
  for(const type of ['touchend','touchcancel'])window.addEventListener(type,e=>{if(stickPointerType==='touch'&&!hasControlTouch(e.touches,stick))endStick({pointerId:stickPointer});if(lookPointerType==='touch'&&!hasControlTouch(e.touches,lookOrigin||look))endLook({pointerId:lookPointer,type:e.type});},{signal,capture:true,passive:true});
 }
 // Pointer lock retargets native mouse events to the locked canvas, but
 // a compatibility click may be omitted or retargeted when a modal opens.
 // Consume a primary physical press at document capture, exactly once.
 let lockedPressUntil=0;
 document.addEventListener('mousedown',e=>{
  lockedPressUntil=0;
  if(!mouseLocked()||!canLook()||e.button!==0||phone.open||!$('house-emotes').hidden)return;
  // Never turn a genuine HTML control into a world action.
  if(e.target instanceof Element&&e.target.closest('button,input,select,textarea,a,summary,[role="dialog"]'))return;
  lockedPressUntil=performance.now()+700;
  e.preventDefault();e.stopPropagation();
  if(e.isTrusted)unlockSound();
  runAction('interact');
 },{signal,capture:true});
 document.addEventListener('click',e=>{
  if(!lockedPressUntil||e.button!==0||e.detail===0)return;
  const pending=performance.now()<=lockedPressUntil;lockedPressUntil=0;
  if(pending){e.preventDefault();e.stopImmediatePropagation();}
 },{signal,capture:true});
 root.addEventListener('click',e=>{
  if(e.isTrusted)unlockSound();
  const button=e.target.closest('[data-act]');
  if(button){e.preventDefault();runAction(button.dataset.act,button);}
  else if((e.target===canvas||e.target===look)&&mouseLocked()&&canLook()&&e.button===0)
   runAction('interact');
 },{signal});
 function unlockSound(){
  if(isPaused()||sound.settings.muted||sound.context?.state==='running')return;
  void sound.start().then(ok=>{if(ok&&active&&isPaused()&&!cinematic&&!captureRunning())sound.pause();});
 }
 function endAudioPreview(){
  if(!audioPreview)return;
  audioPreview=false;sound.stopEmote();sound.pause();const meter=root.querySelector('.mixer-meter meter');if(meter)meter.value=-60;const label=root.querySelector('.mixer-meter-readout');if(label)label.textContent='Salida: — dBFS · pulsa probar';
 }
 function suspendPianoClock(){if(piano)piano.last=null;}
 function resumeHouseAudio(){if(piano&&pianoRunning())sound.resumePiano();else if(captureRunning()||!isSuspended())sound.resume();}
 $('lab-camera-settings')?.addEventListener('toggle',()=>{
  resetInput();endAudioPreview();suspendPianoClock();
  if($('lab-camera-settings').open)sound.pause();else resumeHouseAudio();
 },{signal});
 root.querySelector('.house-mixer')?.addEventListener('toggle',e=>{if(!e.target.open)endAudioPreview();},{signal});
 function syncMotion(){
  root.classList.toggle('house-motion-reduced',reducedMotion.matches);
  if(s)s.reduceBob=reducedMotion.matches||!options.bob;
  if(cinematic&&reducedMotion.matches)finishWindowIntro();
 }
 motionMedia.addEventListener('change',syncMotion,{signal});
 syncMotion();
 root.addEventListener('input',e=>{
  const field=e.target,key=field.dataset.setting;if(!key)return;
  if(key==='showFPS'){options.showFPS=field.checked;saveCamera();clearFPS();return;}
  if(key==='perf'&&config.trial){perfEnabled=field.checked;perfSampler.reset();perfAt=0;$('house-perf').hidden=!perfEnabled;$('house-perf').textContent='Midiendo…';return;}
  if(key==='quality'){options.qualityMode=field.value;const setting=visualBudget.select(field.value);options.quality=setting.quality;renderer.quality=setting.quality;renderer.adaptiveScale=setting.scale;saveCamera();clearFPS();root.querySelectorAll('[data-setting="quality"]').forEach(el=>{if(el!==field)el.value=field.value;});}
  if(key==='sensitivity'){options.sensitivity=Number(field.value);root.querySelectorAll('[data-setting="sensitivity"]').forEach(el=>{if(el!==field)el.value=field.value;});saveCamera();}
  if(key==='brightness'){options.brightness=normalizeBrightness(Number(field.value));field.value=String(options.brightness);renderer.brightness=options.brightness;root.querySelectorAll('[data-brightness-value]').forEach(el=>el.textContent=options.brightness+'%');saveCamera();}
  if(key==='invertX'){options.invertX=field.checked;saveCamera();}
  if(key==='difficulty'||key==='adaptive'){if(key==='difficulty')options.difficulty=validDifficulty(field.value);else options.adaptive=field.checked;pursuer.setDifficulty(difficultyProfile(options.difficulty,options.adaptive,s.lives,s.emyRescueUsed));saveCamera();}
  if(['bob','motion','captions','hints','threatText','haptics','immersive'].includes(key)){
   options[key]=field.checked;saveCamera();syncMotion();
   if(key==='captions'&&!field.checked)hudMessages.clearSound();
   if(key==='haptics'&&!field.checked)haptics.stop();
  }
  if(key==='audioProfile'){sound.set('profile',field.value);syncMixer();return;}
  if(key==='boost'||MIX_CHANNELS.some(([channel])=>channel===key)){
   sound.set(key,Number(field.value));
   root.querySelector(`[data-level="${key}"]`).textContent=multiplierLabel(sound.settings[key]);
  }
  if(key==='mute')sound.set('muted',field.checked);
  root.querySelectorAll('[data-setting="'+key+'"]').forEach(el=>{if(el!==field){if(field.type==='checkbox')el.checked=field.checked;else el.value=field.value;}});
 },{signal});
 const chargeButton=$('lab-charge-throw');
 chargeButton.addEventListener('pointerdown',e=>{
  if(!heldNoise||heldNoise.drinking||heldNoise.drinkLower>0||!canLook()||chargePointer!==null||throwChargeStart!==null||e.button!==0)return;
  e.preventDefault();e.stopPropagation();chargePointer=e.pointerId;
  capture(chargeButton,e.pointerId);throwChargeStart=performance.now();throwChargeSource='touch';
 },{signal});
 // Charge is a dedicated hold gesture, not a tap-to-look HUD button.
 // Window capture covers a release even if browser pointer capture fails.
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{
  if(e.pointerId!==chargePointer)return;
  e.preventDefault();e.stopPropagation();chargePointer=null;
  if(throwChargeSource!=='touch'||throwChargeStart===null)return;
  const power=.45+.65*Math.min(1,(performance.now()-throwChargeStart)/850);
  throwChargeStart=null;throwChargeSource=null;
  if(type==='pointerup'&&heldNoise&&canLook()){throwPower=power;runAction('noise:throw');}
  throwPower=1;
 },{signal,capture:true});
 window.addEventListener('keydown',e=>{
  if(!active||padSession.calibrating||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(manual.key(e))return;
  if(loisDialogue.active&&(['Escape','Enter',' '].includes(e.key)||e.key.toLowerCase()==='e')){e.preventDefault();if(!e.repeat)runAction(e.key==='Escape'?'lois:close':e.target?.closest?.('[data-act="lois:close"]')&&['Enter',' '].includes(e.key)?'lois:close':'lois:next');return;}
  if(e.key.toLowerCase()==='l'&&!e.repeat&&!isPaused()&&!phone.open&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)){e.preventDefault();runAction('lois:talk');return;}
  if(e.key.toLowerCase()==='v'&&hidePeekSupported(s?.hidden)&&!isPaused()&&!phone.open){e.preventDefault();peekHeld=true;return;}
  if(captureShot&&!contextLost){e.preventDefault();return;}
  if(e.isTrusted&&!e.repeat)unlockSound();
  const focused=e.target?.tagName;
  if(emyMenuOpen){
   if(e.key==='Escape'){e.preventDefault();closeEmyMenu();}
   else if(e.key==='Tab'){
    const panel=$('house-emy-map').hidden?$('house-emy-menu'):$('house-emy-map');
    const items=[...panel.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
    if(items.length&&(!panel.contains(document.activeElement)||(!e.shiftKey&&document.activeElement===items.at(-1))||(e.shiftKey&&document.activeElement===items[0]))){e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus();}
   }
   return;
  }
  if(e.key==='Escape'&&mouseLocked()){e.preventDefault();releaseMouse();if(campaignPause&&!e.repeat)openPause();return;}
  if(e.key==='Escape'&&rc?.mode==='driving'&&!isPaused()){e.preventDefault();if(campaignPause)openPause();else runAction('rc:stop');return;}
  if(phone.editing){if(e.key==='Escape'){e.preventDefault();void phone.layoutAction('done');}else if(e.key==='Tab'){const panel=phone.host.querySelector(phone.preview?'.hud-preview-tools':'.hud-editor'),items=[...panel.querySelectorAll('button,input,select')];if(!panel.contains(document.activeElement)||(!e.shiftKey&&document.activeElement===items.at(-1))||(e.shiftKey&&document.activeElement===items[0])){e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus();}}return;}
  if(['INPUT','SELECT','TEXTAREA'].includes(focused)&&e.key!=='Escape')return;
  // Preserve Space activation for keyboard-focused controls and dialogs, but
  // a pointer-clicked gameplay button must not steal the jump key.
  if(e.key===' '&&['BUTTON','SUMMARY','A'].includes(focused)&&
   (!e.target.closest('.lab-buttons')||e.target.matches(':focus-visible')))return;
  if(piano&&e.key!=='Tab'){
   const note=PIANO_KEYS.indexOf(e.key.toLowerCase());
   if(note!==-1){e.preventDefault();if(!e.repeat)playPiano(note);return;}
   if(e.key==='Escape'){e.preventDefault();modalClose();return;}
  }
  if(modal==='Caja fuerte'&&e.key!=='Tab'){if(/^\d$/.test(e.key)){e.preventDefault();safeAction(e.key);}else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();safeAction(e.key==='Delete'?'clear':'back');}else if(e.key==='Enter'){e.preventDefault();safeAction('submit');}else if(e.key==='Escape'){e.preventDefault();modalClose();}return;}
  if((events.phase==='safe'||events.phase==='failed')&&!['Tab','Enter',' '].includes(e.key)){e.preventDefault();return;}
  if(/^[1-9]$/.test(e.key)&&!isPaused()&&!finalCutscene&&!phone.open&&events.phase!=='arrival'){
   const slot=phone.visibleSlots()[Number(e.key)-1];
   if(slot){if(!e.repeat&&!remoteInUse())equip(slot.dataset.equip,true);return;}
  }
  if(rc?.mode==='driving'&&!e.repeat&&['q','x','t'].includes(e.key.toLowerCase())){
   e.preventDefault();runAction({q:'rc:noise',x:'rc:stop',t:'rc:trap'}[e.key.toLowerCase()]);return;
  }
  if(e.key.toLowerCase()==='r'&&!e.repeat&&canLook()){if(mouseLocked())releaseMouse();else lockMouse();return;}
  if(phone.open){
   if(['settings','postprocessing'].includes(phone.app)&&e.key!=='Escape')return;
   if(e.key==='Escape'){e.preventDefault();if(phone.emyFull)phone.fullEmy(false);else phone.close();resetInput();}
   else if(phone.app==='snake'){phone.key(e.key);if(movementKey(e))e.preventDefault();}
   else if(e.key==='Tab'){const b=[...root.querySelectorAll('.phone-screen button')].filter(el=>el.getClientRects().length),first=b[0],last=b.at(-1);if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first)?.focus();}}
   else {const k=movementKey(e);if(phone.canWalk&&k&&!isPaused()){e.preventDefault();if(!e.repeat||keys.has(k))keys.add(k);}}
   return;
  }
  if((e.key==='p'||e.key==='P')&&equipment==='phone'){runAction('phone');return;}
  if(!e.repeat&&EMOTES.some(em=>em.key===e.key)){runAction('emote:'+EMOTES.find(em=>em.key===e.key).id);return;}
  if(!e.repeat&&(e.key==='m'||e.key==='M')){e.preventDefault();runAction('emotes');return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  if(e.key==='Tab'&&modal){
   const buttons=[...dialog.querySelectorAll('button,iframe,a[href]:not([hidden])')],first=buttons[0],lastButton=buttons.at(-1);
   if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===lastButton)){e.preventDefault();(e.shiftKey?lastButton:first)?.focus();}return;
  }
  const key=movementKey(e);if(!isPaused()&&key&&(!e.repeat||keys.has(key)))keys.add(key);
  if(e.repeat)return;
  if(e.key==='Escape'){
   if(emyMenuOpen){e.preventDefault();runAction('emy:close');return;}
   if(!$('house-emotes').hidden){$('house-emotes').hidden=true;root.querySelector('[data-act=emotes]').setAttribute('aria-expanded','false');resetInput();return;}
   if($('lab-camera-settings').open){$('lab-camera-settings').open=false;resetInput();return;}
   if(modal){if(intro||contextLost)return;paused=false;modalClose();}else togglePause();return;
  }
  if(e.key.toLowerCase()==='g'&&heldNoise&&!heldNoise.drinking&&!heldNoise.drinkLower&&!e.repeat&&canLook()&&throwChargeStart===null){throwChargeStart=performance.now();throwChargeSource='keyboard';e.preventDefault();}
   if(!e.repeat&&(e.key==='k'||e.key==='K'))runAction('noise:kick');
  if(!e.repeat&&(e.key==='e'||e.key==='E'))runAction('interact');
  if(e.key==='f'||e.key==='F')runAction('flash');
  if(e.key==='c'||e.key==='C')runAction('crouch');
  if(e.code==='Space'||e.key===' ')runAction('hop');
  if(e.key==='i'||e.key==='I')runAction('bag');
 },{signal});
 window.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='g'&&throwChargeSource==='keyboard'&&throwChargeStart!==null){throwPower=.45+.65*Math.min(1,(performance.now()-throwChargeStart)/850);throwChargeStart=null;throwChargeSource=null;runAction('noise:throw');throwPower=1;}if(e.key.toLowerCase()==='v')endPeek();const key=movementKey(e);if(key)keys.delete(key);},{signal,capture:true});
 window.addEventListener('blur',()=>{hasFocus=false;haptics.stop();clearMiniatureInput();releaseMouse();resetInput();suspendPianoClock();sound.pause();},{signal});
 window.addEventListener('focus',()=>{hasFocus=true;resetInput();last=performance.now();resumeHouseAudio();},{signal});
 window.addEventListener('pagehide',()=>{hasFocus=false;haptics.stop();clearMiniatureInput();releaseMouse();resetInput();suspendPianoClock();sound.pause();if(campaignPause&&ready){backgroundPause=true;saveForPause();}},{signal});
 window.addEventListener('pageshow',()=>{hasFocus=document.hasFocus();resetInput();last=performance.now();resumeFromBackground();},{signal});
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){haptics.stop();resetInput();suspendPianoClock();sound.pause();if(campaignPause&&ready){backgroundPause=true;saveForPause();}}else resumeFromBackground();},{signal});
 let previousPortrait=isPortrait();
 window.addEventListener('resize',()=>{last=performance.now();if(poseTransition&&!poseTransition.entering)hideExitDelta(poseTransition,last,true);const portrait=isPortrait();if(portrait!==previousPortrait){previousPortrait=portrait;resetInput();}if(portrait){haptics.stop();suspendPianoClock();sound.pause();}else resumeHouseAudio();},{signal});
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  interruptGraphics('Gráficos interrumpidos','Si el navegador recupera los gráficos, podrás seguir desde aquí.');
 },{signal});
 canvas.addEventListener('webglcontextrestored',()=>{
  if(!active||!contextLost)return;
  try{
   renderer=new HouseRenderer(canvas,options.quality);renderer.brightness=options.brightness;if(scenario?.v5==='look')renderer.postprocessing.persistEnabled=false;renderer.adaptiveScale=visualBudget.state().scale;
   phone.last='';rebuild();campaignLook?.reset();campaignLook?.sync(events.phase,renderer.postprocessing);contextLost=false;paused=false;modalClose();
   if(captureShot){captureLayer.hidden=false;resumeHouseAudio();}
   if(!ready)startHouse();
   last=performance.now();lastPaint=0;visualBudget.pause();clearFPS();perfSampler.pause();
   raf=requestAnimationFrame(frame);
   if(ready)say('Gráficos recuperados');
  }catch(e){interruptGraphics('Error de renderizado',String(e.message||e));}
 },{signal});
 function startHouse(){
  if(scenario)showTrialStart();
  else if(demo&&!config.trial&&checkpoint==='ground')runAction('start');
  else showModal(demo?'Rescata a Louis':'Explora la casa',`<p>Modo ${escapeHTML(points[checkpoint]||'Planta baja')}. Camina con el joystick izquierdo, mira arrastrando a la derecha y pulsa USAR sobre objetos cercanos.</p><p>${demo?'Busca el lazo en el estudio y llama a Emy. La nota del pasillo contiene una pista. La linterna está sobre el mueble del descansillo.':'Hay dos plantas, recuerdos, una linterna y secretos pequeños.'}</p><p>Enciende las luces para ahorrar carga. Puedes cambiar la pila desde la mochila.</p>`,[['Entrar / activar sonido','start'],[exitLabel,'exit']]);
 }
 function syncMixer(){
  for(const key of ['boost',...MIX_CHANNELS.map(([name])=>name)]){
   root.querySelectorAll('[data-setting="'+key+'"]').forEach(el=>el.value=sound.settings[key]);
   root.querySelector(`[data-level="${key}"]`).textContent=multiplierLabel(sound.settings[key]);
  }
  root.querySelector('[data-setting="audioProfile"]').value=sound.settings.profile;
  root.querySelectorAll('[data-setting="mute"]').forEach(el=>el.checked=sound.settings.muted);
 }
 if(renderer){
  syncMixer();
  root.querySelectorAll('[data-setting="bob"]').forEach(el=>el.checked=options.bob);
  root.querySelectorAll('[data-setting="sensitivity"]').forEach(el=>el.value=options.sensitivity);
  root.querySelectorAll('[data-setting="brightness"]').forEach(el=>el.value=options.brightness);
  root.querySelectorAll('[data-brightness-value]').forEach(el=>el.textContent=options.brightness+'%');
  root.querySelector('[data-setting="invertX"]').checked=options.invertX;
  root.querySelector('[data-setting="motion"]').checked=options.motion===true;
  root.querySelector('[data-setting="captions"]').checked=options.captions!==false;
  root.querySelector('[data-setting="hints"]').checked=options.hints===true;
  root.querySelector('[data-setting="threatText"]').checked=options.threatText===true;
  root.querySelector('[data-setting="haptics"]').checked=options.haptics!==false;
  root.querySelector('[data-setting="immersive"]').checked=options.immersive!==false;
  root.querySelector('[data-setting="showFPS"]').checked=options.showFPS===true;
  root.querySelector('[data-setting="difficulty"]').value=options.difficulty;
  root.querySelector('[data-setting="adaptive"]').checked=options.adaptive;
  root.querySelectorAll('[data-setting="quality"]').forEach(el=>el.value=options.qualityMode);
  startHouse();
  raf=requestAnimationFrame(frame);
 }
 // Browser-only diagnostic hook: exercise real contextual picking and puzzle rules from
 // non-blocked player poses without altering the production build or saved game.
 if(import.meta.env.DEV&&demo){
  window.__rescueHouse={
   postprocessing:{
    settings:()=>renderer.postprocessing.getSettings(),
    capabilities:()=>renderer.postprocessing.getCapabilities(),
    diagnostics:()=>renderer.postprocessing.getDiagnostics(),
    apply:settings=>{renderer.postprocessing.importJSON(JSON.stringify(settings));return renderer.postprocessing.getSettings();},
    reset:()=>renderer.postprocessing.resetAll(),
    capture:()=>renderer.postprocessing.capture(),
    setVisualTime:(time,seed=0)=>renderer.postprocessing.setVisualTime(time,seed)
   },
   inspection:()=>inspection?.snapshot()??null,
   recovery:()=>({fade:recoveryFadeLeft,saveNotice:saveNoticeLeft}),
   arrival:()=>({car:world.car.progress,wardrobe:poseTransition?.walk?wardrobeWalk(poseTransition.elapsed,poseTransition.walk):null,rising:wakeShot()}),
   mirrorPuzzle:()=>({...mirrorSafe.snapshot(),noteLift,safe:(()=>{const o=world.objects.find(o=>o.id==='mirror-safe');return {amount:o.amount,state:o.state};})()}),
   pianoPuzzle:()=>({picked:world.pianoSheet.taken,placed:world.piano.scorePlaced,solved:world.piano.solved,
    compartment:world.piano.compartmentAmount}),
   holiday:()=>({powered:holidayPowered(world.holiday),switchOn:world.holiday.tree.on,plushes:collectedPlushes(world.holiday),giftOpened:world.holiday.gift.opened,giftAge:world.holiday.gift.age}),
   amenities:()=>({power:housePowered(world.lights.power),lights:world.lights.circuits.filter(circuitPowered).map(c=>c.id),
    battery:{charge:s.battery,spares:s.inventory.batteries,swap:batterySwap},
    television:{on:television.powered,time:television.video.currentTime,duration:television.video.duration,frame:renderer.tvFrame,...television.diagnostics()},
    clock:{second:world.clock.second,hands:world.clock.hands.map(({hand})=>hand.roll)},
    rug:world.hatchRug.amount,hatch:world.hatch.amount,stamina:s.stamina,sprinting:s.sprinting,exhausted:s.exhausted,notePresentation}),
   story:()=>({pursuer:pursuer.snapshot(),samples:{loaded:sound.recordings?.buffers.size||0,played:sound.recordings?.played||0,last:sound.recordings?.lastPlayed,errors:sound.recordings?.errors||[]},phase:events.phase,time:events.time,remaining:events.remaining,tutorial:manual.active,tutorials:manual.seen,messages:events.messages.map(m=>({...m})),equipment,phoneOpen:phone.open,phoneApp:phone.app,unread:phone.unreadCount,hud:{...phone.layout,rect:phone.rect,editing:phone.editing},floorSounds:{steps:floorSounds.steps,triggers:floorSounds.triggers},audio:{lastEffect:sound.lastEffect,effects:sound.effectCount||0,voices:sound.foleyVoices?.size||0,safeKeypad:sound.lastSafeKeypad??null}}),
   userAudio:()=>({ready:!!sound.recordings?.sprite,codec:sound.recordings?.spriteCodec||null,
    duration:sound.recordings?.sprite?.duration||0,
    errors:sound.recordings?.errors.filter(error=>error.startsWith('user-sprite'))||[]}),
   rc:()=>({projection:renderer.lastProjection,mode:rc.mode,elapsed:rc.elapsed,position:{x:rc.x,y:rc.y,z:rc.z,yaw:rc.yaw},noise:rc.noise,crashes:rc.crashes,driveSpeed:rc.driveSpeed,steerAngle:rc.steerAngle,roll:rc.roll,tilt:rc.tilt,suspension:rc.suspension,signal:rc.signal,inventory:!!s.inventory.rc,trap:{...rcTrap},pursuer:{x:pursuer.x,y:pursuer.y,z:pursuer.z,mode:pursuer.mode}}),
   // DEV-only setup: find a genuine legal talk position without opening
   // the conversation or modifying the actor/quest state.
   aimLouisDialogue:()=>{
    const actor=louis||world.objects.find(o=>o.id==='captive-louis'&&!o.taken);
    const context=loisDialogueContext(actor,events.phase,!!finalCutscene?.playable);
    if(!actor||!context)throw Error('No Louis conversation in this milestone');
    for(const radius of [1.15,1.35,1.55,1.75])for(let i=0;i<40;i++){
     const a=i*Math.PI*2/40,x=actor.x+Math.cos(a)*radius,z=actor.z+Math.sin(a)*radius,y=actor.y;
     if(Math.abs(groundHeight(x,z,y,world.hatch?.amount===1)-y)>.06||blocked(world.boxes,x,y,z,.2,1.69))continue;
     const yaw=Math.atan2(actor.x-x,actor.z-z),pitch=Math.atan2((context==='captive'?1.24:1.55)-1.63,radius);
     const pose={x,y,z,yaw,pitch,cameraGround:y,eye:1.63,crouched:false};
     if(!canTalkToLois(actor,pose,context,p=>!lineBlocked(world.boxes,cameraOf(pose),p)))continue;
     Object.assign(s,pose);lookTarget.yaw=yaw;lookTarget.pitch=pitch;resetInput();focus=null;return {context,x,y,z};
    }
    throw Error('No safe Louis talk position');
   },
   narrative:()=>({seen:houseThoughts.seen(),thought:kittyLine?.narrative?kittyLine.text:null,intruder:intruderSpeech.seen(),intruderChirps:sound.intruderChirps||0,purr:sound.lastPurr??null,purrReady:!!(sound.recordings?.sprite||sound.recordings?.buffers.has('custom:emy-purr')),audioState:sound.context?.state??null,muted:sound.settings.muted}),
   loisDialogue:()=>loisDialogue.active?{context:loisDialogue.active.context,index:loisDialogue.active.index,shown:loisDialogue.active.shown,speaker:loisDialogue.active.line.speaker}:null,
   louis:()=>louis?{x:louis.x,y:louis.y,z:louis.z,phase:louis.phase,waypoint:louis.waypoint,age:louis.age,walk:louis.walk,speed:louis.speed,crouch:louis.crouch,reaction:louis.visualReaction?.type??null,motion:louis.visualMotion?{...louis.visualMotion}:null,cameraPhase:loisShotDirector?.phase??null}:null,
   emyModel:()=>({id:world.emy.emyVariant?.id??'original',grey:world.greyCat.emyVariant?.id??'original',selected:selectedEmy.id,phone:phone.emyModel,ready:renderer.emyCoatTexture.ready,failed:renderer.emyCoatTexture.failed,parts:world.emy.parts.length,neural:!!world.emy.parts[0].box.emySpec.neural,vertices:renderer.dynamicVertices.length/16}),
   vent:()=>({unlatched:world.studyVent.unlatched,amount:world.studyVent.coverAmount,toolOwned:s.inventory.screwdriver,toolTaken:world.studyVent.tool.taken,equipment,reduced:reducedMotion.matches,suspended:isSuspended(),phoneOpen:phone.open,phase:events.phase,tutorial:manual.active}),
   emy:()=>({x:world.emy.x,y:world.emy.y,z:world.emy.z,phase:world.emy.phase,reaction:world.emy.reaction,hidden:world.emy.hidden,mood:emyCompanion?.mood,alarm:world.emy.alarm||0,refuge:emyCompanion?.refuge?{...emyCompanion.refuge}:null,companion:emyCompanion?.stage,lastFetchFailure:emyCompanion?.lastFetchFailure??null,fetch:emyCompanion?.fetch?{phase:emyCompanion.fetch.phase,stuck:emyCompanion.fetch.stuck||0,travelAge:emyCompanion.fetch.travelAge||0,route:emyCompanion.route.slice(0,6),goal:emyCompanion.routeTarget,age:emyCompanion.age}:null,hiddenAt:emyCompanion?.hiddenAt,sharedBed:!!emyCompanion?.sharedBed,stay:emyCompanion?.stage==='stay',ventOpen:world.studyVent.coverAmount===1,entrance:emyShot?.elapsed,trunk:emyCompanion?.stage==='trunk'}),
   emySkills:()=>({scanRendered:!!renderer?.lastScanOutline,scan:emyAbilities.scan,scanCooldown:emyAbilities.scanCooldown,distractCooldown:emyAbilities.distractCooldown,
    wave:emyAbilities.wave,stay:emyCompanion?.stage==='stay',menu:emyMenuOpen,mapOpen:!$('house-emy-map').hidden,mapReadOnly,miniatureView:{...miniatureView},mapPointers:mapPointers.size,preview:mapPreview?{goal:{...mapPreview.goal},seconds:mapPreview.seconds,waypoints:mapPreview.waypoints.map(p=>({...p}))}:null,stage:emyCompanion?.stage,
    distraction:emyCompanion?.distraction?{remaining:emyCompanion.distraction.remaining,arrived:emyCompanion.distraction.arrived,
      goal:{...emyCompanion.distraction.goal}}:null}),
   noiseProps:()=>noiseProps.map(p=>({id:p.id,x:p.x,y:p.y,z:p.z,held:p.held,spent:p.spent,broken:p.broken,waterAmount:p.waterAmount,fridgeSlot:p.fridgeSlot,flight:!!p.flight,interactable:p.interactable!==false,concealed:!!p.concealed,hung:!!p.hung,mounted:!!p.mounted})),
   environment:()=>({held:heldNoise?.id??null,power:housePowered(world.lights.power),interactionAge:performance.now()-lastInteraction,lastInteractionTarget,charging:throwChargeSource,chargePointer,seat:s.seated?.phase??null,petAction,drink:emyCompanion?.drink?{id:emyCompanion.drink.prop.id,time:emyCompanion.drink.time}:null,switchAction,fridge:world.objects.find(o=>o.id==='fridge')?.amount,taps:world.objects.filter(o=>o.kind==='tap').map(o=>({id:o.id,on:o.on,flow:o.flow?.amount})),curtains:world.objects.filter(o=>o.kind==='curtain').map(o=>({id:o.id,open:o.open,amount:o.amount})),frame:qaRenderedFrames}),
   // DEV-only camera setup; the test still uses the actual HUD action and input handlers.
   matcha:()=>({unlocked:hasRecipe(s),used:matchaPower.used,remaining:matchaPower.remaining,lives:s.lives,held:heldNoise?.id??null,preparing:matchaPrep?.kind??null,action:heldNoise?currentHeldAction(closestObject(world,s,focus))?.label:null,vessels:noiseProps.filter(isDrinkVessel).map(p=>({id:p.id,scoops:scoopsOf(p),water:p.waterAmount,milk:!!p.matchaMilk,held:p.held,broken:p.broken,placing:!!p.placementMotion,drinking:!!p.drinking,x:p.x,y:p.y,z:p.z}))}),
   aimMatchaAction:(kind,id)=>{
    if(!heldNoise)throw Error('A held prop is required');
    const target=world.objects.find(o=>o.id===id)||noiseProps.find(o=>o.id===id);
    if(!target)throw Error('Missing matcha target '+id);
    const floor=target.floor??(target.y>HEIGHT?HEIGHT:0);
    for(const eye of [1.63,1.03])for(const radius of [.65,.8,1.0,1.25,1.5,1.75])for(let i=0;i<32;i++){
     const a=i*Math.PI*2/32,x=target.x+Math.cos(a)*radius,z=target.z+Math.sin(a)*radius;
     if(blocked(world.boxes,x,floor,z,.2,eye+.07))continue;
     for(const offset of [0,.08,-.08,.16,-.16]){
      const yaw=Math.atan2(target.x-x,target.z-z),pitch=clamp(Math.atan2(target.y-floor-eye,radius)+offset,-1.10,1.10);
      const cam={x,y:floor+eye,z,yaw,pitch};
      const action=currentHeldAction(interactionTarget(world,cam,null),cam);
      if(action?.kind!==kind||kind==='place'&&id==='matcha-board'&&action.label!=='Dejar taza con cuidado'||kind!=='place'&&action.target?.id!==id)continue;
      Object.assign(s,{x,y:floor,z,yaw,pitch,cameraGround:floor,eye,crouched:eye<1.2});resetInput();focus=null;
      return {label:action.label,x,y:floor,z,yaw,pitch};
     }
    }
    throw Error('No reachable contextual matcha action: '+kind+' '+id);
   },
   aimEnvironmentalPlacement:(kind,tapId='kitchen-tap')=>{
    if(!heldNoise)throw Error('No held prop');
    const targets=kind==='fridge'?world.objects.filter(o=>o.id==='fridge').map(o=>({x:13.29,y:.65,z:.55})):kind==='tap'?world.objects.filter(o=>o.id===tapId).map(o=>({x:o.flow.origin.x,y:o.basinY+heldNoise.box.h/2,z:o.flow.origin.z})):[];
    const valid=kind==='fridge'?fridgePlacement:faucetPlacement;
    for(const t of targets)for(const eye of (kind==='fridge'?[1.03,1.63]:[1.63,1.03]))for(const radius of [.65,.8,1,1.25,1.45])for(let i=0;i<48;i++){
     const a=i*Math.PI*2/48,x=t.x+Math.cos(a)*radius,z=t.z+Math.sin(a)*radius;
     if(blocked(world.boxes,x,0,z,.2,eye+.07))continue;
     for(const offset of [0,-.18,.18,-.36,.36]){
      const yaw=Math.atan2(t.x-x,t.z-z)+offset,pitch=Math.max(-1.10,Math.min(1.10,Math.atan2(t.y-eye,radius)));
      const camera={x,y:eye,z,yaw,pitch};
      if(!valid(world,heldNoise,camera))continue;
      Object.assign(s,{x,y:0,z,yaw,pitch,cameraGround:0,eye,crouched:eye<1.2});resetInput();focus=null;
      return {x,z,yaw,pitch};
     }
    }
    throw Error('No safe placement pose: '+kind);
   },
   greyCat:()=>({active:world.greyCat.active,x:world.greyCat.x,z:world.greyCat.z,called:world.greyCat.called}),
   // DEV-only placement for screenshotting the exact outline behind a wall.
   placeThreat:(pose)=>{
    const y=groundHeight(pose.x,pose.z,pose.y??0,world.hatch?.amount>.92);
    if(!Number.isFinite(y)||Math.abs(y-(pose.y??0))>.12||blocked(world.boxes,pose.x,y,pose.z,.16,1.72))
     throw Error('Unsafe pursuer test pose');
    if(!pursuer.active)pursuer.start();
    Object.assign(pursuer,{x:pose.x,y,z:pose.z,yaw:pose.yaw??0,facing:pose.yaw??0,mode:'search',awareness:0,lost:10,path:[],replan:1});
    return pursuer.snapshot();
   },
   // End a synthetic scan fixture before unrelated phone and input scenarios.
   // Production threat handling remains unchanged; this hook is DEV-only.
   // DEV-only fixture: place Emy at a verified outside floor point to test
   // her actual following, alarm, pose and room-boundary behavior.
   placeEmyAtThreshold:()=>{
    const pose={x:9,y:HEIGHT,z:3.6,yaw:Math.PI};
    if(!emyCompanion||blocked(world.boxes,pose.x,pose.y,pose.z,.16,.62))throw Error('Unsafe Emy threshold fixture');
    restoreEmyCompanion(emyCompanion,{stage:'following',...pose},events.phase);
   },
   clearThreatFixture:()=>{pursuer.reset();sound.setThreat(false);return pursuer.snapshot();},
   // DEV-only: exercise the genuine capture handler at an existing actor
   // placement. Never expose a capture shortcut in the production bundle.
   captureFixture:(qaTimes=[])=>{
    if(captureShot||!ready||manual.active||!pursuer.active||!lastSafeCheckpoint)throw Error('Capture fixture not ready');
    if(!['patrol','hunt','evaded','rc-setup'].includes(events.phase))throw Error('Capture fixture needs active pursuit');
    pursuer.caught=true;if(matchaPower.remaining<=0)events.phase='failed';beginCapture();
    if(!captureShot)return {lives:s.lives,matcha:pursuer.mode==='matcha-ko',emyRescue:false};
    emergencyEvidence=[];
    if(captureShot.loss.emyRescue&&Array.isArray(qaTimes))captureShot.qaTimes=qaTimes.filter(t=>Number.isFinite(t)&&t>0&&t<EMY_RESCUE_BEATS.end).slice(0,8).sort((a,b)=>a-b);
    return {lives:s.lives,emyRescue:!!captureShot.loss.emyRescue,easy:!!captureShot.loss.easy};
   },
   // DEV-only route harness for deterministic test setup; not in the production build.
   placeRC:(pose)=>{if(rc.mode!=='driving')throw Error('RC must be deployed first');const y=groundHeight(pose.x,pose.z,pose.y??rc.y,world.hatch?.amount>.92);if(!Number.isFinite(y)||blocked(world.boxes,pose.x,y,pose.z,.155,.38))throw Error('Blocked RC test position');rc.x=pose.x;rc.y=y;rc.z=pose.z;rc.yaw=pose.yaw??rc.yaw;rc.noise=0;syncRCObject(rc);return {x:rc.x,y:rc.y,z:rc.z};},
   altar:()=>({...altarVisit,secret:altarSecret(secretAltar),waiting:!!emyCompanion?.altarWait,fear:!!emyCompanion?.altarFear,bristle:world.emy.parts.find(p=>p.id==='coat')?.box.bristle??0,earFlatten:world.emy.earFlatten??0}),
   scanFrame:()=>renderer?.scanFrame??null,
   emyViewer:()=>phone.emyViewer?{ready:phone.emyViewer.count>0,full:phone.emyFull,yaw:phone.emyViewer.yaw,pitch:phone.emyViewer.pitch,zoom:phone.emyViewer.zoom,draft:phone.emyDraft}:null,
   performance:()=>perfReport(),
   windowIntro:()=>cinematic?{elapsed:cinematic.elapsed,amount:world.entryWindow.amount,view:windowSequenceCamera(cinematic),establishAge:cinematic.establishAge}:null,
   finale:()=>finalCutscene?{elapsed:finalCutscene.elapsed,playable:finalCutscene.playable,runAge:finalCutscene.runAge,stage:finalCutscene.gardenView?'reunion':finalCutscene.playable?'run':finalCutscene.stage,weather:finaleWeather(finalCutscene,s),view:finalCutscene.lastView}:null,
   emergencyEvidence:()=>emergencyEvidence.slice(),
   emergencyRescue:()=>captureShot?.loss.emyRescue?{elapsed:captureShot.elapsed,kind:captureShot.stage.kind,viewMode:captureShot.stage.viewMode,lives:captureShot.loss.lives,easy:!!captureShot.loss.easy,pose:sampleEmergencyRescue(captureShot.elapsed,captureShot.stage)}:null,
   intro:()=>cinematic?{elapsed:cinematic.elapsed,...windowIntroState(cinematic.elapsed/WINDOW_SHOT_SECONDS),camera:windowSequenceCamera(cinematic),establishAge:cinematic.establishAge}:null,
   atmosphere:()=>({room:sound.atmosphere?.room,outdoor:sound.atmosphere?.outdoor,events:sound.atmosphere?.events,voices:sound.atmosphere?.voices.size,loops:sound.atmosphere?.loops.length,lastEvent:sound.atmosphere?.lastEvent,muted:sound.settings.muted,volume:sound.settings.ambient}),
   snapshot:()=>({renderedFrames:qaRenderedFrames,graphicsError:qaGraphicsError,
     hideDiagnostics:poseTransition?{entering:poseTransition.entering,elapsed:poseTransition.elapsed,lastExitTick:poseTransition.lastExitTick,
      suspension:{ready,manual:!!manual.active,paused,modal,emyMenuOpen,captureShot:!!captureShot,phoneEditing:phone.editing,phoneEmyFull:phone.emyFull,
       cameraSettingsOpen:$('lab-camera-settings').open,portrait:isPortrait(),documentHidden:document.hidden,hasFocus,contextLost,backgroundPause}}:null,puzzle:{...puzzle},hop:{age:hopAge,offset:hopCancelled?0:hopOffset(hopAge,reducedMotion.matches)},position:{x:s?.x,y:s?.y,z:s?.z},locomotion:{...velocity,eye:s?.eye,cameraGround:s?.cameraGround,stairs:s?getStairDirection(s):''},camera:{yaw:s?.yaw,pitch:s?.pitch,targetYaw:lookTarget.yaw,invertX:options.invertX},cinematic:!!cinematic,quality:options.quality,renderScale:renderer.adaptiveScale,fps,target:focus?.id??null,paused:isPaused(),controls:{look:lookPointer,stick:stickPointer,joystick:{...joystick}},reduceBob:s.reduceBob,flashlight:s.flashlight,notes:s.inventory.notes.length,drawer:(()=>{const o=world.objects.find(o=>o.id==='drawer');return {state:o.state,amount:o.amount,z:o.box.z,key:world.objects.find(o=>o.id==='key').z,contentsAvailable:world.objects.find(o=>o.id==='key').interactable,contentsConcealed:world.objects.find(o=>o.id==='key').concealed}})(),doors:world.objects.filter(o=>o.kind==='door').map(o=>({id:o.id,open:o.open,state:o.state,amount:o.amount,x:o.box.x,z:o.box.z,yaw:o.box.yaw,solid:o.box.solid})),handVisible:renderer.lastShowHand,hidden:!!s.hidden,hideType:s.hidden?.hideType,hidePeek:s.hidePeek||0,poseTransition:poseTransition?{entering:poseTransition.entering,elapsed:poseTransition.elapsed}:null,view:cameraOf(s),wardrobeAmount:world.objects.find(o=>o.id==='wardrobe').amount,music:{scheduled:sound.musicStep,voices:sound.musicNodes.size,timer:sound.musicTimer!==null,volume:sound.settings.music},sound:sound.context?.state,mirror:{supported:renderer.mirrorSupported,drawn:renderer.mirrorDrawn,vertices:renderer.kittyVertices?.length/16,uploads:renderer.mirrorUploads},animation:{...animator.snapshot(),rigEvaluations:renderer.characterBinding?.evaluations},geometry:{vertices:renderer.vertexCount,triangles:renderer.triangleCount}}),
   setPose:(pose)=>{const crouched=pose.crouched??s.crouched,bodyHeight=crouched?1.1:1.7;if(blocked(world.boxes,pose.x,pose.y,pose.z,.2,bodyHeight))throw Error('Blocked test pose');Object.assign(s,pose);s.cameraGround=s.y;
    // QA-only teleports must move the interpolation target too, otherwise
    // the camera drifts away from the intended puzzle while tests interact.
    if(Number.isFinite(pose.yaw))lookTarget.yaw=pose.yaw;
    if(Number.isFinite(pose.pitch))lookTarget.pitch=pose.pitch;
    resetInput();focus=null;},
   interactWith:async(id,activate=true)=>{
    const o=world.objects.find(o=>o.id===id&&!o.taken);if(!o)throw Error('Not available: '+id);
    const crouched=activate?!!o.requiresCrouch:s.crouched;
    modalClose();paused=false;ready=true;focus=null;s.hidden=null;s.lying=false;s.crouched=crouched;s.eye=crouched?1.03:1.63;s.pitch=0;
    const y=o.floor??(o.y>HEIGHT?HEIGHT:0);
    let found=false;
    for(const crouch of (o.fridgeSlot?[true,false]:[crouched]))for(const radius of [.65,.8,1.0,1.25,1.5,1.85,2.15]){
     if(found)break;
     s.crouched=crouch;s.eye=crouch?1.03:1.63;
     for(let i=0;i<32;i++){
      const a=i*Math.PI*2/32,x=o.x+Math.cos(a)*radius,z=o.z+Math.sin(a)*radius;
      if(o.kind==='hatch'&&inHatch(x,z,.14))continue;
     if(blocked(world.boxes,x,y,z,.2,s.crouched?1.05:1.7))continue;
      // Use the candidate floor for the QA raycast, even after a basement teleport.
      // A stale cameraGround made obtainable items look blocked by invisible walls.
      s.x=x;s.y=y;s.z=z;s.cameraGround=y;s.yaw=Math.atan2(o.x-x,o.z-z);
      s.pitch=Math.max(-1.10,Math.min(1.10,Math.atan2(o.y-(y+s.eye),Math.hypot(o.x-x,o.z-z))));
      if(closestObject(world,s,null)?.id===o.id){
       if(['door','drawer','safe','cupboard'].includes(o.kind)&&!sweepClear(o,o.amount||0,o.open?0:1,s))continue;
       found=true;break;
      }
     }
    }
    if(!found)throw Error('No line-of-sight reachable pose for '+id);
    lookTarget.yaw=s.yaw;lookTarget.pitch=s.pitch;
    if(!activate){resetInput();return {position:{x:s.x,y:s.y,z:s.z}};}
    lastInteraction=-Infinity;resetInput();interact();if(o.motion)await new Promise(resolve=>{const check=()=>{if(!active||!o.motion)resolve();else requestAnimationFrame(check);};check();});return {puzzle:{...puzzle},position:{x:s.x,y:s.y,z:s.z}};
   }
  };
 }
 function stop(){
  if(!active)return;active=false;window.clearTimeout(handoffTimer);
  if(idleWarm!==null&&typeof window.cancelIdleCallback==='function')window.cancelIdleCallback(idleWarm);
  // A GPU/audio teardown must never strand the LP React route. Each resource
  // is independent; detach the root even if a browser rejects one disposal.
  for(const dispose of [()=>haptics.stop(),disposePortrait,closeInspection,clearMiniatureInput,releaseMouse,()=>cancelAnimationFrame(raf),()=>padSession.destroy(),()=>controller.abort(),()=>television.destroy(),()=>phone.destroy(),()=>sound.destroy(),()=>renderer?.destroy()]){
   try{dispose();}catch(error){console.warn('House cleanup:',error);}
  }
  if(window.__rescueHouse)delete window.__rescueHouse;root.remove();
 }
 return stop;
}
