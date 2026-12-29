node foto.mjs http://127.0.0.1:8393/ferramentas/estampas.html e.png 1920 960 "/*sem*/await new Promise(r=>setTimeout(r,500));const o={};for(const[k,c]of Object.entries(saidas))o[k]=c.toDataURL('image/webp',.93);return o" > e.json
python - <<'P'
import json,base64,io
from PIL import Image
t=open('e.json',encoding='utf-8').read();i=t.index('{');
if i: print(t[:min(i,600)])
o=json.loads(t[i:]);W=Image.new('RGB',(2000,1000))
for k,(n,d) in enumerate(o.items()):
    im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB');im.save(f'../texturas/{n}.webp',quality=88,method=5);im.resize((1024,1024),Image.LANCZOS).save(f'../texturas/{n}_p.webp',quality=84,method=5);W.paste(im.resize((500,500)),((k//2)*500,(k%2)*500))
W.save('e.png')
P
