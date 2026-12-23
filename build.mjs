import {build} from 'esbuild';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
const result=await build({entryPoints:['src/main.tsx'],bundle:true,minify:true,outdir:'dist',write:false,define:{'process.env.NODE_ENV':'"production"'}});
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text;
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text;
await mkdir('dist',{recursive:true});
await writeFile('dist/ime-command-guard.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>IME Command Guard</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>');
