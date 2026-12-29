// Tecido na placa de vídeo: trama, canelado e um balanço bem leve.
import { Vector2, Vector3 } from './vendor/three.min.js?v=4';

// Um balanço por peça: a mola guarda o atraso da barra e das mangas.
export class Balanco {
  constructor() { this.u = { bal: { value: new Vector3() }, tempo: { value: 0 }, vento: { value: 0 } }; this.v = new Vector3(); this.novo = true; }
  anda(dt, { x = 0, z = 0, giro = 0, vento = 0 }) {
    const b = this.u.bal.value, v = this.v;
    if (this.novo) { b.set(0, 0, 0); v.set(0, 0, 0); this.novo = false; }
    for (const [e, alvo] of [['x', x], ['y', giro], ['z', z]]) { v[e] += ((alvo - b[e]) * 70 - v[e] * 11) * dt; b[e] += v[e] * dt; }
    this.u.tempo.value += dt; this.u.vento.value = vento;
  }
}

export function veste(material, balanco, trama) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, balanco.u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 extra; uniform vec3 bal; uniform float tempo, vento; varying vec3 vFio;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float solto_ = extra.y; vFio = vec3(uv, extra.z);
{ float g_ = bal.y * solto_, c_ = cos(g_), s_ = sin(g_); transformed.xz = mat2(c_, -s_, s_, c_) * transformed.xz;
  transformed.xz += bal.xz * solto_;
  float o_ = sin(tempo * 1.3 + position.x * 7. + position.y * 5.) + .6 * sin(tempo * 2.1 - position.x * 11. + position.z * 9.);
  transformed += normal * o_ * vento * solto_; }`);
    if (!trama) return;
    s.uniforms.trama = { value: trama.mapa }; s.uniforms.tramaR = { value: new Vector2(trama.repete, trama.forca) };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D trama; uniform vec2 tramaR; varying vec3 vFio;
float altura_(vec2 p) { float r = step(.2, vFio.z) * step(vFio.z, .8); float some = clamp(1.6 - fwidth(p.x) * tramaR.x * 2.2, 0., 1.);
  return mix(texture2D(trama, p * tramaR.x).x, mix(.5, .5 + .5 * sin(p.x * tramaR.x * 9.), some) * 2.6, r); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb *= mix(.86, 1.04, clamp(altura_(vFio.xy), 0., 1.));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float h_ = altura_(vFio.xy); vec2 d_ = vec2(altura_(vFio.xy + dFdx(vFio.xy)) - h_, altura_(vFio.xy + dFdy(vFio.xy)) - h_) * tramaR.y * .001;
  vec3 a_ = dFdx(-vViewPosition), b_ = dFdy(-vViewPosition), r1_ = cross(b_, normal), r2_ = cross(normal, a_); float e_ = dot(a_, r1_) * faceDirection;
  normal = normalize(abs(e_) * normal - sign(e_) * (d_.x * r1_ + d_.y * r2_)); }`);
  };
  material.customProgramCacheKey = () => (trama ? 'fio' : 'liso');
  return material;
}
