import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
const common={bundle:true,minify:true,jsx:'automatic'};
await build({...common,entryPoints:['src/main.tsx'],outfile:'public/app.js'});
await build({...common,entryPoints:['src/demo.tsx'],outfile:'public/demo.js',plugins:[{
 name:'demo',setup(b){b.onResolve({filter:/^\.\/store$/},()=>({path:process.cwd()+'/src/demo-store.tsx'}))}
}]});
const page=readFileSync('public/index.html','utf8').split('<script')[0];
writeFileSync('public/demo.html',page+'<script src="/demo.js"></script></html>');
