// Um filme só: a rolagem corta o tecido, a câmera atravessa o rasgo e chega à próxima cena.
import { vert, frag } from './cena.glsl.js?v=2';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const tela = $('#tela'), filme = $('#filme'), palco = $('.palco'), falas = $$('.fala'), campo = $('#nick');
const calmo = matchMedia('(prefers-reduced-motion: reduce)'), pequeno = Math.min(screen.width, screen.height) <= 760;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const trecho = (p, a, b) => lim((p - a) / (b - a));
const cor = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* o filme ---------------------------------------------------
   Cada cena: foto, fundo (claro, escuro), palavra gigante (na primeira, garras), tempo parada e como ela se abre para a próxima.
   perto: quanto a câmera chega antes de cortar, e onde (x, y na foto de 1420 x 1480). */
const GARRAS = { m: [[510, 398, -45, 31], [691, 490, -39, 51], [887, 660, -28, 55], [1030, 865, -17, 38]], y: [[400, 1250], [330, 1415], [302, 1462], [440, 1320]], alvo: [752, 860] };
// os rasgos impressos na frente da Fera: é por eles que o tecido se abre
const DIAGONAL = { m: [[960, 400, -20, 50], [975, 480, 0, 55], [985, 690, 20, 48], [1015, 910, 0, 24]], y: [[700, 1250], [870, 1405], [1060, 1430], [1270, 1415]], alvo: [735, 960] };
const vira = (g) => ({ m: g.m.map(([a, b, c, w]) => [1420 - a, 1420 - b, -c, w]).reverse(), y: [...g.y].reverse(), alvo: [1420 - g.alvo[0], g.alvo[1]] });
const RASGAO = { m: [[838, 598, -34, 74], [5000, 5000, 0, 0], [6000, 6000, 0, 0], [7000, 7000, 0, 0]], y: [[330, 1430], [0, 1], [0, 1], [0, 1]], alvo: [704, 860] };
const TRES = { m: [[560, 470, -30, 34], [745, 625, -34, 52], [930, 800, -26, 40], [7000, 7000, 0, 0]], y: [[600, 1240], [540, 1330], [580, 1260], [0, 1]], alvo: [668, 940] };
const NOITE = { claro: '#5a22c4', escuro: '#1a0b3b', letra: '#7f42ec', sombra: '#0d0421', luz: [0.26, 0.32, 1.15, 0.8] };
const LILAS = { claro: '#cbb6fa', escuro: '#b9a0f0', letra: '#ab8dec', sombra: '#54339e', luz: [0.35, 0.3, 1, 0.5] };
const CENAS = [
  { id: 'fera', foto: 'frente', ...NOITE, letra: '#6f35dc', palavra: 'FERA', para: 0.5, abre: DIAGONAL },
  { id: 'costas', foto: 'costas', ...LILAS, palavra: null, nick: '#fffcff', para: 1.7, perto: 1.2, abre: GARRAS },
  { id: 'ouro', foto: 'ofrente', claro: '#f0c561', escuro: '#d9a43c', letra: '#fbdc8c', sombra: '#7a4a0c', luz: [0.3, 0.28, 1, 0.55], palavra: 'OURO', para: 1, abre: RASGAO },
  { id: 'ouro-costas', foto: 'ocostas', claro: '#4a1f86', escuro: '#1c0a3a', letra: '#d7a544', sombra: '#0d0421', luz: [0.7, 0.3, 1.1, 0.8], palavra: null, nick: '#fff3d2', para: 1.3, abre: vira(GARRAS) },
  { id: 'moletom', foto: 'mcostas', claro: '#8a4bff', escuro: '#6a2be0', letra: '#a677ff', sombra: '#2b0c74', luz: [0.3, 0.3, 1, 0.6], palavra: 'NASH', para: 1, abre: TRES },
  { id: 'capuz', foto: 'mfrente', ...LILAS, palavra: 'MOB', para: 1, capuz: [709, 318, 100, 190] },
  { id: 'time', final: true, ...NOITE, luz: [0.5, 0.35, 1.1, 0.8], palavra: null, para: 1 },
];
const PASSA = 3.1; let fita = 0; // em "passos" de rolagem
for (const c of CENAS) { c.inicio = fita; fita += c.para + (c.perto ?? 0); c.sai = fita; if (!c.final) fita += PASSA; }
filme.style.setProperty('--passos', fita);
let W = 1, H = 1, brilho = 0, dpr = 1, p = 0, v = 0, alvo = 0, mx = 0, my = 0, ox = 0, oy = 0, vivo = false, antes = 0, gl, U = {};

const imagem = (s) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = s; });
const tex = {}, preso = [];
function prende(u, n) { if (preso[u] === n) return; preso[u] = n; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tex[n] ?? tex.vazio); }
function sobe(n, fonte, mip = true) {
  gl.activeTexture(gl.TEXTURE0 + 15); tex[n] ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
}
const quadro2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// escreve um texto preenchendo a caixa pedida
function enche(x, t, cx, cy, larg, alt, estica) {
  x.font = '900 400px Anybody'; if ('fontStretch' in x) x.fontStretch = estica; x.textAlign = 'center'; x.fillStyle = '#fff';
  const m = x.measureText(t), a = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const sy = Math.min(alt / a, 9), sx = Math.min(larg / l, sy * 1.5); x.save(); x.translate(cx, cy); x.scale(sx, Math.min(sy, sx * 2.6)); x.fillText(t, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.restore();
}
const MAPA = { frente: 'm-frente', ofrente: 'm-frente', costas: 'm-costas', ocostas: 'm-costas', mfrente: 'm-mfrente', mcostas: 'm-mcostas' };
const PAL = {}; // palavras gigantes, uma textura por cena
// abertura: quatro garras gigantes atrás da camisa, na direção dos rasgos da estampa
function garras(x, w, h) {
  const deitado = W > H; x.fillStyle = '#fff';
  const u = deitado ? h : w * 1.15, cx = w * (deitado ? 0.53 : 0.5), cy = h * (deitado ? 0.5 : 0.4); for (const [a, b, d, e, g] of [[0.62, -0.62, -0.95, 0.12, 0.13], [0.86, -0.42, -0.84, 0.5, 0.17], [1.02, -0.14, -0.5, 0.74, 0.16], [1.08, 0.2, -0.02, 0.8, 0.11]]) { const mx = a + (d - a) * 0.42, my = b + (e - b) * 0.42, L = Math.hypot(d - a, e - b), nx = -(e - b) / L, ny = (d - a) / L, q = (k) => [cx + (mx + nx * k) * u, cy + (my + ny * k) * u]; x.beginPath(); x.moveTo(cx + a * u, cy + b * u); x.quadraticCurveTo(...q(0.1 + g), cx + d * u, cy + e * u); x.quadraticCurveTo(...q(0.1 - g), cx + a * u, cy + b * u); x.fill(); }
}
function palavra(c) {
  const t = c.palavra ?? (campo.value.trim() || 'Seu nick').toUpperCase(), e = Math.min(1, 1600 / Math.max(W, H)), [a, x] = quadro2d(W * e, H * e), deitado = W > H;
  if (c === CENAS[0]) garras(x, a.width, a.height);
  else if (c.palavra?.length === 4 && deitado) [...t].forEach((l, i) => enche(x, l, a.width * (0.135 + i * 0.2433), a.height * 0.36, a.width * 0.215, a.height * 0.46, 'normal'));
  else enche(x, t, a.width / 2, a.height * (deitado ? 0.37 : c.palavra ? 0.2 : 0.33), a.width * (c.palavra ? 0.9 : 0.96), a.height * (deitado ? 0.46 : c.palavra ? 0.19 : 0.24), c.palavra ? 'condensed' : 'ultra-condensed');
  sobe((PAL[c.id] ??= `p-${c.id}`), a);
}
function escreve() {
  const n = (campo.value.trim() || 'Seu nick').toUpperCase(); for (const c of CENAS) if (c.nick) palavra(c);
  const [c, y] = quadro2d(1360, 300); y.font = '900 190px Anybody'; y.textBaseline = 'middle'; y.fillStyle = '#fff'; if ('fontStretch' in y) y.fontStretch = 'normal';
  const l = y.measureText(n).width, k = Math.min(1, 1120 / l), letras = [...n]; let u = 680 - (l * k) / 2; // leve arco, como o tecido no ombro
  y.textAlign = 'left'; for (const q of letras) { const g = y.measureText(q).width * k, d = (u + g / 2 - 680) / 680; y.save(); y.translate(u, 140 + d * d * 46); y.rotate(d * 0.07); y.scale(k, 1); y.fillText(q, 0, 0); y.restore(); u += g; }
  sobe('nick', c); acorda();
}
const caixa = (cx, cy, h) => { const w = (h * 1420) / 1480; return [cx - w / 2, cy - h / 2, w, h]; };
let largo = true, FIM = [];
function mede() {
  W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(devicePixelRatio, pequeno ? 1.6 : 1.75); tela.width = W * dpr; tela.height = H * dpr;
  largo = W > 760 || W > H; const h = (W * 1.4 * 1480) / 1420; // celular: a peça cabe na largura; computador: ela passa da tela
  for (const c of CENAS) c.caixa = c.id === 'fera' ? (largo ? caixa(W * 0.53, H * 0.535, H * 1.06) : caixa(W / 2, H * 0.45, h))
    : c.id === 'ouro' ? (largo ? caixa(W * 0.56, H * 0.55, H * 1.06) : caixa(W / 2, H * 0.46, h * 0.94))
    : c.foto?.[0] === 'm' ? (largo ? caixa(W * 0.56, H * 0.53, H * 1.02) : caixa(W / 2, H * 0.44, Math.min(h * 1.12, H * 0.8)))
    : largo ? caixa(W * 0.55, H * 0.52, H * 0.98) : caixa(W / 2, H * 0.43, h * 0.9);
  const q = H < 560 ? 0.78 : 1; FIM = largo ? [caixa(W * 0.5, H * (0.38 - (1 - q) * 0.3), H * 0.72 * q), caixa(W * 0.73, H * (0.375 - (1 - q) * 0.3), H * 0.62 * q), caixa(W * 0.275, H * (0.36 - (1 - q) * 0.3), H * 0.68 * q)] : [caixa(W * 0.5, H * 0.52, h * 0.62), caixa(W * 0.75, H * 0.3, h * 0.5), caixa(W * 0.26, H * 0.28, h * 0.54)];
  for (const c of CENAS) if (c.palavra || c.nick) palavra(c); escreve(); le(true);
}
const chega = (t) => 1 - Math.pow(1 - t, 3);
// câmera de uma cena no instante t: chegando, parada, aproximando e atravessando
function camera(c, t) {
  const [x, y, w, h] = c.caixa ?? [0, 0, W, H], em = (a, b) => [x + (a / 1420) * w, y + (b / 1480) * h], C = [W / 2, H / 2];
  const entra = c === CENAS[0] ? 1 : chega(trecho(t, c.inicio - 1.75, c.inicio + 0.25)); let z = mix(0.6, 1, entra), [fx, fy] = C;
  if (c.final) return [z, fx, fy];
  if (c.perto) { const d = suave(trecho(t, c.inicio + 1.1, c.sai - 0.2)), f = largo ? em(600, 800) : em(720, 960); z *= mix(1, largo ? 1.62 : 1.18, d); fx = mix(fx, f[0], d); fy = mix(fy, f[1], d); }
  const corta = trecho(t, c.sai, c.sai + 1.5), passa = trecho(t, c.sai + 1.05, c.sai + PASSA), f = em(...(c.capuz ?? c.abre.alvo)), d = suave(lim(corta * (c.capuz ? 0.8 : 0.45) + passa * 0.8));
  z *= mix(1, c.capuz ? 1.9 : 1.14, suave(corta)) * Math.pow(c.capuz ? 9 : 4.4, passa * passa);
  return [z, mix(fx, f[0], d), mix(fy, f[1], d)];
}
function desenha() {
  const t = p * fita; let i = CENAS.length - 1; while (i > 0 && t < CENAS[i - 1].sai + PASSA) i--;
  const a = CENAS[i], b = CENAS[i + 1] ?? a, par = [a, b], corta = i === CENAS.length - 1 ? 0 : suave(trecho(t, a.sai, a.sai + 1.5)), abre = i === CENAS.length - 1 ? 0 : Math.pow(trecho(t, a.sai + (a.capuz ? 0.5 : 1.05), a.sai + PASSA), 1.6);
  const px = ox * W * 0.003, py = oy * H * 0.003, cams = par.flatMap((c) => { const [z, x, y] = camera(c, t); return [z, x + px, y + py]; }), v3 = (n, f) => gl.uniform3fv(U[n], par.flatMap(f)), g = a.abre ?? GARRAS;
  par.forEach((c, k) => { prende(k, c.foto ?? 'vazio'); prende(2 + k, PAL[c.id] ?? 'vazio'); }); prende(4, 'nick'); prende(5, 'frente'); prende(6, 'ofrente'); prende(7, 'mfrente');
  par.forEach((c, k) => prende(8 + k, MAPA[c.foto] ?? 'vazio')); const vy = lim(v * fita * 0.22, -1, 1) * (pequeno ? 1 : 0.5); // no celular a profundidade vem da rolagem
  gl.uniform2f(U.olho, ox, lim(oy + vy, -1.2, 1.2)); gl.uniform1f(U.pontos, brilho); gl.uniform2fv(U.luz, par.flatMap((c, k) => { const [x, y, w, h] = c.caixa ?? [0, 0, W, H], [z, cx, cy] = cams.slice(k * 3); return [(((ox + 1) / 2 * W - W / 2) / z + cx - x) / w, (((oy + 1) / 2 * H - H / 2) / z + cy - y) / h]; }));
  v3('claro', (c) => cor(c.claro)); v3('fundo_', (c) => cor(c.escuro)); v3('letra', (c) => cor(c.letra)); v3('sombra_', (c) => cor(c.sombra)); v3('corNick', (c) => cor(c.nick ?? '#ffffff'));
  gl.uniform4fv(U.foco, par.flatMap((c) => c.luz)); gl.uniform1iv(U.temNick, par.map((c) => (c.nick ? 1 : 0))); gl.uniform1iv(U.final_, par.map((c) => (c.final ? 1 : 0)));
  gl.uniform4fv(U.lugar, par.flatMap((c) => c.caixa)); gl.uniform4fv(U.lugarFim, FIM.flat()); gl.uniform4fv(U.M, g.m.flat()); gl.uniform2fv(U.Y, g.y.flat()); gl.uniform4fv(U.boca, a.capuz ?? [0, 0, 1, 1]); gl.uniform1i(U.tipo, a.capuz ? 1 : 0);
  gl.uniform3fv(U.cam, cams); gl.uniform1f(U.corte, corta); gl.uniform1f(U.abre, abre); gl.uniform2f(U.tela, W, H); gl.uniform1f(U.dpr, dpr);
  gl.viewport(0, 0, tela.width, tela.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  for (const f of falas) { const c = CENAS.find((q) => q.id === f.dataset.cena), detalhe = f.dataset.perto !== undefined, de = c === CENAS[0] ? -9 : detalhe ? c.sai - 0.95 : c.inicio - 0.35, ate = c.final ? 1e3 : detalhe || !c.perto ? c.sai + 0.25 : c.sai - c.perto - 0.1, o = Math.min(trecho(t, de, de + 0.55), 1 - trecho(t, ate, ate + 0.5)); f.style.opacity = Math.max(o, 0.001); f.inert = o < 0.3; f.style.transform = `translateY(${((t < ate ? 1 - o : o - 1) * 26).toFixed(1)}px)`; }
}
// desenha as passagens uma vez, em um pixel, para a placa de vídeo não travar na primeira vez que elas aparecem
function aquece() {
  if (!U.cam || W === 1) return; const guarda = p; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1);
  for (const c of CENAS) { p = (c.sai + 1.6) / fita; if (p < 1) desenha(); } gl.disable(gl.SCISSOR_TEST); p = guarda;
}
function le(ja) { alvo = lim(scrollY / (filme.offsetHeight - palco.offsetHeight)); if (ja === true && !vivo && antes === 0) p = alvo; acorda(); }
function acorda() { if (!vivo && gl) { vivo = true; antes = performance.now(); requestAnimationFrame(passo); } }
function passo(t) {
  const dt = Math.min(40, Math.max(1, t - antes)) / 1000; antes = t;
  if (calmo.matches) { p = alvo; v = 0; ox = oy = brilho = 0; } else {
    // mola sem balanço: segue a rolagem com peso, sem degraus
    const w = 9.5; let resta = dt; while (resta > 0) { const h = Math.min(resta, 0.008); v += ((alvo - p) * w * w - 2 * w * v) * h; p += v * h; resta -= h; }
    ox += (mx - ox) * (1 - Math.exp(-dt * 4)); oy += (my - oy) * (1 - Math.exp(-dt * 4)); brilho += ((tocou ? 1 : 0) - brilho) * (1 - Math.exp(-dt * 3));
  }
  const parado = Math.abs(alvo - p) < 0.00008 && Math.abs(v) < 0.0004 && Math.abs(mx - ox) + Math.abs(my - oy) + Math.abs((tocou ? 1 : 0) - brilho) < 0.004;
  if (parado) { p = alvo; v = 0; vivo = false; } else requestAnimationFrame(passo);
  desenha();
}
let tocou = false; addEventListener('scroll', le, { passive: true });
document.addEventListener('pointerleave', () => { mx = my = 0; tocou = false; acorda(); });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { tocou = true; mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; acorda(); } }, { passive: true });
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); scrollTo({ top: ((CENAS.find((c) => c.id === a.hash.slice(1))?.inicio ?? 0) + 0.3) / fita * (filme.offsetHeight - palco.offsetHeight) * (a.hash === '#fera' ? 0 : 1), behavior: calmo.matches ? 'auto' : 'smooth' }); });
try { campo.value = localStorage.getItem('nash-nick') ?? ''; } catch {}
campo.addEventListener('input', () => { escreve(); try { localStorage.setItem('nash-nick', campo.value); } catch {} });
campo.form.addEventListener('submit', (e) => { e.preventDefault(); campo.blur(); });

try {
  gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  const prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(prog, o); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['cam', 'lugar', 'lugarFim', 'corte', 'abre', 'tela', 'dpr', 'tipo', 'claro', 'fundo_', 'letra', 'sombra_', 'corNick', 'foco', 'temNick', 'final_', 'M', 'Y', 'boca', 'olho', 'pontos', 'luz']) U[n] = gl.getUniformLocation(prog, n);
  ['foto0', 'foto1', 'palavra0', 'palavra1', 'nick', 'fim0', 'fim1', 'fim2', 'mapa0', 'mapa1'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i));
  sobe('vazio', quadro2d(1, 1)[0], false);
  const g = pequeno ? '-p' : '', baixa = (n, t = g) => imagem(`i/${n}${t}.webp?v=2`).then((i) => { sobe(n, i); preso.length = 0; aquece(); acorda(); });
  await Promise.all([baixa('frente'), baixa('m-frente', ''), document.fonts.load('900 40px Anybody')]); new ResizeObserver(mede).observe(palco); mede(); document.body.classList.add('pronto');
  for (const n of ['costas', 'ofrente', 'ocostas', 'mcostas', 'mfrente']) { if (!tex[MAPA[n]]) await baixa(MAPA[n], ''); await baixa(n); } // na ordem em que aparecem
} catch (e) { console.error(e); gl = null; document.body.classList.add('semgl'); falas[0].style.cssText = 'opacity:1'; }
