// Optional discovery, independent of the rescue puzzle and Emy.
const CLUES=['altar-ticket','altar-house-sketch'];
export const ALTAR_REWARD=Object.freeze({id:'altar-vip',label:'Carné VIP del Club de Louis',text:'CERTIFICADO OFICIAL (muy poco oficial). Kitty queda autorizada a bailar una canción sin saber la letra. Sello: la pata de Emy. En letra pequeña: este recuerdo desbloquea una sorpresa al final de la aventura.'});
export function altarSecret(saved){const clues=Array.isArray(saved?.clues)?CLUES.filter(id=>saved.clues.includes(id)):[];return {clues,unlocked:clues.length===CLUES.length&&saved?.unlocked===true};}
export function inspectAltarSecret(state,id){if(!CLUES.includes(id)||state.clues.includes(id))return false;state.clues.push(id);return true;}
export function playAltarSecret(state){if(state.unlocked||!CLUES.every(id=>state.clues.includes(id)))return false;state.unlocked=true;return true;}
