node fotos.mjs '{"camisa":["camisa",-0.3,1640,1640,0,0,1.15],"branca":["branca",3.45,1640,1640,0,0,1.15],"moletom":["moletom",0.3,1640,1640,0,0,0.95],"garras":["camisa",-0.55,1400,1260,0.0,-0.5,2.3],"peito":["camisa",0.12,1200,800,0,0.45,2.5],"capuz":["moletom",0.35,1000,1000,0,0.72,2.5],"costas":["branca",3.3,1000,1000,0,0.5,2.6]}'
python - <<'P'
from PIL import Image
D='../imagens/'
for n in ['camisa','branca','moletom']:
    i=Image.open(f'est-{n}.png').convert('RGBA');i=i.crop(i.getbbox());w=720;h=round(i.height*w/i.width);i=i.resize((w,h),Image.LANCZOS);i.save(D+f'peca-{n}.webp',quality=86,method=6);print(n,i.size)
    if n=='camisa': i.save(D+'camisa-principal-frente.webp',quality=86)
for n in ['garras','peito','capuz','costas']: Image.open(f'est-{n}.png').convert('RGBA').save(D+f'perto-{n}.webp',quality=84,method=6)
P
