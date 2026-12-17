import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname} from "node:path";
const root=resolve("public");
const types={".html":"text/html",".css":"text/css",".js":"text/javascript"};
createServer(async(req,res)=>{const p=new URL(req.url,"http://127.0.0.1").pathname;if(p.startsWith("/api/")){res.writeHead(503,{"Content-Type":"application/json"});return res.end(JSON.stringify({error:"Preview mode"}))}const path=resolve(root,"."+ (p==="/"?"/index.html":p));if(!path.startsWith(root+"/")){res.writeHead(404);return res.end()}try{const content=await readFile(path);res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream"});res.end(content)}catch{res.writeHead(404);res.end()}}).listen(4173,"127.0.0.1",()=>console.log("Preview: http://127.0.0.1:4173/?demo=1"));
