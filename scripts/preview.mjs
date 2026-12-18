import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
const root=resolve('public');
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff':'font/woff','.svg':'image/svg+xml','.png':'image/png'};
createServer(async(req,res)=>{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!path.startsWith(root+sep)||!mime[extname(path)])return res.writeHead(404).end();
 try{const file=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]});res.end(file)}
 catch{res.writeHead(404).end()}
}).listen(8080,'127.0.0.1',()=>console.log('http://127.0.0.1:8080/demo.html'));
