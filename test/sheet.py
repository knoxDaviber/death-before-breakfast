import sys
from PIL import Image
# sheet.py out.png WIDTH file[:cropwidth] ... : lay screenshots side by side for one look
out,W=sys.argv[1],int(sys.argv[2]); x=y=h=0; S=[]
for a in sys.argv[3:]:
    f,_,cw=a.partition(':'); im=Image.open(f).convert('RGB'); im=im.crop((0,0,int(cw or im.width),im.height))
    if x+im.width>W: x=0; y+=h+10; h=0
    S.append((im,x,y)); x+=im.width+10; h=max(h,im.height)
o=Image.new('RGB',(W,y+h),'grey'); [o.paste(*((i,(a,b)))) for i,a,b in S]; o.save(out)
