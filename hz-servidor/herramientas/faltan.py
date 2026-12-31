# Avisa y corta si alguna skin de personaje de SKINS_P no tiene su tarjeta de invitación en hz-servidor/inv
import re,os,sys
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
s=open(r+'/fps/index.html',encoding='utf-8').read();i=s.index('const SKINS_P=[');b=s[i:s.index('}];',i)+1]
n=re.findall(r"\{n:'((?:[^'\\]|\\.)*)'",b)
f=[(q+str(k),x) for k,x in enumerate(n) if k for q in 'TD' if not os.path.exists(f'{r}/hz-servidor/inv/{q}{k}.jpg')]
if f:sys.exit('FALTA la tarjeta de invitación de: '+', '.join(f'{x} ({k}.jpg)' for k,x in f)+'. Ver «Invitación por WhatsApp» en hz-servidor/README.md')
print('tarjetas de invitación:',len(n)-1,'skins, completas')
