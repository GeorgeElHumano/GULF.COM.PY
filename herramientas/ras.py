import json,base64,io,numpy as np
from PIL import Image
def body(k):
  d=json.load(open(f'/home/claude/g4/fps/mod/{k}.json'));n=d['nv'];g=lambda x,t:np.frombuffer(base64.b64decode(d[x]),t)
  p=g('p','<i2').reshape(n,-1)[:,:3]/32767*d['R'];u=g('u','<u2').reshape(n,-1)/65535;te=g('te','u1');i=g('i','<u2').reshape(-1,3);j=g('j','u1').reshape(n,4);w=g('w','u1').reshape(n,4)/255.
  tx=np.asarray(Image.open(io.BytesIO(base64.b64decode(d['tex'].split(',')[-1]))).convert('RGB'))/255.
  return p,u,te,i,tx,j,w,np.array(d['rest'])
def ras(p,i,col,W=420,H=900,yaw=0,y0=-.02,y1=1.86,amp=None):
  c,s=np.cos(yaw),np.sin(yaw);q=np.stack([p[:,0]*c-p[:,2]*s,p[:,1],p[:,0]*s+p[:,2]*c],1);S=H/(y1-y0)
  X=W/2-q[:,0]*S;Y=(y1-q[:,1])*S;Z=q[:,2];im=np.full((H,W,3),.85);zb=np.full((H,W),9.)
  T=p[i];nn=np.cross(q[i][:,1]-q[i][:,0],q[i][:,2]-q[i][:,0]);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;sh=.45+.55*np.abs(nn@np.array([.35,.5,-.79]))
  for t,(a,b,c_) in enumerate(i):
    x=X[[a,b,c_]];y=Y[[a,b,c_]];x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1));ya,yb=int(max(0,y.min())),int(min(H-1,y.max()+1))
    if x1<x0 or yb<ya:continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(ya,yb+1));D=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
    if abs(D)<1e-9:continue
    l0=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/D;l1=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/D;l2=1-l0-l1;m=(l0>=-1e-3)&(l1>=-1e-3)&(l2>=-1e-3)
    z=l0*Z[a]+l1*Z[b]+l2*Z[c_];m&=z<zb[ya:yb+1,x0:x1+1]
    if not m.any():continue
    zb[ya:yb+1,x0:x1+1][m]=z[m];im[ya:yb+1,x0:x1+1][m]=np.clip(col(a,b,c_,l0[m],l1[m],l2[m])*sh[t],0,1)
  return im
def texc(u,tx):
  h,w=tx.shape[:2]
  def f(a,b,c,l0,l1,l2):
    q=l0[:,None]*u[a]+l1[:,None]*u[b]+l2[:,None]*u[c];return tx[np.clip((q[:,1]*h).astype(int),0,h-1),np.clip((q[:,0]*w).astype(int),0,w-1)]
  return f
