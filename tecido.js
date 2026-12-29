// Tecido em tempo real. Cada peça tem algumas centenas de pontos ("ossos") ligados entre si;
// eles sentem o giro, o mouse e o vento, e a placa de vídeo faz a malha inteira acompanhar.
import * as T from './vendor/three.min.js?v=2';

const PASSO = 1 / 120;

export class Tecido {
  constructor(d) {
    this.n = d.r.length / 3; this.r = d.r; this.nr = d.n; this.liga = d.liga;
    const n = this.n;
    this.x = Float32Array.from(d.r); this.v = new Float32Array(3 * n); this.g = Float32Array.from(d.r); this.ant = Float32Array.from(d.r);
    this.q = new Float32Array(4 * n); for (let i = 0; i < n; i++) this.q[4 * i + 3] = 1;
    this.solto = Float32Array.from(d.solto, (v) => v / 255);
    // perto dos ombros o tecido é firme; na barra e nas mangas ele é solto
    this.mola = this.solto.map((s) => 2600 * Math.pow(1 - s, 3) + 60 + 170 * (1 - s));
    this.freio = this.mola.map((k) => 2 * 0.32 * Math.sqrt(k));
    const m = this.liga.length / 2; this.comp = new Float32Array(m);
    const viz = Array.from({ length: n }, () => []);
    for (let k = 0; k < m; k++) {
      const a = this.liga[2 * k], b = this.liga[2 * k + 1];
      this.comp[k] = Math.hypot(d.r[3 * a] - d.r[3 * b], d.r[3 * a + 1] - d.r[3 * b + 1], d.r[3 * a + 2] - d.r[3 * b + 2]);
      viz[a].push(b); viz[b].push(a);
    }
    this.vi = new Uint16Array(n + 1); viz.forEach((v, i) => (this.vi[i + 1] = this.vi[i] + v.length)); this.vz = Uint16Array.from(viz.flat());
    this.dados = new Float32Array(12 * n);
    this.mapa = new T.DataTexture(this.dados, 3, n, T.RGBAFormat, T.FloatType); this.mapa.minFilter = this.mapa.magFilter = T.NearestFilter;
    this.resto = 0; this.tempo = Math.random() * 50; this.novo = true;
    this.ossos();
  }
  // M: rotação 3x3 da peça (linhas). f: { vento, rajada: {x,y,vx,vy,forca}, ax, ay }
  anda(dt, M, f) {
    const { n, r, g, x, v, ant, nr, solto, mola, freio, liga, comp } = this;
    for (let i = 0; i < n; i++) {
      const a = r[3 * i], b = r[3 * i + 1], c = r[3 * i + 2];
      g[3 * i] = M[0] * a + M[1] * b + M[2] * c; g[3 * i + 1] = M[3] * a + M[4] * b + M[5] * c; g[3 * i + 2] = M[6] * a + M[7] * b + M[8] * c;
    }
    if (this.novo) { this.novo = false; x.set(g); ant.set(g); v.fill(0); this.ossos(); return; }
    // o corpo leva a maior parte do giro; o resto vira atraso do tecido
    for (let i = 0; i < n; i++) { const leva = 1 - 0.5 * solto[i]; for (let k = 3 * i; k < 3 * i + 3; k++) { x[k] += (g[k] - ant[k]) * leva; } }
    ant.set(g);
    this.resto = Math.min(this.resto + dt, PASSO * 5);
    const j = f.rajada;
    while (this.resto >= PASSO) {
      this.resto -= PASSO; this.tempo += PASSO; const t = this.tempo;
      const sopro = f.vento * (0.65 + 0.35 * Math.sin(t * 0.53) * Math.sin(t * 0.31 + 1));
      for (let i = 0; i < n; i++) {
        const s = solto[i]; if (s < 0.02) { x[3 * i] = g[3 * i]; x[3 * i + 1] = g[3 * i + 1]; x[3 * i + 2] = g[3 * i + 2]; continue; }
        const a = 3 * i, px = x[a], py = x[a + 1], pz = x[a + 2], k = mola[i], c = freio[i];
        // vento: ondas que correm pelo tecido
        const o = Math.sin(px * 7 + py * 4.3 - t * 2.1) + 0.6 * Math.sin(pz * 9 - py * 8.1 + t * 3.3) + 0.35 * Math.sin(px * 17 + t * 5.2);
        let fx = sopro * s * (o * 0.55 + Math.sin(t * 1.1) * 0.9) + f.ax * s, fy = f.ay * s, fz = sopro * s * (o + Math.sin(t * 0.8 + px * 3) * 0.8);
        if (j.forca > 0.01) {
          const dx = px - j.x, dy = py - j.y, w = Math.exp(-(dx * dx + dy * dy) / 0.034) * j.forca * s * (pz > -0.02 ? 1 : 0.35);
          fx += j.vx * w * 13; fy += j.vy * w * 9; fz -= Math.hypot(j.vx, j.vy) * w * 12;
        }
        v[a] += (k * (g[a] - px) - c * v[a] + fx) * PASSO; v[a + 1] += (k * (g[a + 1] - py) - c * v[a + 1] + fy) * PASSO; v[a + 2] += (k * (g[a + 2] - pz) - c * v[a + 2] + fz) * PASSO;
        x[a] = px + v[a] * PASSO; x[a + 1] = py + v[a + 1] * PASSO; x[a + 2] = pz + v[a + 2] * PASSO;
      }
      for (let q = 0; q < comp.length; q++) {
        const a = 3 * liga[2 * q], b = 3 * liga[2 * q + 1], sa = solto[liga[2 * q]], sb = solto[liga[2 * q + 1]], w = sa + sb; if (w < 0.05) continue;
        const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, e = ((l - comp[q]) / l) * 0.42 / w, ea = e * sa, eb = e * sb;
        x[a] += dx * ea; x[a + 1] += dy * ea; x[a + 2] += dz * ea; x[b] -= dx * eb; x[b + 1] -= dy * eb; x[b + 2] -= dz * eb;
        const u = 0.5 / PASSO; v[a] += dx * ea * u; v[a + 1] += dy * ea * u; v[a + 2] += dz * ea * u; v[b] -= dx * eb * u; v[b + 1] -= dy * eb * u; v[b + 2] -= dz * eb * u;
      }
      // o corpo invisível não deixa o tecido entrar, nem voar longe demais
      for (let i = 0; i < n; i++) {
        const a = 3 * i, N0 = nr[a], N1 = nr[a + 1], N2 = nr[a + 2], nx = M[0] * N0 + M[1] * N1 + M[2] * N2, ny = M[3] * N0 + M[4] * N1 + M[5] * N2, nz = M[6] * N0 + M[7] * N1 + M[8] * N2;
        let dx = x[a] - g[a], dy = x[a + 1] - g[a + 1], dz = x[a + 2] - g[a + 2]; const dn = dx * nx + dy * ny + dz * nz, lim = -0.004 - 0.022 * solto[i];
        if (dn < lim) { const e = lim - dn, vn = v[a] * nx + v[a + 1] * ny + v[a + 2] * nz; dx += nx * e; dy += ny * e; dz += nz * e; if (vn < 0) { v[a] -= vn * nx; v[a + 1] -= vn * ny; v[a + 2] -= vn * nz; } }
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz), mx = 0.002 + 0.11 * solto[i], f2 = l > mx ? mx / l : 1;
        if (f2 < 1) { v[a] *= 0.9; v[a + 1] *= 0.9; v[a + 2] *= 0.9; }
        x[a] = g[a] + dx * f2; x[a + 1] = g[a + 1] + dy * f2; x[a + 2] = g[a + 2] + dz * f2;
      }
    }
    this.ossos();
  }
  // rotação de cada osso a partir dos vizinhos (extração iterativa de Müller) e envio para a GPU
  ossos() {
    const { n, r, x, q, vi, vz, dados: D } = this;
    for (let i = 0; i < n; i++) {
      const a = 3 * i; let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
      for (let k = vi[i]; k < vi[i + 1]; k++) {
        const b = 3 * vz[k], X = x[b] - x[a], Y = x[b + 1] - x[a + 1], Z = x[b + 2] - x[a + 2], u = r[b] - r[a], w = r[b + 1] - r[a + 1], z = r[b + 2] - r[a + 2];
        a00 += X * u; a01 += X * w; a02 += X * z; a10 += Y * u; a11 += Y * w; a12 += Y * z; a20 += Z * u; a21 += Z * w; a22 += Z * z;
      }
      let q0 = q[4 * i], q1 = q[4 * i + 1], q2 = q[4 * i + 2], q3 = q[4 * i + 3], m;
      for (let it = 0; it < 4; it++) {
        m = matriz(q0, q1, q2, q3);
        // A tem colunas em repouso; m tem colunas da rotação atual
        const c0 = [a00, a10, a20], c1 = [a01, a11, a21], c2 = [a02, a12, a22];
        let ox = m[3] * c0[2] - m[6] * c0[1] + m[4] * c1[2] - m[7] * c1[1] + m[5] * c2[2] - m[8] * c2[1];
        let oy = m[6] * c0[0] - m[0] * c0[2] + m[7] * c1[0] - m[1] * c1[2] + m[8] * c2[0] - m[2] * c2[2];
        let oz = m[0] * c0[1] - m[3] * c0[0] + m[1] * c1[1] - m[4] * c1[0] + m[2] * c2[1] - m[5] * c2[0];
        const de = Math.abs(m[0] * c0[0] + m[3] * c0[1] + m[6] * c0[2] + m[1] * c1[0] + m[4] * c1[1] + m[7] * c1[2] + m[2] * c2[0] + m[5] * c2[1] + m[8] * c2[2]) + 1e-9;
        ox /= de; oy /= de; oz /= de; const w = Math.hypot(ox, oy, oz); if (w < 1e-4) break;
        const s = Math.sin(w / 2) / w, h0 = ox * s, h1 = oy * s, h2 = oz * s, h3 = Math.cos(w / 2);
        const p0 = h3 * q0 + h0 * q3 + h1 * q2 - h2 * q1, p1 = h3 * q1 - h0 * q2 + h1 * q3 + h2 * q0, p2 = h3 * q2 + h0 * q1 - h1 * q0 + h2 * q3, p3 = h3 * q3 - h0 * q0 - h1 * q1 - h2 * q2, l = Math.hypot(p0, p1, p2, p3);
        q0 = p0 / l; q1 = p1 / l; q2 = p2 / l; q3 = p3 / l;
      }
      q[4 * i] = q0; q[4 * i + 1] = q1; q[4 * i + 2] = q2; q[4 * i + 3] = q3; m = matriz(q0, q1, q2, q3);
      for (let k = 0; k < 3; k++) { const o = 12 * i + 4 * k; D[o] = m[3 * k]; D[o + 1] = m[3 * k + 1]; D[o + 2] = m[3 * k + 2]; D[o + 3] = x[a + k] - (m[3 * k] * r[a] + m[3 * k + 1] * r[a + 1] + m[3 * k + 2] * r[a + 2]); }
    }
    this.mapa.needsUpdate = true;
  }
  // gira os ossos junto quando a peça dá um salto grande de ângulo
  gira(ang) { const s = Math.sin(ang / 2), c = Math.cos(ang / 2), q = this.q; for (let i = 0; i < 4 * this.n; i += 4) { const [a, b, d, e] = [q[i], q[i + 1], q[i + 2], q[i + 3]]; q[i] = c * a + s * d; q[i + 1] = c * b + s * e; q[i + 2] = c * d - s * a; q[i + 3] = c * e - s * b; } }
}
const mt = new Float64Array(9);
function matriz(x, y, z, w) {
  mt[0] = 1 - 2 * (y * y + z * z); mt[1] = 2 * (x * y - z * w); mt[2] = 2 * (x * z + y * w); mt[3] = 2 * (x * y + z * w); mt[4] = 1 - 2 * (x * x + z * z); mt[5] = 2 * (y * z - x * w); mt[6] = 2 * (x * z - y * w); mt[7] = 2 * (y * z + x * w); mt[8] = 1 - 2 * (x * x + y * y);
  return mt;
}

// ensina um material a seguir os ossos e a mostrar a trama por cima do relevo das costuras
export function veste(material, tecido, trama) {
  material.onBeforeCompile = (s) => {
    s.uniforms.ossos = { value: tecido.mapa };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D ossos; attribute vec4 osso; attribute vec4 peso;
      vec4 fio(int l){ return texelFetch(ossos, ivec2(l,int(osso.x)),0)*peso.x + texelFetch(ossos, ivec2(l,int(osso.y)),0)*peso.y + texelFetch(ossos, ivec2(l,int(osso.z)),0)*peso.z + texelFetch(ossos, ivec2(l,int(osso.w)),0)*peso.w; }`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vec4 f0=fio(0), f1=fio(1), f2=fio(2);')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(dot(f0.xyz,normal),dot(f1.xyz,normal),dot(f2.xyz,normal)));')
      .replace('#include <begin_vertex>', 'vec4 p1=vec4(position,1.); vec3 transformed = vec3(dot(f0,p1),dot(f1,p1),dot(f2,p1));');
    if (trama) {
      s.uniforms.trama = { value: trama.mapa }; s.uniforms.tramaF = { value: trama.forca }; s.uniforms.tramaR = { value: trama.repete };
      s.fragmentShader = s.fragmentShader.replace('#include <bumpmap_pars_fragment>', `uniform sampler2D bumpMap; uniform float bumpScale; uniform sampler2D trama; uniform float tramaF, tramaR;
        vec2 dHdxy_fwd() { vec2 a = dFdx(vBumpMapUv), b = dFdy(vBumpMapUv); vec2 t = vBumpMapUv*tramaR;
          float h = texture2D(bumpMap, vBumpMapUv).x*bumpScale + texture2D(trama, t).x*tramaF;
          return vec2(texture2D(bumpMap, vBumpMapUv+a).x*bumpScale + texture2D(trama, t+a*tramaR).x*tramaF - h, texture2D(bumpMap, vBumpMapUv+b).x*bumpScale + texture2D(trama, t+b*tramaR).x*tramaF - h); }
        vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
          vec3 sx = normalize(dFdx(surf_pos)), sy = normalize(dFdy(surf_pos)), R1 = cross(sy, surf_norm), R2 = cross(surf_norm, sx);
          float det = dot(sx, R1)*faceDirection; vec3 g = sign(det)*(dHdxy.x*R1 + dHdxy.y*R2); return normalize(abs(det)*surf_norm - g); }`)
        .replace('#include <map_fragment>', '#include <map_fragment>\n float fio_ = texture2D(trama, vMapUv*tramaR).x; diffuseColor.rgb *= mix(0.82, 1.05, fio_) * (1. + (texture2D(bumpMap, vMapUv).x - .5)*1.1);');
    }
  };
  material.customProgramCacheKey = () => (trama ? 'tecido' : 'sombra');
  return material;
}
