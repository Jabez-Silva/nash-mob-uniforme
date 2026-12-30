# Uniforme da NASH-MOB

Página de lançamento do uniforme: camisa principal, camisa reserva (`ouro` no código) e moletom, numa cena contínua guiada pela rolagem. O nick digitado aparece nas costas das camisas.

Site estático, sem build. Para ver no computador:

```
python -m http.server 8391
```

e abra http://localhost:8391.

- `index.html`: textos
- `fera.css`: visual, incluindo celular
- `fera.js`: ordem das cenas, rolagem, menu e nick
- `cena.glsl.js`: rasgo do tecido, passagem pelo capuz, perspectiva e luz do cursor (WebGL2)
- `i/`: fotos das peças. As que terminam em `-p` são as versões de celular; ao trocar uma foto, troque as duas e aumente o `?v=` em `fera.js` e `index.html`. As que começam com `m-` são mapas de direção e profundidade do tecido, alinhados às fotos
- `f/`: fontes Anybody e Instrument Sans (SIL Open Font License)
- `imagens/`: ícone, bandeiras e peças de transmissão da versão anterior, que não aparecem na página atual (só o ícone é usado)

A versão anterior, com as peças em 3D ao vivo, está no commit `2b1a4af`.

## Modelos 3D

As fotos foram feitas a partir de adaptações, com estampa da NASH-MOB, de obras sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O crédito também está no fim da página e precisa continuar lá.

- Camisas: [BATANG PINOY](https://sketchfab.com/3d-models/batang-pinoy-775030800f694325afa11bf0a2be67b3), de Sev
- Moletom: [Hoodie](https://sketchfab.com/3d-models/hoodie-97611a53e3b846f69e0655b210f72b2f), de Virtual Pandora
