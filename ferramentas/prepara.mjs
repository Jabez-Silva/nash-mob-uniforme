// Prepara os modelos CC-BY para a página: escolhe painéis, reorganiza os moldes, simplifica, calcula sombra e comprime.
import {writeFileSync} from 'node:fs';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {MeshoptSimplifier as S,MeshoptEncoder as E} from 'meshoptimizer';
import {carrega,ilhas} from './ilhas.mjs';
await S.ready;await E.ready;
const PLANO={
 // [nome do painel, ilha, folha, x, y (canto sup. esq. em 0..1), escala]
 camisa:{src:'psg',tri:62000,frente:0,esc:2.08,paineis:[['frente',null,0,.012,.012],['costas',null,1,.012,.012],['mangaD',2,0,null,null],['mangaE',3,0,null,null]]},
};
const nome=process.argv[2],src=nome==='camisa'?'pinoy':'pandora',ALVO=nome==='camisa'?+(process.env.A||108000):70000;
const d=ilhas(carrega(src));let {P,U,N,I,C}=d;const nv=C.length;
// frente para +z, y para cima, centrado, altura em metros "reais"
{let mn=[9e9,9e9,9e9],mx=[-9e9,-9e9,-9e9];for(let i=0;i<nv;i++)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],P[3*i+a]);mx[a]=Math.max(mx[a],P[3*i+a])}const alt=nome==='camisa'?.74:.98,k=alt/(mx[1]-mn[1]);for(let i=0;i<nv;i++)for(let a=0;a<3;a++)P[3*i+a]=(P[3*i+a]-(mn[a]+mx[a])/2)*k}
// medidas por ilha
const info=[...Array(d.n)].map((_,c)=>({c,v:[],t:[]}));for(let i=0;i<nv;i++)info[C[i]].v.push(i);for(let t=0;t<I.length;t+=3)info[C[I[t]]].t.push(t);
for(const s of info){ // gradiente de y no molde -> "para cima"
 let su=0,sv=0,sy=0;const n=s.v.length;for(const i of s.v){su+=U[2*i];sv+=U[2*i+1];sy+=P[3*i+1]}su/=n;sv/=n;sy/=n;let a=0,b=0,c=0,p=0,q=0,nz=0;for(const i of s.v){const u=U[2*i]-su,v=U[2*i+1]-sv,y=P[3*i+1]-sy;a+=u*u;b+=u*v;c+=v*v;p+=u*y;q+=v*y;nz+=P[3*i+2]}s.z=nz/n;const D=a*c-b*b||1;let gx=(p*c-q*b)/D,gy=(q*a-p*b)/D;s.up=Math.atan2(gx,gy);s.mat=d.mats[d.G[s.v[0]]];
 let or=0;for(const t of s.t){const[i,j,k]=[I[t],I[t+1],I[t+2]];const A=(U[2*j]-U[2*i])*(U[2*k+1]-U[2*i+1])-(U[2*k]-U[2*i])*(U[2*j+1]-U[2*i+1]);or+=A}s.esp=or<0;s.areaUV=Math.abs(or)/2;
 let ar=0;for(const t of s.t){const g=k=>new T.Vector3().fromArray(P,3*I[t+k]);const a0=g(0),b0=g(1).sub(a0),c0=g(2).sub(a0);ar+=b0.cross(c0).length()/2}s.area=ar;s.m=Math.sqrt(ar/s.areaUV)} // metros por unidade de molde
// a malha está virada para fora? compara normal do vértice com a da face
{let ok=0;for(let t=0;t<I.length;t+=300){const g=k=>new T.Vector3().fromArray(P,3*I[t+k]);const a=g(0),n=g(1).sub(a).cross(g(2).sub(a));ok+=Math.sign(n.dot(new T.Vector3().fromArray(N,3*I[t])))}console.log('faces x normais',ok/(I.length/300))}

export {d,info,P,U,N,I,C,nv,nome,S,E,T,MeshBVH,ALVO};
