# Uniforme da NASH-MOB

Página do uniforme em 3D: camisa principal, camisa reserva e moletom, com o nick do jogador nas costas.

Site estático, sem build. Para ver no computador:

```
python -m http.server 8391
```

e abra http://localhost:8391.

- `index.html`: textos e seções
- `estilo.css`: visual, incluindo celular
- `uniforme.js`: cena 3D, rolagem, mouse e nick
- `roupa.js`: trama do tecido e balanço leve
- `modelos/`: peças prontas, geradas por `ferramentas/`
- `texturas/`: estampas das peças. As que terminam em `_p` são as versões de 1024 px usadas no celular
- `imagens/`: as que terminam em `-p` são as versões menores

Ao trocar uma estampa ou imagem, troque também a versão pequena.

## Modelos 3D

Os modelos são adaptações, com estampa da NASH-MOB, de obras sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

- Camisa: [Paris Saint-Germain x Jordan Home Stadium Kit](https://sketchfab.com/3d-models/1d43be1db93143ea8cc35bb5fb339ad1), de PROXY
- Moletom: [Hoodie](https://sketchfab.com/3d-models/hoodie-97611a53e3b846f69e0655b210f72b2f), de Virtual Pandora

Os arquivos vieram do acervo [Objaverse](https://huggingface.co/datasets/allenai/objaverse). Só a forma foi usada; estampas e texturas originais ficaram de fora.

## Refazer as peças

Precisa de Node, Python com Pillow e do Edge instalado. Os originais vão em `ferramentas/glb/psg.glb` e `ferramentas/glb/pandora.glb`.

```
cd ferramentas
npm install
node prepara2.mjs camisa
node prepara2.mjs moletom
```

Com `node srv.mjs` aberto em outro terminal:

- `bash estampas.sh` redesenha as estampas de `estampas.html`
- `bash album.sh` refaz as fotos das seções Conjunto e De perto
