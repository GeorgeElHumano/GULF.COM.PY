# Tarjetas de invitación 1200x630. La placa izquierda es de color liso: ahí el servidor pega el nick, bloque por bloque (JPEG con marcas de reinicio cada 8x8)
import json,sys,os,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H=1200,630;W8,H8=1200,632
PL=(28,34,50);HU=(241,233,216);OC=(242,106,27);TI=(20,26,38)
F='/home/claude/w/fnt/';fs=lambda w,s:ImageFont.truetype(F+f's{w}.ttf',s)
REPO='/home/claude/gulf.com.py/';OUT=REPO+'hz-servidor/inv/';os.makedirs(OUT,exist_ok=True)
NX,NY,NW,NH=56,216,616,128      # caja del nick
TX,TY,TW,TH=56,344,616,56       # caja de «te invita a jugar»
Q=dict(quality=84,subsampling=0,optimize=False,progressive=False,restart_marker_blocks=1)
def franjas(d,y,h,x0=0,x1=W):
  d.rectangle([x0,y,x1,y+h],fill=TI)
  for x in range(-h,W+h,52):d.polygon([(x,y+h),(x+h,y),(x+h+26,y),(x+26,y+h)],fill=OC)
mapa=Image.open(REPO+'fps/tex/mapa3.webp').convert('RGB')
PX=680  # desde acá hasta la derecha: la parte del soldado, la que arma el juego
def base(k,solo=False):
  eq=k[0];S=2
  m=mapa.resize((int(mapa.width*(H/mapa.height)*1.1),int(H*1.1)),Image.LANCZOS);im=Image.new('RGB',(W,H),PL)
  m=m.crop((m.width-700,20,m.width,20+H)).filter(ImageFilter.GaussianBlur(5));a=np.asarray(m).astype(float)/255
  g=a.mean(2,keepdims=True);a=(g*.55+a*.45)*np.array([.62,.68,.85])*.5+np.array(PL)/255*.25
  yy,xx=np.mgrid[0:H,0:700];r=np.exp(-(((xx-350)/260)**2+((yy-300)/330)**2));col=np.array([.62,.13,.09] if eq=='T' else [.10,.26,.72])
  a=a+r[...,None]*col*.42;im.paste(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')),(500,0))
  # placa lisa con borde en diagonal
  L=Image.new('RGBA',(W*S,H*S),(0,0,0,0));d=ImageDraw.Draw(L);x0,x1=780,690
  d.polygon([(0,0),((x0+10)*S,0),((x1+10)*S,H*S),(0,H*S)],fill=OC+(255,));d.polygon([(0,0),(x0*S,0),(x1*S,H*S),(0,H*S)],fill=PL+(255,))
  L=L.resize((W,H),Image.LANCZOS);im.paste(L,(0,0),L)
  if not solo:
    # personaje: la cabeza siempre a la misma altura, cortado a la altura del muslo
    p=Image.open(f'/home/claude/w/ret/{key[k]}.png');bb=p.getbbox();z=1.0
    alto=1100-bb[1];z=min(1.02,860/alto);p=p.resize((int(1100*z),int(1100*z)),Image.LANCZOS)
    px=int(985-500*z);py=int(38-bb[1]*z);sh=Image.new('RGBA',p.size,(0,0,0,0));sh.putalpha(p.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.55)))
    c=Image.new('RGBA',(W,H),(0,0,0,0));c.alpha_composite(sh,(px+10,max(0,py+8)),(0,max(0,-py-8))) if 0 else c.paste(sh,(px+10,py+10));c2=Image.new('RGBA',(W,H),(0,0,0,0));c2.paste(p,(px,py))
  im=im.convert('RGBA')
  if not solo:im.alpha_composite(c);im.alpha_composite(c2)
  d=ImageDraw.Draw(im)
  # marca, fija
  ic=Image.open(REPO+'fps/icono-512.png').convert('RGB').resize((104,104),Image.LANCZOS);im.paste(ic,(56,64))
  d.text((52,508),'HOSTILE ZONE',font=fs(900,92),fill=HU,anchor='ls')
  d.rectangle([56,424,136,429],fill=OC)
  franjas(d,H-38,38)
  im=im.convert('RGB')
  # nada del personaje puede tapar las cajas de texto
  for(x,y,w,h)in((NX,NY,NW,NH),(TX,TY,TW,TH)):
    a=np.asarray(im)[y:y+h,x:x+w].astype(int);s=int((np.abs(a-np.array(PL)).sum(2)>6).sum())
    if s:print('TAPA',k,(x,y),s)
  o=Image.new('RGB',(W8,H8),TI);o.paste(im,(0,0));o.paste(im.crop((0,628,W,630)),(0,630));return o
# hoja de letras: tres tamaños (se usa el más grande que entre) y la frase en los seis idiomas
CH='abcdefghijklmnopqrstuvwxyz0123456789_.'
def hoja():
  filas=[];meta={'t':[], 'f':{}};y=0;cols=W8
  o=Image.new('RGB',(W8,4000),PL);d=ImageDraw.Draw(o)
  for tam in(140,92,74,60,40):
    f=fs(900,tam);m={};x=0;gap=max(5,round(tam*.07))
    for c in CH:
      g=c.upper();l,_,r,_=f.getbbox(g,anchor='ls');ink=r-l
      # el ancho de tinta se ajusta apenas para que tinta + separación caiga justo en la grilla de 8 px: así todas las letras quedan a la misma distancia
      w=max(8,round((ink+gap)/8)*8);t=w-gap if c not in'i1._' else min(ink,w-gap)
      if x+w>W8:x=0;y+=NH
      S=8;G=Image.new('L',(ink*S,NH*S),0);ImageDraw.Draw(G).text((-l*S,(NH-22)*S),g,font=fs(900,tam*S),fill=255,anchor='ls')
      G=G.resize((max(1,round(t)),NH),Image.LANCZOS);o.paste(HU,(x+(w-gap-round(t))//2,y),G);m[c]=[x//8,y//8,w//8];x+=w
    y+=NH;meta['t'].append(m)
  FR=[('es','Te invita a jugar'),('en','Invites you to play'),('de','Lädt dich zum Spielen ein'),('it','Ti invita a giocare'),('zh','邀请你一起玩'),('ja','から招待が届きました')]
  for i,(l,t) in enumerate(FR):
    f=fs(800,46) if i<4 else ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',38,index=2 if l=='zh' else 0)
    d.text((0,y+TH-14),t.upper() if i<4 else t,font=f,fill=OC,anchor='ls');assert d.textlength(t.upper() if i<4 else t,font=f)<TW,l;meta['f'][l]=y//8;y+=TH
  o=o.crop((0,0,W8,y));o.save(OUT+'letras.jpg',**Q);meta['alto']=y//8;return meta
S=json.load(open('/home/claude/w/skins.json'));key={}
for q in'TD':
  for a in range(4):key[q+'abcd'[a]]=f'{q}_a{a}'
  for s in S[1:]:key[q+str(s['i'])]=f"{q}_{s['pid'] or 's'+str(s['i'])}"
if __name__=='__main__':
  m=hoja();m.update(caja=[NX//8,NY//8,NW//8,NH//8],frase=[TX//8,TY//8,TW//8,TH//8],ancho=W8//8,altoT=H8//8)
  open(REPO+'hz-servidor/src/letras.js','w').write('// Generado junto con inv/*.jpg: dónde está cada letra en inv/letras.jpg, en bloques de 8 px [x, y, ancho]\nexport const LETRAS = '+json.dumps(m,separators=(',',':'))+';\n')
  # fondo de la parte del soldado: el juego lo usa de fondo y de molde (mismas tablas JPEG) para armar la foto con el arma del jugador
  for q in'TD':
    f=REPO+f'fps/tex/inv{q}.jpg';base(q+'a',True).crop((PX,0,W8,H8)).save(f,**Q)
  open(OUT+'panel.jpg','wb').write(open(REPO+'fps/tex/invT.jpg','rb').read())
  ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(key)
  for k in ks:
    if not os.path.exists(f'/home/claude/w/ret/{key[k]}.png'):print('sin',k);continue
    base(k).save(OUT+k+'.jpg',**Q)
  t=sorted((os.path.getsize(f),os.path.basename(f)) for f in glob.glob(OUT+'*.jpg'));print(len(t),t[0],t[-3:],sum(x[0] for x in t)//1024,'KB')
