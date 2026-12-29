// uso: node foto.mjs url saida.png larg alt "js async" [url...]; abre um Edge separado, só deste teste
import {spawn} from 'node:child_process';import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const [,,url,saida,L=1366,A=768,...js]=process.argv;const porta=9400+Math.floor(Math.random()*400);const dir=mkdtempSync(path.join(tmpdir(),'edge-'));
const p=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new',`--remote-debugging-port=${porta}`,`--user-data-dir=${dir}`,'--no-first-run','--hide-scrollbars',`--window-size=${L},${A}`,'about:blank'],{stdio:'ignore'});
const dorme=ms=>new Promise(r=>setTimeout(r,ms));let fim=setTimeout(()=>{console.log('tempo esgotado');p.kill();process.exit(1)},75000);
let alvo;for(let i=0;i<60&&!alvo;i++){await dorme(150);try{alvo=(await(await fetch(`http://127.0.0.1:${porta}/json`)).json()).find(t=>t.type==='page')}catch{}}
const ws=new WebSocket(alvo.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const esp=new Map();
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){esp.get(d.id)?.(d.result??d.error);esp.delete(d.id)}else if(d.method==='Runtime.exceptionThrown')console.log('ERRO',d.params.exceptionDetails.exception?.description??d.params.exceptionDetails.text);else if(d.method==='Runtime.consoleAPICalled')console.log('console',d.params.type,d.params.args.map(a=>a.value??a.description).join(' ').slice(0,1500))};
const cmd=(method,params={})=>new Promise(r=>{const id=++n;esp.set(id,r);ws.send(JSON.stringify({id,method,params}))});
await cmd('Runtime.enable');await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride',{width:+L,height:+A,deviceScaleFactor:+(process.env.DPR??(+L<600?2:1)),mobile:+L<600});if(+L<600)await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
if(process.env.CPU)await cmd('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU});if(process.env.CALMO)await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await cmd('Page.navigate',{url});await dorme(3500);
if(process.env.TRANSP)await cmd('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});globalThis.cmd=cmd;let k=0;
for(const j of js.length?js:['1']){
  if(j.startsWith('mouse:')){const[a,b,c,d,t=500]=j.slice(6).split(',').map(Number);const N=Math.max(2,Math.round(t/16));for(let i=0;i<=N;i++){await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:a+(c-a)*i/N,y:b+(d-b)*i/N});await dorme(12)}}
  else{const r=await cmd('Runtime.evaluate',{expression:`(async()=>{${j}})()`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)console.log('ERRO',r.exceptionDetails.exception?.description);else if(r.result?.value!==undefined)console.log(JSON.stringify(r.result.value))}
  if(!j.includes('/*sem*/')){const s=await cmd('Page.captureScreenshot',{format:'png'});writeFileSync(saida.replace('.png',js.length>1?`-${k}.png`:'.png'),Buffer.from(s.data,'base64'))}k++}
clearTimeout(fim);await cmd('Browser.close');await dorme(400);try{rmSync(dir,{recursive:true,force:true})}catch{}process.exit(0);
