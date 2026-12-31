# Escultura «Miami» (regalo de enero de 2027): cuerpo remy + panamá, aviadores dorados, camisa con solapas, cadena, reloj y sandalias
import numpy as np,json,base64,sys
from ras import body
from skimage.measure import marching_cubes
import fast_simplification as fsi
from scipy.spatial import ConvexHull
import scipy.ndimage as nd
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/g4/fps/esc/miami.json'
A=lambda a:np.array(a,float);R=2.2
B=json.load(open('/home/claude/g4/fps/mod/anim.json'))['b'];BI={b:i for i,b in enumerate(B)}
MAT=dict(metal=1,tela=2,cuero=3,luz=5,vidrio=6,piel=9,paja=11,sana=12,goma=13,telaeq=7,oro=15,pelo=4)
L=lambda v:np.sqrt((v*v).sum(-1))
def el(p,c,r):r=A(r);q=(p-A(c))/r;k=L(q);return (k-1)*k/np.maximum(L(q/r),1e-6)
def cp(p,a,b,ra,rb=None):
  rb=ra if rb is None else rb;a,b=A(a),A(b);ab=b-a;h=np.clip(((p-a)@ab)/(ab@ab),0,1);return L(p-a-h[...,None]*ab)-(ra+(rb-ra)*h)
def cj(p,c,h,r=0.):q=np.abs(p-A(c))-(A(h)-r);return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def cil(p,c,r,h,e=.004):q=p-A(c);a=np.hypot(q[...,0],q[...,2])-r+e;b=abs(q[...,1])-h+e;return np.minimum(np.maximum(a,b),0)+np.hypot(np.maximum(a,0),np.maximum(b,0))-e
def U(a,b,k=0.):
  if k<=0:return np.minimum(a,b)
  h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k/4
def UN(l,k=0.):
  d=l[0]
  for q in l[1:]:d=U(d,q,k)
  return d
def rot(p,ang,ax,c):
  p=p-A(c);k,s=np.cos(ang),np.sin(ang);i,j=[(1,2),(2,0),(0,1)][ax];o=p.copy();o[...,i]=p[...,i]*k+p[...,j]*s;o[...,j]=-p[...,i]*s+p[...,j]*k;return o+A(c)
rs=np.random.RandomState(5);NZ=nd.gaussian_filter(rs.rand(48,48,48),1,mode='wrap');NZ=(NZ-NZ.mean())/NZ.std()
def ru(p,f):return nd.map_coordinates(NZ,(p*f).reshape(-1,3).T,order=1,mode='grid-wrap').reshape(p.shape[:-1])
VV,II=[],[];n0=0
def malla(P,F,N,col,mat,hues,ao):
  global n0
  b=np.zeros((len(P),24),np.uint8);b[:,:6]=np.clip(np.round(P/R*32767),-32767,32767).astype('<i2').view(np.uint8).reshape(-1,6)
  b[:,8:11]=np.round(N*127).astype(np.int8).view(np.uint8);b[:,11]=mat if np.isscalar(mat) else mat;b[:,12:15]=np.clip(col*255,0,255);b[:,15]=np.clip(ao*255,0,255)
  J,W=hues(P);b[:,16:20]=J;w=np.round(W*255);w[:,0]+=255-w.sum(1);b[:,20:24]=w
  VV.append(b);II.append(F+n0);n0+=len(P)
def rig(h):return lambda P:(np.tile([BI[h],0,0,0],(len(P),1)),np.tile([1.,0,0,0],(len(P),1)))
def pieza(f,lo,hi,paso,col,mat,hues,tri=2000):
  lo,hi=A(lo),A(hi);n=np.ceil((hi-lo)/paso).astype(int)+1;g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*paso for i in range(3)],indexing='ij'),-1);d=f(g)
  P,F,_,_=marching_cubes(d,0);P=P*paso+lo
  if len(F)>tri:P,F=fsi.simplify(P.astype('f4'),F.astype('i4'),target_count=tri,agg=5)
  P=A(P);e=paso*.7;N=np.stack([f(P+A(v)*e)-f(P-A(v)*e) for v in np.eye(3)],-1);N/=L(N)[:,None]+1e-9
  for _ in range(3):P=P-N*np.clip(f(P),-e,e)[:,None]
  a=P[F];gn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);inv=(gn*N[F].mean(1)).sum(1)<0;F=F.copy();F[inv]=F[inv][:,::-1]
  ao=np.ones(len(P))
  for h in(.006,.014,.028):ao-=np.clip((h-f(P+N*h))/h,0,1)*.24
  C=col(P,N) if callable(col) else np.tile(A(col),(len(P),1));malla(P,F,N,C,mat(P) if callable(mat) else MAT[mat],hues,np.clip(ao,.25,1));print(len(F),end=' ')

def rejilla(fn,nu,nv,col,mat,hues,cu=False,cv=False,fuera=None,ao=None):
  """superficie paramétrica con normales suaves; fuera = punto o función del que se aleja la normal"""
  U_,V_=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');u,v=U_.ravel(),V_.ravel();e=1e-3
  wr=lambda x,c:np.mod(x,1.) if c else np.clip(x,0,1)
  P=fn(u,v);du=fn(wr(u+e,cu),v)-fn(wr(u-e,cu),v);dv=fn(u,wr(v+e,cv))-fn(u,wr(v-e,cv));N=np.cross(du,dv);l=L(N)
  ma=l<1e-12
  if ma.any():
    k=np.where(ma)[0]
    for q in k:
      d=L(P-P[q]);d[ma]=9;N[q]=N[d.argmin()];l[q]=L(N[q])
  N/=l[:,None]+1e-15;o=fuera(P) if callable(fuera) else P-A(fuera)
  s_=np.sign((N*o).sum(1).sum());N*=s_
  idx=np.arange(nu*nv).reshape(nu,nv);a,b,c,d=idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[1:,1:].ravel(),idx[:-1,1:].ravel();F=np.vstack([np.stack([a,b,c],1),np.stack([a,c,d],1)])
  ar=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);F=F[L(ar)>1e-10]
  g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);iv=(g*N[F].sum(1)).sum(1)<0;F[iv]=F[iv][:,::-1]
  C=col(P,u,v) if callable(col) else np.tile(A(col),(len(P),1));malla(P,F,N,C,MAT[mat],hues,ao(P,u,v) if ao else np.ones(len(P)));print(len(F),end=' ')
def tubo(pts,r,col,mat,hues,ns=10,cerr=False,lob=0,gi=0):
  Q=A(pts);n=len(Q);T=(np.roll(Q,-1,0)-np.roll(Q,1,0)) if cerr else np.gradient(Q,axis=0);T/=L(T)[:,None];up=A([0,0,1.]) if abs(T[0,2])<.8 else A([0,1.,0]);E=[];e=up-T[0]*(up@T[0]);e/=L(e)
  for k in range(n):e=e-T[k]*(e@T[k]);e/=L(e);E.append(e)
  E=A(E);H=np.cross(T,E);rr=np.broadcast_to(r,(n,));m=n+(1 if cerr else 0)
  def fn(u,v):
    x=u*(m-1);i=np.floor(x).astype(int);f=(x-i)[:,None];a,b=i%n,(i+1)%n if cerr else np.minimum(i+1,n-1);w=v*2*np.pi;ra=(rr[a]*(1-f[:,0])+rr[b]*f[:,0])*(1+lob*np.cos(3*w+gi*u*2*np.pi))
    c=Q[a]*(1-f)+Q[b]*f;ee=E[a]*(1-f)+E[b]*f;hh=H[a]*(1-f)+H[b]*f;return c+ee*(np.cos(w)*ra)[:,None]+hh*(np.sin(w)*ra)[:,None]
  cc=lambda P:P-Q[((P[:,None]-Q[None])**2).sum(-1).argmin(1)]
  rejilla(fn,m,ns+1,col,mat,hues,cv=True,cu=cerr,fuera=cc)
p,u_,te,i_,tx,j,w,re_=body('remy');ORO=[.93,.66,.24];fx=-.004
# ───── panamá: perfil cerrado, copa pellizcada adelante, ala con la punta caída
hc=A([-.002,1.735,-.006]);TI=-.10
pr=A([[.0,.112],[.030,.114],[.060,.116],[.082,.111],[.0955,.098],[.102,.078],[.106,.05],[.1095,.022],[.112,.008],[.120,.002],[.145,.0005],[.172,.002],[.190,.004],[.1945,.0015],[.190,-.0015],[.172,-.003],[.145,-.0045],[.118,-.004],[.108,-.001]])
from scipy.interpolate import CubicSpline
sl=np.r_[0,np.cumsum(L(np.diff(pr,axis=0)))];sl/=sl[-1];PR=CubicSpline(sl,pr)
def forma(r,y,a):
  x,z=np.sin(a)*r,-np.cos(a)*r;x,z=x*(.97+.04*np.clip((r-.11)/.08,0,1)),z*1.07;k=np.clip(y/.115,0,1);co=(r<.1125)&(y>0)
  ca=np.exp(-(x/.030)**2)*np.clip((y-.075)/.04,0,1)*(.034*np.clip(1-(z/.12)**2,0,1));y=y-np.where(co,ca,0)-np.where(co,.010*np.clip(z/.1,-1,1)*k,0)
  pe=np.where(co,np.exp(-((z+.062)/.032)**2)*np.clip((y-.045)/.045,0,1)*.017,0);x=x-np.sign(x)*pe*np.clip(abs(x)/.03,0,1)
  al=np.clip((r-.116)/.075,0,1);y=y+al**1.6*(-.020*np.clip(np.cos(a),0,1)+.016*np.clip(-np.cos(a),0,1)+.013*np.sin(a)**2)
  return np.stack([x,y,z],1)
def aplica(q):return rot(q*A([.76,.92,.80])+hc,-TI,0,hc)
def sfn(u,v):q=PR(v);return aplica(forma(np.maximum(q[:,0],0),q[:,1],u*2*np.pi))
rejilla(sfn,45,31,lambda P,u,v:A([.93,.885,.775])*(1-.05*(v>.62))[:,None],'tela',rig('Head'),cu=True,fuera=hc+[0,.02,0],ao=lambda P,u,v:np.where(v>.66,.62,1.)-.25*np.exp(-((v-.43)/.03)**2))
def cfn(u,v):
  y=.006+.030*v;r=np.interp(y,[.006,.022,.05],[.1128,.1095,.106])+.0022*np.minimum(1,np.minimum(v,1-v)*9);return aplica(forma(r,y,u*2*np.pi))
rejilla(cfn,45,6,[.55,.55,.55],'telaeq',rig('Head'),cu=True,fuera=hc+[0,.02,0])
for y in(.0375,.0050):
  a=np.linspace(0,2*np.pi,49)[:-1];tubo(aplica(forma(np.full(48,np.interp(y,[.005,.022,.05],[.1135,.1098,.107])),np.full(48,y),a)),.0013,ORO,'oro',rig('Head'),5,True)
# ───── cabeza nueva: reemplaza la del cuerpo base (ca=.8 descarta la cabeza original)
S=lambda a,b,k=0.:-U(-a,b,k)
I=lambda a,b,k=0.:-U(-a,-b,k)
sm=lambda t:(lambda c:c*c*(3-2*c))(np.clip(t,0,1))
PI_=A([.79,.55,.43]);cx=fx
nk=p[(((j==5)*w).sum(1)<.3)&(p[:,1]>1.52)&(p[:,1]<1.57)&(abs(p[:,0])<.075)]
if len(nk)>5:QX=float(nk[:,0].mean());QZ=float((nk[:,2].max()+nk[:,2].min())/2);QR=float((np.ptp(nk[:,0])+np.ptp(nk[:,2]))/4)+.003
else:QX,QZ,QR=0.,.01,.052
QR=min(QR,.049)
print('cuello',len(nk),QX,QZ,QR)
def MS(q):return np.stack([abs(q[...,0]-cx),q[...,1],q[...,2]],-1)
def labios(q):
  m=MS(q);d=U(el(m,[0,1.6112,-.1140],[.0240,.0058,.0120]),el(m,[0,1.5998,-.1125],[.0195,.0068,.0120]),.002);return S(d,el(m,[0,1.6056,-.127],[.03,.0012,.012]),.002)
def cabeza0(q):
  m=MS(q)
  d=UN([el(m,[0,1.705,-.004],[.076,.090,.096]),el(m,[0,1.655,-.048],[.064,.084,.070])],.025)          # cráneo y máscara de la cara
  d=U(d,cp(m,[.043,1.622,-.020],[.012,1.579,-.090],.024,.019),.022)                                    # mandíbula
  d=U(d,el(m,[0,1.578,-.101],[.024,.019,.022]),.016)                                                   # mentón
  d=U(d,el(m,[.044,1.662,-.086],[.020,.015,.019]),.018)                                                # pómulo
  d=U(d,el(m,[.026,1.709,-.104],[.032,.011,.015]),.012)                                                # arco de la ceja
  d=S(d,el(m,[.032,1.686,-.124],[.020,.011,.014]),.008);d=U(d,el(m,[.032,1.687,-.106],[.016,.009,.012]),.004)  # cuenca y párpado
  d=S(d,el(m,[.055,1.620,-.101],[.010,.018,.013]),.026)                                                # hueco de la mejilla
  d=U(d,el(m,[0,1.609,-.101],[.029,.023,.023]),.016)                                                   # boca
  d=U(d,cp(m,[0,1.702,-.108],[0,1.660,-.133],.0085,.0105),.010);d=U(d,el(m,[0,1.653,-.1365],[.0120,.0100,.0115]),.006)  # nariz
  d=U(d,el(m,[.0135,1.647,-.125],[.0090,.0080,.0100]),.006)
  d=S(d,el(m,[.0065,1.6405,-.131],[.0042,.0030,.0060]),.003)                                           # fosas
  d=S(d,cp(m,[0,1.634,-.1275],[0,1.619,-.1265],.0028),.006)                                              # surco sobre el labio
  e=el(rot(m,.22,1,[.0775,1.668,-.008]),[.079,1.668,-.006],[.0065,.027,.0165]);e=S(e,el(m,[.0865,1.668,-.012],[.006,.017,.009]),.004);d=U(d,e,.006)
  d=U(d,cp(q,[QX,1.47,QZ+.008],[cx,1.60,-.014],QR-.005,QR),.02);return np.maximum(d,1.455-q[...,1])
def hcab(P):
  t=np.clip((1.60-P[:,1])/.07,0,1)*.7;t2=np.clip((1.52-P[:,1])/.05,0,1)*.6;return np.tile([BI['Head'],BI['Neck'],BI['Spine2'],0],(len(P),1)),np.stack([1-t,t*(1-t2),t*t2,t*0],1)
def ccab(q,n):
  m=MS(q);c=np.tile(PI_,(len(q),1));rub=np.exp(-(((m[:,0]-.044)/.026)**2+((q[:,1]-1.655)/.022)**2))*(q[:,2]<-.06);nar=np.exp(-(L(m-A([0,1.652,-.142]))/.016)**2);ore=(m[:,0]>.074)*(q[:,2]>-.03)
  c=c+(A([.80,.43,.35])-c)*np.clip(.22*rub+.28*nar+.2*ore,0,1)[:,None];x,y,z=m[:,0],m[:,1],m[:,2]
  st=sm(((1.596+.72*x)-y)/.014)*sm((y-1.548)/.012)*sm((-.012-z)/.012)*sm((.073-x)/.006)
  st=np.maximum(st,sm((1-((y-1.6265)/.0095)**2-(x/.034)**2)/.6)*(z<-.09));st=np.maximum(st,sm((x-.055)/.006)*sm((.03-abs(y-1.675))/.006)*sm((.012-abs(z+.036))/.005))
  return c+(A([.20,.13,.085])-c)*(st*(.40+.05*ru(q,60.)))[:,None]
pieza(cabeza0,[-.11,1.44,-.17],[.10,1.80,.10],.0030,ccab,'sana',hcab,6800)
pieza(labios,[-.04,1.58,-.135],[.03,1.625,-.09],.0016,[.66,.36,.33],'sana',rig('Head'),300)
def cejas(q):
  m=MS(q);r=rot(m,-.16,2,[.030,1.7095,-.1150]);return el(r,[.030,1.7095,-.1150],[.0235,.0046,.008])
pieza(cejas,[-.065,1.695,-.13],[.057,1.722,-.095],.0016,[.20,.125,.07],'pelo',rig('Head'),320)
def pelo(q):
  m=MS(q);y,z=m[...,1],m[...,2];d=el(m,[0,1.708,-.002],[.0848,.096,.105])+.0022*ru(q,9.)
  d=I(d,(-.062-.3*(y-1.70))-z,.006);return I(d,(1.702-.102*sm((z-.012)/.04)+.005*ru(q,11.))-y,.006)
pieza(pelo,[-.10,1.58,-.10],[.095,1.81,.115],.0036,lambda q,n:(lambda t:A([.26,.16,.085])*(1-t)+A([.50,.35,.18])*t)(np.clip(.5+.45*ru(q,14.),0,1)[:,None]),'pelo',rig('Head'),1800)
# ───── aviadores dorados con cristal espejado
a=np.linspace(0,2*np.pi,49)[:-1]
def aro(s,k=1.):
  x=.0310*np.sign(np.cos(a))*abs(np.cos(a))**.86;y=np.where(np.sin(a)>0,.0175*abs(np.sin(a))**.72,-.0275*abs(np.sin(a))**.95);x=x*(1-.16*np.clip(-y/.0275,0,1));x=x+.004*np.clip(-y/.0275,0,1)
  X=.0365+x*k;return np.stack([fx+s*X,1.684+y*k,-.1345+X**2*2.7+.0*y],1)
for s in(1,-1):
  bo=aro(s);tubo(bo,.00165,ORO,'oro',rig('Head'),5,True)
  def lfn(u,v,s=s):
    k=u*48;i=np.floor(k).astype(int)%48;f=(k-np.floor(k))[:,None];q=bo[i]*(1-f)+bo[(i+1)%48]*f;c=A([fx+s*.0365,1.682,-.1345+.0365**2*2.7]);r=c+(q-c)*v[:,None];r[:,2]=-.1345+((r[:,0]-fx)**2)*2.7-.0035*(1-v**2);return r
  rejilla(lfn,49,5,lambda P,u,v:(lambda t:A([.98,.50,.20])*(1-t)+A([.62,.10,.42])*t)(np.clip((P[:,1]-1.660)/.042,0,1)[:,None]),'vidrio',rig('Head'),cu=True,fuera=[0,1.68,0])
  tubo([[fx+s*.0665,1.694,-.122],[fx+s*.073,1.695,-.09],[fx+s*.078,1.6955,-.05],[fx+s*.0815,1.6965,-.012],[fx+s*.0825,1.694,.008],[fx+s*.081,1.678,.018]],.0016,ORO,'oro',rig('Head'),6)
tubo([[fx-.009,1.690,-.1342],[fx,1.692,-.1365],[fx+.009,1.690,-.1342]],.0014,ORO,'oro',rig('Head'),6);tubo([[fx-.022,1.7005,-.133],[fx,1.7020,-.1355],[fx+.022,1.7005,-.133]],.0014,ORO,'oro',rig('Head'),6)
# ───── superficie del torso: frente y espalda como mapa de alturas
from scipy.interpolate import LinearNDInterpolator
tr=p[i_];gn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);rs2=np.random.RandomState(3);ar=L(gn);k=rs2.choice(len(tr),1500000,p=ar/ar.sum());b1,b2=rs2.rand(2,1500000);fl=b1+b2>1;b1[fl],b2[fl]=1-b1[fl],1-b2[fl]
M=tr[k][:,0]*(1-b1-b2)[:,None]+tr[k][:,1]*b1[:,None]+tr[k][:,2]*b2[:,None];ALLM=M;TEK=te[i_].max(1)[k];MU=M[abs(M[:,0]+.605)<.012];M=M[(M[:,1]>.88)&(M[:,1]<1.56)&(abs(M[:,0])<.26)]
gxa,gya=np.linspace(-.26,.26,105),np.linspace(.88,1.56,137);IX=np.clip(np.round((M[:,0]+.26)/.005).astype(int),0,104);IY=np.clip(np.round((M[:,1]-.88)/.005).astype(int),0,136)
Zf=np.full((105,137),9.);Zb=-Zf
np.minimum.at(Zf,(IX,IY),M[:,2]);np.maximum.at(Zb,(IX,IY),M[:,2]);Zf[Zf>8]=np.nan;Zb[Zb<-8]=np.nan
def lle(Z,sg):
  m=np.isnan(Z);ii=nd.distance_transform_edt(m,return_indices=True)[1];Z=Z[tuple(ii)];return nd.gaussian_filter(Z,1.1)
Zf,Zb=lle(Zf,-1),lle(Zb,1)
def al(Z):
  def f(x,y):
    e=np.ndim(x)==0 and np.ndim(y)==0;x,y=np.broadcast_arrays(np.atleast_1d(A(x)),np.atleast_1d(A(y)));r=nd.map_coordinates(Z,[(x+.26)/.005,(y-.88)/.005],order=1,mode='nearest');return float(r[0]) if e else r
  return f
zf,zb=al(Zf),al(Zb)
from scipy.spatial import cKDTree
to_=np.where((p[:,1]>.86)&(p[:,1]<1.56)&(abs(p[:,0])<.27)&(((j==5)*w).sum(1)<.3))[0];KT=cKDTree(p[to_])
def ht(P):  # pesos copiados de la remera, así nada se hunde cuando se mueve el cuerpo
  d,q=KT.query(P,k=5);g=1/(d+.004)**2;g/=g.sum(1,keepdims=True);W=np.zeros((len(P),32))
  for a in range(5):
    v=to_[q[:,a]]
    for b in range(4):np.add.at(W,(np.arange(len(P)),j[v,b]),g[:,a]*w[v,b])
  o=np.argsort(-W,1)[:,:4];X=np.take_along_axis(W,o,1);return o.astype('u1'),X/X.sum(1,keepdims=True)
# solapas de la camisa, tapeta y botones
CAM=A([.085,.11,.21])
for s in(1,-1):
  a0,b0,c0,d0=A([.066,1.522]),A([.012,1.405]),A([.074,1.418]),A([.118,1.492])
  def so(u,v,s=s,g=0.):
    q=(1-u)[:,None]*((1-v)[:,None]*a0+v[:,None]*d0)+u[:,None]*((1-v)[:,None]*b0+v[:,None]*c0);x,y=fx+s*q[:,0],q[:,1];ed=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));return np.stack([x,y,zf(x,y)-.0075-.0065*np.clip(ed*9,0,1)-.004*v],1)
  rejilla(so,15,13,lambda P,u,v:np.where((np.minimum(np.minimum(u,1-u),1-v)<.07)[:,None],A([.88,.24,.42]),CAM),'tela',ht,fuera=[0,1.44,.05])
def tap(u,v):
  y=1.405-.43*u;x=fx+.017*(2*v-1);return np.stack([x,y,zf(np.full_like(y,fx),y)-.0055-.003*np.clip(np.minimum(v,1-v)*8,0,1)],1)
rejilla(tap,30,7,lambda P,u,v:np.tile(CAM*.9,(len(P),1)),'tela',ht,fuera=lambda P:np.tile(A([0,0,-1.]),(len(P),1)))
for y in(1.36,1.27,1.18,1.09,1.01):
  z=float(zf(fx,y))-.0088;rejilla(lambda u,v:np.stack([fx+.0062*np.sin(v*np.pi/2)*np.cos(u*2*np.pi),y+.0062*np.sin(v*np.pi/2)*np.sin(u*2*np.pi),z-.0032*np.cos(v*np.pi/2)],1),11,4,ORO,'oro',ht,cu=True,fuera=[fx,y,z+.02])
# ───── cadena trenzada con medalla
t=np.linspace(-1,1,45);x=fx+.070*np.sin(t*1.45)/np.sin(1.45);y=1.515-.135*(1-abs(t)**2.3);tubo(np.stack([x,y,zf(x,y)-.0160],1),.0030,ORO,'oro',ht,6,False,.28,46)
z=float(zf(fx,1.366))-.0165
rejilla(lambda u,v:np.stack([fx+.0135*np.sin(v*np.pi)*np.cos(u*2*np.pi),1.364+.0135*np.sin(v*np.pi)*np.sin(u*2*np.pi),z+.0032*np.sign(np.cos(v*np.pi))*abs(np.cos(v*np.pi))**.5],1),25,9,ORO,'oro',ht,cu=True,fuera=[fx,1.364,z])
# ───── reloj dorado en la muñeca izquierda (se ve también en primera persona)
s=MU;cy_,cz=(s[:,1].max()+s[:,1].min())/2,(s[:,2].max()+s[:,2].min())/2;ry,rz=(s[:,1].max()-s[:,1].min())/2+.0035,(s[:,2].max()-s[:,2].min())/2+.0035;print('muñeca',cy_,cz,ry,rz,len(s))
PRU=len(sys.argv)>2
def ma(u,v):
  g=u*2*np.pi;e=.0032*np.sqrt(np.clip(1-(2*v-1)**4,0,1))*(1+.16*np.cos(g*22));return np.stack([-.605+.0105*(2*v-1),cy_+np.cos(g)*(ry+e),cz+np.sin(g)*(rz+e)],1)
rejilla(ma,60,6,(lambda P,u,v:A([[1,0,0],[0,1,0],[0,0,1],[1,1,1]])[(np.floor(u*4+.5)%4).astype(int)]) if PRU else ORO,'goma' if PRU else 'oro',rig('LeftForeArm'),cu=True,fuera=lambda P:P-np.stack([P[:,0],P[:,0]*0+cy_,P[:,0]*0+cz],1))
GR=-.95;no_=A([0,np.cos(GR),np.sin(GR)]);ta_=A([0,-np.sin(GR),np.cos(GR)]);tcx=A([-.605,cy_+np.cos(GR)*(ry+.001),cz+np.sin(GR)*(rz+.001)])
def caja(r0,r1,h0,h1,co,mt):
  pf=A([[r0,h0],[r0*1.02,h1*.75],[r1,h1],[0,h1]]);f=lambda v:np.stack([np.interp(v,[0,.45,.6,1],pf[:,0]),np.interp(v,[0,.45,.6,1],pf[:,1])],1)
  rejilla(lambda u,v:tcx+A([1.,0,0])*(f(v)[:,0]*np.cos(u*2*np.pi))[:,None]+no_*f(v)[:,1][:,None]+ta_*(f(v)[:,0]*np.sin(u*2*np.pi))[:,None],29,9,co,mt,rig('LeftForeArm'),cu=True,fuera=tcx-no_*.01)
caja(.0185,.0168,-.004,.0085,ORO,'oro');caja(.0150,.0148,.006,.0092,[.03,.16,.24],'goma')
for w_ in range(12):
  d=A([1.,0,0])*np.cos(w_*np.pi/6)+ta_*np.sin(w_*np.pi/6);c=tcx+no_*.0094;tubo([c+d*.0105,c+d*.0132],.0007,ORO,'oro',rig('LeftForeArm'),4)
for d_,l_ in((.6,.0075),(2.4,.0105)):
  d=A([1.,0,0])*np.cos(d_)+ta_*np.sin(d_);c=tcx+no_*.0096;tubo([c,c+d*l_],.0008,ORO,'oro',rig('LeftForeArm'),4)
# pulsera fina en la otra muñeca
tubo([[.612,cy_+np.cos(g)*(ry+.002),cz+np.sin(g)*(rz+.002)] for g in np.linspace(0,2*np.pi,33)[:-1]],.0022,ORO,'oro',rig('RightForeArm'),6,True)
# ───── piernas propias y short de baño (el cuerpo base se descarta entre YC y la cintura)
skn=TEK<1;MED={};SH=.690
tp=[ALLM[skn&(ALLM[:,0]*s>.02)&(abs(ALLM[:,0])<.3)&(ALLM[:,1]>.2)&(ALLM[:,1]<.75)][:,1].max() for s in(1,-1)];YC=.40;print('piel hasta',tp,'YC',YC)
def hl(P):  # pesos por altura: cadera, muslo y pierna del lado que toca
  y=P[:,1];th=sm((y-.80)/.10);tk=sm((.575-y)/.09);tf=sm((.19-y)/.07);d=P[:,0]>=0
  J=np.stack([np.full(len(P),BI['Hips']),np.where(d,BI['RightUpLeg'],BI['LeftUpLeg']),np.where(d,BI['RightLeg'],BI['LeftLeg']),np.where(d,BI['RightFoot'],BI['LeftFoot'])],1);return J,np.stack([th,(1-th)*(1-tk),(1-th)*tk*(1-tf),tk*tf],1)
def short0(q):
  y=q[...,1];d=U(el(q,[0,.925,-.004],[.166,.080,.120]),np.minimum(*[cp(q,[s*.096,.90,-.006],[s*.0975,.62,-.006],.084,.086) for s in(1,-1)]),.035)
  return d-.003*np.clip((SH+.02-y)/.003,0,1)
for sd,LD in((1,'Right'),(-1,'Left')):
  H=re_[BI[LD+'UpLeg']];K=re_[BI[LD+'Leg']];T_=re_[BI[LD+'Foot']]
  def muslo(q,H=H,K=K,T_=T_):
    d=UN([cp(q,[H[0],.90,H[2]],[K[0],.575,K[2]-.004],.076,.056),el(q,[K[0],.528,K[2]-.008],[.047,.050,.049]),cp(q,[K[0],.53,K[2]],[T_[0],.15,T_[2]+.004],.049,.031),el(q,[K[0]*.55+T_[0]*.45,.385,K[2]+.030],[.040,.105,.040])],.035)
    d=U(d,el(q,[H[0]*.98,.74,H[2]-.03],[.047,.12,.036]),.04);y=q[...,1];d=np.maximum(d,np.where(y>SH-.004,short0(q)+.0125,-1.));return np.maximum(np.maximum(d,y-(SH+.07)),.135-y)
  xs=sorted([sd*.0,sd*.2]);pieza(muslo,[xs[0],.12,-.13],[xs[1],SH+.09,.11],.0042,lambda q,n:np.tile(PI_,(len(q),1))*((1+.04*ru(q,30)))[:,None],'sana',hl,1700)
def short(q):
  y=q[...,1];d=I(short0(q),y-.985,.004);d=I(d,SH-y,.008);return S(d,np.minimum(*[cp(q,[s*.096,.74,-.006],[s*.0975,.55,-.006],.0755,.078) for s in(1,-1)]),.006)
BL=[.91,.90,.87]
pieza(short,[-.20,SH-.02,-.15],[.20,1.0,.14],.0036,BL,'tela',hl,4600)
def raiz(y,z,s):
  lo=np.full(y.shape,s*.30);hi=np.full(y.shape,s*.10)
  for _ in range(22):
    mi=(lo+hi)/2;o=short0(np.stack([mi,y,z],-1))>0;lo=np.where(o,mi,lo);hi=np.where(o,hi,mi)
  return (lo+hi)/2
def raizz(x,y):
  lo=np.full(y.shape,-.30);hi=np.full(y.shape,0.)
  for _ in range(22):
    mi=(lo+hi)/2;o=short0(np.stack([x,y,mi],-1))>0;lo=np.where(o,mi,lo);hi=np.where(o,hi,mi)
  return (lo+hi)/2
for sd in(1,-1):
  for z0,an,co in((-.016,.0105,[.93,.25,.45]),(.004,.0055,[.05,.55,.56])):
    def fr(u,v,sd=sd,z0=z0,an=an):
      y=SH+.022+(.955-SH-.022)*u;z=z0+(2*v-1)*an;return np.stack([raiz(y,z,sd)+sd*.0016,y,z],1)
    rejilla(fr,25,3,co,'tela',hl,fuera=lambda P,sd=sd:np.tile(A([sd,0,0.]),(len(P),1)))
  t=np.linspace(0,1,9);x=sd*(.010+.011*t+.004*np.sin(t*3.));y=.957-.088*t;pt=np.stack([x,y,raizz(x,y)-.0042],1)
  tubo(pt,.0027,[.86,.85,.80],'tela',hl,6);tubo([pt[-1]+[0,.004,0],pt[-1]-[0,.014,0]],.0042,ORO,'oro',hl,7)
json.dump({'yc':0},open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'med.json'),'w'))
# ───── pies en sandalias
PI_=A([.79,.55,.43])
# ───── pies descalzos en ojotas
for sd,x0,LD in((1,.108,'Right'),(-1,-.108,'Left')):
  S=lambda q,sd=sd:np.stack([q[...,0]*sd,q[...,1],q[...,2]],-1)
  dedos=[(.083,-.172,.0155,.0145),(.107,-.176,.0118,.0115),(.125,-.168,.0108,.0105),(.141,-.156,.0102,.0098),(.155,-.140,.0098,.0092)]
  def pie(q):
    q=S(q);b=UN([cp(q,[.088,.12,.008],[.087,.172,.008],.029,.019),cp(q,[.088,.12,.032],[.087,.172,.032],.029,.019),cp(q,[.090,.10,.018],[.093,.055,.035],.037,.036),el(q,[.094,.052,.045],[.037,.034,.038]),cp(q,[.092,.088,.0],[.108,.052,-.085],.037,.026),cp(q,[.095,.044,-.02],[.098,.043,-.115],.030,.021),cp(q,[.118,.042,-.01],[.138,.038,-.1],.027,.0165),cp(q,[.1,.043,-.11],[.135,.040,-.102],.019,.017),el(q,[.055,.108,.018],[.012,.013,.012]),el(q,[.126,.1,.022],[.012,.013,.012])],.03)
    for x,z,a,c in dedos:b=U(b,UN([cp(q,[x*.93+.008,.04,z+.052],[x,.036,z+.014],a*.92,a),el(q,[x,.0345,z+.004],[a*1.06,c,a*1.15])],.006),.0032)
    return np.maximum(b,.0215-q[...,1])
  def cpi(q,n):
    s=S(q);c=np.tile(PI_,(len(q),1))*(1+.05*ru(q,40)[:,None])
    for x,z,a,cc in dedos:
      un=(L((s-A([x,.0345+cc*.9,z-.003]))/A([a*.72,.007,a*.75]))<1);c[un]=PI_*1.13
    return c
  def hp(P):
    t=np.clip((-P[:,2]-.075)/.05,0,1);k=np.clip((P[:,1]-.12)/.06,0,1);J=np.tile([BI[LD+'Foot'],BI[LD+'ToeBase'],BI[LD+'Leg'],0],(len(P),1));W=np.stack([(1-t)*(1-k),t*(1-k),k,k*0],1);return J,W
  xs=sorted([sd*.03,sd*.185]);pieza(pie,[xs[0],.0,-.205],[xs[1],.165,.1],.0036,cpi,'sana',hp,1100)
  def suela(u,v,sd=sd):
    w=u*2*np.pi;pw=lambda x,e:np.sign(x)*abs(x)**e;pf=A([[0,.0235],[.90,.0235],[.965,.0215],[1.,.0165],[1.,.006],[.965,.0005],[.9,-.001],[0,-.001]]);x=v*7;i=np.minimum(np.floor(x).astype(int),6);f=x-i;ra=pf[i,0]*(1-f)+pf[i+1,0]*f;h=pf[i,1]*(1-f)+pf[i+1,1]*f
    z=-.054+.150*pw(np.sin(w),.86)*ra;t=np.clip((z+.204)/.30,0,1);an=.061-.015*np.sin(np.clip((t-.25)/.5,0,1)*np.pi)-.007*t;return np.stack([sd*(.112-.016*t+an*pw(np.cos(w),.86)*ra),h,z],1)
  rejilla(suela,31,11,[.93,.91,.87],'goma',hp,cu=True,fuera=[sd*.104,.011,-.05])
  def banda(q):
    z=S(q)[...,2]+.35*(S(q)[...,0]-.1);b=pie(q);d=np.stack([abs(b-.0065)-.0042,abs(z+.085)-.036],-1)+.003;return np.maximum(np.minimum(d.max(-1),0)+L(np.maximum(d,0))-.003,.012-q[...,1])
  pieza(banda,[xs[0]-.02,.008,-.165],[xs[1]+.02,.125,-.01],.0032,[.93,.25,.45],'goma',hp,1000)
  g=A([sd*.108,.0,-.082]);yy=np.linspace(.03,.14,200);ff=pie(np.stack([np.full(200,g[0]),yy,np.full(200,g[2])],1));y0=yy[np.where(ff<.0125)[0].max()]
  pieza(lambda q:cj(rot(q,.42,0,[g[0],y0,g[2]]),[g[0],y0,g[2]],[.017,.0028,.006],.0024),[g[0]-.03,y0-.02,g[2]-.03],[g[0]+.03,y0+.02,g[2]+.03],.0022,ORO,'oro',hp,200)
V=np.vstack(VV);I=np.vstack(II).reshape(-1);assert len(V)<65536
json.dump({'R':R,'ca':.8,'ni':len(I),'v':base64.b64encode(V.tobytes()).decode(),'i':base64.b64encode(I.astype('<u2').tobytes()).decode()},open(OUT,'w'));print('\n',len(I)//3,'tri',len(V),'vert')
