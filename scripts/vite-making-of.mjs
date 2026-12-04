import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
// No network, Git history dependency or source contents in the public asset.
export function collectMakingOfStats(root=join(process.cwd(),'src')){
 let files=0,lines=0;
 function walk(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,entry.name);if(entry.isDirectory()){walk(path);continue;}
  if(!entry.isFile()||! /\.(js|jsx|ts|tsx|css|mjs)$/.test(entry.name)||entry.name.endsWith('.d.ts'))continue;
  files++;lines+=readFileSync(path,'utf8').split(/\r?\n/).filter(line=>line.trim()).length;
 }}
 walk(root);return {files,lines,mergedPullRequests:67,asOf:'2026-12-04'};
}
export function makingOfStats(){return {name:'valeteamo-making-of-stats',
 configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url?.split('?')[0]!=='/making-of-stats.json')return next();try{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(collectMakingOfStats()));}catch{res.statusCode=503;res.end('{}');}});},
 generateBundle(){try{this.emitFile({type:'asset',fileName:'making-of-stats.json',source:JSON.stringify(collectMakingOfStats())});}catch(error){this.warn('Optional making-of stats unavailable: '+String(error));}}
};}
