import http from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';
const T=html:'text/html;charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',woff2:'font/woff2'};
http.createServer(async(q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';p=path.normalize(p);try{const b=await readFile('..'+p.replaceAll('\\','/'));r.writeHead(200,{'content-type':T[p.split('.').pop()]??'application/octet-stream','cache-control':'no-store'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(8393,'127.0.0.1');
