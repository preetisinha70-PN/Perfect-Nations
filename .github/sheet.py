import glob,base64,io
from PIL import Image
for p in sorted(glob.glob('out/*.png')):
    try: m=Image.open(p).convert('RGB')
    except Exception as e: print('BAD',p,e); continue
    m=m.resize((400,int(400*m.height/m.width))); b=io.BytesIO(); m.save(b,'JPEG',quality=70)
    d=base64.b64encode(b.getvalue()).decode()
    for i in range(0,len(d),4000): print('IMG',p.split('/')[-1][:-4],d[i:i+4000])
