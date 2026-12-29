node fotos.mjs '{"camisa":["camisa",-0.24,1640,1640,0,0,1.18],"branca":["branca",-0.32,1640,1640,0,0,1.18],"casaco":["casaco",-0.28,1640,1640,0,0,1.18],"calca":["calca",-0.42,1640,1640,0,0,0.98]}' &
node fotos.mjs '{"garras":["camisa",-0.72,1400,1260,0.0,-0.56,2.7],"peito":["camisa",-0.16,1200,800,0.1,0.34,2.7],"gola":["casaco",-0.42,1000,1000,-0.05,0.86,2.9],"punho":["casaco",-0.75,1000,1000,0.62,-0.66,3.0]}' & wait
python - <<'P'
from PIL import Image
D='../imagens/'
for n in ['camisa','branca','casaco','calca']:
    i=Image.open(f'est-{n}.png').convert('RGBA');b=i.getbbox();i=i.crop(b);h=980 if n=='calca' else 800;w=round(i.width*h/i.height);i=i.resize((w,h),Image.LANCZOS);i.save(D+f'peca-{n}.webp',quality=86,method=6);print(n,i.size)
    if n=='camisa': i.save(D+'camisa-principal-frente.webp',quality=86)
for n in ['garras','peito','gola','punho']: Image.open(f'est-{n}.png').convert('RGBA').save(D+f'perto-{n}.webp',quality=84,method=6)
P
