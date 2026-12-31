import sys
D=sys.argv[1] if len(sys.argv)>1 else '/home/claude/g4/fps/'
def ed(f,L):
  s=open(D+f,encoding='utf-8').read()
  for a,b,n in L:
    assert s.count(a)==n,(f,s.count(a),a[:80]);s=s.replace(a,b)
  open(D+f,'w',encoding='utf-8').write(s)
import json,os
YC=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'med.json')))['yc']
DS='if(uCa>.7&&uCa<.9&&(vR.y<.93&&abs(vR.x)<.3||vR.y>1.55&&abs(vR.x)<.15))discard;'
FL='''  else if(k==14){c*=.93+.12*fb(q*2.);for(int s=0;s<2;s++){vec2 g=q*(s==0?1.75:1.35)+float(s)*vec2(3.7,1.9),b=floor(g-.5);for(int m=0;m<4;m++){vec2 id=b+vec2(float(m&1),float(m>>1));float h=h1(id*3.7+float(s)*11.),h2=h1(id*9.1+5.);vec2 w=gi(h*6.2832)*(g-id-.5-(vec2(h2,h)-.5)*.3)+vec2(0.,.66);
      float t=w.y/1.32;if(t>0.&&t<1.){float x=w.x-.16*sin(t*2.6)*(h2>.5?1.:-1.),ax=abs(x),an=.40*pow(sin(3.1416*pow(t,.62)),.8),le=fract((t-ax*.75)*13.),ho=smoothstep(.0,.10,le)*smoothstep(0.,.10,1.-.42*ax/max(an,.01)-le)*smoothstep(an,an-.03,ax);ho=max(ho,smoothstep(.018,.008,ax));
        vec3 f=s==0?mix(uG1*.55,uG1,t):h2>.42?mix(uG2*.75,mix(uG2,uG3,.75),t):mix(uG1,vec3(.62,.86,.78),t*.6);c=mix(c,f*(.82+.3*le),ho);}}}}
  return c;}
'''
TB='''  else if(k==15){met=.92;rug=.2+.1*s2;}
'''
ed('hd.js',[("if(br||pi){","if(br||pi&&uGr.x<12.5){if(uGr.x>12.5){fa=17.;}",1),("void main(){if(abs(vR.x)>uMx&&vR.y>1.1)discard;if(uCa>.5","void main(){if(abs(vR.x)>uMx&&vR.y>1.1)discard;"+DS+"if(uCa>.5",1),
 ("if(uEq>.5){if(!lisa){","if(uEq>.5){if(!lisa&&uGr.x>12.5){}else if(!lisa){",1),("lisa=tw<17,guan=tw<5,eqT=uE.r>uE.b;","lisa=tw<17,guan=tw<5,eqT=uE.r>uE.b;if(lisa&&uCa>.2&&uCa<.5&&vR.y<1.15)discard;",1),("if(!lisa&&vT>.1){float l=","if(uCa>.7&&uCa<.9&&vT>.05&&vR.y<.93&&abs(vR.x)<.3)discard;if(uCa>.7&&uCa<.9&&vT<.05&&vR.y>1.46&&abs(vR.x)<.12)discard;if(uCa>.7&&uCa<.9&&vT<.1)c*=vec3(.90,.79,.69);if(!lisa&&vT>.1){float l=",1),
 ("vec3 t=patron(u,k);","vec3 t=patron(k==14?plan(vR,vec3(vL.x,0.,vL.z)):u,k);",1),
 ("else if(k==11){float h=vn(u*vec2(240.,26.))","else if(k==12){c*=.9+.2*s1;rug=.5+.15*s2;alt=(vn(u*420.)-.5)*.0002;}\n  else if(k==13){c*=.92+.16*s1;rug=.36;}\n"+TB+"  else if(k==11){float h=vn(u*vec2(240.,26.))",1),
 (".7)*(emi>.5?0.:1.));",".7)*(emi>.5||k>11?0.:1.));",1),("if(k==9)col+=alb","if(k==9||k==12)col+=alb",1),
 ("uniform float uMx,uCa;void main(){if(","uniform float uMx,uCa;void main(){"+DS+"if(",1),
 ("uniform sampler2D uS;out vec4 oC;\nvoid main(){if(abs(vR.x)>uMx","uniform sampler2D uS;out vec4 oC;\nvoid main(){"+DS+"if(abs(vR.x)>uMx",1),
 ("fb(q*1.5));}\n  return c;}\n","fb(q*1.5));}\n"+FL,1),
 ("if(k==9){t=uG0*(.85","if(k==14&&uv0<.892+.036*step(0.,vR.z)){t=vec3(.80,.755,.67)*(.93+.10*fb(u*vec2(60.,9.)))*(.95+.07*fb(u*vec2(7.,70.)));}if(k==9){t=uG0*(.85",1)])
ed('index.html',[("if(V2)gl.uniform1f(pjProg.U.uCa,0);if(ropa&&","if(V2)gl.uniform1f(pjProg.U.uCa,ZE&&ZE.rg?.3:0);if(ropa&&",1),("if(V2)gl.uniform1f(pjProg.U.uAp,0);pintarGuantes","if(V2){gl.uniform1f(pjProg.U.uAp,0);gl.uniform1f(pjProg.U.uCa,0)}pintarGuantes",1),("ZZ&&ZZ.e?-1:0","ZZ&&ZZ.e&&!ZZ.rg?-1:0",1)])
ed('index.html',[("pintarRopa(m,XE?ropa.filter((q,i)=>!i||","pintarRopa(m,XE?ropa.filter((q,i)=>!i||!ZE.rg&&(",1),("q==='chaleco'||q==='correaje'):ropa,eq)","q==='chaleco'||q==='correaje')):ropa,eq)",1)])
s=open(D+'index.html',encoding='utf-8').read()
import re
m=re.search(r"\{n:'Halcón de guerra'[^\n]*\}\];",s);assert m
z=m.group(0);s=s.replace(z,z[:-2]+",\n // regalo de enero de 2027 (rg): no se vende, no entra en los cofres del pase y los bots no la usan\n {n:'Miami',pid:'p_r_miami',tm:'r',rg:1,nv:1,e:'miami',mod:'remy',ch:1,c:[.07,.10,.20],c2:[.05,.5,.53],c3:[.93,.27,.46],q:[[.085,.11,.21],[.05,.50,.52],[.93,.24,.44],[1.,.62,.45]],f:.96,t:[14,17,.17,.0]}];")
s=s.replace("const MANO_C={","const MANO_C={miami:[[160,108,80],[146,96,71],[160,108,80],[180,132,108]],",1)
open(D+'index.html','w',encoding='utf-8').write(s)
