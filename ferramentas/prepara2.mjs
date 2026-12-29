import {d,info,P,U,N,I,C,nv,nome,S,E,T,MeshBVH,ALVO} from './prepara.mjs';import {writeFileSync} from 'node:fs';
const camisa=nome==='camisa';
const NOMES=camisa?{3:'frente',2:'costas',1:'mangaD',0:'mangaE',35:'gola'}:{12:'frente',15:'costas',14:'mangaD',16:'mangaE',17:'bolso',11:'ladoE',13:'ladoD',9:'capuzD',7:'capuzE',6:'capuzM',4:'bainhaCapuz',8:'viraE',10:'viraD',5:'viraT',41:'barraF',45:'barraF2',40:'barraC',44:'barraC2',38:'punhoD',42:'punhoD2',39:'punhoE',43:'punhoE2'};
const FOLHA=camisa?n=>/costas/.test(n)?1:0:n=>/costas|mangaE|capuz|Capuz|vira|barraC|lado/.test(n)?1:0;
const fora=s=>!NOMES[s.c]&&(/Material125269/.test(s.mat)||(camisa&&s.c===36));
// aprofunda o V da gola: puxa o centro da frente para baixo, com vinco no meio
if(camisa){const su=(v,a,b)=>{const q=Math.min(1,Math.max(0,(v-a)/(b-a)));return q*q*(3-2*q)};let yf=0;for(let i=0;i<nv;i++)if(C[i]===3&&Math.abs(P[3*i])<.004)yf=Math.max(yf,P[3*i+1]);console.log('decote em',yf.toFixed(3));
 for(let i=0;i<nv;i++){const w=Math.max(0,1-Math.abs(P[3*i])/.082),z=su(P[3*i+2],-.01,.05);if(w&&z)P[3*i+1]-=.036*w*z*su(P[3*i+1],yf-.085,yf-.005)}}
// só a face de fora: a camada interna (molde invertido) vira forro na página
const tri=[];for(let t=0;t<I.length;t+=3){const[i,j,k]=[I[t],I[t+1],I[t+2]],s=info[C[i]];if(fora(s))continue;const A=(U[2*j]-U[2*i])*(U[2*k+1]-U[2*i+1])-(U[2*k]-U[2*i])*(U[2*j+1]-U[2*i+1]);if(NOMES[s.c]){const a=new T.Vector3().fromArray(P,3*i),b=new T.Vector3().fromArray(P,3*j).sub(a),e=new T.Vector3().fromArray(P,3*k).sub(a);if(A<-.03*b.cross(e).length())continue}tri.push(i,j,k)}
console.log(info.filter(s=>NOMES[s.c]).map(s=>NOMES[s.c]+' '+(s.up*57.3).toFixed(0)+(s.esp?' ESP':'')).join(', '));console.log('triângulos de fora',tri.length/3);
// escala real de cada molde
const ar=new Map();for(let t=0;t<tri.length;t+=3){const[i,j,k]=tri.slice(t,t+3),c=C[i],a=new T.Vector3().fromArray(P,3*i),b=new T.Vector3().fromArray(P,3*j).sub(a),e=new T.Vector3().fromArray(P,3*k).sub(a);const A=Math.abs((U[2*j]-U[2*i])*(U[2*k+1]-U[2*i+1])-(U[2*k]-U[2*i])*(U[2*j+1]-U[2*i+1]))/2;const q=ar.get(c)||[0,0];q[0]+=b.cross(e).length()/2;q[1]+=A;ar.set(c,q)}
const pain=info.filter(s=>NOMES[s.c]).map(s=>{const q=ar.get(s.c),m=Math.sqrt(q[0]/q[1]);let a=[9e9,9e9],b=[-9e9,-9e9];const us=new Set();for(const t of s.t)for(let k=0;k<3;k++)us.add(I[t+k]);for(const i of us)for(let e=0;e<2;e++){a[e]=Math.min(a[e],U[2*i+e]*m);b[e]=Math.max(b[e],U[2*i+e]*m)}
 let gira=0;let w=b[0]-a[0],h=b[1]-a[1];return{c:s.c,n:NOMES[s.c],folha:FOLHA(NOMES[s.c]),m,a,w,h}});
// empacota em duas folhas, com folga de 1 cm e um canto livre para as cores lisas
function empacota(L,W){const pos=[],G=.008;for(const p of L){let best=null;for(let y=0;y<=W-p.h-G;y+=.004){for(let x=0;x<=W-p.w-G;x+=.004){if(!pos.some(q=>x<q.x+q.w+G&&x+p.w+G>q.x&&y<q.y+q.h+G&&y+p.h+G>q.y)){best=[x,y];break}}if(best)break}if(!best)return null;pos.push({n:p.n,c:p.c,x:best[0]+G/2,y:best[1]+G/2,w:p.w,h:p.h})}return pos}
let W=.7,R;for(;;W+=.01){R=[0,1].map(f=>empacota([...pain.filter(p=>p.folha===f).sort((a,b)=>b.h-a.h),{n:'cor',w:.03,h:.03}],W));if(R[0]&&R[1])break}
console.log('folha de',W.toFixed(2),'m |',(2048/W/100).toFixed(1),'px/cm');
const onde=new Map(R.flatMap((r,f)=>r.map(p=>[p.c??'cor'+f,{...p,folha:f}])));
const uv=new Float32Array(nv*2),fo=new Uint8Array(nv);
for(let i=0;i<nv;i++){const p=pain.find(q=>q.c===C[i]),o=p?onde.get(p.c):onde.get('cor0');fo[i]=o.folha;if(p){uv[2*i]=(o.x+U[2*i]*p.m-p.a[0])/W;uv[2*i+1]=1-(o.y+p.h-(U[2*i+1]*p.m-p.a[1]))/W}else{uv[2*i]=(o.x+o.w/2)/W;uv[2*i+1]=1-(o.y+o.h/2)/W}}
// bordas de costura (sem área no molde) copiam a cor do ponto mais próximo do painel vizinho
if(camisa){const V=new Map(pain.map(p=>[p.c,[]]));for(let i=0;i<nv;i++)V.get(C[i])?.push(i);const d2=(i,j)=>(P[3*i]-P[3*j])**2+(P[3*i+1]-P[3*j+1])**2+(P[3*i+2]-P[3*j+2])**2;
 const G=new Map(),k=(i,x=0,y=0,z=0)=>[P[3*i],P[3*i+1],P[3*i+2]].map((v,a)=>Math.floor(v/.008)+[x,y,z][a]).join();for(const[c,L]of V)for(const i of L){const q=c+'|'+k(i);G.has(q)?G.get(q).push(i):G.set(q,[i])}
 const perto=(i,c)=>{let m=9,b=-1;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const j of G.get(c+'|'+k(i,x,y,z))||[]){const e=d2(i,j);if(e<m){m=e;b=j}}return[m,b]};
 for(const s of info){if(NOMES[s.c]||fora(s))continue;let mc=null,mm=1e9;for(const c of V.keys()){let t=0;for(let q=0;q<40;q++)t+=Math.min(.0002,perto(s.v[(q*s.v.length/40)|0],c)[0]);if(t<mm){mm=t;mc=c}}for(const i of s.v){const[,j]=perto(i,mc);fo[i]=onde.get(mc).folha;if(j>=0){uv[2*i]=uv[2*j];uv[2*i+1]=uv[2*j+1]}else{uv[2*i]=uv[2*V.get(mc)[0]];uv[2*i+1]=uv[2*V.get(mc)[0]+1]}}}}
// simplifica mantendo bordas de molde
const PF=Float32Array.from(P),NF=Float32Array.from(N);const [id2,erro]=S.simplifyWithAttributes(Uint32Array.from(tri),PF,3,NF,3,[.35,.35,.35],null,ALVO*3,.004,[]);console.log('simplificado',id2.length/3,'erro',erro.toFixed(5));
// reindexa por folha
const mp=new Int32Array(nv).fill(-1),ord=[];const grupos=[[],[]];for(let t=0;t<id2.length;t+=3)grupos[fo[id2[t]]].push(id2[t],id2[t+1],id2[t+2]);
let idx=[];for(const g of grupos)for(const i of g){if(mp[i]<0){mp[i]=ord.length;ord.push(i)}idx.push(mp[i])}const n=ord.length,corte=grupos[0].length;console.log('vértices',n);
// sombra própria: raios contra a malha original
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(PF,3));g.setIndex(new T.BufferAttribute(Uint32Array.from(tri),1));const bvh=new MeshBVH(g);const DR=[];for(let k=0;k<72;k++){const z=Math.sqrt((k+.5)/72),r=Math.sqrt(1-z*z),a=k*2.39996;DR.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),z))}
const ao=new Uint8Array(n),solto=new Uint8Array(n),Q=new T.Quaternion(),Z=new T.Vector3(0,0,1),nn=new T.Vector3(),ray=new T.Ray();let y0=9e9,y1=-9e9;for(const i of ord){y0=Math.min(y0,P[3*i+1]);y1=Math.max(y1,P[3*i+1])}
const lim=(v)=>Math.min(1,Math.max(0,v));for(let v=0;v<n;v++){const i=ord[v];nn.fromArray(N,3*i).normalize();Q.setFromUnitVectors(Z,nn);let s=0;for(const q of DR){ray.direction.copy(q).applyQuaternion(Q);ray.origin.fromArray(P,3*i).addScaledVector(nn,.0025);const h=bvh.raycastFirst(ray,T.DoubleSide);s+=h&&h.distance<.4?Math.pow(h.distance/.4,.6):1}ao[v]=255*s/72;
 const x=Math.abs(P[3*i]),y=P[3*i+1];const corpo=Math.pow(lim((camisa?.13:.02)-y>0?((camisa?.13:.02)-y)/((camisa?.13:.02)-y0):0),1.4),manga=camisa?Math.pow(lim((x-.19)/.1),1.5)*.6:lim((x-.2)/.1)*Math.pow(lim((.2-y)/.65),1.3);solto[v]=255*Math.max(corpo,manga)}
// comprime
const at=(A,by,bits)=>{};const pos=new Int16Array(n*4),nor=new Int8Array(n*4),tex=new Uint16Array(n*2),ex=new Uint8Array(n*4);for(let v=0;v<n;v++){const i=ord[v];for(let a=0;a<3;a++){pos[4*v+a]=Math.round(P[3*i+a]*32767);nor[4*v+a]=Math.round(N[3*i+a]*127)}for(let a=0;a<2;a++)tex[2*v+a]=Math.round(lim(uv[2*i+a])*65535);ex[4*v]=ao[v];ex[4*v+1]=solto[v];ex[4*v+2]=pain.some(p=>p.c===C[i])?/punho|barra|gola/.test(NOMES[C[i]])?128:0:255}
const cod=[E.encodeVertexBuffer(new Uint8Array(pos.buffer),n,8),E.encodeVertexBuffer(new Uint8Array(nor.buffer),n,4),E.encodeVertexBuffer(new Uint8Array(tex.buffer),n,4),E.encodeVertexBuffer(ex,n,4),E.encodeIndexBuffer(new Uint8Array(Uint32Array.from(idx).buffer),idx.length,4)];
const cab=Buffer.alloc(32);[n,idx.length,corte,...cod.map(c=>c.length)].forEach((v,k)=>cab.writeUInt32LE(v,4*k));const saida=Buffer.concat([cab,...cod.map(c=>Buffer.from(c))]);writeFileSync(`../modelos/${nome}.bin`,saida);console.log('arquivo',(saida.length/1024|0)+' KB');
// contornos e réguas para desenhar em cima
const bor=[[],[]];{const H=new Map();for(let t=0;t<tri.length;t+=3)for(let k=0;k<3;k++){const a=tri[t+k],b=tri[t+(k+1)%3];const q=a<b?a+'_'+b:b+'_'+a;H.set(q,(H.get(q)||0)+1)}for(const[q,v]of H)if(v===1){const[a,b]=q.split('_').map(Number);bor[fo[a]].push([uv[2*a],1-uv[2*a+1],uv[2*b],1-uv[2*b+1]].map(v=>+v.toFixed(4)))}}
const niveis=[[],[]];for(let t=0;t<tri.length;t+=3)for(const[ax,passo]of[[1,.05],[0,.05]]){const v=[0,1,2].map(k=>P[3*tri[t+k]+ax]);const a=Math.min(...v),b=Math.max(...v),L=Math.ceil(a/passo)*passo;if(L<b&&b-a<.05){const c=tri[t];niveis[fo[c]].push([+uv[2*c].toFixed(4),+(1-uv[2*c+1]).toFixed(4),ax,Math.round(L*100)])}}
writeFileSync(`molde-${nome}.json`,JSON.stringify({W,paineis:[...onde.values()],bor,niveis}));
