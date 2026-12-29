// Transforma o tecido simulado no arquivo que o site lê: malha, acabamento das barras, sombra de contato
// e os "ossos" de tecido que o navegador move em tempo real.
import {writeFileSync} from 'node:fs';
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],un=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
export function monta(nome,s,S,M,curva){const{n,x,uv0,tri,nt0,ladoP}=s;
  // vizinhança e bordas
  const viz=Array.from({length:n},()=>new Set()),E=new Map();for(let t=0;t<tri.length;t+=3)for(let e=0;e<3;e++){const a=tri[t+e],b=tri[t+(e+1)%3];viz[a].add(b);viz[b].add(a);const k=Math.min(a,b)*65536+Math.max(a,b);const v=E.get(k);if(v)v.n++;else E.set(k,{n:1,a,b,l:t<nt0?0:1})}
  const borda=new Set();for(const e of E.values())if(e.n===1){borda.add(e.a);borda.add(e.b)}
  for(let it=0;it<4;it++){const f=it%2?-.34:.32,y=x.slice();for(let i=0;i<n;i++){if(borda.has(i))continue;for(let c=0;c<3;c++){let m=0;for(const j of viz[i])m+=x[3*j+c];y[3*i+c]=x[3*i+c]+f*(m/viz[i].size-x[3*i+c])}}x.set(y)}
  let mn=[9,9,9],mx=[-9,-9,-9];for(let i=0;i<3*n;i++){mn[i%3]=Math.min(mn[i%3],x[i]);mx[i%3]=Math.max(mx[i%3],x[i])}const ce=mn.map((v,i)=>(v+mx[i])/2);for(let i=0;i<3*n;i++)x[i]-=ce[i%3];
  const P=i=>[x[3*i],x[3*i+1],x[3*i+2]];
  const N=Array.from({length:n},()=>[0,0,0]);for(let t=0;t<tri.length;t+=3){const[a,b,c]=[tri[t],tri[t+1],tri[t+2]];const k=cr(sub(P(b),P(a)),sub(P(c),P(a)));for(const i of[a,b,c])for(let j=0;j<3;j++)N[i][j]+=k[j]}for(let i=0;i<n;i++)N[i]=un(N[i]);
  // sombra de contato: quanto de céu cada ponto enxerga, por mapas de profundidade em várias direções
  const ao=new Float64Array(n),aw=new Float64Array(n),R=200,ND=140;for(let d=0;d<ND;d++){const y=1-2*(d+.5)/ND,r=Math.sqrt(1-y*y),a=d*2.399963;const D=[r*Math.cos(a),y,r*Math.sin(a)];const U=un(cr(D,Math.abs(D[1])>.9?[1,0,0]:[0,1,0])),V=cr(D,U);const Z=new Float32Array(R*R).fill(-9);
    const px=new Float64Array(3*n);for(let i=0;i<n;i++){const p=P(i);px[3*i]=(dot(p,U)/1.3+.5)*R;px[3*i+1]=(dot(p,V)/1.3+.5)*R;px[3*i+2]=dot(p,D)}
    for(let t=0;t<tri.length;t+=3){const a=3*tri[t],b=3*tri[t+1],c=3*tri[t+2];const x0=Math.max(0,Math.floor(Math.min(px[a],px[b],px[c]))),x1=Math.min(R-1,Math.ceil(Math.max(px[a],px[b],px[c]))),y0=Math.max(0,Math.floor(Math.min(px[a+1],px[b+1],px[c+1]))),y1=Math.min(R-1,Math.ceil(Math.max(px[a+1],px[b+1],px[c+1])));const z=(px[a+2]+px[b+2]+px[c+2])/3;for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++)if(z>Z[v*R+u])Z[v*R+u]=z}
    for(let i=0;i<n;i++){const w=dot(N[i],D);if(w<=.05)continue;aw[i]+=w;const u=Math.max(0,Math.min(R-1,Math.round(px[3*i]))),v=Math.max(0,Math.min(R-1,Math.round(px[3*i+1])));if(px[3*i+2]>Z[v*R+u]-.022)ao[i]+=w}}
  for(let i=0;i<n;i++)ao[i]/=aw[i]||1;for(let it=0;it<3;it++){const y=ao.slice();for(let i=0;i<n;i++){let m=ao[i];for(const j of viz[i])m+=ao[j];y[i]=m/(viz[i].size+1)}ao.set(y)}
  // vértices de desenho
  const V={p:[],n:[],uv:[],ao:[],o:[]},idx=[[],[]];const poe=(p,nn,u,a,o)=>{V.p.push(...p);V.n.push(...nn);V.uv.push(...u);V.ao.push(a);V.o.push(o);return V.o.length-1};
  const mapa=[new Map(),new Map()];const uv=(i,l)=>[(l?-1:1)*uv0[i][0]/S+.5,uv0[i][1]/S+.5];
  const vert=(i,l)=>{if(!mapa[l].has(i))mapa[l].set(i,poe(P(i),N[i],uv(i,l),ao[i],i));return mapa[l].get(i)};
  for(let t=0;t<tri.length;t+=3){const l=t<nt0?0:1;for(let e=0;e<3;e++)idx[l].push(vert(tri[t+e],l))}
  // barra virada para dentro: dá espessura ao tecido
  const esp=nome==='camisa'?.0032:.0055;const anel=[new Map(),new Map()];const an=(i,l)=>{if(anel[l].has(i))return anel[l].get(i);let g=[0,0,0];for(const j of viz[i])if(!borda.has(j)){const d=sub(P(j),P(i));g=g.map((v,k)=>v+d[k])}g=un(g);const p=P(i),m=N[i],u=uv(i,l),A=ao[i];const a=(e,h)=>p.map((v,k)=>v-m[k]*e+g[k]*h),mis=(f)=>un(g.map((v,k)=>-v*(1-Math.abs(f))+m[k]*f));
    const r=[poe(a(0,0),mis(.6),u,A,i),poe(a(esp*.5,-esp*.45),mis(0),u,A*.95,i),poe(a(esp,0),mis(-.6),u,A*.8,i),poe(a(esp*1.7,.013),m.map(v=>-v),u,A*.5,i)];anel[l].set(i,r);return r};
  for(const e of E.values())if(e.n===1){const a=an(e.a,e.l),b=an(e.b,e.l);for(let k=0;k<3;k++)idx[e.l].push(b[k],a[k],a[k+1],b[k],a[k+1],b[k+1])}
  // ossos de tecido: amostras espalhadas pela superfície
  const dist=(fontes,max)=>{const d=new Map(),h=[];const push=(v,i)=>{h.push([v,i]);let c=h.length-1;while(c){const p=(c-1)>>1;if(h[p][0]<=h[c][0])break;[h[p],h[c]]=[h[c],h[p]];c=p}},pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let c=0;for(;;){let a=2*c+1;if(a>=h.length)break;if(a+1<h.length&&h[a+1][0]<h[a][0])a++;if(h[a][0]>=h[c][0])break;[h[a],h[c]]=[h[c],h[a]];c=a}}return r};
    for(const f of fontes){d.set(f,0);push(0,f)}while(h.length){const[v,i]=pop();if(v>(d.get(i)??9))continue;for(const j of viz[i]){const w=v+Math.hypot(...sub(P(i),P(j)));if(w<max&&w<(d.get(j)??9)){d.set(j,w);push(w,j)}}}return d};
  const NO=nome==='calca'?300:nome==='casaco'?430:400;const ossos=[],perto=new Float64Array(n).fill(9),lst=Array.from({length:n},()=>[]);let prox=0;while(ossos.length<NO){const k=ossos.length;ossos.push(prox);const D=dist([prox],k<20?9:.2);for(const[i,d]of D){if(d<perto[i])perto[i]=d;if(d<.2)lst[i].push([d,k])}prox=0;for(let i=1;i<n;i++)if(perto[i]>perto[prox])prox=i}
  const oi=new Uint16Array(4*n),op=new Uint8Array(4*n),ar=new Set();for(let i=0;i<n;i++){const L=lst[i].sort((a,b)=>a[0]-b[0]);const d5=(L[4]??[.2])[0]+1e-6;let w=[0,1,2,3].map(k=>L[k]?Math.max(0,1-L[k][0]/d5)**2:0);const t=w.reduce((a,b)=>a+b);w=w.map(v=>Math.round(v/t*255));w[0]+=255-w.reduce((a,b)=>a+b);for(let k=0;k<4;k++){oi[4*i+k]=L[k]?L[k][1]:L[0][1];op[4*i+k]=w[k]}
    for(const[a,b]of[[0,1],[0,2],[1,2]])if(L[b])ar.add(Math.min(L[a][1],L[b][1])*1000+Math.max(L[a][1],L[b][1]))}
  const semente=[];for(let i=0;i<n;i++){const[a,b]=uv0[i];if(nome==='calca'?b>.4:(b>.31&&Math.abs(a)<.25&&P(i)[1]>.27-ce[1]))semente.push(i)}
  const Ds=dist(semente,9);const solto=Uint8Array.from(ossos,i=>{const d=Ds.get(i)??0;const t=Math.min(1,d/(nome==='calca'?.8:.62));return Math.round(255*t**.85)});
  const nv=V.o.length,q=(a,k,C)=>C.from(a,v=>Math.round(Math.max(-1,Math.min(1,v))*k));const OI=new Uint16Array(4*nv),OP=new Uint8Array(4*nv);V.o.forEach((o,i)=>{for(let k=0;k<4;k++){OI[4*i+k]=oi[4*o+k];OP[4*i+k]=op[4*o+k]}});
  const d={verts:nv,corte:idx[0].length,tam:mx.map((v,i)=>+(v-mn[i]).toFixed(3)),pos:b64(q(V.p,32767,Int16Array)),nor:b64(q(V.n,32767,Int16Array)),uv:b64(q(V.uv,65535,Uint16Array)),ao:b64(q(V.ao,255,Uint8Array)),idx:b64(Uint16Array.from([...idx[0],...idx[1]])),
    osso:b64(OI),peso:b64(OP),ossos:b64(q(ossos.flatMap(P),32767,Int16Array)),ossosN:b64(q(ossos.flatMap(i=>N[i]),32767,Int16Array)),solto:b64(solto),liga:b64(Uint16Array.from([...ar].flatMap(k=>[Math.floor(k/1000),k%1000])))};
  const js='export default '+JSON.stringify(d);writeFileSync(`../modelos/${nome}.js`,js);
  relevo(nome,S,M,curva);
  console.log(nome,'vértices',nv,'triângulos',(idx[0].length+idx[1].length)/3,'ossos',NO,'ligas',ar.size,'tam',d.tam,'KB',(js.length/1024).toFixed(0))}
// mapa de relevo: costuras, punhos canelados, zíper, cordão. 1 px = 1 mm
function relevo(nome,S,M,curva){const R=1024,mm=q=>[(q[0]/600-.5)*S,(.5-q[1]/600)*S];
  const linha=(P,suave=true)=>curva(P,.012,suave);const d=(L,x,y)=>{let r=9,t=0,T=0;for(let i=1;i<L.length;i++){const ax=L[i-1][0],ay=L[i-1][1],bx=L[i][0]-ax,by=L[i][1]-ay,l=Math.hypot(bx,by);const u=Math.max(0,Math.min(1,((x-ax)*bx+(y-ay)*by)/(l*l||1)));const e=Math.hypot(ax+bx*u-x,ay+by*u-y);if(e<r){r=e;t=T+u*l}T+=l}return[r,t]};
  const g=(v,w)=>Math.exp(-v*v/(w*w));
  for(const l of[0,1]){const gola=linha(l?M.golaC:M.golaF),om=linha(M.ombro),pu=linha(M.punho,false),bx=linha(M.baixo),ba=M.barra&&linha(M.barra);
    const cava=nome==='calca'?null:linha(nome==='camisa'?[[452,97],[439,140],[441,185],[453,224]]:[[448,94],[438,145],[442,200],[457,242]]);const bolso=l?null:nome==='casaco'?linha([[398,345],[413,405]],false):nome==='calca'?linha([[397,92],[409,130],[424,172]]):null;
    const buf=Buffer.alloc(R*R);for(let j=0;j<R;j++)for(let i=0;i<R;i++){const X=((i+.5)/R-.5)*S,Y=(.5-(j+.5)/R)*S,x=Math.abs(X);let h=0;
      const ponto=(D,off,passo=.0045)=>{const e=D[0]-off;if(Math.abs(e)>.006)return 0;return -.30*g(e,.0013)+.42*g(e,.0011)*(((D[1]/passo)%1)<.62?1:0)};
      const costura=D=>D[0]<.01?-.55*g(D[0],.0016)+.10*g(D[0]-.004,.003):0;
      const cane=(D,lar,p=.0052)=>D[0]<lar?.24*Math.cos(D[1]/p*2*Math.PI):0,deg=(D,lar)=>-.5*g(D[0]-lar,.0016);
      const G=d(gola,x,Y),PU=d(pu,x,Y),BA=ba?d(ba,x,Y):[9,0],O=d(om,x,Y),B=d(bx,x,Y);
      if(nome==='camisa'){if(G[0]<.03){h+=G[0]<.0165?.16+.13*Math.cos(G[1]/.0036*2*Math.PI):0;h+=deg(G,.0168)+ponto(G,.0205)}h+=ponto(PU,.019)+ponto(PU,.0225)+ponto(BA,.021)+ponto(BA,.0245)}
      else if(nome==='casaco'){h+=cane(PU,.036)+deg(PU,.037)+ponto(PU,.041);h+=cane(BA,.044)+deg(BA,.045)+ponto(BA,.049);if(Y>.387&&x<.12){h+=deg([.4-Y+0,0],0)}
        if(!l&&x<.03){h+=x<.0075?.35+.25*Math.sign(Math.sin(Y/.0042*2*Math.PI))*g(x,.005):0;h+=ponto([x,Y+9],.0165)}}
      else{h+=cane(PU,.043)+deg(PU,.044)+ponto(PU,.048);const W=[.4245-Y,x];if(W[0]<.05){h+=W[0]<.036?.22*Math.cos(x/.0085*2*Math.PI):0;h+=deg(W,.0365)+ponto(W,.0405)+ponto(W,.018)}
        if(!l&&x<.022&&Y<.395&&Y>.302)h+=.75*g(x-.0092,.0028)}
      if(cava){const C=d(cava,x,Y);h+=costura(C)+ponto(C,.0055)}h+=costura(O)+costura(B);
      if(bolso){const C=d(bolso,x,Y);h+=C[0]<.01?-.8*g(C[0],.0022)+.3*g(C[0]-.005,.003):0;h+=ponto(C,.0085)}
      buf[j*R+i]=Math.max(0,Math.min(255,Math.round(128+h*110)))}
    writeFileSync(`relevo-${nome}-${l?'b':'f'}.pgm`,Buffer.concat([Buffer.from(`P5\n${R} ${R}\n255\n`),buf]))}}
