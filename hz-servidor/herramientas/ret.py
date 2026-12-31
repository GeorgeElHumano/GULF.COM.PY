# Renderiza cada personaje (skin × equipo) con el motor real, en PNG, para la miniatura de la invitación
import io,numpy as np
from PIL import Image
import time,sys,base64,os,json
from playwright.sync_api import sync_playwright
OUT='/home/claude/w/ret';os.makedirs(OUT,exist_ok=True)
solo=sys.argv[1].split(',') if len(sys.argv)>1 else None
JS='''([eq,sk,at,W,H,bg])=>{const Z=SKINS_P[sk];if(sk&&(Z.mod&&!mxDe(sk)||V2&&Z.e&&!HD.escDe(sk)))return null;
 const ss=2,an=cv.width,al=cv.height,c0=[cam.x,cam.y,cam.z];cv.width=W*ss;cv.height=H*ss;if(V2){HD.solF=HD.LR;HD.pone(2)}
 const e=nuevoEnte('',eq),w=inst(eq==='T'?'halcon':'lince');e.at=ATUENDOS[eq][at];e.col=e.at.c;e.skp=sk;e.inv[1]=w;e.cur=1;e.foto=true;e.yaw=0;e.an=nuevaAnim();e.an.t=.3;
 gl.viewport(0,0,W*ss,H*ss);gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const IV=[-1.35,1.12,-3.55,.38,-.03,.56];vpAct=mult(perspectiva(IV[5],W/H,.1,50),vista(IV[0],IV[1],IV[2],Math.PI-IV[3],IV[4]));gl.uniformMatrix4fv(uVP,false,vpAct);gl.uniform3f(uFog,...bg);usar(bufCubo);cam.x=IV[0];cam.y=IV[1];cam.z=IV[2];if(V2)HD.pone(2);
 dtDib=0;dibujarPersonaje(e);const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);cv.width=an;cv.height=al;[cam.x,cam.y,cam.z]=c0;if(V2)HD.pone(0);return c.toDataURL('image/png')}'''
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
  pg=b.new_page(viewport={'width':844,'height':390});pg.on('pageerror',lambda e:print('E',str(e)[:200],flush=True))
  pg.add_init_script("localStorage.setItem('cerrojo.cfg',JSON.stringify({calidad:'2',idioma:'es'}))")
  pg.goto('http://127.0.0.1:8101/index.html');pg.wait_for_function("typeof PJ!=='undefined'&&PJ.listo&&typeof V2!=='undefined'",timeout=240000);time.sleep(12)
  S=pg.evaluate("()=>SKINS_P.map((z,i)=>({i,n:z.n,pid:z.pid||'',nv:z.nv,e:z.e||'',mod:z.mod||''}))");json.dump(S,open('/home/claude/w/skins.json','w'),ensure_ascii=False)
  print('V2',pg.evaluate('()=>!!V2'),len(S),[(s['i'],s['n'],s['pid']) for s in S],flush=True)
  L=[(f'{q}_a{a}',q,0,a) for q in 'TD' for a in range(4)]+[(f"{q}_{s['pid'] or 's'+str(s['i'])}",q,s['i'],0) for s in S[1:] for q in 'TD']
  if solo:L=[x for x in L if x[0] in solo]
  t0=time.time()
  for k,q,sk,a in L:
    r=None
    for _ in range(40):
      r=pg.evaluate(JS,[q,sk,a,1100,1100,[0,0,0]])
      if r:break
      time.sleep(1)
    if not r:print('FALTA',k,flush=True);continue
    r2=pg.evaluate(JS,[q,sk,a,1100,1100,[1,1,1]])
    A,B=[np.asarray(Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')).astype(float)/255 for x in(r,r2)]
    al=np.clip(1-(B-A).mean(2),0,1);C=np.where(al[...,None]>.02,A/np.maximum(al,.02)[...,None],0)
    Image.fromarray((np.dstack([np.clip(C,0,1),al])*255).round().astype('uint8'),'RGBA').save(f'{OUT}/{k}.png')
  print(len(L),round(time.time()-t0),'s')
