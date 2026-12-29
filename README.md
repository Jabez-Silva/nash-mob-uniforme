# Uniforme da NASH-MOB

Página do uniforme em 3D: camisa principal, camisa reserva, casaco e calça, com o nick do jogador nas costas.

Site estático, sem build. Para ver no computador:

```
python -m http.server 8391
```

e abra http://localhost:8391.

- `index.html`: textos e seções
- `estilo.css`: visual, incluindo celular
- `uniforme.js`: cena 3D, rolagem, mouse e nick
- `tecido.js`: movimento do tecido em tempo real
- `modelos/`: peças prontas, geradas por `ferramentas/`
- `texturas/`: estampas das peças. As que terminam em `_p` são as versões de 1024 px usadas no celular
- `imagens/`: as que terminam em `-p` são as versões menores

Ao trocar uma estampa ou imagem, troque também a versão pequena.

## Refazer as peças

`ferramentas/costura.mjs` costura os moldes, veste num manequim invisível e simula o caimento. Precisa de Node e de Python com Pillow:

```
cd ferramentas
npm install
npm run pecas
```

`texturas/*_relevo.webp` guarda costuras, punhos e zíper.

Com `node srv.mjs` aberto em outro terminal (usa o Edge instalado):

- `bash estampas.sh` redesenha as estampas de `estampas.html`
- `bash album.sh` refaz as fotos das seções Conjunto e De perto
