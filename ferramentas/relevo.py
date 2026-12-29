# converte os mapas de relevo gerados por costura.mjs
from PIL import Image
for n in ['camisa', 'casaco', 'calca']:
    for l in 'fb':
        Image.open(f'relevo-{n}-{l}.pgm').save(f'../texturas/{n}_{l}_relevo.webp', quality=80, method=6)
