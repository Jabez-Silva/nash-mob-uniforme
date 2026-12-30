// Tudo acontece neste shader: duas cenas por vez, e o rasgo que leva de uma para a outra.
export const vert = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
export const frag = `#version 300 es
precision highp float;
// duas cenas na tela: a de cima (0) e a que aparece pelo rasgo (1)
uniform sampler2D foto0, foto1, palavra0, palavra1, nick, fim0, fim1, fim2, mapa0, mapa1; /* mapa: rg = para onde o tecido aponta, b = profundidade */
uniform vec2 tela; uniform vec3 cam[2]; uniform vec4 lugar[2], lugarFim[3]; uniform float corte, abre, dpr, pontos; uniform vec2 olho, luz[2]; /* olho: inclinação da câmera; luz: cursor na foto */ uniform int tipo;
uniform vec3 claro[2], fundo_[2], letra[2], sombra_[2], corNick[2]; uniform vec4 foco[2]; // foco: centro da luz, alcance, força da sombra
uniform bool temNick[2], final_[2];
uniform vec4 M[4]; uniform vec2 Y[4]; // cortes: x no topo, x no fim, curvatura, meia largura; y do topo, y do fim
uniform vec4 boca; // capuz: centro e raios da abertura
out vec4 cor;
const vec2 FOTO = vec2(1420., 1480.);
float hash(float n){ return fract(sin(n*91.345)*47453.5453); }
float ruido(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(i),hash(i+1.),f)*2.-1.; }
float ruido2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float n=i.x+i.y*57.; return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y); }
vec2 mundo(int i, vec2 f){ return (f - tela*.5)/cam[i].x + cam[i].yz; }

vec4 peca(sampler2D t, vec2 w, vec4 r, inout vec3 c, float sombra, vec3 corS, vec2 du){
  vec2 u=(w-r.xy)/r.zw+du;
  if(sombra>0.){ vec2 s=u-vec2(.012,.035)+olho*vec2(.012,.009); float a=0.; for(int k=0;k<3;k++) a+=textureLod(t, clamp(s+vec2(0.,float(k)*.012),vec2(.002),vec2(.998)), 4.5+float(k)).a; c=mix(c,corS,a/3.*sombra); }
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.);
  vec4 q=texture(t,u); c=c*(1.-q.a)+q.rgb; return q;
}
vec4 lePalavra(int i, vec2 n){ return i==0?texture(palavra0,n):texture(palavra1,n); }
vec3 cena(int i, vec2 w, out float tecido){
  vec2 n=w/tela; tecido=0.; vec3 c=mix(claro[i],fundo_[i],smoothstep(0.,1.,length((n-foco[i].xy)*vec2(.95,.88))*foco[i].z));
  vec2 np=(n-.5)*.984+.5+olho*.007; float a=lePalavra(i,np).a*step(0.,n.x)*step(n.x,1.)*step(0.,n.y)*step(n.y,1.); c=mix(c,letra[i],a);
  if(final_[i]){
    vec4 q=peca(fim2,w,lugarFim[2],c,foco[i].w,sombra_[i],olho*.004); tecido=q.a; q=peca(fim1,w,lugarFim[1],c,foco[i].w,sombra_[i],olho*.004); tecido=max(tecido,q.a); q=peca(fim0,w,lugarFim[0],c,foco[i].w,sombra_[i],-olho*.007); tecido=max(tecido,q.a); return c;
  }
  // perspectiva: cada ponto anda conforme a distância dele até a câmera
  vec2 u0=(w-lugar[i].xy)/lugar[i].zw, du=vec2(0.); vec3 m=vec3(.5);
  for(int k=0;k<3;k++){ vec2 v=clamp(u0+du,0.,1.); m=(i==0?texture(mapa0,v):texture(mapa1,v)).rgb; du=-olho*(m.b-.42)*vec2(.024,.016); }
  vec4 q=i==0?peca(foto0,w,lugar[0],c,foco[0].w,sombra_[0],du):peca(foto1,w,lugar[1],c,foco[1].w,sombra_[1],du); tecido=q.a;
  // luz suave que acompanha o cursor pelas dobras
  vec2 nn=(m.rg*2.-1.)*vec2(1.,-1.); vec3 L=normalize(vec3((luz[i]-u0)*vec2(1.,1.04),.42)); float nz=sqrt(max(0.,1.-dot(nn,nn)));
  float lado=dot(vec3(nn,nz),L)-nz*.8, perto=exp(-dot(luz[i]-u0,luz[i]-u0)*7.);
  c+=q.a*pontos*(vec3(.30,.24,.46)*perto*smoothstep(.0,.75,dot(vec3(nn,nz),L))*.42+c*max(lado,-.12)*.3);
  if(temNick[i]){ vec2 u=((u0+du)*FOTO-vec2(370.,188.))/vec2(680.,150.);
    if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) c=mix(c,corNick[i]*mix(1.,.7,smoothstep(.35,1.,u.x)),texture(nick,u).a*q.a); }
  return c;
}
void main(){
  vec2 f=vec2(gl_FragCoord.x, tela.y*dpr-gl_FragCoord.y)/dpr; const int a=0, b=1; float t0, t1;
  if(corte<=0.){ cor=vec4(cena(a,mundo(a,f),t0),1.); }
  else if(abre>=1.){ cor=vec4(cena(b,mundo(b,f),t0),1.); }
  else if(tipo==1){ // mergulho no capuz: a escuridão de dentro vira a próxima cena
    vec2 w=mundo(a,f), P=(w-lugar[0].xy)/lugar[0].zw*FOTO, d=(P-boca.xy)/boca.zw; d.x*=1.+1.1*max(0.,d.y)*max(0.,d.y); float raio=length(d), g=mix(.55,1.02,smoothstep(0.,.5,abre));
    float dentro=(1.-smoothstep(g-.2,g,raio))*smoothstep(0.,.12,abre); vec3 A=cena(a,w,t0); if(dentro<=0.){ cor=vec4(A,1.); }
    else { vec3 B=cena(b,mundo(b,f),t1); B=mix(vec3(.05,.015,.14),B,smoothstep(.12,.7,abre)); B*=mix(1.,.45,smoothstep(g-.45,g,raio)*(1.-smoothstep(.55,.9,abre))); cor=vec4(mix(A,B,dentro),1.); }
  }
  else {
    vec2 w=mundo(a,f); vec4 r=lugar[a]; float k=r.z/FOTO.x; vec2 P=(w-r.xy)/k; float px=1./(k*cam[a].x);
    float c[4], h[4], hs=0., sv[4]; float q2=abre*abre;
    for(int i=0;i<4;i++){
      float t=(P.y-Y[i].x)/(Y[i].y-Y[i].x), tc=clamp(t,0.,1.), s=clamp(corte*1.22-float(i==0||i==3)*.12-float(i==3)*.05,0.,1.);
      c[i]=mix(M[i].x,M[i].y,t)+M[i].z*4.*tc*(1.-tc)+ruido(P.y*.021+float(i)*31.)*7.+ruido(P.y*.09+float(i)*17.)*2.6;
      float u=s>0.?t/s:2., lente=(u>0.&&u<1.)?pow(4.*u*(1.-u),.8)*smoothstep(0.,.32,s):0.;
      float ext=abre*2.6, e=smoothstep(-ext-.02,.42,t)*smoothstep(1.02+ext,.58,t);
      h[i]=M[i].w*lente*(.72+.28*s)+(q2*820.+abre*46.)*e*step(.5,M[i].w); hs=max(hs,h[i]); sv[i]=s;
    }
    float R=64.+hs*6.;
    // onde cada borda do rasgo foi parar
    float so=0., furo=1e4, lado=0.; int buraco=-1; float lo=-1e5, hi=1e5;
    for(int i=0;i<4;i++){
      float x=c[i]; for(int j=0;j<4;j++) if(j!=i){ float d=(c[i]-c[j])/R; x+=sign(d)*h[j]/(1.+d*d); }
      if(h[i]>.3 && P.x>x-h[i] && P.x<x+h[i]){ buraco=i; furo=min(P.x-(x-h[i]),(x+h[i])-P.x); lado=P.x<x?-1.:1.; }
      if(P.x>=x) lo=max(lo,c[i]); else hi=min(hi,c[i]);
    }
    float fr=ruido(P.y*.55)*.5+ruido(P.y*1.4+9.)*.5; // fiapos: finos, um por linha de malha
    vec3 fundo=vec3(0.); float cobre=1.;
    if(buraco>=0){
      vec3 B=cena(b,mundo(b,f),t1); float prof=smoothstep(0.,26.+hs*.5,furo+(lado<0.?0.:9.));
      vec3 escuro=vec3(.085,.03,.2)*(.35+.95*prof); float clareia=smoothstep(.1,.3,abre);
      fundo=mix(escuro,B*mix(.35,1.,mix(prof,1.,smoothstep(.06,.45,abre))),clareia);
      float comp=(1.5+7.*max(0.,fr)+13.*pow(hash(floor(P.y*.5)+float(buraco)*7.+lado),14.))*(1.-smoothstep(.35,.8,abre));
      float fia=1.-smoothstep(comp-1.5*px-1.,comp+px,furo), fino=smoothstep(.1,.75,abs(fract(P.y*.18+ruido(P.y*.05+furo*.05)*.6)-.5)*2.);
      cobre=fia*fino*(.55+.45*smoothstep(comp+1.,0.,furo)); if(cobre<.004){ cor=vec4(fundo,1.); return; }
    }
    float s=P.x; if(buraco>=0) s=c[buraco]+lado*.5; else for(int n=0;n<7;n++){ float x=0.; for(int j=0;j<4;j++){ float d=(s-c[j])/R; x+=sign(s-c[j])*h[j]/(1.+d*d); } s=clamp(P.x-x,lo+.01,hi-.01); }
    // o tecido puxado: rugas saindo da ponta do corte e das bordas
    float luzT=0., dm=1e4, sg=0., hm=0.; int im=0;
    for(int i=0;i<4;i++){
      float d=s-c[i], ad=abs(d); if(h[i]>.4&&ad<dm){ dm=ad; sg=sign(d); hm=h[i]; im=i; }
      float yh=mix(Y[i].x,Y[i].y,sv[i]), viva=step(.001,sv[i])*(1.-smoothstep(.93,1.,sv[i])), dy=P.y-yh, rd=length(vec2(d,dy*.8));
      float ang=atan(d,dy+30.); luzT+=viva*sin(ang*9.+float(i))*exp(-rd/95.)*.34*smoothstep(4.,40.,rd);
      luzT+=sign(d)*-1.*exp(-ad/(26.+h[i]*.35))*smoothstep(0.,14.,h[i])*.5;
      luzT+=sin(P.y*.052+ad*.05+float(i)*2.)*exp(-ad/70.)*smoothstep(6.,30.,h[i])*.12;
    }
    vec2 w2=vec2(r.x+s*k,w.y); vec3 A=cena(a,w2,t0);
    float forca=t0*(1.-smoothstep(.55,1.,abre)*.6); A*=1.+luzT*forca; A+=vec3(.5,.42,.72)*max(0.,luzT)*.16*forca;
    // borda virada: aparece o avesso claro da malha
    float larg=(4.5+3.5*ruido(P.y*.03+float(im)*5.)+2.*fr)*smoothstep(0.,12.,hm), v=1.-smoothstep(larg-1.6*px,larg+px,dm);
    vec3 avesso=mix(vec3(.24,.18,.38),vec3(.9,.86,.98),clamp(.5-sg*.34-dm/24.+.12*sin(P.y*1.5)+.2*ruido(P.y*.02+float(im)*9.),0.,1.));
    A=mix(A,avesso,v*t0*smoothstep(1.5,5.,hm)); A*=1.-.45*t0*smoothstep(larg+9.,larg,dm)*(1.-v)*smoothstep(3.,14.,hm);
    if(buraco>=0){ vec3 linha=mix(A,avesso,.7)*(.8+.2*fr); cor=vec4(mix(fundo,linha,cobre*t0),1.); }
    else cor=vec4(A,1.);
  }
  cor.rgb+=(hash(gl_FragCoord.x*.37+gl_FragCoord.y*1.91)-.5)/200.;
}`;
