// Uniforme da NASH-MOB em 3D: a rolagem troca de peça, o arraste gira.
import * as T from './vendor/three.min.js?v=3';
import { Tecido, veste } from './tecido.js?v=3';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
// Tela pequena: texturas de 1024 px, um quarto da memória de vídeo.
const leve = Math.min(screen.width, screen.height) <= 760 ? '_p' : '';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');

// Cada cena: peça, cor do fundo e ângulo em que ela para.
const CENAS = [
  { peca: 'camisa', cor: '#5d10cb', giro: -0.2 },
  { peca: 'camisa', cor: '#3d0794', giro: Math.PI - 0.3 },
  { peca: 'branca', cor: '#8a24f0', giro: -0.36 },
  { peca: 'casaco', cor: '#cdb6f2', giro: 0.4, dia: true },
  { peca: 'calca', cor: '#4a09b0', giro: -0.45 },
];
const PECAS = {
  camisa: { malha: 'camisa', tam: 1.1, de: 0, ate: 1, nick: '#f4effb', liso: 0.62, trama: 'malha', forro: '#17131f' },
  branca: { malha: 'camisa', tam: 1.1, de: 2, ate: 2, nick: '#1a0c2b', liso: 0.68, tom: '#e9e4f0', trama: 'malha', forro: '#a79fb8' },
  casaco: { malha: 'casaco', tam: 1.1, de: 3, ate: 3, liso: 0.5, trama: 'sarja', forro: '#120d1b' },
  calca: { malha: 'calca', tam: 0.84, de: 4, ate: 4, liso: 0.56, trama: 'sarja', forro: '#120d1b' },
};

const trilho = $('#trilho'), palco = $('#palco'), tela = $('#tela'), carga = $('#carga');
const paineis = $$('[data-p]'), palavras = $$('#palavras b'), trocas = $$('#trocas a'), virar = $$('.virar');
const topo = $('.topo'), laminas = $$('.lamina'), fundo = $('#fundo');
const N = CENAS.length, limita = (v, a, b) => Math.min(b, Math.max(a, v));

/* rolagem -------------------------------------------------- */
const curso = () => trilho.offsetHeight - palco.offsetHeight; // não muda quando a barra do navegador some
const posDe = (i) => trilho.offsetTop + (curso() * i) / (N - 1);
const ancoras = () => $$('.ancora').forEach((a) => (a.style.top = `${(curso() * a.dataset.i) / (N - 1)}px`));
// A peça descansa perto de cada parada e viaja entre elas.
const descansa = (p) => {
  const i = Math.floor(p), f = limita((p - i - 0.24) / 0.52, 0, 1);
  return i + f * f * (3 - 2 * f);
};
let alvo = 0, pos = 0, ativa = -1;
const leRolagem = () => {
  const p = limita((scrollY - trilho.offsetTop) / curso(), 0, 1) * (N - 1);
  alvo = descansa(p);
  const solido = scrollY > trilho.offsetTop + curso() + palco.offsetHeight - 70;
  topo.classList.toggle('solido', solido);
  ativar(Math.round(p));
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const d = document.getElementById(a.getAttribute('href').slice(1));
  if (!d) return;
  e.preventDefault();
  const y = d.dataset.i ? posDe(+d.dataset.i) : d.getBoundingClientRect().top + scrollY;
  scrollTo({ top: y, behavior: calmo.matches || e.detail === 0 ? 'auto' : 'smooth' });
});

function ativar(i) {
  if (i === ativa) return;
  ativa = i;
  paineis.forEach((p, k) => { p.classList.toggle('ativa', k === i); p.classList.toggle('vem', k > i); p.inert = k !== i; });
  palavras.forEach((p, k) => { p.classList.toggle('ativa', k === i); p.classList.toggle('foi', k < i); });
  trocas.forEach((a, k) => (k === i - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  $('#trocas').classList.toggle('some', i === 0);
  palco.classList.toggle('dia', !!CENAS[i].dia);
  topo.classList.toggle('dia', !!CENAS[i].dia && !topo.classList.contains('solido'));
  meta = 0; vel = 0; // a nova peça volta para a pose dela
  // solta só a volta que falta, sem desenrolar várias
  mao = Math.atan2(Math.sin(mao), Math.cos(mao));
  rotulo();
}

/* arraste -------------------------------------------------- */
let mao = 0, meta = 0, vel = 0, pega = null, mexeu = false, tRotulo = '';
palco.addEventListener('pointerdown', (e) => {
  if (pega || e.button || e.target.closest('a,button,input,label')) return;
  pega = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; vel = 0; mexeu = true;
  palco.classList.add('pega');
  if (e.pointerType !== 'touch') palco.setPointerCapture(e.pointerId);
  document.activeElement?.blur?.();
});
palco.addEventListener('pointermove', (e) => {
  if (!pega || e.pointerId !== pega.id) return;
  const dx = e.clientX - pega.x, dt = Math.max(1, e.timeStamp - pega.t), g = dx * (innerWidth < 760 ? 0.0115 : 0.0075);
  mao += g; meta = mao; vel = 0.7 * (g / dt) * 16 + 0.3 * vel;
  pega.x = e.clientX; pega.t = e.timeStamp; pinta();
});
const solta = (e) => {
  if (!pega || e.pointerId !== pega.id) return;
  if (e.timeStamp - pega.t > 90) vel = 0;
  pega = null; palco.classList.remove('pega');
};
palco.addEventListener('pointerup', solta);
palco.addEventListener('pointercancel', solta);
tela.addEventListener('keydown', (e) => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { e.preventDefault(); mexeu = true; meta += d * 0.4; mao = meta; vel = 0; pinta(); }
});
virar.forEach((b) => b.addEventListener('click', () => { mexeu = true; vel = 0; meta = mao + Math.PI; meta = Math.round((meta) / Math.PI) * Math.PI; pinta(); }));
function rotulo() {
  const frente = Math.cos(CENAS[Math.max(ativa, 0)].giro + meta) > 0, t = frente ? 'Ver as costas' : 'Ver a frente';
  if (t !== tRotulo) { tRotulo = t; virar.forEach((b) => (b.textContent = t)); }
}

/* mouse: a peça acompanha de leve e o tecido sente a passagem ------------ */
const mouse = { x: 0, y: 0, px: 0, py: 0, t: 0, vx: 0, vy: 0, tem: false }, olha = { x: 0, y: 0, vx: 0, vy: 0 };
addEventListener('pointermove', (e) => {
  const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2, dt = Math.max(4, e.timeStamp - mouse.t) / 1000;
  if (mouse.tem && dt < 0.12) { mouse.vx += ((x - mouse.x) / dt - mouse.vx) * 0.4; mouse.vy += ((y - mouse.y) / dt - mouse.vy) * 0.4; }
  mouse.x = x; mouse.y = y; mouse.t = e.timeStamp; mouse.tem = true;
  if (e.pointerType !== 'touch') { mouse.px = x; mouse.py = y; }
}, { passive: true });

/* cena 3D -------------------------------------------------- */
let render, cena, camera, luz, larg = 1, alt = 1, folga = 0, W = 1, H = 1, suja = true;
const sonda = document.createElement('div'); sonda.style.cssText = 'position:absolute;visibility:hidden;height:var(--folga)'; palco.append(sonda);
const pronta = {}, malhas = {}, cores = CENAS.map((c) => new T.Color(c.cor)), corBg = new T.Color();
const pinta = () => (suja = true);

function luzes() {
  // estúdio: painéis de luz viram reflexo no tecido
  const s = new T.Scene(), g = new T.PlaneGeometry(1, 1);
  s.background = new T.Color(0.10, 0.07, 0.16);
  const painel = (x, y, z, w, h, c, k) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); };
  painel(-5, 3, 2.5, 2.5, 5, '#ffffff', 6); painel(5, 1.5, 2.5, 1.6, 5, '#efe6ff', 3); painel(-4, 1, -4, 2, 6, '#b27bff', 7); painel(4, 1, -4, 2, 6, '#b27bff', 7); painel(0, 6, 0, 5, 2, '#ffffff', 3);
  const p = new T.PMREMGenerator(render); cena.environment = p.fromScene(s, 0.03).texture; cena.environmentIntensity = 0.62; p.dispose();
  // luz principal bem de lado: é ela que desenha as dobras
  luz = new T.DirectionalLight('#fffaf2', 3.3); luz.position.set(-3.4, 3.1, 3.2); luz.castShadow = true;
  luz.shadow.mapSize.setScalar(leve ? 1024 : 2048); luz.shadow.bias = -0.0006; luz.shadow.normalBias = 0.012; luz.shadow.radius = 3;
  Object.assign(luz.shadow.camera, { left: -1.15, right: 1.15, top: 1.15, bottom: -1.15, near: 1, far: 9 });
  render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap;
  cena.add(luz, luz.target);
}
const bytes = (s, C) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); };
function geometria(nome) {
  return (malhas[nome] ??= import(`./modelos/${nome}.js?v=3`).then(({ default: d }) => {
    const g = new T.BufferGeometry(), ao = bytes(d.ao, Uint8Array), n = d.verts, cor = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) cor.fill(255 * (0.2 + 0.8 * Math.pow(ao[i] / 255, 1.25)), i * 3, i * 3 + 3);
    g.setAttribute('position', new T.BufferAttribute(bytes(d.pos, Int16Array), 3, true));
    g.setAttribute('normal', new T.BufferAttribute(bytes(d.nor, Int16Array), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(bytes(d.uv, Uint16Array), 2, true));
    g.setAttribute('color', new T.BufferAttribute(cor, 3, true));
    g.setAttribute('osso', new T.BufferAttribute(bytes(d.osso, Uint16Array), 4));
    g.setAttribute('peso', new T.BufferAttribute(bytes(d.peso, Uint8Array), 4, true));
    const idx = bytes(d.idx, Uint16Array), real = (s) => Float32Array.from(bytes(s, Int16Array), (v) => v / 32767);
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.addGroup(0, d.corte, 0); g.addGroup(d.corte, idx.length - d.corte, 1);
    g.tecido = { r: real(d.ossos), n: real(d.ossosN), solto: bytes(d.solto, Uint8Array), liga: bytes(d.liga, Uint16Array) };
    return g;
  }));
}
const imagem = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
const textura = (fonte) => { const t = new T.CanvasTexture(fonte); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, render.capabilities.getMaxAnisotropy()); return t; };
// tramas: "malha" esportiva com furinhos e "sarja" do agasalho
const tramas = {};
function tramaTecido(tipo) {
  if (tramas[tipo]) return tramas[tipo];
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let h; const u = (i / N) * 2 * Math.PI, v = (j / N) * 2 * Math.PI;
    if (tipo === 'malha') { // colunas de ponto com furo entre elas, em quincôncio
      const par = Math.cos(4 * u) > 0 ? 0 : Math.PI, furo = Math.max(0, Math.abs(Math.cos(2 * u)) * 0.5 + 0.5 * Math.cos(4 * v + par)) ** 3;
      h = 0.92 - 0.72 * furo + 0.08 * Math.cos(16 * u);
    } else h = 0.62 + 0.3 * Math.cos(6 * u + 0.5 * Math.sin(12 * v)) + 0.08 * Math.cos(12 * v);
    const k = 4 * (j * N + i); im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * limita(h, 0, 1); im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const mapa = new T.CanvasTexture(c); mapa.wrapS = mapa.wrapT = T.RepeatWrapping; mapa.anisotropy = 8;
  return (tramas[tipo] = { mapa, repete: tipo === 'malha' ? 78 : 95, forca: tipo === 'malha' ? 0.28 : 0.2 });
}
function peca(id) {
  return (pronta[id] ??= (async () => {
    const o = PECAS[id];
    const [g, f, v, rf, rb] = await Promise.all([geometria(o.malha), ...[`${id}_f${leve}`, `${id}_b${leve}`, `${o.malha}_f_relevo`, `${o.malha}_b_relevo`].map((a) => imagem(`texturas/${a}.webp?v=3`))]);
    const tecido = new Tecido(g.tecido), tr = tramaTecido(o.trama);
    const relevo = (i) => { const t = new T.CanvasTexture(i); t.anisotropy = 4; return t; };
    // no computador o tecido ganha o brilho aveludado das bordas (sheen); no celular, material mais leve
    const mat = (t, r) => veste(leve
      ? new T.MeshStandardMaterial({ map: t, color: o.tom ?? '#ffffff', vertexColors: true, roughness: o.liso, bumpMap: relevo(r), bumpScale: 2.2 })
      : new T.MeshPhysicalMaterial({ map: t, color: o.tom ?? '#ffffff', vertexColors: true, roughness: o.liso, bumpMap: relevo(r), bumpScale: 2.2, sheen: 0.32, sheenRoughness: 0.45, sheenColor: new T.Color(id === 'branca' ? '#ffffff' : '#8f7bb8') }), tecido, tr);
    let costas = v;
    if (o.nick) { o.base = v; o.tela = document.createElement('canvas'); o.tela.width = o.tela.height = v.width; costas = o.tela; }
    const mf = mat(textura(f), rf), mc = mat(textura(costas), rb); o.tex = mc.map;
    const grupo = new T.Group();
    const fora = new T.Mesh(g, [mf, mc]), forro = new T.Mesh(g, veste(new T.MeshStandardMaterial({ color: o.forro, side: T.BackSide, roughness: 0.95, vertexColors: true }), tecido));
    fora.castShadow = fora.receiveShadow = forro.receiveShadow = true; fora.frustumCulled = forro.frustumCulled = false;
    fora.customDepthMaterial = veste(new T.MeshDepthMaterial({ side: T.DoubleSide }), tecido);
    o.tecido = tecido; grupo.add(fora, forro);
    grupo.visible = false; cena.add(grupo); o.grupo = grupo; o.nasce = performance.now();
    if (o.nick) escreve(o);
    render.initTexture(mf.map); render.initTexture(mc.map); // sobe agora, para não travar na rolagem
    pinta(); return o;
  })().catch((e) => { delete pronta[id]; throw e; }));
}

/* nick nas costas ------------------------------------------ */
const campo = $('#nick');
try { campo.value = localStorage.getItem('nash-nick') ?? ''; } catch {}
function escreve(o) {
  if (!o.base) return;
  const x = o.tela.getContext('2d'), s = o.tela.width, t = (campo.value.trim() || 'Seu nick').toUpperCase();
  x.drawImage(o.base, 0, 0); x.fillStyle = o.nick; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  let px = s * 0.066; x.font = `800 ${px}px Estreita`;
  const max = s * 0.29, w = x.measureText(t).width; if (w > max) { px *= max / w; x.font = `800 ${px}px Estreita`; }
  x.fillText(t, s / 2, s * 0.247); o.tex.needsUpdate = true; pinta();
}
campo.addEventListener('input', () => {
  escreve(PECAS.camisa); escreve(PECAS.branca);
  if (Math.cos(CENAS[ativa].giro + meta) > 0) { mao = Math.atan2(Math.sin(mao), Math.cos(mao)); meta = 0; vel = 0; }
  try { localStorage.setItem('nash-nick', campo.value); } catch {}
});
campo.addEventListener('keydown', (e) => e.key === 'Enter' && campo.blur());

/* quadro a quadro ------------------------------------------ */
function mede() {
  ancoras(); larg = palco.clientWidth; alt = palco.clientHeight; folga = sonda.offsetHeight;
  render.setPixelRatio(Math.min(devicePixelRatio, 2)); render.setSize(larg, alt, false);
  camera.aspect = larg / alt; camera.updateProjectionMatrix();
  H = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360); W = H * camera.aspect; leRolagem(); pinta();
}
function lugar(i) {
  // onde a peça para em cada cena, em unidades do mundo, e a escala
  // h: altura que sempre fica visível; y0: centro dela dentro da tela 3D
  const h = H * (1 - folga / alt), y0 = (H - h) / 2;
  if (larg <= 760) { const s = Math.min((W * 0.94) / 0.9, (h * (i === 1 ? 0.41 : i ? 0.47 : 0.56)) / 0.8); return [0, y0 + h * (i === 1 ? 0.2 : i ? 0.17 : 0.1), s]; }
  // na capa a camisa fica no meio, entre NASH e MOB; nas outras, na coluna da direita
  const s = Math.min((h * (i ? 0.79 : 0.8)) / 0.83, (W * (i ? 0.5 : 0.42)) / 0.9); return [i ? W * 0.19 : 0, y0 - h * (i ? 0.03 : 0.035), s];
}
let antes = 0, posAntes = 0;
const giraM = (x, y, z) => { // rotação na mesma ordem do three (XYZ), em linhas
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
};
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(50, agora - antes || 16), s = dt / 1000; antes = agora;
  const r = palco.getBoundingClientRect(); if (r.bottom < 0 || document.hidden) return;
  const k = calmo.matches ? 1 : 1 - Math.exp(-dt / 110);
  const dp = alvo - pos; pos += Math.abs(dp) < 0.0004 ? dp : dp * k;
  if (!pega) {
    if (Math.abs(vel) > 0.0004) { mao += (vel * dt) / 16; meta = mao; vel *= Math.exp(-dt / 480); pinta(); }
    else { const d = meta - mao; if (Math.abs(d) > 0.0005) { mao += d * (calmo.matches ? 1 : 1 - Math.exp(-dt / 170)); pinta(); } }
  }
  if (calmo.matches && !suja && Math.abs(dp) < 0.0004) return;
  suja = false; rotulo();
  // o corpo segue o mouse com uma mola: passa um pouco do ponto e volta
  if (!calmo.matches) for (const e of ['x', 'y']) { const q = e === 'x' ? mouse.px : mouse.py; olha['v' + e] += ((q - olha[e]) * 30 - olha['v' + e] * 11) * s; olha[e] += olha['v' + e] * s; }
  const apaga = Math.exp(-dt / 90); mouse.vx *= apaga; mouse.vy *= apaga;
  const i = Math.min(N - 2, Math.floor(pos)), f = pos - i, vRola = (pos - posAntes) / s; posAntes = pos;
  corBg.copy(cores[i]).lerp(cores[i + 1], f); fundo.style.backgroundColor = `#${corBg.getHexString()}`;
  laminas[0].style.transform = `translate3d(${-pos * 3}vw,${-pos * 7}%,0)`; laminas[1].style.transform = `translate3d(${pos * 3}vw,${pos * 7}%,0)`;
  const embala = !mexeu && !calmo.matches && pos < 0.5;
  let entrando = false, perto = 9;
  for (const o of Object.values(PECAS)) {
    if (!o.grupo) continue;
    const d = pos - limita(pos, o.de, o.ate); o.grupo.visible = Math.abs(d) < 0.98; if (!o.grupo.visible) { o.tecido.novo = true; continue; }
    const t = limita(pos, o.de, o.ate), a = Math.floor(t), b = Math.min(o.ate, a + 1), q = t - a, A = lugar(a), B = lugar(b), m = (n) => A[n] + (B[n] - A[n]) * q;
    const e = calmo.matches ? 1 : limita((agora - o.nasce) / 1100, 0, 1), surge = 1 - Math.pow(1 - e, 4); if (e < 1) entrando = true;
    const lado = calmo.matches ? 0 : -d * W * 0.95, esc = m(2) * o.tam * (1 - Math.abs(d) * 0.25) * (0.88 + 0.12 * surge);
    o.grupo.position.set(m(0) + lado, m(1) + Math.abs(d) * H * 0.08 - (1 - surge) * H * 0.12, 0); o.grupo.scale.setScalar(esc);
    if (Math.abs(d) < perto) { perto = Math.abs(d); luz.target.position.copy(o.grupo.position); luz.position.copy(o.grupo.position); luz.position.x -= 3.1; luz.position.y += 2.9; luz.position.z += 3.1; }
    const gA = CENAS[a].giro, gB = CENAS[b].giro;
    const ang = gA + (gB - gA) * q + mao - d * 3.4 + (embala ? Math.sin(agora / 2600) * 0.07 : 0) - (1 - surge) * 2.4 + olha.x * 0.11;
    const M = giraM(0.05 - olha.y * 0.035, ang, -d * 0.12 - olha.vx * 0.002), jx = (mouse.x * W / 2 - o.grupo.position.x) / esc, jy = (mouse.y * H / 2 - o.grupo.position.y) / esc;
    const vx = limita(mouse.vx * W / 2 / esc, -7, 7), vy = limita(mouse.vy * H / 2 / esc, -7, 7);
    if (o.angulo !== undefined) o.tecido.gira(ang - o.angulo); else o.tecido.gira(ang);
    o.angulo = ang;
    o.tecido.anda(s, M, { vento: calmo.matches ? 0 : 0.55, ax: limita(vRola * 2.5 - olha.vx * 0.6, -4, 4), ay: limita(0, 0, 1), rajada: { x: jx, y: jy, vx, vy, forca: calmo.matches ? 0 : Math.min(1, Math.hypot(vx, vy)) } });
  }
  if (entrando) suja = true;
  render.render(cena, camera);
}

/* início --------------------------------------------------- */
const ve = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ve.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('[data-r]').forEach((e) => ve.observe(e));
addEventListener('scroll', leRolagem, { passive: true });
ancoras(); leRolagem(); pos = alvo;

try {
  render = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' });
  cena = new T.Scene(); camera = new T.PerspectiveCamera(24, 1, 0.1, 50); camera.position.z = 5; luzes();
  new ResizeObserver(mede).observe(palco);
  const passo = (v) => carga.style.setProperty('--c', `${v}%`); passo(20);
  await Promise.all([document.fonts.load('800 60px Estreita').then(() => passo(35)), geometria('camisa').then(() => passo(70))]);
  const primeira = CENAS[Math.max(0, ativa)].peca; await peca(primeira); passo(100); carga.classList.add('pronta');
  if (location.hash) document.getElementById(location.hash.slice(1))?.dataset.i && scrollTo(0, posDe(+document.getElementById(location.hash.slice(1)).dataset.i));
  // só para gerar as fotos de estúdio (ferramentas/fotos.sh)
  if (new URLSearchParams(location.search).has('estudio')) window.estudio = { render, cena, camera, luz, PECAS, peca, giraM }; else requestAnimationFrame(quadro);
  for (const id of Object.keys(PECAS)) await peca(id).catch(() => {});
} catch (e) {
  // sem WebGL: mostra a foto da camisa
  console.warn('3D indisponível', e); carga.classList.add('pronta'); tela.hidden = true;
  const i = $('#reserva2d'); i.src = 'imagens/camisa-principal-frente.webp'; i.hidden = false;
}
