import {defaults,validateSettings} from './schema.js';
export const STORAGE_KEY='valeteamo-house-postprocessing-v1';
export function readSettings(){try{const text=window.localStorage.getItem(STORAGE_KEY);if(!text)return {settings:defaults(),notice:null};if(new TextEncoder().encode(text).length>2097152)throw Error('Archivo gráfico demasiado grande');return {settings:validateSettings(JSON.parse(text)),notice:null};}catch(error){return {settings:defaults(),notice:'Se ha recuperado Original: '+error.message};}}
export function writeSettings(settings){try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(settings));return null;}catch(error){return 'No se pudo guardar la configuración gráfica: '+error.message;}}
