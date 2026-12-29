// Costura virtual: os moldes planos (os mesmos das estampas) são unidos e vestidos num manequim
// invisível. A simulação do tecido produz o caimento e as dobras. Saída: ../modelos/*.js
import Delaunator from 'delaunator';import {writeFileSync} from 'node:fs';
const S=1.09,PX=600;const m=([x,y])=>[(x/PX-.5)*S,(.5-y/PX)*S];
const MOLDES={
 // camisa: 56 cm de peito, 75 cm de comprimento, gola em V, manga de encaixe
 camisa:{h:.0094,ombro:[[348,64],[375,70],[420,82],[454,98],[478,124],[510,172],[545,226]],punho:[[545,226],[466,285]],baixo:[[466,285],[453,224],[455,300],[456,400],[457,480]],barra:[[457,480],[380,480],[300,479]],
  golaF:[[348,64],[340,84],[321,107],[300,125]],golaC:[[348,64],[336,73],[318,78],[300,79]]},
 casaco:{h:.0096,ombro:[[346,36],[348,49],[360,63],[402,76],[442,91],[470,115],[490,150],[532,270],[570,385]],punho:[[570,385],[502,418]],baixo:[[502,418],[457,242],[463,330],[465,420],[458,472]],barra:[[458,472],[370,471],[300,470]],
  golaF:[[346,36],[322,39],[300,42]],golaC:[[346,36],[322,39],[300,42]]},
 calca:{h:.0092,ombro:[[398,66],[411,95],[422,150],[429,230],[432,400],[430,500],[426,578]],punho:[[426,578],[368,580]],baixo:[[368,580],[362,553],[334,400],[316,290],[308,247],[300,240]],barra:null,
  golaF:[[398,66],[350,66],[300,66]],golaC:[[398,66],[350,66],[300,66]]},
};
const RIG={camisa:9e-3,casaco:6e-3,calca:6e-3};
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
  const punho=(lar,f,r)=>{const[[ax,ay],[bx,by]]=MOLDES[nome].punho,L=Math.hypot(bx-ax,by-ay),dx=(bx-ax)/L,dy=(by-ay)/L,k=Math.abs((q-ax)*-dy+(py-ay)*dx);return k<lar&&(q>Math.min(ax,bx)-12)&&py>Math.min(ay,by)-lar?[s*-dx,dy,f,r]:null};
  if(nome==='casaco'){if(py<62&&q<362)return[1,0,1,1];if(py>446&&q<475)return[1,0,.9,.6];const k=punho(20,.68,.6);if(k)return k;if(Math.abs(px-300)<8)return[0,1,1,1]}
  if(nome==='calca'){if(py<86)return[1,0,.9,.6];if(py>554)return[1,0,.88,.5]}
  return null}
/* manequim ---------------------------------------------------- */
const mist=(a,b,t)=>a+(b-a)*t;
function corpo(nome,t){// t 0..1 = evolução da pose
  const C={pilha:null,caps:[]},cap=(a,b,r0,r1)=>C.caps.push([...a,...b,r0,r1]);
  if(nome==='calca'){C.pilha=[[.6,.114,.086,0],[.4,.117,.088,0],[.32,.13,.094,-.006],[.26,.136,.09,-.014],[.2,.12,.056,-.014],[.09,.1,.05,-.004]];C.topo=.6;C.fundo=.2;
    for(const s of[-1,1]){const q=s>0?.012*t:0,kx=mist(.153,.138,t),ax=mist(.178,.156,t);cap([s*mist(.1,.092,t),.13,-.004],[s*kx,-.2,.012+q],.06,.044);cap([s*kx,-.2,.012+q],[s*kx+s*(ax-kx)*.35,-.33,-.008],.044,.045);cap([s*kx+s*(ax-kx)*.35,-.33,-.008],[s*ax,-.56,-.012],.045,.027);cap([s*.075,.24,-.034],[s*.082,.21,-.034],.064,.062);cap([s*.07,.24,0],[s*mist(.1,.092,t),.13,-.004],.068,.064)}
  }else{ // tronco masculino: ombro largo, peito plano, cintura reta
    const L=nome==='casaco'?1.03:1;C.pilha=[[.37,.11,.062,-.014],[.32,.185*L,.09*L,-.01],[.26,.2*L,.108*L,-.004],[.17,.2*L,.114*L,0],[.06,.197*L,.114*L,0],[-.08,.193*L,.114*L,0],[-.25,.194*L,.115*L,0],[-.6,.195*L,.115*L,0]];C.topo=.37;C.fundo=-.6;
    cap([0,.36,-.012],[0,.6,.004],L>1?.05:.056,L>1?.049:.054);
    for(const s of[-1,1]){const om=[s*.222,.336,-.006];cap([s*.045,.4,-.016],om,.042,.058*L);cap([s*.1,.3,-.004],[s*.2,.3,-.004],.07,.066);
      const g0=nome==='casaco'?1.2:.98,g1=nome==='casaco'?1.24:1.1,g=t<.5?mist(g0,g0-.45,Math.sin(t*Math.PI)):mist(g1+(s>0?.02:0),g0-.45,Math.sin(t*Math.PI)),f=.06*t;const e=[om[0]+s*Math.cos(g)*.28,om[1]-Math.sin(g)*.28,om[2]+f*.2];cap(om,e,L>1?.054:.059,L>1?.043:.049);const g2=g+.06*t;cap(e,[e[0]+s*Math.cos(g2)*.27,e[1]-Math.sin(g2)*.27,e[2]+f*.9],L>1?.043:.049,.029)}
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
  const c=[];const flex=nome==='camisa'?1.1e-3:nome==='casaco'?3e-4:8e-4;
  for(const e of E.values()){const[l]=rest(e.a,e.b);c.push([e.a,e.b,l,0]);if(e.ops.length===2){const[p,q]=e.ops;let[l2,r]=rest(p,q);
      if(ladoP[e.a]===0&&ladoP[e.b]===0&&ladoP[p]!==ladoP[q]){const A=uv0[e.a],B=uv0[e.b],R=uv0[q],ux=B[0]-A[0],uy=B[1]-A[1],k=((R[0]-A[0])*ux+(R[1]-A[1])*uy)/(ux*ux+uy*uy);const rx=2*(A[0]+ux*k)-R[0],ry=2*(A[1]+uy*k)-R[1];l2=Math.hypot(uv0[p][0]-rx,uv0[p][1]-ry);c.push([p,q,l2*(r?.9:1),flex*.5]);continue}c.push([p,q,l2,r?flex*(1-r)*.12+2e-5:flex])}}
  // corpo do tecido: ligações longas que resistem a dobrar miúdo (só empurram, nunca puxam)
  {const cel=.05,G=new Map(),kk=(l,a,b)=>l*1e6+(a+500)*1000+b+500;for(let i=0;i<n;i++){const l=ladoP[i]+1;const k=kk(l,Math.floor(uv0[i][0]/.01),Math.floor(uv0[i][1]/.01));if(!G.has(k))G.set(k,i)}
   for(let i=0;i<n;i++)if(i%2===0)for(const[dx,dy]of[[1,0],[.7,.7],[.7,-.7],[0,1]])for(const D of nome==='camisa'?[cel,cel*1.8]:[cel*.8,cel*1.4]){const j=G.get(kk(ladoP[i]+1,Math.floor((uv0[i][0]+dx*D)/.01),Math.floor((uv0[i][1]+dy*D)/.01)));if(j===undefined||(nome==='casaco'&&Math.max(Math.abs(uv0[i][0]),Math.abs(uv0[j][0]))>.27)||regiao(nome,...uv0[i])||regiao(nome,...uv0[j]))continue;const mx=(uv0[i][0]+uv0[j][0])/2,my=(uv0[i][1]+uv0[j][1])/2;if(!dentro(F.P.slice(0,F.L.length),mx,my))continue;c.push([i,j,Math.hypot(uv0[i][0]-uv0[j][0],uv0[i][1]-uv0[j][1])*.985,-RIG[nome]])}}
  for(let i=c.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[c[i],c[j]]=[c[j],c[i]]}
  const nc=c.length,ca=new Uint16Array(nc),cb=new Uint16Array(nc),cl=new Float64Array(nc),ck=new Float64Array(nc);c.forEach((q,i)=>{ca[i]=q[0];cb[i]=q[1];cl[i]=q[2];ck[i]=q[3]});
  const v=new Float64Array(3*n),o=new Float64Array(3*n);const sub=14,dt=1/60/sub,Q=nome==='calca'?300:360;
  const topoFixo=nome==='camisa'?[]:uv0.map((p,i)=>p[1]>m([0,nome==='calca'?70:52])[1]?i:-1).filter(i=>i>=0);
  const t0=Date.now();
  for(let q=0;q<Q;q++){const infla=Math.min(1,.08+q/70),pose=Math.min(1,Math.max(0,(q-60)/130));const C=corpo(nome,pose*pose*(3-2*pose));for(const c of C.caps){c[2]*=infla;c[5]*=infla}const g=q<60?-3:-9.8;const am=q<60?.97:q>Q-60?.985:.9975;
    for(let s=0;s<sub;s++){for(let i=0;i<3*n;i++){o[i]=x[i];v[i]*=am}for(let i=0;i<n;i++)v[3*i+1]+=g*dt;for(let i=0;i<3*n;i++)x[i]+=v[i]*dt;
      const id2=1/(dt*dt);
      for(let k=0;k<nc;k++){const a=3*ca[k],b=3*cb[k];const dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9;if(ck[k]<0&&l>cl[k])continue;const w=(l-cl[k])/l/(2+Math.abs(ck[k])*id2*.002);x[a]+=dx*w;x[a+1]+=dy*w;x[a+2]+=dz*w;x[b]-=dx*w;x[b+1]-=dy*w;x[b+2]-=dz*w}
      const esq=.004,mu=nome==='casaco'?.35:.28;
      for(let i=0;i<n;i++){const j=3*i;let X=x[j],Y=x[j+1],Z=x[j+2],hit=false;
        if(Y<C.topo&&Y>C.fundo){const q=(.6-Y)/.005,k=Math.max(0,Math.min(239,q|0)),f=q-k,A=C.tab[k],D=C.tab[k+1];const a=mist(A[0],D[0],f)+esq,b=(mist(A[1],D[1],f)+esq)*infla,z0=mist(A[2],D[2],f)*infla;const ex=X/a,ez=(Z-z0)/b,K=2.7,axx=Math.abs(ex),azz=Math.abs(ez),r=(axx**K+azz**K)**(1/K);if(r<1){let gx=Math.sign(ex)*axx**(K-1)/a,gz=Math.sign(ez)*azz**(K-1)/b;const gl=Math.hypot(gx,gz);if(gl>1e-6){const p=(1-r)/Math.max(gl*Math.max(r,.05)**(1-K),1e-6);const w=Math.min(p,.02);X+=gx/gl*w;Z+=gz/gl*w}else Z+=.002*(ladoP[i]||1);hit=true}}
        for(const c of C.caps){const bx=c[3]-c[0],by=c[4]-c[1],bz=c[5]-c[2];const t=Math.max(0,Math.min(1,((X-c[0])*bx+(Y-c[1])*by+(Z-c[2])*bz)/(bx*bx+by*by+bz*bz||1)));const R=mist(c[6],c[7],t)+esq;let dx=X-c[0]-bx*t,dy=Y-c[1]-by*t,dz=(Z-c[2]-bz*t)/infla;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<R&&d>1e-6){const w=Math.min(R-d,.02)/d;X+=dx*w;Y+=dy*w;Z+=dz*w*infla;hit=true}}
        if(hit){// atrito
          const f=mu;X-=(X-o[j])*f;Y-=(Y-o[j+1])*f;Z-=(Z-o[j+2])*f*.2}
        x[j]=X;x[j+1]=Y;x[j+2]=Z}
      for(const i of topoFixo){x[3*i+1]=mist(x[3*i+1],uv0[i][1]+(nome==='casaco'?.024:0),.2)}
      for(let i=0;i<3*n;i++){v[i]=(x[i]-o[i])/dt;const L=4;if(v[i]>L)v[i]=L;else if(v[i]<-L)v[i]=-L}
    }}
  let est=0,ne=0;for(let k=0;k<nc;k++)if(ck[k]===0){const a=3*ca[k],b=3*cb[k];est+=Math.abs(Math.hypot(x[a]-x[b],x[a+1]-x[b+1],x[a+2]-x[b+2])/cl[k]-1);ne++}
  const vm=Math.sqrt(v.reduce((s,a)=>s+a*a,0)/n);console.log(nome,'part',n,'tri',tri.length/3,'costura',seam.size,'esticamento',(100*est/ne).toFixed(2)+'%','vel',vm.toFixed(3),((Date.now()-t0)/1000).toFixed(1)+'s');
  return{n,x,uv0,tri,nt0,nf,ladoP,F,B,idF,idB,seam}}
const {monta}=await import('./monta.mjs');
for(const nome of process.argv.slice(2))monta(nome,simula(nome),S,MOLDES[nome],curva);
