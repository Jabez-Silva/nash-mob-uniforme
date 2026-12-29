# Uniforme da NASH-MOB

Página do uniforme em 3D: camisa principal, camisa reserva, casaco e calça, com o nick do jogador nas costas.

Site estático, sem build. Para ver no computador:

```
python -m http.server 8391
```

e abra http://localhost:8391.

- `index.html`: textos e seções
- `estilo.css`: visual, incluindo celular
- `uniforme.js`: cena 3D, rolagem e nick
- `texturas/`: estampas das peças. As que terminam em `_p` são as versões de 1024 px usadas no celular
- `imagens/`: as que terminam em `-p` são as versões menores

Ao trocar uma estampa ou imagem, troque também a versão pequena.
