// fotos de estúdio a partir da própria cena 3D
import {execFileSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
const P=JSON.parse(process.argv[2]);// nome:[peca,giro,larg,alt,cx,cy,zoom,inclina]
const js=`for(const k of Object.keys(estudio.PECAS))await estudio.peca(k);const{render,cena,camera,luz,PECAS,giraM}=estudio;const S={};render.setPixelRatio(1);
for(const[n,[id,giro,L,A,cx,cy,z,inc=0.04]]of Object.entries(${JSON.stringify(P)})){for(const o of Object.values(PECAS))o.grupo.visible=false;const o=PECAS[id];o.grupo.visible=true;o.grupo.position.set(0,0,0);o.grupo.scale.setScalar(2);luz.target.position.set(0,0,0);luz.position.set(-3.1,2.9,3.1);
o.tecido.novo=true;o.tecido.q.fill(0);for(let i=3;i<o.tecido.q.length;i+=4)o.tecido.q[i]=1;o.tecido.gira(giro);const M=giraM(inc,giro,0),f={vento:0,ax:0,ay:0,rajada:{forca:0}};for(let i=0;i<30;i++)o.tecido.anda(1/60,M,f);
render.setSize(L,A,false);camera.aspect=L/A;camera.position.set(0,0,5);camera.zoom=z;camera.setViewOffset(L,A,cx*L,-cy*A,L,A);camera.updateProjectionMatrix();render.render(cena,camera);S[n]=render.domElement.toDataURL('image/png')}return S`;
const o=execFileSync('node',['foto.mjs','http://127.0.0.1:8393/?estudio','est.png','1366','768','/*sem*/'+js],{maxBuffer:4e8}).toString();const i=o.indexOf('{"');if(i<0||i>0)console.log(o.slice(0,i<0?1500:i));const S=JSON.parse(o.slice(i));for(const[n,d]of Object.entries(S))writeFileSync(`est-${n}.png`,Buffer.from(d.split(',')[1],'base64'));console.log(Object.keys(S).join(' '));
