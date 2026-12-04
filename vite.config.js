import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {approvedLosslessAudio} from './scripts/vite-lossless-audio.mjs';
import {stagedPreloadPlan} from './scripts/vite-preload-plan.mjs';
import {makingOfStats} from './scripts/vite-making-of.mjs';

// The PS2-B model viewer is intentionally a separate HTML entry so it can
// load even if the admin React route crashes or a saved game becomes corrupt.
export default defineConfig({
 plugins:[approvedLosslessAudio(),stagedPreloadPlan(),makingOfStats()],
 assetsInclude:['**/*.flac'],
 build:{
  rollupOptions:{
   output:{manualChunks(id){if(/\/src\/experience\/(galaxy-arrival|tunnel-perspective)\.ts$/.test(id.replaceAll('\\','/')))return 'galaxy-motion';}},
   input:{
    app:resolve(process.cwd(),'index.html'),
    loisPreview:resolve(process.cwd(),'lois-preview.html'),
    emyPreview:resolve(process.cwd(),'emy-preview.html')
   }
  }
 }
});
