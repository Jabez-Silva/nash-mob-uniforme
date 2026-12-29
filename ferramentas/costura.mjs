// Costura virtual: os moldes planos (os mesmos das estampas) são unidos e vestidos num manequim
// invisível. A simulação do tecido produz o caimento e as dobras. Saída: ../modelos/*.js
import Delaunator from 'delaunator';import {writeFileSync} from 'node:fs';
const S=1.09,PX=600;const m=([x,y])=>[(x/PX-.5)*S,(.5-y/PX)*S];
const MOLDES={
 camisa:{h:.0092,ombro:[[349,66],[375,73],[420,88],[450,108],[471,133],[503,177],[535,222]],punho:[[535,222],[454,274]],baixo:[[454,274],[435,217],[437,300],[440,400],[446,476]],barra:[[446,476],[380,476],[300,473]],
  golaF:[[349,66],[345,92],[331,117],[314,128],[300,130]],golaC:[[349,66],[336,76],[318,80.5],[300,81]]},
 casaco:{h:.0094,ombro:[[345,37],[347,50],[358,66],[400,80],[435,96],[460,121],[478,157],[520,272],[560,383]],punho:[[560,383],[494,415]],baixo:[[494,415],[438,238],[448,330],[453,420],[444,467]],barra:[[444,467],[370,463],[300,460]],
  golaF:[[345,37],[322,40],[300,43]],golaC:[[345,37],[322,40],[300,43]]},
 calca:{h:.0092,ombro:[[396,66],[410,95],[421,150],[428,230],[430,400],[428,500],[427,578]],punho:[[427,578],[369,580]],baixo:[[369,580],[364,553],[340,400],[318,290],[308,243],[300,236]],barra:null,
  golaF:[[396,66],[350,66],[300,66]],golaC:[[396,66],[350,66],[300,66]]},
};
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/2**32)(7);
// curva suave (Catmull-Rom centrípeta simplificada), amostrada a cada h
function curva(P,h,suave=true){P=P.map(m);const D=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];
  const L=Math.hypot(c[0]-b[0],c[1]-b[1]),l0=Math.hypot(b[0]-a[0],b[1]-a[1])||L,l2=Math.hypot(d[0]-c[0],d[1]-c[1])||L;
  for(let k=0;k<40;k++){const t=k/40;if(!suave){D.push([b[0]+(c[0]-b[0])*t,b[1]+(c[1]-b[1])*t]);continue}
   const q=[0,1].map(j=>{const m1=((c[j]-b[j])/L*l0+(b[j]-a[j])/l0*L)/(l0+L)*L,m2=((d[j]-c[j])/l2*L+(c[j]-b[j])/L*l2)/(L+l2)*L;return(2*t**3-3*t*t+1)*b[j]+(t**3-2*t*t+t)*m1+(3*t*t-2*t**3)*c[j]+(t**3-t*t)*m2});D.push(q)}}
  D.push(P.at(-1));let T=0;const s=[0];for(let i=1;i<D.length;i++)s.push(T+=Math.hypot(D[i][0]-D[i-1][0],D[i][1]-D[i-1][1]));
  const n=Math.max(2,Math.round(T/h)),R=[];let j=0;for(let k=0;k<=n;k++){const t=T*k/n;while(j<s.length-2&&s[j+1]<t)j++;const f=(t-s[j])/(s[j+1]-s[j]||1);R.push([D[j][0]+(D[j+1][0]-D[j][0])*f,D[j][1]+(D[j+1][1]-D[j][1])*f])}return R}
const esp=P=>P.map(([x,y])=>[-x,y]);
const dentro=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!==(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const distSeg=(P,x,y)=>{let d=9;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0],ay=P[j][1],bx=P[i][0]-ax,by=P[i][1]-ay,t=Math.max(0,Math.min(1,((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by||1)));d=Math.min(d,Math.hypot(ax+bx*t-x,ay+by*t-y))}return d};
function moldar(nome){const M=MOLDES[nome],h=M.h;const pega=(k)=>M[k]&&curva(M[k],h,k!=='punho');
  const lado=nome==='camisa'||nome==='casaco';let baixo;
  if(lado){const i=1;baixo=[...curva(M.baixo.slice(0,2),h,false),...curva(M.baixo.slice(1),h).slice(1)]}else baixo=pega('baixo');
  const o=pega('ombro'),pu=pega('punho'),ba=pega('barra'),pontos=[],tag=[];
  const paineis=['golaF','golaC'].map((g,l)=>{const go=pega(g);const L=[];const add=(A,t)=>A.forEach((p,i)=>i<A.length-1&&L.push({p,t:i===0&&L.length&&t==='c'?'c':t}));
    // meio da gola -> ombro direito -> punho -> lateral -> barra -> espelho
    const meia=[[[...go].reverse(),'b'],[o,'c'],[pu,'b'],[baixo,'c']];if(ba)meia.push([ba,'b']);
    for(const[A,t]of meia)add(A,t);
    const fimMeia=ba?ba.at(-1):baixo.at(-1);const dir=L.slice();const esq=dir.slice(1).reverse().map(q=>({p:[-q.p[0],q.p[1]],t:q.t}));L.push({p:fimMeia,t:ba?'b':'c'});L.push(...esq);
    const pol=L.map(q=>q.p);const G=[];const dy=h*.866;let r=0;for(let y=-.6;y<.6;y+=dy,r++)for(let x=-.6+(r%2)*h/2;x<.6;x+=h)if(dentro(pol,x,y)&&distSeg(pol,x,y)>h*.62)G.push([x+(rnd()-.5)*h*.12,y+(rnd()-.5)*h*.12]);
    const P=[...pol,...G],D=Delaunator.from(P).triangles,T=[];for(let t=0;t<D.length;t+=3){const[a,b,c]=[D[t],D[t+1],D[t+2]];const x=(P[a][0]+P[b][0]+P[c][0])/3,y=(P[a][1]+P[b][1]+P[c][1])/3;const ar=Math.abs((P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1]))/2;if(ar>h*h*.02&&dentro(pol,x,y)){const s=(P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1]);T.push(...(s>0?[a,b,c]:[a,c,b]))}}
    return{P,T,L}});
  return paineis}
// regiões com elástico ou reforço: [dirx,diry,fator,rigidez]
function regiao(nome,x,y){const px=(x/S+.5)*PX,py=(.5-y/S)*PX,q=Math.abs(px-300)+300,s=Math.sign(px-300);
  if(nome==='casaco'){if(py<62&&q<360)return[1,0,1,1];if(py>436&&q<470)return[1,0,.8,.5];const d=((q-494)*.436+(py-415)*.9);if(q>470&&py>330){const t=((560-494)*-(py-415)-(383-415)*-(q-494));const n=[-(383-415),(560-494)];const L=Math.hypot(...n),k=((q-494)*n[0]+(py-415)*n[1])/L;if(k>-22)return[s*.9,.436,.66,.5]}if(Math.abs(px-300)<8)return[0,1,1,1]}
  if(nome==='calca'){if(py<86)return[1,0,.9,.6];if(py>554)return[1,0,.9,.5]}
  return null}
/* manequim ---------------------------------------------------- */
const mist=(a,b,t)=>a+(b-a)*t;
function corpo(nome,t){// t 0..1 = evolução da pose
  const C={pilha:null,caps:[]},cap=(a,b,r0,r1)=>C.caps.push([...a,...b,r0,r1]);
  if(nome==='calca'){C.pilha=[[.6,.106,.08,0],[.4,.109,.082,0],[.32,.128,.09,-.008],[.26,.138,.088,-.022],[.2,.12,.055,-.02],[.09,.1,.05,-.004]];C.topo=.6;C.fundo=.2;
    for(const s of[-1,1]){const q=s>0?.02*t:0,kx=mist(.153,.122,t),ax=mist(.178,.138,t);cap([s*mist(.1,.086,t),.13,-.004],[s*kx,-.2,.016+q],.056,.04);cap([s*kx,-.2,.016+q],[s*ax,-.56,-.014],.04,.026);cap([s*.075,.24,-.04],[s*.08,.215,-.04],.066,.062);cap([s*.07,.24,0],[s*mist(.1,.086,t),.13,-.004],.07,.064)}
  }else{const L=nome==='casaco'?1.05:1;C.pilha=[[.36,.10*L,.06*L,-.012],[.31,.165*L,.09*L,-.008],[.25,.18*L,.11*L,0],[.15,.178*L,.116*L,.006],[.02,.16*L,.104*L,.004],[-.12,.158*L,.104*L,.002],[-.25,.17*L,.112*L,-.004],[-.6,.172*L,.112*L,-.004]];C.topo=.36;C.fundo=-.6;
    cap([0,.36,-.012],[0,.6,.004],.05,.048);
    for(const s of[-1,1]){const om=[s*.2,.33,-.006];cap([s*.04,.398,-.014],om,.036,.054*L);cap([s*.03,.235,.018],[s*.12,.235,.008],.099,.092);cap([s*.05,.27,-.03],[s*.09,.2,-.03],.074,.07);
      const g0=nome==='casaco'?1.18:1,g1=nome==='casaco'?1.2:1.06,g=t<.5?mist(g0,g0-.62,Math.sin(t*Math.PI)):mist(g1+(s>0?.05:0),g0-.62,Math.sin(t*Math.PI)),f=(s>0?.12:.06)*t;const e=[om[0]+s*Math.cos(g)*.27,om[1]-Math.sin(g)*.27,om[2]+f*.2];cap(om,e,L>1?.046:.052,L>1?.037:.043);const g2=g+.1*t;cap(e,[e[0]+s*Math.cos(g2)*.27,e[1]-Math.sin(g2)*.27,e[2]+f*.9],L>1?.037:.043,.027)}
  }if(!TAB.has(nome)){const P=C.pilha,f=y=>{let k=0;while(k<P.length-2&&y<P[k+1][0])k++;const u=Math.max(0,Math.min(1,(P[k][0]-y)/(P[k][0]-P[k+1][0])));return[1,2,3].map(j=>mist(P[k][j],P[k+1][j],u))};const T=[];for(let i=0;i<=240;i++){const y=.6-i*.005;const a=[0,0,0];let w=0;for(let d=-12;d<=12;d++){const g=Math.exp(-d*d/50);w+=g;f(y+d*.005).forEach((v,j)=>a[j]+=v*g)}T.push(a.map(v=>v/w))}TAB.set(nome,T)}C.tab=TAB.get(nome);return C}
const TAB=new Map();
function simula(nome){const[F,B]=moldar(nome);const nf=F.P.length;
  // partículas: frente inteira + costas sem as costuras
  const X=[],uv0=[];const idF=F.P.map((p,i)=>{X.push(p[0],p[1],0);uv0.push(p);return i});
  const chave=p=>p[0].toFixed(5)+','+p[1].toFixed(5);const cost=new Map();F.L.forEach((q,i)=>{cost.set(chave(q.p),[i,q.t])});
  const seam=new Set();const ehSeam=(q)=>{const v=cost.get(chave(q.p));return v&&(q.t==='c'||extremo(q.p))?v[0]:-1};
  const ext=[MOLDES[nome].ombro[0],MOLDES[nome].ombro.at(-1),MOLDES[nome].punho[1],MOLDES[nome].baixo.at(-1)].map(m);const extremo=p=>ext.some(e=>Math.hypot(Math.abs(p[0])-e[0],p[1]-e[1])<1e-4);
  const idB=B.P.map((p,i)=>{if(i<B.L.length){const k=ehSeam(B.L[i]);if(k>=0){seam.add(k);return k}}X.push(p[0],p[1],0);uv0.push(p);return uv0.length-1});
  const n=uv0.length,x=new Float64Array(X),ladoP=new Int8Array(n).fill(1);idB.forEach(i=>{if(i>=nf)ladoP[i]=-1});seam.forEach(i=>ladoP[i]=0);
  for(let i=0;i<n;i++)x[3*i+2]=ladoP[i]*.012;
  const tri=[];for(const t of F.T)tri.push(idF[t]);const nt0=tri.length;for(let t=0;t<B.T.length;t+=3)tri.push(idB[B.T[t]],idB[B.T[t+2]],idB[B.T[t+1]]);
  // restrições
  const E=new Map();const ad=(a,b,o,P,lp)=>{const k=a<b?a*65536+b:b*65536+a;let e=E.get(k);if(!e)E.set(k,e={a,b,ops:[]});e.ops.push(o);};
  for(let t=0;t<tri.length;t+=3)for(let e=0;e<3;e++)ad(tri[t+e],tri[t+(e+1)%3],tri[t+(e+2)%3]);
  const rest=(a,b)=>{let dx=uv0[b][0]-uv0[a][0],dy=uv0[b][1]-uv0[a][1];const r=regiao(nome,(uv0[a][0]+uv0[b][0])/2,(uv0[a][1]+uv0[b][1])/2);if(r){const k=dx*r[0]+dy*r[1];dx+=r[0]*k*(r[2]-1);dy+=r[1]*k*(r[2]-1)}return[Math.hypot(dx,dy),r?r[3]:0]};
  const c=[];const flex=nome==='camisa'?1.6e-2:nome==='casaco'?2.4e-3:5e-3;
  for(const e of E.values()){const[l]=rest(e.a,e.b);c.push([e.a,e.b,l,0]);if(e.ops.length===2){const[p,q]=e.ops;let[l2,r]=rest(p,q);
      if(ladoP[e.a]===0&&ladoP[e.b]===0&&ladoP[p]!==ladoP[q]){const A=uv0[e.a],B=uv0[e.b],R=uv0[q],ux=B[0]-A[0],uy=B[1]-A[1],k=((R[0]-A[0])*ux+(R[1]-A[1])*uy)/(ux*ux+uy*uy);const rx=2*(A[0]+ux*k)-R[0],ry=2*(A[1]+uy*k)-R[1];l2=Math.hypot(uv0[p][0]-rx,uv0[p][1]-ry);c.push([p,q,l2*(r?.9:1),flex*.5]);continue}c.push([p,q,l2,r?flex*(1-r)*.12+2e-5:flex])}}
  for(let i=c.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[c[i],c[j]]=[c[j],c[i]]}
  const nc=c.length,ca=new Uint16Array(nc),cb=new Uint16Array(nc),cl=new Float64Array(nc),ck=new Float64Array(nc);c.forEach((q,i)=>{ca[i]=q[0];cb[i]=q[1];cl[i]=q[2];ck[i]=q[3]});
  const v=new Float64Array(3*n),o=new Float64Array(3*n);const sub=14,dt=1/60/sub,Q=nome==='calca'?300:360;
  const topoFixo=nome==='camisa'?[]:uv0.map((p,i)=>p[1]>m([0,nome==='calca'?70:52])[1]?i:-1).filter(i=>i>=0);
  const t0=Date.now();
  for(let q=0;q<Q;q++){const infla=Math.min(1,.08+q/70),pose=Math.min(1,Math.max(0,(q-60)/130));const C=corpo(nome,pose*pose*(3-2*pose));for(const c of C.caps){c[2]*=infla;c[5]*=infla}const g=q<60?-3:-9.8;const am=q<60?.97:q>Q-60?.985:.9975;
    for(let s=0;s<sub;s++){for(let i=0;i<3*n;i++){o[i]=x[i];v[i]*=am}for(let i=0;i<n;i++)v[3*i+1]+=g*dt;for(let i=0;i<3*n;i++)x[i]+=v[i]*dt;
      const id2=1/(dt*dt);
      for(let k=0;k<nc;k++){const a=3*ca[k],b=3*cb[k];const dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9;const w=(l-cl[k])/l/(2+ck[k]*id2*.002);x[a]+=dx*w;x[a+1]+=dy*w;x[a+2]+=dz*w;x[b]-=dx*w;x[b+1]-=dy*w;x[b+2]-=dz*w}
      const esq=.004,mu=nome==='casaco'?.35:.28;
      for(let i=0;i<n;i++){const j=3*i;let X=x[j],Y=x[j+1],Z=x[j+2],hit=false;
        if(Y<C.topo&&Y>C.fundo){const q=(.6-Y)/.005,k=Math.max(0,Math.min(239,q|0)),f=q-k,A=C.tab[k],D=C.tab[k+1];const a=mist(A[0],D[0],f)+esq,b=(mist(A[1],D[1],f)+esq)*infla,z0=mist(A[2],D[2],f)*infla;const ex=X/a,ez=(Z-z0)/b,r=Math.sqrt(ex*ex+ez*ez);if(r<1){let gx=ex/a,gz=ez/b;const gl=Math.hypot(gx,gz);if(gl>1e-6){const p=(1-r)*r/gl/Math.max(r,.05);const w=Math.min(p,.02);X+=gx/gl*w;Z+=gz/gl*w}else Z+=.002*(ladoP[i]||1);hit=true}}
        for(const c of C.caps){const bx=c[3]-c[0],by=c[4]-c[1],bz=c[5]-c[2];const t=Math.max(0,Math.min(1,((X-c[0])*bx+(Y-c[1])*by+(Z-c[2])*bz)/(bx*bx+by*by+bz*bz||1)));const R=mist(c[6],c[7],t)+esq;let dx=X-c[0]-bx*t,dy=Y-c[1]-by*t,dz=(Z-c[2]-bz*t)/infla;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<R&&d>1e-6){const w=Math.min(R-d,.02)/d;X+=dx*w;Y+=dy*w;Z+=dz*w*infla;hit=true}}
        if(hit){// atrito
          const f=mu;X-=(X-o[j])*f;Y-=(Y-o[j+1])*f;Z-=(Z-o[j+2])*f*.2}
        x[j]=X;x[j+1]=Y;x[j+2]=Z}
      for(const i of topoFixo){x[3*i+1]=mist(x[3*i+1],uv0[i][1],.2)}
      for(let i=0;i<3*n;i++){v[i]=(x[i]-o[i])/dt;const L=4;if(v[i]>L)v[i]=L;else if(v[i]<-L)v[i]=-L}
    }}
  let est=0,ne=0;for(let k=0;k<nc;k++)if(ck[k]===0){const a=3*ca[k],b=3*cb[k];est+=Math.abs(Math.hypot(x[a]-x[b],x[a+1]-x[b+1],x[a+2]-x[b+2])/cl[k]-1);ne++}
  const vm=Math.sqrt(v.reduce((s,a)=>s+a*a,0)/n);console.log(nome,'part',n,'tri',tri.length/3,'costura',seam.size,'esticamento',(100*est/ne).toFixed(2)+'%','vel',vm.toFixed(3),((Date.now()-t0)/1000).toFixed(1)+'s');
  return{n,x,uv0,tri,nt0,nf,ladoP,F,B,idF,idB,seam}}
const {monta}=await import('./monta.mjs');
for(const nome of process.argv.slice(2))monta(nome,simula(nome),S,MOLDES[nome],curva);
