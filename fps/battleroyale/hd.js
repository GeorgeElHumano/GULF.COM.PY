// ───────── Motor visual HD (WebGL2): materiales reales, sombras por mapa, cielo fotográfico, luz HDR y acabado de cine.
// Si el equipo no tiene WebGL2, el juego sigue con el dibujo de antes y nada de esto se usa.
// Materiales y cielos: Poly Haven (CC0), empaquetados en tex/.
let V2=false;

const HD={cal:1,esc:1,ver:1,auto:true,hdr:false,luces:[],par:[],luz1:[0,0,0,0],col1:[0,0,0],expo:1,modo:0,
 // por mapa: calle, techo, charcos, luz del sol, ambiente, niebla, exposición
 MAPA:[{calle:13,techo:6,agua:.35,sol:[3.5,2.95,2.2],amb:[.5,.6,.84],niebla:[.62,.7,.84],exp:.62,pared:3,zocalo:14,vereda:1,pela:.03},
       {calle:14,techo:6,agua:.3,sol:[3.6,3.05,2.3],amb:[.6,.66,.78],niebla:[.74,.76,.78],exp:.6,pared:3,zocalo:5,vereda:2,pela:0},
       {calle:13,techo:7,agua:.75,sol:[3.35,2.95,2.4],amb:[.52,.61,.84],niebla:[.62,.69,.82],exp:.68,pared:7,zocalo:9,vereda:1,pela:0},
       {calle:0,techo:7,agua:.45,sol:[3.5,3.0,2.35],amb:[.55,.65,.86],niebla:[.72,.78,.88],exp:.54,pared:3,zocalo:9,vereda:9,pela:-.05},
       {calle:13,techo:6,agua:.25,sol:[3.9,3.1,2.05],amb:[.5,.6,.8],niebla:[.7,.76,.84],exp:.62,pared:3,zocalo:14,vereda:1,pela:.13},
       {calle:13,techo:7,agua:.5,sol:[3.3,3.05,2.6],amb:[.5,.62,.9],niebla:[.64,.72,.86],exp:.64,pared:12,zocalo:14,vereda:2,pela:0},
       {calle:9,techo:9,agua:.55,sol:[3.7,3.2,2.5],amb:[.56,.66,.8],niebla:[.7,.78,.8],exp:.6,pared:5,zocalo:9,vereda:9,pela:0},
       {calle:3,techo:9,agua:0,sol:[4.3,3.75,2.8],amb:[.62,.6,.58],niebla:[.88,.8,.64],exp:.6,pared:2,zocalo:2,vereda:2,pela:0,int:.34}],
 NC:27,ESC:[3,1.8,3,2,1.6,1,2.5,1.8,1.94,2.16,1.8,2,2,2,4,1,1,1,1,1,1,1,1,4,2.6,3.2,2.2]};
const contextoGL=cv=>{let g=null;try{if(!/[?&]basico/.test(location.search))g=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){}V2=!!g;return g||cv.getContext('webgl',{antialias:true,alpha:false})};

{const n=(a,b,c)=>{const l=Math.hypot(a,b,c);return[a/l,b/l,c/l]};HD.LR=n(-.75,.7,-.55);HD.LA=n(-.35,.7,.62)}
// ── Lo que comparten todos los programas
HD.glsl=()=>`#version 300 es
#define CAL ${HD.cal}
#define CERCA ${(HD.cerOK===undefined?(HD.cerOK=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=18&&gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)>=24):HD.cerOK)?1:0}
precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;
uniform vec3 uCam,uSl,uSolC,uAmbC,uNiebC,uL1c;uniform vec4 uL1;uniform float uHdr,uExp,uTm,uMo,uDin,uCer;uniform vec2 uPl,uSz;uniform vec4 uFw;uniform mat3 uR;uniform mat4 uVE,uVD,uVN;
uniform sampler2D uCielo,uOc;uniform sampler2DShadow uSE,uSD;
#if CERCA==1
uniform sampler2DShadow uSN;
#endif
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
#if CAL==0
float fb(vec2 p){return(vn(p)*.5+vn(mat2(1.6,1.2,-1.2,1.6)*p+3.7)*.25)*1.33;} // liviana: manchas con dos pasadas de ruido en vez de cinco
#else
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s*1.03;}
#endif
uniform vec3 uCz,uCh;uniform float uNoche;
vec3 cielo(vec3 d,float l){vec2 uv=vec2(atan(d.z,d.x)*.1591549+.5,1.-asin(clamp(d.y,0.,1.))*.6366198);vec3 e=pow(textureLod(uCielo,vec2(uv.x,clamp(uv.y,.002,.996)),l).rgb,vec3(2.2));e=e/(1.02-min(e,.9));e*=mix(uCh,uCz,smoothstep(0.,.65,clamp(d.y,0.,1.)));float g=dot(e,vec3(.3,.59,.11));return max(vec3(0.),mix(vec3(g),e,1.12));}
// en la calle, lo que está cerca del horizonte son fachadas, no cielo
vec3 reflejo(vec3 d,float rug,float oc){vec3 c=cielo(vec3(d.x,abs(d.y)*.9+.02,d.z),rug*7.);float k=smoothstep(-.12,.55-.2*rug,d.y);return c*mix(vec3(.2,.19,.18),vec3(1.),k)*mix(.35,1.,oc);}
// en computadora la sombra se lee sin gradiente: DirectX arma y dibuja mucho más rápido. En celular queda como estaba
#define LSH(m,q) ${HD.movil()?'texture(m,q)':'textureLod(m,q,0.)'}
#if CAL==0
#define PCF(m,q,t) LSH(m,q)
#else
float pcf4(sampler2DShadow m,vec3 q,float t){return(LSH(m,q+vec3(-t,-t*.4,0.))+LSH(m,q+vec3(t*.4,-t,0.))+LSH(m,q+vec3(t,t*.4,0.))+LSH(m,q+vec3(-t*.4,t,0.)))*.25;}
float pcf9(sampler2DShadow m,vec3 q,float t){float s=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=LSH(m,q+vec3(float(i),float(j),0.)*t)*float((2-abs(i))*(2-abs(j)));return s/16.;}
float pcfS(sampler2DShadow m,vec3 q,float t){return(LSH(m,q+vec3(0.235702*t,0.000000*t,0.))+LSH(m,q+vec3(-0.301029*t,0.275769*t,0.))+LSH(m,q+vec3(0.046074*t,-0.525029*t,0.))+LSH(m,q+vec3(0.379433*t,0.494893*t,0.))+LSH(m,q+vec3(-0.696299*t,-0.123156*t,0.))+LSH(m,q+vec3(0.659587*t,-0.419590*t,0.))+LSH(m,q+vec3(-0.220605*t,0.820704*t,0.))+LSH(m,q+vec3(-0.420767*t,-0.810116*t,0.))+LSH(m,q+vec3(0.912865*t,0.333350*t,0.)))/9.;}
#if CAL==1
#define PCF(m,q,t) pcf4(m,q,t*1.7)
#else
#define PCF(m,q,t) pcfS(m,q,t*3.1)
#endif
#endif
float sombra(vec3 P,vec3 N){float nl=clamp(dot(N,uSl),0.,1.),ras=1.-nl;vec3 q=(uVE*vec4(P+N*(.07+.3*ras)+uSl*(.06+.24*ras),1.)).xyz*.5+.5;float s=1.;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&q.z<1.)s=PCF(uSE,q,1./float(textureSize(uSE,0).x));
#if CERCA==1
  if(uCer>.5){vec3 n=(uVN*vec4(P+N*(.03+.12*ras)+uSl*(.03+.1*ras),1.)).xyz*.5+.5;vec2 e=min(n.xy,1.-n.xy);float w=clamp(min(e.x,e.y)*14.,0.,1.);if(w>0.&&n.z<1.&&n.z>0.)s=mix(s,PCF(uSN,n,1./float(textureSize(uSN,0).x)),w);} // sombra de cerca: un mapa fino alrededor de la cámara
#endif
  if(uDin>.5&&s>.01){vec3 d=(uVD*vec4(P+N*.055,1.)).xyz*.5+.5;d.z-=.0012;if(d.x>.01&&d.y>.01&&d.x<.99&&d.y<.99&&d.z<1.)s*=PCF(uSD,d,1./1024.);}return s;}
// cuánto cielo ve el punto, guardado por casilla a dos alturas
uniform float uInt;
vec2 abierto(vec3 P,vec3 N){vec2 qo=(P.xz+N.xz*.45)/uSz;if(qo.x<0.||qo.y<0.||qo.x>1.||qo.y>1.)return vec2(1.,9.);vec4 o=textureLod(uOc,qo,0.);float h=P.y-(o.b*14.-2.);float v=mix(o.r,o.g,clamp(h/3.,0.,1.));v=mix(v,1.,clamp((h-3.5)/4.,0.,1.)*(1.-o.a));return vec2(max(v,uInt),h);}
uniform sampler2D uFar;
vec3 farol(vec3 P,vec3 N){vec2 q=(P.xz+N.xz*.45-uFw.xy)/uFw.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);vec3 l=textureLod(uFar,q,0.).rgb;if(l.x*uNoche+l.y<.004)return vec3(0.);float h=P.y-(l.z*14.-2.),fl=1.+.1*sin(uTm*11.+P.x*.7)+.06*sin(uTm*23.7+P.z*.9);return(vec3(1.,.64,.32)*l.x*uNoche*2.5+vec3(1.,.52,.19)*l.y*3.6*fl)*1.25/(1.+h*h*.5);}
float gEsp=1.,gDes=0.;
float gSol=1.; // cuánto brillo directo del sol: el pasto y la tierra casi no espejan
vec3 iluminar(vec3 P,vec3 N,vec3 V,vec3 alb,float rug,float met,float oc,float sh){
  float nl=max(dot(N,uSl),0.)*sh,nv=max(dot(N,V),.001);vec3 f0=mix(vec3(.04),alb,met),dif=alb*(1.-met);
  vec3 amb=mix(uAmbC*vec3(.62,.52,.42)*.62,uAmbC,N.y*.5+.5)*oc;amb*=1.95;amb+=uSolC*vec3(.1,.088,.07)*oc*(1.-abs(N.y)*.6);
  vec3 c=dif*(uSolC*nl+amb);
#if CAL==0
  // liviana: brillo simple y reflejo del cielo aproximado con el color del ambiente (sin leer la foto del cielo)
  {vec3 H=normalize(uSl+V);float nh=max(dot(N,H),0.),li=1.-rug;c+=uSolC*nl*f0*pow(nh,4.+li*li*120.)*(.25+li*li*5.);c+=uAmbC*oc*(f0*.55+li*.03*(1.-nv))*gEsp;}
  if(uL1.w>0.){vec3 l=uL1.xyz-P;float q=dot(l,l);c+=dif*uL1c*max(dot(N,l)/sqrt(q)*.8+.2,0.)*max(0.,1.-q/(uL1.w*uL1.w))/(1.+q*.6);}
  return c;
#endif
  vec3 H=normalize(uSl+V);float a=max(rug*rug,.012),a2=a*a,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.,lh=max(dot(uSl,H),0.);vec3 F=f0+(1.-f0)*pow(1.-lh,5.);
  c+=gSol*uSolC*nl*F*min(a2/(d*d)/(max(.1,lh*lh)*(rug*4.+2.)),9.);
  vec4 rr=rug*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(rr.x*rr.x,exp2(-9.28*nv))*rr.x+rr.y;vec2 AB=vec2(-1.04,1.04)*a4+rr.zw;{vec3 rf=reflejo(reflect(-V,N),rug,oc);rf=mix(rf,dot(rf,vec3(.3,.55,.15))*vec3(1.08,1.,.88)*.9,gDes);c+=rf*(f0*AB.x+AB.y)*mix(oc,1.,.25)*gEsp;}
  if(uL1.w>0.){vec3 l=uL1.xyz-P;float q=dot(l,l);c+=dif*uL1c*max(dot(N,l)/sqrt(q)*.8+.2,0.)*max(0.,1.-q/(uL1.w*uL1.w))/(1.+q*.6);}
  return c;}
vec3 aces(vec3 x){x*=uExp;x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
vec3 niebla(vec3 c,vec3 P,vec3 V,float D){float f=1.-exp(-pow(max(D-8.,0.)/460.,1.25));f*=mix(1.,.8,clamp(P.y/30.,0.,1.));f=max(f,(1.-exp(-max(D-6.,0.)/85.))*exp(-max(P.y-.3,0.)/2.6)*.4);float s=max(dot(-V,uSl),0.);vec3 n=mix(uNiebC,cielo(normalize(vec3(-V.x,.09,-V.z)),4.),.55)+uSolC*pow(s,6.)*.1;return mix(c,n,min(f,.93));}
vec4 sale(vec3 c){if(!(c.r+c.g+c.b<1e4))return vec4(.03,.03,.03,1.);if(uHdr<.5){c=pow(aces(c),vec3(.4545));return vec4(c,1.);}return vec4(min(c,vec3(60.)),1.);}
`;

HD.glslGraf=`
uniform sampler2DArray uGf;uniform vec4 uGr;uniform vec3 uG0,uG1,uG2,uG3;
vec3 tono(float f){f=fract(f)*3.;vec3 a=f<1.?uG1:f<2.?uG2:uG3,b=f<1.?uG2:f<2.?uG3:uG1;return mix(a,b,smoothstep(.3,.7,fract(f)));}
vec3 arco(float f){return pow(clamp(abs(fract(f+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.),vec3(1.8))*.9+.02;}
vec2 cara2(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x*1.3&&a.y>a.z*1.3?vec2(-p.z,p.x):a.x>a.z?vec2(-p.z*sign(n.x),-p.y):vec2(p.x*sign(n.z),-p.y);}
// piezas: relleno, contorno y turno de color; modos: 0 flujo 1 neón 2 goteo 3 aerosol 4 falla 5 cinta 6 arcoíris 7 fuego 8 titila
vec3 graf(vec2 uv,out float em){float t=uTm;int m=int(uGr.y+.5);vec2 q=uv;
  if(m==4){float b=floor(uv.y*16.),k=floor(t*7.),n=h1(vec2(b,k));q.x+=step(.86,n)*(h1(vec2(b,k+3.))-.5)*.3;}
  if(m==5)q.x+=t*.14;if(m==7)q+=vec2(vn(vec2(uv.x*7.,uv.y*6.+t*2.6))-.5,(vn(vec2(uv.y*5.+t*2.2,uv.x*8.))-.5)*1.6)*.07*(1.-fract(uv.y*2.)*.5);
  vec2 dx=dFdx(uv),dy=dFdy(uv);vec3 g=textureGrad(uGf,vec3(q,uGr.x),dx,dy).rgb,s=textureGrad(uGf,vec3(uv*.83+vec2(.31,.17),6.),dx,dy).rgb;
  vec3 c=mix(uG0,uG2*.5,smoothstep(.45,.85,vn(uv*2.3+3.))*.55);c=mix(c,uG3*.7,s.b*.5);c=mix(c,uG1,smoothstep(.4,.6,s.r)*.85);
  float f=g.b,k=g.r;vec3 col=tono(f);em=0.;
  if(m==0)col=tono(f*.6+uv.x*.35-t*.22);
  else if(m==1){float p=.5+.5*sin(t*2.6-uv.x*7.+f*6.28);col=mix(uG0,tono(f),.12+.5*p);em=k*p*.55+g.g*.0;}
  else if(m==3){float cy=t*.16+f,id=floor(cy),n=vn(uv*7.+id*5.)*.65+vn(uv*31.+id)*.35,a=smoothstep(-.05,.05,fract(cy)*1.35-n);vec3 v=tono(id*.37+f),w=tono((id+1.)*.37+f);col=mix(v,w,a);em=(1.-abs(a*2.-1.))*.5;}
  else if(m==4){float b=step(.93,h1(vec2(floor(t*5.),floor(uv.y*9.))));col=mix(tono(f),tono(f+.5),b);em=b*.4;}
  else if(m==6)col=arco(f+uv.x*.25-t*.12);
  else if(m==7){float y=fract(uv.y*2.);col=mix(uG3,mix(uG1,uG2,smoothstep(.2,.65,y)),smoothstep(.0,.4,y+.25*sin(t*3.+f*20.)));em=smoothstep(.25,1.,y)*.55;}
  else if(m==8){float p=smoothstep(.55,.95,sin(t*2.2+f*25.)*.5+.5);col=mix(tono(f)*.55,mix(tono(f),vec3(1.),.25),p);em=p*.55;}
  c=mix(c,vec3(.008,.008,.012),g.g*.96);float luz=.82+.35*smoothstep(.2,.9,fract(-uv.y*2.));c=mix(c,col*luz,k);if(m==1)c=mix(c,tono(f)*1.1,g.g*(1.-k)*.0);
  if(m==2){float L=s.g*(.55+.45*sin(t*.35+floor(uv.x*20.)*1.7)),y=fract(uv.y),d=smoothstep(0.,.012,L-y)*step(.12,s.g);vec3 dc=tono(floor(uv.x*20.)*.21+.1);float bo=smoothstep(.05,.0,abs(L-y-.02));c=mix(c,dc*(.85+.6*bo),d);}
  em*=uGr.w;return c;}
`;
HD.srcMundo=()=>[`#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in float aM;layout(location=3)in vec4 aN;layout(location=4)in vec2 aU;
uniform mat4 uVP,uM;uniform vec3 uT;uniform float uTm;out vec3 vC,vP,vN,vF;out vec2 vU;flat out int vM;
void main(){vec4 w=uM*vec4(aP,1.);vec3 s=vec3(dot(uM[0].xyz,uM[0].xyz),dot(uM[1].xyz,uM[1].xyz),dot(uM[2].xyz,uM[2].xyz));vN=mat3(uM)*(aN.xyz/s);vM=int(aM+.5);vU=aU*8.;vF=vec3(aU.y,aC.a,aN.w);
  if(vM==13||vM==25){float k=vM==25?(1.-vU.y)*.09:.05;{vec2 q=w.xz-vec2(.8,.6)*uTm*6.8;float rf=(.5+.5*sin(dot(q,vec2(.09,.07))))*(.5+.5*sin(dot(q,vec2(-.05,.11))+1.7));k*=.5+2.2*rf;w.xz+=vec2(.8,.6)*rf*k*1.6;}w.x+=sin(uTm*1.7+w.x*.8+w.z*.6)*k;w.z+=cos(uTm*1.3+w.z*.9+w.y)*k*.8;}
  if(vM==24){vec2 q=w.xz*.11-vec2(.8,.6)*uTm*.75,i=floor(q),f=fract(q);f=f*f*(3.-2.*f); // telas: la misma ráfaga que camina por el pasto y los árboles
    #define HT(p) fract(sin(dot(p,vec2(127.1,311.7)))*43758.5)
    float rf=smoothstep(.3,.85,mix(mix(HT(i),HT(i+vec2(1,0)),f.x),mix(HT(i+vec2(0,1)),HT(i+1.),f.x),f.y)),al=sin(uTm*6.3+w.x*5.+w.y*7.+w.z*4.)*.022*(.35+rf)+sin(uTm*1.7+w.x*.8+w.z*.6)*.02;
    w.xz+=vec2(.8,.6)*(rf*.24+al)*vU.y;w.y+=(rf*.07+al*.5)*vU.y*vU.y;}
  vC=aC.rgb*uT;vP=w.xyz;gl_Position=uVP*w;}`,HD.glsl()+`
in vec3 vC,vP,vN,vF;in vec2 vU;flat in int vM;out vec4 oC;uniform sampler2DArray uTc,uTr,uGf;uniform sampler2D uHo,uRf,uIm,uEn,uCb;uniform vec4 uCc;uniform vec4 uPj[4];uniform vec4 uTe;uniform vec4 uTp;const float uEg=.5;uniform float uEsc[27];
struct Mat{vec3 a;vec3 n;float r;};
vec2 plano(vec3 P,vec3 G,out vec3 T,out vec3 B){vec3 a=abs(G);if(a.y>.7){T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);return P.xz;}if(a.x>a.z){T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);return vec2(P.z,-P.y);}T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);return vec2(P.x,-P.y);}
Mat toma(int l,vec2 uv,vec3 T,vec3 B,vec3 G,float des,float rel){vec3 q=vec3(uv/uEsc[l],float(l)),c=texture(uTc,q).rgb,r=texture(uTr,q).rgb;c=pow(c,vec3(2.2))/.22;c=mix(c,vec3(dot(c,vec3(.25,.55,.2))),des);Mat m;m.a=c;m.r=r.b;
#if CAL>0
  vec2 n=(r.rg*2.-1.)*rel;m.n=normalize(T*n.x+B*n.y+G*sqrt(max(.05,1.-dot(n,n))));
#else
  m.n=G;
#endif
  return m;}
// lo mismo con la derivada dada: en el piso fundido la capa cambia de un píxel al de al lado
Mat tomaG(int l,vec2 uv,vec2 dx,vec2 dy,vec3 T,vec3 B,vec3 G,float des,float rel){float e=uEsc[l];vec3 q=vec3(uv/e,float(l)),c=textureGrad(uTc,q,dx/e,dy/e).rgb,r=textureGrad(uTr,q,dx/e,dy/e).rgb;c=pow(c,vec3(2.2))/.22;c=mix(c,vec3(dot(c,vec3(.25,.55,.2))),des);Mat m;m.a=c;m.r=r.b;
#if CAL>0
  vec2 n=(r.rg*2.-1.)*rel;m.n=normalize(T*n.x+B*n.y+G*sqrt(max(.05,1.-dot(n,n))));
#else
  m.n=G;
#endif
  return m;}
// sin repetición a la vista: dos muestras corridas al azar por zonas grandes, mezcladas donde se parecen
Mat tomaN(int l,vec2 uv,vec2 dx,vec2 dy,vec3 T,vec3 B,vec3 G,float des,float rel){float k=vn(uv*.13+5.)*7.+vn(uv*.31)*1.5,i=floor(k),f=k-i;Mat a=tomaG(l,uv+sin(vec2(3.,7.)*i)*11.,dx,dy,T,B,G,des,rel),c=tomaG(l,uv+sin(vec2(3.,7.)*(i+1.))*11.,dx,dy,T,B,G,des,rel);float w=smoothstep(.2,.8,f-.12*dot(a.a-c.a,vec3(1.)));a.a=mix(a.a,c.a,w);a.r=mix(a.r,c.r,w);a.n=normalize(mix(a.n,c.n,w));return a;}
// nieve: arena cuyo tinte tira a azul, medido contra el color de referencia de la mezcla
float nieS(vec3 c,bool fu){vec3 r=fu?mat4x3(.86,.78,.6,.34,.5,.24,.6,.57,.5,.52,.47,.4)*vec4(vF,max(0.,1.-vF.x-vF.y-vF.z)):vec3(.86,.78,.6);return smoothstep(1.14,1.32,c.b*r.r/max(c.r*r.b,.001));}
int gCa=-1;
int capaS(int mt){if(gCa>=0&&mt==1)return gCa;return mt==32?24:mt==1?int(uTe.x):mt==16?13:mt==2?int(uTp.z):mt==3?2:mt==28?26:11;}
vec3 baseS(int mt,int l,vec3 b,vec3 a){if(mt!=11)b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,.55);b*=a*(mt==11?.75:mt==2?.62:.8);if(l==0)b*=1.55;if(mt==32)b*=vec3(1.2,1.04,.82);return b;}
float hq(vec3 H){return textureLod(uOc,H.xz/uSz,0.).b*14.-2.;}
// foto del lugar tomada desde donde está el jugador, en seis caras: da el color real de cada punto reflejado
vec3 cubo(vec3 d){vec3 a=abs(d);vec2 uv;float k;
  if(a.y>max(a.x,a.z)){uv=vec2(d.x,d.z)/d.y;if(d.y<0.)uv.x=-uv.x;k=d.y>0.?4.:5.;}
  else if(a.z>=a.x){if(d.z<0.){uv=vec2(d.x,d.y)/a.z;k=0.;}else{uv=vec2(-d.x,d.y)/a.z;k=2.;}}
  else{if(d.x>0.){uv=vec2(d.z,d.y)/a.x;k=1.;}else{uv=vec2(-d.z,d.y)/a.x;k=3.;}}
  uv=clamp(uv/1.035*.5+.5,.004,.996);float fi=floor(k/3.);return textureLod(uCb,vec2((k-fi*3.+uv.x)/3.,(fi+uv.y)*.5),0.).rgb;}
// lo que se ve reflejado en un vidrio: se recorre el mapa casilla por casilla hasta dar con una pared o con el piso
vec3 entorno(vec3 P,vec3 N,vec3 R,vec3 cie){
#if CAL>1
  ivec2 ts=textureSize(uEn,0);if(ts.x<4)return cie;float ce=uSz.x/float(ts.x);vec3 O=P+N*.06;vec2 g=O.xz/ce;ivec2 c=ivec2(floor(g));vec2 sg=vec2(R.x<0.?-1.:1.,R.z<0.?-1.:1.),iv=1./max(abs(R.xz),vec2(1e-4)),tM=(vec2(c)+max(sg,0.)-g)*ce*sg*iv,tD=ce*iv;float t=0.;
  int kh=0;bool ex=false;vec4 q=texelFetch(uEn,clamp(c,ivec2(0),ts-1),0);float th=0.;
  for(int i=0;i<16;i++){ex=tM.x<tM.y;float t1=ex?tM.x:tM.y,hc=q.a*26.-2.;
    if(O.y+R.y*t1<hc&&R.y<0.){kh=1;th=(hc-O.y)/R.y;break;}
    if(ex){c.x+=int(sg.x);tM.x+=tD.x;}else{c.y+=int(sg.y);tM.y+=tD.y;}t=t1;if(c.x<0||c.y<0||c.x>=ts.x||c.y>=ts.y)break;
    q=texelFetch(uEn,c,0);if(O.y+R.y*t<q.a*26.-2.05){kh=2;th=t;break;}
    if(t>44.)break;}
  if(kh>0){vec3 H=O+R*th;if(uCc.w>.5)return cubo(H-uCc.xyz)*.42;vec3 col;
    if(kh==1){float l=.78+.3*vn(H.xz*1.3)+.12*vn(H.xz*9.);col=q.rgb*l*(uAmbC*.85+uSolC*max(uSl.y,0.)*.5*(.35+.65*abierto(H,vec3(0.,1.,0.)).x))*.62;return mix(col,cie,smoothstep(14.,34.,th)*.6);}
    float hw=q.a*26.-2.;vec3 n=ex?vec3(-sg.x,0.,0.):vec3(0.,0.,-sg.y);float u=ex?H.z:H.x,fy=fract((H.y-hw)/3.1),fu=fract(u/2.4);float ven=step(.28,fy)*step(fy,.72)*step(.3,fu)*step(fu,.7)*step(H.y,hw-.5);
    col=q.rgb*(.85+.25*vn(vec2(u*2.,H.y*2.)))*mix(1.,.5,ven);float bq=hq(H);col*=mix(.62,1.,smoothstep(bq,bq+1.,H.y));col*=(uAmbC*.8+uSolC*max(dot(n,uSl),0.)*.55)*.5;return mix(col,cie,smoothstep(16.,40.,th)*.6);}
  if(uCc.w>.5)return mix(cubo(R)*.42,cie,smoothstep(.0,.25,R.y));
#endif
  return cie;}
vec4 reflPJ(vec3 P,vec3 R){vec4 o=vec4(0.);
#if CAL>1
  float tm=1e9,rr=dot(R.xz,R.xz);if(rr<.0004)return o;vec2 r=R.xz/sqrt(rr);float kv=abs(r.x)>abs(r.y)?(r.x>0.?0.:1.):(r.y>0.?2.:3.);
  for(int i=0;i<4;i++){vec4 j=uPj[i];if(j.w<.5)continue;vec2 q=P.xz-j.xz;float t=-dot(q,R.xz)/rr;if(t<.25||t>tm)continue;float h=(P.y+R.y*t-j.y)*.5;if(h<.01||h>.99)continue;float u=dot(q+R.xz*t,vec2(-r.y,r.x))*.5+.5;if(u<.01||u>.99)continue;
    vec4 c=textureLod(uIm,vec2((kv+u)*.25,(j.w-1.+h)*.25),0.);if(c.a<.04)continue;tm=t;o=vec4(c.rgb/c.a,smoothstep(.04,.6,c.a)*(1.-smoothstep(10.,16.,t)));}
#endif
  return o;}
void main(){vec3 G=normalize(vN),N=G,V=uCam-vP;float D=length(V);V/=D;int mt=vM;if(uMo>.5){V=normalize(uR*V);G=normalize(uR*G);N=G;}
  vec3 b=pow(vC,vec3(2.2)),alb=b,emi=vec3(0.);float rug=.8,met=0.,trans=0.,capa=0.;int eq=0;vec3 eR=vec3(0.),eC=vec3(0.),pR=vec3(0.),eS=vec3(0.);float eK=0.,eM=1.,pA=0.,pB=0.,pC=0.;vec2 oh=uMo>.5?vec2(uPl.y,3.):abierto(vP,G);float oc=oh.x,hh=oh.y;
  bool fu=mt>=35&&mt<=37;float pu=1.,tb=0.,di9=9.;int mB=0;vec3 bB=vec3(0.);
  if(fu){ // piso fundido: gana la clase con más peso en ese punto, con un ruido que rompe el borde, y se mezcla en unos centímetros con la segunda
    vec4 w=vec4(vF,max(0.,1.-vF.x-vF.y-vF.z));vec3 t=vC/max(mat4x3(.86,.78,.6,.34,.5,.24,.6,.57,.5,.52,.47,.4)*w,vec3(.05));
    float n1=(fb(vP.xz*.8+5.)-.5)*1.1+(vn(vP.xz*3.7)-.5)*.35+(vn(vP.xz*15.)-.5)*.22,n2=(fb(vP.xz*.9+50.)-.5)*.9+(vn(vP.xz*4.1+9.)-.5)*.3;
    vec4 e=w+vec4(n1,-n1,n2,-n2)*2.*w*(1.-w);int A=0,C=1;if(e.y>e.x){A=1;C=0;}for(int i=2;i<4;i++){if(e[i]>e[A]){C=A;A=i;}else if(e[i]>e[C])C=i;}
    float di=e[A]-e[C];di9=di;pu=smoothstep(0.,.3,di);int ca=vM==36?16:1;gCa=vM==37?0:-1;
    mt=A==0?32:A==1?11:A==2?2:ca;mB=C==0?32:C==1?11:C==2?2:ca;
    const vec3 R[4]=vec3[4](vec3(.86,.78,.6),vec3(.34,.5,.24),vec3(.6,.57,.5),vec3(.52,.47,.4));b=pow(t*R[A],vec3(2.2));bB=pow(t*R[C],vec3(2.2));alb=b;}
  if(mt>0){vec3 T,B;vec2 uv=plano(vP,G,T,B);float g1=vn(uv*.23+3.),g2=vn(uv*.9+11.);
    if(mt==1||mt==16||mt==2||mt==3||mt==11||mt==28||mt==32){int l=capaS(mt);vec2 dx=dFdx(vP.xz),dy=dFdy(vP.xz);Mat m;if(fu)m=tomaG(l,uv,dx,dy,T,B,G,mt==11?.1:.25,mt==2?1.35:1.15);else m=toma(l,uv,T,B,G,mt==11?.1:.25,mt==2?1.35:1.15);
      if(mt!=11)b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,mt==3?.32:.55);alb=b*m.a*(mt==11?.75:mt==2?.62:.8);N=m.n;rug=m.r;if(l==0)alb*=1.55;if(mt==28)alb=vec3(.1,.07,.045)*m.a;
      float lum=dot(m.a,vec3(.33));if(mt==32)alb*=vec3(1.2,1.04,.82);
      if(fu&&di9<.55){int lB=capaS(mB);Mat q=tomaG(lB,uv,dx,dy,T,B,G,mB==11?.1:.25,mB==2?1.35:1.15);float hA=dot(m.a,vec3(.33)),hB=dot(q.a,vec3(.33)),an=min(.05+D*.004,.2);tb=1.-smoothstep(-an,an,di9+clamp(hA-hB,-.9,.9)*.3);vec3 cB=baseS(mB,lB,bB,q.a);if(mB==11){float r2=fb(vP.xz*.11+31.),p2=1.-G.y,l2=dot(q.a,vec3(.33));cB=mix(cB,vec3(.27,.245,.21)*(.55+1.1*l2)*(.8+.4*r2),max(smoothstep(.03,.085,p2+(r2-.5)*.03),smoothstep(8.5,15.,vP.y+(r2-.5)*7.))*.85);}if(mB==32)cB=mix(cB,vec3(.6,.64,.7)*(.7+.6*dot(q.a,vec3(.33))),nieS(vC,fu)*.9);vec3 cA=alb;alb=mix(alb,cB,tb);N=normalize(mix(N,q.n,tb));rug=mix(rug,q.r,tb);bool dA=mt==1||mt==16||mt==2,dB=mB==1||mB==16||mB==2;if(dA!=dB){float ba=1.-smoothstep(.03,.5,di9),jt=1.-smoothstep(.5,1.2,mix(hA,hB,tb)),du=dA?1.-tb:tb;vec3 ti=mt==32?cA*.85:mB==32?cB*.85:vec3(.17,.125,.082)*(.55+.6*hA);float q2=ba*(.3+.7*jt)*smoothstep(.2,.6,vn(vP.xz*2.3)+.4*ba)*(.35+.6*du);alb=mix(alb,ti,q2);rug=mix(rug,.95,q2);}}
      if(mt==11||mt==32||mt==28){gSol=mt==32?.3:.08;gEsp*=mt==32?.5:.35;}
      if(mt==11||mt==32){float mn=fb(vP.xz*.03+7.),m2=fb(vP.xz*.11+31.),pe=1.-G.y; // tierra seca a manchas, roca en lo empinado y orilla mojada con espuma
#if CAL>0
        if(mt==11&&pu>.02){Mat cs=tomaN(25,uv,dx,dy,T,B,G,0.,1.2);float qs=smoothstep(.38,.62,fb(vP.xz*.045+70.)+.18*(vn(vP.xz*1.3)-.5))*pu;alb=mix(alb,b*cs.a*.8,qs);N=normalize(mix(N,cs.n,qs));lum=mix(lum,dot(cs.a,vec3(.33)),qs);}
#endif
        if(mt==11){alb=mix(alb,alb*vec3(1.3,1.08,.72),smoothstep(.42,.7,mn)*.75*pu);alb=mix(alb,vec3(.16,.115,.075)*(.6+.8*lum),smoothstep(.56,.72,m2)*.55*pu);}
        float ro=smoothstep(.03,.085,pe+(m2-.5)*.03);if(mt==32)ro*=smoothstep(1.5,4.,vP.y);if(mt==11)ro=max(ro,smoothstep(8.5,15.,vP.y+(m2-.5)*7.));ro=smoothstep(.3,.7,ro+(vn(vP.xz*1.9)+.5*vn(vP.xz*7.)-.75)*2.4*ro*(1.-ro));
        if(ro>.01){Mat k=tomaN(23,uv*.55,dx*.55,dy*.55,T,B,G,.35,1.9);float es=.72+.5*vn(vec2(vP.y*1.3+fb(vP.xz*.2)*3.,dot(vP.xz,vec2(.13,.1)))),k2=1.;
#if CAL>0
          Mat kd=tomaG(23,uv.yx*2.3+3.,dx.yx*2.3,dy.yx*2.3,T,B,G,.4,1.4);k2=.6+.4*dot(kd.a,vec3(.33));k.n=normalize(k.n+kd.n*.6);
#endif
          alb=mix(alb,vec3(.235,.215,.19)*k.a*es*k2*(.8+.4*m2),ro*.97);N=normalize(mix(N,k.n,ro));rug=mix(rug,.92,ro);}
        if(mt==32){float nv=nieS(vC,fu)*.9;alb=mix(alb,vec3(.6,.64,.7)*(.7+.6*lum),nv);rug=mix(rug,.55,nv);}
        if(mt==11){float nv=smoothstep(23.,29.,vP.y+(mn-.5)*9.);alb=mix(alb,vec3(.6,.64,.7)*(.7+.6*lum),nv*.92);rug=mix(rug,.55,nv);}
        if(mt==32){float wl=-.5+.05*sin(uTm*.9+dot(vP.xz,vec2(.21,.17)))+.2*(fb(vP.xz*.06+3.)-.5)+.04*sin(uTm*.55+vP.x*.11-vP.z*.13),mo=smoothstep(wl+.34,wl+.05,vP.y+.08*(vn(vP.xz*.7)-.5));alb*=mix(vec3(1.),vec3(.5,.47,.44),mo);rug=mix(rug,.4,mo);gSol=mix(gSol,.7,mo);float fo=smoothstep(.034,.0,abs(vP.y-wl-.03-.03*vn(vP.xz*.9+uTm*.2)))*(.35+.65*vn(vP.xz*4.+uTm*.5))+.3*smoothstep(.012,0.,abs(vP.y-wl-.1-.03*sin(uTm*.4+vP.x*.2)-.04*vn(vP.xz*.5)))*vn(vP.xz*2.2);fo=min(fo,1.)*smoothstep(.3,.62,vn(vP.xz*.8+uTm*vec2(.12,.09))+.25*vn(vP.xz*3.1));alb=mix(alb,vec3(.85,.88,.9),fo*.85);}}
      // variación grande sacada de la misma foto, para que no se note la repetición
      float gv;if(fu){float e=uEsc[l]/.21;gv=dot(textureGrad(uTc,vec3(uv.yx/uEsc[l]*.21+.37,float(l)),dx.yx/e,dy.yx/e).rgb,vec3(.33));}else gv=dot(texture(uTc,vec3(uv.yx/uEsc[l]*.21+.37,float(l))).rgb,vec3(.33));alb*=mix(1.,mix(.72,1.28,smoothstep(.25,.75,gv*1.0)),pu);
      float f1=fb(uv*.42),f2=fb(uv*1.7+9.);
      // tierra en juntas y rincones, manchas con borde irregular
      float mu=vU.x,ti=smoothstep(.56,.78,f1*.7+f2*.3+mu*.42+(1.-lum)*.1);if(mt!=11)alb=mix(alb,alb*vec3(.5,.43,.34)+vec3(.012,.009,.005),ti*.75*pu);
      if(mt!=11&&mt!=28&&mt!=32){float ac=smoothstep(.66,.74,fb(uv*.9+31.))*smoothstep(.45,.62,f2)*pu;alb*=1.-.42*ac;rug=mix(rug,.55,ac*.6);
        float mo=smoothstep(.5,.85,mu)*smoothstep(.42,.62,f2)*smoothstep(1.05,.7,lum);alb=mix(alb,vec3(.05,.075,.025)*(.5+lum),mo*.7*pu);}
      if(mt==11)alb=mix(alb,vec3(.13,.095,.06)*m.a,smoothstep(.55,.75,f1)*.6*pu);
#if CAL>0
      // charcos: el agua entra primero por las juntas y lo hundido
      if(mt!=11&&mt!=28&&mt!=32&&uTe.z>0.){float th=.715-.2*uTe.z,p=fb(vP.xz*.24+17.)+(.9-min(dot(textureLod(uTc,vec3(uv/uEsc[l],float(l)),3.).rgb,vec3(1.5)),1.4))*.05;float q=smoothstep(th,th+.018,p)*smoothstep(.95,.99,G.y)*pu,w=smoothstep(th-.07,th+.01,p)*pu;alb*=1.-.42*w;rug=mix(rug,.5,w*.5);
        if(q>0.){vec2 e=vec2(.05,0.),z=vP.xz*2.6+uTm*vec2(.18,.13);float n0=vn(z);vec3 on=normalize(vec3((n0-vn(z+e.xy))*.22,1.,(n0-vn(z+e.yx))*.22));N=normalize(mix(N,on,q));rug=mix(rug,.1,q);alb*=1.-.5*q;float fr=.07+.93*pow(1.-max(dot(N,V),0.),5.);vec3 rs=reflejo(reflect(-V,N),.04+.5*smoothstep(.86,.985,V.y),oc)*.6+farol(vP,vec3(0.,1.,0.))*.45;
#if CAL>0
      vec4 rf=textureLod(uRf,gl_FragCoord.xy/(vec2(textureSize(uRf,0))*2.)+N.xz*.01,0.);emi+=mix(rs*fr,rf.rgb*max(fr,.6),rf.a*smoothstep(.45,.85,q))*q;
#else
      emi+=rs*fr*q;
#endif
      }}
#endif
    }else if(mt==4){int lp=int(uTp.x);vec2 ub=uv;float sil=1.;if(lp==2){float fi=floor(uv.y-.015);ub.x+=mod(fi,2.)*.5;sil=.88+.24*h1(vec2(floor(ub.x-.015),fi));}Mat m=toma(lp,ub,T,B,G,lp==3?1.:.6,lp==3?.9:lp==2?.8:1.2);m.a*=sil;if(lp==5)b=mix(b,vec3(1.,.7,.52),.7);float k=vn(uv*.55+vP.zx*.05)*.6+vn(uv*2.3)*.28+vn(uv*7.)*.12;k+=smoothstep(1.8,.3,hh)*.16;k=lp==3?smoothstep(.63-uTp.w,.7-uTp.w,k):0.;b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,lp==3?.66:.8)*(lp==3?.82:lp==5?1.05:1.25);alb=b*m.a;N=m.n;rug=m.r;
      if(k>0.){Mat w=toma(4,uv,T,B,G,.35,1.2);vec3 gr=vec3(.42,.39,.34)*w.a;alb=mix(alb,mix(gr,alb*.8,.25),k*.8);N=normalize(mix(N,w.n,k));}
      // chorreaduras de lluvia y tierra
      float ch=vn(vec2(uv.x*3.1,uv.y*.16))*vn(vec2(uv.x*9.,uv.y*.3+4.));alb*=1.-.2*smoothstep(.34,.8,ch);alb*=.86+.24*g1;alb=mix(alb,alb*vec3(.55,.47,.38),smoothstep(1.5,.0,hh+g2*.7)*.7);}
    else if(mt==5){int lz=int(uTp.y);Mat m=toma(lz,uv,T,B,G,.55,1.3);b=lz==5?mix(vec3(.17,.12,.095)*(.5+1.4*dot(b,vec3(.3,.55,.15))),b,.35):mix(vec3(.5,.47,.42),b,.25)*(lz==14?1.25:.9);alb=b*m.a*.95;N=m.n;rug=m.r+.2;alb*=.8+.35*g1;alb=mix(alb,alb*vec3(.5,.45,.36),smoothstep(.9,.0,hh+g2*.4)*.7);}
    else if(mt==6){int l=int(uTe.y);if(G.y<.5)l=9;Mat m=toma(l,uv,T,B,G,l==6?.55:.7,1.2);if(l==6)b=vec3(.2,.105,.068);alb=b*m.a;N=m.n;rug=m.r;alb*=.6+.5*g1;alb=mix(alb,alb*vec3(.4,.4,.34),smoothstep(.45,.7,fb(uv*.6))*.7);}
    else if(mt==8){Mat m=toma(9,uv,T,B,G,.75,1.1);alb=b*m.a*.9;N=m.n;rug=m.r;alb*=.82+.3*g1;}
    else if(mt==9){Mat m=toma(10,uv,T,B,G,.4,1.2);b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,.7);alb=b*m.a;N=m.n;rug=m.r+.1;}
    else if(mt==10){vec2 c=floor(vP.xz/2.4)+floor(vP.y/3.);float h=h1(c+G.xz*7.);float cor=step(.45,h)*smoothstep(.0,.05,abs(fract(uv.x/2.4)-.5)-.12*h);alb=mix(vec3(.012,.014,.018),vec3(.3,.27,.22)*(.6+.4*sin(uv.x*46.)),cor*.55);rug=.06;N=normalize(G+(vn(uv*1.7)-.5)*.035*(T+B));vec3 R=reflect(-V,N);float f=.07+.93*pow(1.-max(dot(N,V),0.),4.);{float f2=max(f,.11);eq=1;eR=R;pR=R;eC=reflejo(vec3(R.x,R.y+.16,R.z),.05,1.)*f/f2;eK=f2*1.6;pA=.32;pB=.12;pC=.8*(1.-step(.62,h)*uNoche);eS=vec3(1.,.68,.34)*step(.62,h)*uNoche*.9;}}
    else if(mt==12){Mat m=toma(8,uv,T,B,G,1.,1.3);alb=b*m.a;N=m.n;rug=m.r*.8;met=.25;float ox=smoothstep(.68,.8,vn(uv*2.3)*.45+vn(uv*8.)*.35+vn(uv*23.)*.2+smoothstep(.45,.0,hh)*.2);if(ox>0.){Mat w=toma(16,uv,T,B,G,.1,1.);alb=mix(alb,vec3(.15,.085,.055)*mix(vec3(1.),w.a,.6),ox);rug=mix(rug,.85,ox);met*=1.-ox;}alb*=.8+.35*g1;}
    else if(mt==13||mt==25){vec4 t=texture(uHo,vec2((clamp(fract(vU.x),.01,.99)+(mt==25?1.:0.)+floor(vU.x))*.25,vU.y));if(t.a<.45)discard;float L=dot(pow(t.rgb,vec3(2.2)),vec3(.3,.6,.1));alb=b*(.35+2.1*L);trans=.75;rug=.8;gSol=.12;gEsp*=.4;if(mt==13&&!gl_FrontFacing)alb*=.85;if(mt==25)alb*=.45+.75*(1.-vU.y);N=G;}
    else if(mt==26){vec2 w=vP.xz*3.+uTm*vec2(.5,.35);float n0=vn(w)+.5*vn(w*2.3-uTm),e=.08;N=normalize(vec3((n0-vn(w+vec2(e,0.))-.5*vn((w+vec2(e,0.))*2.3-uTm))*.9,1.,(n0-vn(w+vec2(0.,e))-.5*vn((w+vec2(0.,e))*2.3-uTm))*.9));alb=vec3(.02,.09,.1);rug=.12;vec3 R=reflect(-V,N);emi=cielo(vec3(R.x,abs(R.y)+.02,R.z),2.)*(.05+.7*pow(1.-max(dot(N,V),0.),4.));}
    else if(mt==27){int tp=int(floor(vU.x));vec2 f=vec2(fract(vU.x),vU.y);float al=0.;float gs=fb(uv*3.1)*.6+vn(uv*23.)*.4,gu=smoothstep(.74,.58,gs);rug=.75;
      if(tp==0){al=gu;alb=b;}
      else if(tp==1||tp==2){vec3 q=texture(uGf,vec3((f.x-.01)/.98,f.y,7.)).rgb;al=smoothstep(.45,.55,tp==1?q.r:q.g)*gu;alb=b;}
      else if(tp==3){vec2 q=(f-.5)*2.;float r=length(q),an=atan(q.y,q.x);al=smoothstep(1.,.97,r);float d=smoothstep(.86,.84,r)*step(.5,fract(q.x*5.+.25))*step(.5,fract(q.y*5.+.25)),bo=smoothstep(.03,.0,abs(r-.89));alb=vec3(.075,.07,.066)*(.7+.9*d)*(1.-.8*bo)*(.7+.6*gs);N=normalize(G+vec3(q.x,0.,q.y)*.0+(d-.5)*vec3(.12,0.,.08));rug=.45;met=.6;}
      else if(tp==4){vec2 q=abs(f-.5)*2.;float ma=step(max(q.x,q.y),.86);float ba=step(.42,fract(f.x*9.));al=step(max(q.x,q.y),.99);alb=mix(vec3(.08,.075,.07),mix(vec3(.004),vec3(.07,.065,.06),ba),ma);rug=.5;met=.5*ba;}
      else if(tp==5){vec2 q=(f-.5)*2.;float r=length(q)+(fb(uv*2.7)-.5)*.9;al=smoothstep(.95,.25,r)*.6;alb=vec3(.014,.012,.011);rug=.32;}
      else if(tp==6){vec2 q=abs(f-.5)*2.;al=step(max(q.x,q.y),.96);float ln=step(.5,fract(f.y*16.))*step(q.x,.8)*step(.25,f.y);alb=mix(vec3(.5,.47,.4),vec3(.12),ln*.6)*(.6+.6*gs);N=normalize(G+vec3(vn(uv*13.)-.5,0.,vn(uv*13.+5.)-.5)*.5);}
      else {vec2 q=(f-.5)*2.;float r=length(q),an=atan(q.y,q.x);al=step(r,.55+.4*abs(cos(an*1.5+b.r*40.)));alb=b*(.6+.7*gs);}
      if(al<.02)discard;vec3 c=iluminar(vP,N,V,alb,rug,met,oc,sombra(vP,G));oC=sale(niebla(c,vP,V,D));oC.a=al;return;}
    else if(mt==14){rug=.3;N=normalize(G+(vn(uv*3.)-.5)*.012);alb=b*(.86+.1*vn(uv*160.));float su=smoothstep(.55,.0,hh)*.45*g2;alb=mix(alb,vec3(.16,.13,.1),su);capa=1.-su*1.6;float fr=pow(1.-max(dot(N,V),0.),3.5);{float f0=.11+.89*fr;vec3 ci=reflejo(reflect(-V,N),.02,oc);eq=1;eR=reflect(-V,G);pR=reflect(-V,N);eC=ci;eM=.2;eK=f0*1.55*max(capa,.15);pA=.25+.75*fr;pC=.8*max(capa,.15);if(abs(vC.r-.8)+abs(vC.g-.81)+abs(vC.b-.82)<.008)pA*=.22;}}
    else if(mt==15){vec2 w=vP.xz*.22+vec2(uTm*.05,uTm*.035),e=vec2(.09,0.);
#define OL(q) (vn(q)+.5*vn((q)*2.17-uTm*.07)+.28*vn((q)*5.1+uTm*.13)+.12*vn((q)*11.3-uTm*.2))
      float n=OL(w),nx=OL(w+e.xy)-n,nz=OL(w+e.yx)-n,at=1./(1.+D*.018);N=normalize(vec3(-nx*1.15*at,1.,-nz*1.15*at));vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;float f=.02+.98*pow(1.-max(dot(N,V),0.),5.);
      vec3 ag=mix(vec3(.012,.07,.1),vec3(.03,.17,.18),smoothstep(.6,1.4,n))*(.6+.5*max(uSl.y,0.));float r1=vn(vP.xz*2.1+uTm*.6)-vn(vP.xz*2.1+vec2(.2,0.)+uTm*.6),r2=vn(vP.zx*2.7-uTm*.5)-vn(vP.zx*2.7+vec2(.2,0.)-uTm*.5);N=normalize(N+vec3(r1,0.,r2)*.55/(1.+D*.05));R=reflect(-V,N);R.y=abs(R.y)+.01;vec3 c=mix(ag*1.9,cielo(normalize(R),1.5+D*.012),min(f,.75));float s=max(dot(normalize(R),uSl),0.);c+=uSolC*(pow(s,520.)*3.2+pow(s,60.)*.12)*sombra(vP,vec3(0.,1.,0.));c+=vec3(.5)*smoothstep(1.42,1.62,n)*at;
      oC=sale(niebla(c,vP,V,D));return;}
    else if(mt==17){Mat m=toma(12,uv,T,B,G,1.,1.3);b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,.7)*.8;alb=b*m.a;N=m.n;rug=.5;met=.15;alb*=.8+.3*g2;}
    else if(mt==18){Mat m=toma(15,vU,normalize(cross(vec3(0.,1.,0.),G)+1e-4),vec3(0.,1.,0.),G,.2,1.3);alb=b*m.a;N=m.n;rug=.95;}
    else if(mt==19){Mat m=toma(16,vU,normalize(cross(vec3(0.,1.,0.),G)+1e-4),vec3(0.,1.,0.),G,.0,.8);float k=smoothstep(.55,.72,vn(vU*4.+b.xy*50.)*.55+vn(vU*15.)*.45);alb=mix(b*(.7+.3*m.a.g),vec3(.14,.08,.05)*mix(vec3(1.),m.a,.6),k);N=m.n;rug=mix(.38,.85,k);met=.3*(1.-k);}
    else if(mt==20){vec2 u=uv/vec2(1.9,2.9);vec2 f=fract(u),c=floor(u);vec2 fw=fwidth(u)*1.2+.001;float win=smoothstep(.2-fw.x,.2+fw.x,f.x)*(1.-smoothstep(.8-fw.x,.8+fw.x,f.x))*smoothstep(.25-fw.y,.25+fw.y,f.y)*(1.-smoothstep(.8-fw.y,.8+fw.y,f.y))*step(abs(G.y),.5);float lej=clamp(max(fw.x,fw.y)*1.5-.08,0.,1.);win=mix(win,.33*step(abs(G.y),.5),lej);float h=h1(c+floor(vP.xz*.03));b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,.55);alb=b*(.75+.35*g1)*.7;alb*=mix(.85+.15*step(.12,f.y),.98,lej);alb=mix(alb,mix(vec3(.03),vec3(.3,.28,.24),step(.72,h)*(1.-lej)),win);emi=vec3(.13,.15,.18)*uAmbC*win*.5+vec3(1.,.7,.36)*win*step(.5,h)*uNoche*.85;oc=1.;}
    else if(mt==63){vec2 q=uv/.3,f=abs(fract(q)-.5),c=floor(q);float gr=smoothstep(.485,.468,max(f.x,f.y)),va=h1(c);alb=b*(.9+.14*va)*mix(.5,1.,gr)*(.88+.16*g1);rug=mix(.85,.28+.12*g2,gr);vec2 e=(fract(q)-.5)*smoothstep(.44,.5,max(f.x,f.y));N=normalize(G-(T*e.x+B*e.y)*.8);}
    else if(mt>=40&&mt<63||mt==64){int l=mt==64?23:mt-40;Mat m=toma(l,uv,T,B,G,l>=17&&l!=21?1.:l==16?0.:l==21?.72:l==10?.5:l==12||l==20?1.:.55,l>=17&&l!=21?.8:1.15);alb=b*m.a;N=m.n;rug=m.r;if(l==12||l==20){met=.35;rug=max(.3,m.r*.75);}if(l==21){float vt=dot(m.a,vec3(.25,.55,.2))*1.16;alb=b*mix(1.,vt,mix(.55,.2,smoothstep(.5,.72,dot(b,vec3(.33)))))*mix(vec3(1.),vec3(1.06,.99,.9),.6);rug=.42+.22*vn(uv*2.3);}if(l==16){float ox=smoothstep(.12,.75,m.a.r-m.a.b*1.6+(vn(uv*.9+3.)-.5)*.9+smoothstep(.9,.0,hh)*.35);alb=mix(b*(.75+.3*g1)*mix(1.,dot(m.a,vec3(.33)),.35),vec3(.21,.105,.055)*(.5+.6*dot(m.a,vec3(.33))),ox);rug=mix(.5,.92,ox);met=.25*(1.-ox);alb=mix(alb,vec3(.12,.1,.075),smoothstep(.8,0.,hh+g2*.4)*.5);}if(l==8||l==9)alb*=.92+.12*g1;if(l>=17&&l!=21)rug=.95;}
    else if(mt==31){alb=b*.6;emi=b*(.25+uNoche*7.);rug=.4;}else if(mt==21){rug=.14;met=.92;capa=.7;}
    else if(mt==22){emi=b*2.2;}
    else if(mt==34){emi=mix(vec3(.62,.78,.95)*.95,vec3(.02,.035,.07),uNoche);alb=vec3(.02);rug=.1;}
    else if(mt==32||mt==33){float w1=vn(uv*1.7+4.),w2=vn(uv*23.);alb=b*(.86+.2*w1)*(.93+.12*w2);rug=.55;
      if(mt==33){vec2 q=abs(fract(uv/vec2(.3,.3)+vec2(.0,.5))-.5);float e=min(q.x,q.y);alb*=.62+.38*smoothstep(.0,.07,e);vec2 k=fract(uv/.3+vec2(.0,.5))-.5;N=normalize(G+(T*k.x+B*k.y)*.55*smoothstep(.5,.1,max(q.x,q.y)));rug=.8;}
      else if(G.y>.7){vec2 q=fract(uv*vec2(9.,9.))-.5;float bo=smoothstep(.2,.12,length(q*vec2(1.,2.2)));alb*=.86+.3*bo;vec2 j=abs(fract(uv/vec2(1.2,.8))-.5);alb*=.6+.4*smoothstep(.0,.014,.5-max(j.x,j.y));float ro=smoothstep(.52,.74,vn(uv*vec2(.9,2.4)+9.));alb=mix(alb,b*1.35,ro*.45);rug=.42;}
      vec3 lu=vec3(.03);for(int i=0;i<2;i++){vec2 d=vec2(4.76-vP.y,(i==0?40.05:41.55)-vP.z);float r2=dot(d,d);vec2 n=vec2(N.y,N.z);lu+=vec3(1.,.97,.9)*max(dot(n,d)/sqrt(r2+.02),0.)*.42/(.35+r2*.42);lu+=vec3(1.,.97,.9)*.07/(1.+r2*.3);}
      emi=alb*lu*mix(1.,.6,uNoche);}
    else if(mt==23){float n=vn(vP.xz*.09)*.5+vn(vP.xz*.24+vP.y*.2)*.3+vn(vP.xz*.7+vP.y*.5)*.2;N=normalize(G+vec3(vn(vP.xz*.16+3.)-.5,0.,vn(vP.zx*.16)-.5)*1.1+vec3(vn(vP.xz*.5)-.5,0.,vn(vP.zx*.5+9.)-.5)*.5);alb=mix(vec3(.035,.07,.028),vec3(.13,.105,.085),smoothstep(.5,.78,n+vP.y*.0065))*(.8+.4*vn(vP.xz*2.1));oc=1.;}
    else if(mt==29){alb=vec3(.012,.016,.02);rug=.05;N=G;vec3 R=reflect(-V,N);{float f=.09+.9*pow(1.-max(dot(N,V),0.),4.),f2=max(f,.12);eq=1;eR=R;pR=R;eC=reflejo(vec3(R.x,R.y+.1,R.z),.05,1.)*f/f2;eK=f2*1.25;pA=.36;pB=.12;pC=.8;}capa=1.;}
    else if(mt==30){alb=b*(.75+.5*vn(uv*38.));rug=.92;}
    else if(mt==24){b=mix(vec3(dot(b,vec3(.3,.55,.15))),b,.7)*.8;alb=b*(.9+.15*vn(uv*30.));trans=.8;rug=.95;if(vU.x>1.01){alb=mix(alb,vec3(.75,.71,.62),step(.5,fract(vU.x*2.)));}}
    if(mt>=40&&mt<=63&&mt!=46&&mt!=47&&mt!=49)emi+=alb*(vec3(.27,.225,.165)+uNoche*vec3(.15,.095,.055))*(1.-smoothstep(.3,.75,oc))*(mt==45||mt==44?.4:1.); // adentro de las casas: algo de luz cálida que rebota en las paredes
    if(eq>0){emi=mix(eC,entorno(vP,G,eR,eC),eM)*eK;vec4 pj=reflPJ(vP,pR);emi=mix(emi,pj.rgb*pA+emi*pB,pj.a*pC)+eS;}
  }
#if CAL>1
  if(mt==1||mt==2||mt==3||mt==16||mt==4||mt==5||mt==6||mt==8){float ma=vn(vP.xz*.045+vP.y*.09+7.)*.6+vn(vP.xz*.17+vP.y*.31)*.4;alb*=mix(1.,mix(.78,1.2,smoothstep(.25,.75,ma)),pu);alb=mix(alb,alb*vec3(1.08,1.,.88),smoothstep(.45,.75,vn(vP.zx*.028+2.)));}
#elif CAL==1
  if(mt==1||mt==2||mt==3||mt==16||mt==4||mt==5||mt==6||mt==8)alb*=mix(.8,1.18,smoothstep(.25,.75,vn(vP.xz*.11+vP.y*.2+7.)));
#endif
  float sh;if(uMo>.5)sh=uPl.x;else sh=sombra(vP,G);vec3 Pl=uMo>.5?uR*vP:vP;
  if(trans>0.){float w=dot(N,uSl);if(w<0.&&mt==24){N=-N;}vec3 c=iluminar(Pl,N,V,alb,rug,0.,oc,sh);vec3 tc=mt==24?alb*alb*1.3:alb;c+=tc*uSolC*sh*trans*((mt==24?.5:.34)*max(-w+.35,0.)+.6*pow(max(dot(-V,uSl),0.),4.));oC=sale(niebla(c,vP,V,D));return;}
#if CAL==0
  if(rug<.5)rug=.5;
#endif
  vec3 c=iluminar(Pl,N,V,alb,clamp(rug,.05,1.),met,oc,sh)+emi;
  c+=alb*farol(vP,G);
  if(capa>0.){float rs=max(dot(reflect(-V,N),uSl),0.);c+=uSolC*sh*capa*(pow(rs,220.)*10.+pow(rs,14.)*.85);}
  if(uMo<.5)c=niebla(c,vP,V,mt==20?D*1.25:D);oC=sale(c);}`];
HD.srcProf=()=>[`#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=2)in float aM;layout(location=4)in vec2 aU;uniform mat4 uVP;out vec2 vU;flat out int vM;void main(){vU=aU*8.;vM=int(aM+.5);gl_Position=uVP*vec4(aP,1.);}`,`#version 300 es
precision mediump float;in highp vec2 vU;flat in int vM;uniform sampler2D uHo;void main(){if((vM==13||vM==25)&&textureLod(uHo,vec2((clamp(fract(vU.x),.01,.99)+(vM==25?1.:0.)+floor(vU.x))*.25,vU.y),1.).a<.45)discard;if(vM==20||vM==23||vM==15||vM==27)discard;}`];
const HUESOS=NB=>`uniform vec4 uQ[${NB}];uniform vec4 uB[${NB}];uniform vec4 uO;uniform float uR0;vec3 g(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aJ;layout(location=4)in vec4 aW;
void arma(out vec3 p,out vec3 n){vec3 v=aP*uR0;{float tl=aN.w;if(tl>.05){float ax=abs(v.x),h=.006;
  if(ax>.2&&v.y>1.15){float u=(ax-.2)/.5;h=mix(.008,.02,smoothstep(0.,.5,u))*(1.-smoothstep(.9,1.,u));h*=1.+.32*sin(ax*64.+sin(v.y*41.+v.z*33.)*1.4);}
  else if(v.y<.92){float ad=-sign(v.x)*aN.x;h=mix(.021,.012,smoothstep(.3,.9,v.y))*smoothstep(.1,.2,v.y)*mix(1.,.45,smoothstep(.2,.7,ad)*smoothstep(.5,.9,v.y));h*=1.+.3*sin(v.y*50.+sin(v.x*37.+v.z*31.)*1.5);}
  v+=aN.xyz*h*tl;}}p=vec3(0.);n=vec3(0.);for(int k=0;k<4;k++){float w=aW[k];if(w>0.){int j=int(aJ[k]+.5);vec4 q=uQ[j];p+=w*(g(q,v)+uB[j].xyz);n+=w*g(q,aN.xyz);}}
  float c=cos(uO.w),s=sin(uO.w);p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)+uO.xyz;n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);}`;
HD.srcPJ=NB=>[`#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;out vec2 vU;out vec3 vR,vN,vP,vL;out float vT,vH;${HUESOS(NB)}
void main(){vec3 p,n;arma(p,n);vH=0.;for(int k=0;k<4;k++)if(int(aJ[k]+.5)==5)vH+=aW[k];vN=n;vL=aN.xyz;vU=aU;vR=aP*uR0;vT=aN.w;p+=normalize(n)*.007*smoothstep(.638,.648,abs(vR.x))*step(1.1,vR.y)*aN.w;vP=p;gl_Position=uVP*vec4(p,1.);{float ax=abs(vR.x),sg=aN.w*smoothstep(.2,.3,ax)*step(1.15,vR.y)*(1.-smoothstep(.62,.7,ax));if(sg>.01){vec4 q=uVP*vec4(p+normalize(uCam-p)*.045*sg,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}}`,HD.glsl()+`
in vec2 vU;in vec3 vR,vN,vP,vL;in float vT,vH;uniform float uCa,uAp;out vec4 oC;uniform sampler2D uS;uniform sampler2DArray uTc,uTr;uniform vec4 uS1,uGr;uniform vec3 uS2,uS3,uG0,uG1,uG2,uG3,uT,uE,uAx;uniform float uLm,uBz,uMx,uEq;const vec2 uTx=vec2(0.,.22);
float camo(vec3 p){return sin(p.x*21.+sin(p.y*16.+p.z*7.)*1.8)+sin(p.y*19.+sin(p.z*18.+p.x*8.)*1.9)+.7*sin(p.z*24.+p.x*13.+p.y*5.);}
vec2 plan(vec3 p,vec3 n){vec3 a=abs(n)*vec3(.6,.75,1.);return a.y>a.x&&a.y>a.z?vec2(p.x,p.z):a.x>a.z?vec2(p.z,-p.y):vec2(p.x,-p.y);}
mat2 gi(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
// 0 liso 1 selva 2 píxel 3 tigre 4 astilla 5 multiterreno 6 cuadros 7 espiga 8 ceniza 9 bandas 10 ñandutí 11 escamas
vec3 patron(vec2 u,int k){vec2 q=u/uGr.z;vec3 c=uG0;
  if(k==0)c*=.86+.28*fb(q*1.3);
  else if(k==1){float a=fb(q*1.5),b=fb(q*1.7+13.),d=fb(q*2.3+31.);c=mix(c,uG1,smoothstep(.5,.515,a));c=mix(c,uG2,smoothstep(.55,.565,b));c=mix(c,uG3,smoothstep(.62,.635,d));}
  else if(k==2){vec2 g=floor(q*17.)/17.,h=floor(q*34.)/34.;float a=fb(g*1.6)+(h1(g*91.)-.5)*.1,b=fb(h*2.1+17.)+(h1(h*57.)-.5)*.13;c=mix(c,uG1,step(.52,a));c=mix(c,uG2,step(.57,b));c=mix(c,uG3,step(.64,fb(h*2.7+41.)+(h1(h*33.)-.5)*.1));}
  else if(k==3){vec2 w=q*vec2(.8,3.4)+vec2(0.,fb(q*2.)*1.6);float a=fb(w),b=fb(w*1.3+9.);c=mix(c,uG1,smoothstep(.5,.515,b));c=mix(c,uG2,smoothstep(.56,.575,a));}
  else if(k==4){float a=0.;for(int i=0;i<4;i++){vec2 w=gi(float(i)*1.1+.4)*q*(1.3+float(i)*.45);vec2 e=floor(w+vec2(floor(w.y)*.37,0.));a+=h1(e+float(i)*7.)*step(fract(w.x)*.8+.1,fract(w.y)+h1(e)*.3);}c=a<.7?uG0:a<1.25?uG1:a<1.75?uG2:uG3;}
  else if(k==5){float a=fb(q*.7);c=mix(uG0,uG1,smoothstep(.38,.62,a));c=mix(c,uG2,smoothstep(.56,.59,fb(q*2.4+5.))*.85);c=mix(c,uG3,smoothstep(.615,.63,fb(q*vec2(2.2,4.4)+19.)));c=mix(c,uG0*1.35,smoothstep(.65,.66,fb(q*vec2(5.,3.)+51.)));}
  else if(k==6){vec2 f=fract(q*2.2);float a=step(f.x,.42)+step(f.y,.42);c=mix(uG0,uG1,a*.5);c=mix(c,uG2,(1.-smoothstep(.0,.03,abs(f.x-.7))+1.-smoothstep(.0,.03,abs(f.y-.7)))*.5);}
  else if(k==7){float z=abs(fract(q.x*5.)-.5)*2.;c=mix(uG0,uG1,step(.5,fract(q.y*22.+z*2.6)));c*=.9+.2*fb(q*2.);}
  else if(k==8){float a=fb(q*1.9),b=fb(q*6.+7.);c=mix(c,uG1,smoothstep(.42,.66,a));c=mix(c,uG2,smoothstep(.6,.72,b));c=mix(c,uG3,smoothstep(.7,.74,fb(q*13.)));}
  else if(k==10){vec2 g=q*2.6,f=fract(g)-.5;float r=length(f),an=atan(f.y,f.x),l=max(smoothstep(.8,.97,abs(cos(an*6.))),max(smoothstep(.05,.0,abs(r-.2)),max(smoothstep(.05,.0,abs(r-.34-.04*cos(an*12.))),smoothstep(.06,.0,abs(r-.47)))));c=mix(uG0*(.85+.3*fb(q)),uG1,l*step(r,.5)*.75);}
  else if(k==12){vec2 w=vec2(q.x,q.y+.28*q.x*sin(floor(q.y*.8)*2.3)+.05*sin(q.x*9.));float y=w.y*9.,f=fract(y),n=h1(vec2(floor(y),3.));c=mix(uG0,uG1,.75*fb(q*2.+n*9.))*(.72+.5*n)*(.55+.45*smoothstep(.0,.16,f));c=mix(c,uG3,(1.-smoothstep(.0,.07,f))*.8);}
  else if(k==11){vec2 g=q*vec2(9.,11.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-vec2(.5,.0);float r=length(f*vec2(1.,.9));c=mix(uG1,mix(uG0,uG2,h1(floor(g))*.6),smoothstep(.62,.5,r))*(.75+.5*f.y+.3*fb(q*1.5));}
  return c;}
void main(){if(abs(vR.x)>uMx&&vR.y>1.1)discard;if(uCa>.5&&(vH>.55||uCa>1.5&&vR.y>1.05))discard;vec3 t0=texture(uS,vU).rgb,c=pow(t0,vec3(.78))*1.12;if(uAp>.5)c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.62)*.66;if(uAp<-.5&&vT<.1&&vR.y<.16)c=mix(vec3(dot(c,vec3(.33))),c,.4)*.38;if(uAp<-.5&&vT<.6&&vR.y>1.38&&abs(vR.x)<.17)c=vec3(.13,.12,.115);int tw=textureSize(uS,0).x;bool lisa=tw<17,guan=tw<5,eqT=uE.r>uE.b;float tela=lisa?1.:vT,uv0=vR.y;vec2 u=plan(vR,vL);
  float fa=guan?19.:lisa?22.:uGr.x>-.5?uGr.y:17.;
  if(!lisa&&vT>.1){float l=clamp(dot(c,vec3(.3,.59,.11))/uLm,.35,1.7);
    if(uGr.x>-.5){int k=int(uGr.x+.5);vec3 t=patron(u,k);if(k==9){t=uG0*(.85+.3*fb(u*7.));float y=uv0,x=abs(vR.x);float b=step(abs(y-1.18),.035)+step(abs(y-.38),.03)+step(abs(x-.46),.03)*step(1.2,y);float bo=step(abs(y-1.18),.05)+step(abs(y-.38),.045)+step(abs(x-.46),.045)*step(1.2,y);t=mix(t,uG1,min(bo,1.));t=mix(t,uG2,min(b,1.)*step(.25,fract(u.y*170.)));}c=mix(c,t*mix(1.,l,.8),.95*vT);}
    else if(uS1.a>.01){float k=camo(vR*1.15);vec3 t=uS3.r<0.?uS1.rgb:k>.75?uS2:k<-.85?uS3:uS1.rgb;c=mix(c,mix(vec3(dot(t,vec3(.33))),t,.72)*l*.85,uS1.a*vT);}
    // uniforme de fábrica: la textura original es chica y se ve borrosa de cerca; se le suma un camuflaje de píxel nítido y se levanta la tela muy oscura para que tenga lectura
    else if(uBz<.5){vec2 q=u/(.2+uTx.x),g=floor(q*24.)/24.,g2=floor(q*48.)/48.;float n1=fb(g*2.3)+(h1(g*83.)-.5)*.16,n2=fb(g2*3.1+9.)+(h1(g2*41.)-.5)*.1,m=(step(.5,n1)-.5)*uTx.y+(step(.57,n2)-.5)*uTx.y*.6,lm=dot(c,vec3(.3,.59,.11));c=mix(c,c*(1.+m)+vec3(.05,.045,.045)*(1.-smoothstep(.04,.2,lm))*(.5+m*2.2),vT);}}
  c*=uT;float a=abs(vR.x),lu=dot(c,vec3(.3,.59,.11));int cel=int(vU.x*8.);
  // rojo oscuro Zapadores, azul oscuro Vigías: chaleco, casco, brazaletes y franja; la tela con el color del rival se pasa al propio
  if(uEq>.5){if(!lisa){float ma=eqT?c.b-max(c.r,c.g):c.r-max(c.g,c.b)*1.02;c=mix(c,uE*(.25+1.1*lu),smoothstep(eqT?.05:.2,eqT?.16:.34,ma)*.85);}
    else if(!guan&&cel!=5){float lj=smoothstep(4.,15.,distance(uCam,vP)),kk=cel==4?.85:cel==2?.45:.66;vec3 fu=uE*(.5+1.5*lu),lo=mix(vec3(dot(uE,vec3(.33))),uE,.5)*(.42+.95*lu)+vec3(.012,.012,.008);c=mix(c,mix(lo,fu,lj),mix(min(1.,kk+.12),kk,lj));}
    if(uBz<.5&&!lisa){bool br=a>.255&&a<.365&&vR.y>1.15&&length(vR.yz-uAx.xy)<uAx.z,pi=vR.y>.75&&vR.y<.79&&a<.32;if(br||pi){c=uE*(1.05+.5*lu);fa=22.;tela=1.;}}}
  vec3 N=normalize(vN),V=normalize(uCam-vP),P=vP;float D=distance(uCam,vP);if(uMo>.5){N=normalize(uR*N);V=normalize(uR*V);P=uR*P;}if(lisa&&dot(N,V)<0.)N=-N;
  {float piel=(!lisa&&vT<.1)?smoothstep(.03,.11,t0.r-t0.b)*step(t0.b,t0.g*1.03)*step(t0.g,t0.r)*smoothstep(.22,.38,t0.r):0.;if(piel>.01){vec3 s=c*vec3(.98,.85,.77);s=mix(s,s*s*1.75,.16);s=mix(vec3(dot(s,vec3(.3,.59,.11))),s,.86);{float rj=smoothstep(.2,.34,(t0.r-t0.g)/max(t0.r,.05));s=mix(s,dot(s,vec3(.3,.59,.11))*vec3(1.2,.94,.8),rj*.8);}float cav=mix(.7,1.,smoothstep(-.6,.3,vN.y))*mix(.92,1.,smoothstep(-.2,.5,dot(normalize(vN.xz+1e-4),normalize(V.xz+1e-4))));c=mix(c,s*cav,piel);}}
  float rug=.8,cer=clamp(1.-D/22.,0.,1.),alt=dot(t0,vec3(.33))*.006*clamp(1.-D/14.,0.,1.)*(uMo>.5?.5:1.);
  // tela, cuero o cinta de verdad sobre la ropa
  if(tela>.1){float es=guan?.2:lisa?.17:fa>18.5?.42:.36;vec3 q=vec3(u/es,fa),d=texture(uTc,q).rgb,e=texture(uTr,q).rgb;float ld=pow(dot(d,vec3(.3,.6,.1)),2.2)/.22;{float fin=smoothstep(.5,2.2,D)*.5+.5;c*=mix(1.,mix(1.-.38*fin,1.+.38*fin,clamp(ld*.5,0.,1.)),cer*tela);}alt+=ld*(lisa?.0011:.0007)*clamp(1.-D/7.,0.,1.);rug=mix(.8,fa==19.?e.b*.75:e.b,.7);
    if(!guan&&fa<18.5){bool br=abs(vR.x)>.2&&vR.y>1.1;vec2 w=br?vec2(vR.x*30.,(vR.y+vR.z)*5.):vec2(vR.y*17.+vR.x*3.,(vR.x-vR.z)*4.5);float pl=fb(w)*.65+fb(w*2.3+7.)*.35,kp=clamp(1.-D/9.,0.,1.)*tela;alt+=(pl-.5)*(br?.009:.006)*kp;c*=1.+(pl-.5)*.42*kp;
      // manga: frunces que se juntan hacia el puño, costura a lo largo y dobladillo cosido donde termina la tela
      if(br&&!lisa){float ax=abs(vR.x),pu=smoothstep(.42,.63,ax)*(1.-smoothstep(.64,.648,ax)),fr=sin(ax*150.+fb(vec2(ax*9.,vR.z*14.))*5.)*.5+.5;alt+=(fr-.5)*.004*pu*kp;c*=1.-.16*(1.-fr)*pu*kp;
        float co=smoothstep(.012,.0,abs(vR.z+.02))*step(vR.y,1.42);c*=1.-.22*co*kp;alt-=co*.0015*kp;
        float db=smoothstep(.64,.648,ax),pe=smoothstep(.004,.0,abs(ax-.656));alt+=db*.004*kp-pe*.002*kp;c*=1.-.1*db*kp;c*=1.-.3*pe*kp*step(.35,fract((vR.y+vR.z)*90.));c*=1.-.35*smoothstep(.006,.0,abs(ax-.642))*kp;}}}
  // roce, tierra abajo y polvo en los pliegues
  float s1=fb(u*9.),mu=max(uGr.x>-.5?uGr.w:.35,.0);if(!lisa||!guan){float b=smoothstep(.75,.05,vR.y)*mu;c=mix(c,vec3(.29,.23,.17)*(.7+.5*s1),clamp(b*smoothstep(.3,.7,s1+b*.35),0.,.8)*tela);c*=.78+.44*s1;}
  if(lisa&&!guan&&vR.y>.95&&vR.y<1.42&&uMo<.5&&cel==0){float fy=fract(vR.y/.044),ci=smoothstep(.0,.12,fy)*(1.-smoothstep(.5,.62,fy)),co=step(.12,fract((vR.x+vR.z)/.04));c*=mix(1.,.76+.3*ci*co,cer*clamp(1.6-D/7.,0.,1.));}
#if CAL>0
  {vec3 px=dFdx(P),py=dFdy(P);float hx=dFdx(alt),hy=dFdy(alt);vec3 r1=cross(py,N),r2=cross(N,px);float det=dot(px,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);N=normalize(abs(det)*N-gr+1e-9*N);}
#endif
  vec3 alb=pow(max(c*.95+.012,0.),vec3(2.15));vec2 oh=uMo>.5?uPl.yy:abierto(P,N*.2);float sh=uMo>.5?uPl.x:sombra(P,N);float oc=mix(oh.x,1.,.35);bool piel=!lisa&&vT<.1&&t0.r>t0.g*1.12&&t0.g>t0.b;
  gEsp=piel?.9:fa==19.?1.:.45;vec3 col=iluminar(P,N,V,alb,piel?.52:rug,0.,oc,sh*.88);col+=alb*(uAmbC*1.05+uSolC*.045)*(.75+.25*N.y)*oc;if(piel){float w=dot(N,uSl);col+=alb*vec3(1.,.32,.18)*uSolC*sh*max(.35-abs(w-.05),0.)*.55;}
  col+=(uAmbC*.35+uSolC*.05*sh)*pow(1.-max(dot(N,V),0.),3.)*(.3+alb)*oc*.8;{float ct=max(dot(-V,uSl)*.5+.5,0.);col+=uSolC*sh*pow(1.-max(dot(N,V),0.),2.6)*ct*ct*smoothstep(-.35,.3,dot(N,uSl))*(.25+alb)*.75;col+=uAmbC*pow(1.-max(dot(N,V),0.),2.4)*(N.y*.4+.6)*(.2+alb)*.55;col+=alb*farol(P,N*.2)*.9;}if(uEq>.5&&uMo<.5)col+=pow(uE,vec3(2.))*pow(1.-max(dot(N,V),0.),2.6)*(.12+.5*smoothstep(8.,34.,D));
  if(uMo<.5)col=niebla(col,vP,V,D);oC=sale(col);}`];
HD.srcPJprof=NB=>[`#version 300 es
precision highp float;uniform mat4 uVP;out vec3 vR;${HUESOS(NB)}
out float vH;void main(){vec3 p,n;arma(p,n);vH=0.;for(int k=0;k<4;k++)if(int(aJ[k]+.5)==5)vH+=aW[k];vR=aP*uR0;gl_Position=uVP*vec4(p,1.);}`,`#version 300 es
precision mediump float;in highp vec3 vR;in float vH;uniform float uMx,uCa;void main(){if(abs(vR.x)>uMx&&vR.y>1.1||uCa>.5&&(vH>.55||uCa>1.5&&vR.y>1.05))discard;}`];
HD.srcPJref=NB=>[`#version 300 es
precision highp float;uniform mat4 uVP;uniform float uPy;out vec3 vR,vN2;out vec2 vU2;${HUESOS(NB)}
out float vH;void main(){vec3 p,n;arma(p,n);vH=0.;for(int k=0;k<4;k++)if(int(aJ[k]+.5)==5)vH+=aW[k];vR=aP*uR0;vU2=aU;vN2=n;if(uPy>-900.)p.y=2.*uPy-p.y;gl_Position=uVP*vec4(p,1.);}`,`#version 300 es
precision mediump float;in highp vec3 vR;in vec3 vN2;in vec2 vU2;in float vH;uniform float uMx,uCa,uTx,uLz;uniform vec3 uK;uniform sampler2D uS;out vec4 oC;
void main(){if(abs(vR.x)>uMx&&vR.y>1.1||uCa>.5&&(vH>.55||uCa>1.5&&vR.y>1.05))discard;vec3 c=uTx>.5?texture(uS,vU2).rgb:uK;oC=vec4(c*(.5+.5*(normalize(vN2).y*.5+.5))*uLz,1.);}`];
HD.srcEsc=NB=>[`#version 300 es
precision highp float;uniform mat4 uVP;out vec4 vC;out vec3 vR,vN,vP,vL;flat out int vK;out float vK2;${HUESOS(NB).replace('in vec2 aU','in vec4 aU')}
uniform vec3 uCp;void main(){vec3 p,n;arma(p,n);{vec3 r=aP*uR0;float t=clamp((.99-r.y)/.55,0.,1.)*smoothstep(.13,.17,r.z)*((abs(aJ.x-3.)<.5||abs(aJ.x)<.5)?1.:0.);if(t>0.){vec2 bk=vec2(-sin(uO.w),cos(uO.w));p.xz+=bk*(t*t*(uCp.x*.62+uCp.y)+t*.012*sin(uCp.z*5.+r.x*9.)*(.3+uCp.y*8.));p.y=max(p.y,uO.y+.025);}}vN=n;vL=aN.xyz;vP=p;vC=aU;vR=aP*uR0;vK=int(aN.w*127.+.5);gl_Position=uVP*vec4(p,1.);}`,HD.glsl()+`
in vec4 vC;in vec3 vR,vN,vP,vL;flat in int vK;out vec4 oC;uniform sampler2DArray uTc,uTr;uniform vec3 uE;
vec2 plan(vec3 p,vec3 n){vec3 a=abs(n)*vec3(.8,.8,1.);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?vec2(p.z,-p.y):vec2(p.x,-p.y);}
void main(){vec3 c=vC.rgb,N=normalize(vN),V=normalize(uCam-vP),P=vP;float D=distance(uCam,vP),ao=vC.a,rug=.7,met=0.,alt=0.,emi=0.,pelu=0.;int k=vK;vec2 u=plan(vR,vL);
  if(uMo>.5){N=normalize(uR*N);V=normalize(uR*V);P=uR*P;}if(dot(N,V)<0.)N=-N;float cer=clamp(1.-D/16.,0.,1.),s1=fb(u*14.),s2=fb(u*55.+7.);
  if(k==7||k==8){float l=dot(c,vec3(.33));c=uE*(.25+1.75*l);}
  if(k==2||k==7||k==3){float f=k==3?19.:17.;vec3 q=vec3(u/(k==3?.3:.24),f),d=texture(uTc,q).rgb,e=texture(uTr,q).rgb;float ld=pow(dot(d,vec3(.3,.6,.1)),2.2)/.22;c*=mix(1.,mix(.55,1.45,clamp(ld*.5,0.,1.)),cer);c*=.72+.56*s1;alt=ld*.0008;rug=k==3?clamp(e.b*.75,.3,.9):.9;}
  else if(k==1||k==8){vec3 q=vec3(u/.3,20.),w=texture(uTc,q).rgb,e=texture(uTr,q).rgb;float l=pow(dot(w,vec3(.33)),2.2)/.22;c*=mix(1.,.62+.4*l,cer);c*=mix(1.,.55+.8*s1,.8);float o=smoothstep(.6,.25,ao+s2*.3-.15);c=mix(c,vec3(.16,.105,.07),o*.75);met=(k==1?.85:.45)*(1.-o);rug=clamp((k==8?.46:.28)+e.b*.35+(s2-.5)*.4+o*.4,.2,.95);if(k==8)met*=.6;float ra=smoothstep(.76,.82,vn(u*vec2(30.,260.)))*smoothstep(.5,.6,s1);c=mix(c,vec3(.62,.6,.56),ra*.45*cer);alt=(s2-.5)*.0006;}
  else if(k==0){float g=smoothstep(.55,.72,fb(u*vec2(90.,24.)));c*=.62+.7*s1;c=mix(c,c*vec3(.45,.36,.26),g*.6*cer);c=mix(c,c*vec3(.35,.27,.2),smoothstep(.7,.25,ao)*.8);rug=.62+.25*s2;alt=(s2-.5)*.0016-g*.0009;}
  else if(k==4){float h=vn(u*vec2(330.,46.)+s1*9.),h2=vn(u*vec2(150.,20.)+s1*5.);float f=h*.6+h2*.6;c*=mix(1.,.35+1.1*f,cer);c*=.7+.6*s1;alt=(h+h2)*.0022;rug=.82;pelu=1.;}
  else if(k==5){emi=1.;c*=.85+.3*s2;}
  else if(k==6){met=.85;rug=.09+.12*smoothstep(.55,.8,s1);}
  else if(k==9){c*=.8+.4*s1;c=mix(c,c*vec3(.75,.55,.6),smoothstep(.5,.7,s2)*.35);rug=.5+.2*s2;alt=(s2-.5)*.0009+(vn(u*420.)-.5)*.0003;}
  else if(k==10){vec2 g=u*vec2(78.,92.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-vec2(.5,.0);float r=length(f*vec2(1.,.9));c*=mix(1.,smoothstep(.72,.45,r)*(.55+.9*f.y)+.35,cer);c*=.75+.5*s1;alt=(1.-r)*.0022;rug=.42+.2*s2;}
  else if(k==11){float h=vn(u*vec2(240.,26.));c*=mix(1.,.4+1.*h,cer);alt=h*.002;rug=.9;}
  c=mix(c,vec3(.2,.165,.125),clamp(smoothstep(.55,.0,vR.y)*smoothstep(.35,.65,s1),0.,.7)*(emi>.5?0.:1.));
#if CAL>0
  {alt*=clamp(1.-D/9.,0.,1.);vec3 px=dFdx(P),py=dFdy(P);float hx=dFdx(alt),hy=dFdy(alt);vec3 r1=cross(py,N),r2=cross(N,px);float det=dot(px,r1);N=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)+1e-9*N);}
#endif
  c*=mix(.42,1.,ao);vec3 alb=pow(max(c*.95+.01,0.),vec3(2.15));vec2 oh=uMo>.5?uPl.yy:abierto(P,N*.2);float sh=uMo>.5?uPl.x:sombra(P,N),oc=mix(oh.x,1.,.35)*(.35+.65*ao);
  gEsp=met>.3?1.:k==9||k==10?.9:.5;vec3 col=iluminar(P,N,V,alb,rug,met,oc,sh*.9*smoothstep(.0,.4,ao));float nv=max(dot(N,V),0.);
  col+=alb*(uAmbC*1.05+uSolC*.045)*(.75+.25*N.y)*oc*(1.-met*.6);
  if(k==9)col+=alb*vec3(1.,.35,.25)*uSolC*sh*max(.3-abs(dot(N,uSl)-.05),0.)*.5;
  col+=(uAmbC*.4+uSolC*.08*sh)*pow(1.-nv,3.)*(.25+alb)*oc*(pelu>.5?1.5:.8);{float ct=max(dot(-V,uSl)*.5+.5,0.);col+=uSolC*sh*pow(1.-nv,2.6)*ct*ct*smoothstep(-.35,.3,dot(N,uSl))*(.25+alb)*.75;col+=uAmbC*pow(1.-nv,2.4)*(N.y*.4+.6)*(.2+alb)*.55;col+=alb*farol(P,N*.2)*.9;}if(uMo<.5)col+=pow(uE,vec3(2.))*pow(1.-nv,2.6)*(.1+.5*smoothstep(8.,34.,D));
  if(emi>.5)col=pow(vC.rgb,vec3(2.2))*(uMo>.5?1.3:2.1)*(.8+.3*nv);if(uMo<.5)col=niebla(col,vP,V,D);oC=sale(col);}`];
const ARMV=(R,nm)=>`layout(location=0)in vec3 aP;layout(location=1)in vec2 aG;layout(location=2)in vec3 aN;layout(location=3)in float aC;layout(location=4)in vec3 aD;layout(location=5)in vec4 aE0;layout(location=6)in vec4 aE1;layout(location=7)in vec4 aE2;uniform mat4 uVP;uniform vec4 uQ;uniform vec3 uO,uMg;uniform float uCo,uOc1,uGi;uniform vec4 uTb;uniform vec2 uEj;vec3 g(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 giraN(vec3 nn){if(aG.x>1.5){float a=aG.x>2.5?uTb.z:uGi,c=cos(a),s=sin(a);nn.xy=vec2(nn.x*c-nn.y*s,nn.x*s+nn.y*c);}return g(uQ,nn);}
vec3 pieza(out vec3 nn){vec3 v=aP*${R.toFixed(2)};if(aG.x>2.5){float c=cos(uTb.z),s=sin(uTb.z);v.y-=uTb.w;v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c)+vec2(uTb.x,uTb.y+uTb.w);}else if(aG.x>1.5){float c=cos(uGi),s=sin(uGi);v.y-=uEj.y;v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c);v.y+=uEj.y;v.z+=uCo;}else if(aG.x>.5)v=uOc1>.5?vec3(0.):v+uMg;
  nn=aN;if(aG.x>1.5){float a=aG.x>2.5?uTb.z:uGi,c=cos(a),s=sin(a);nn.xy=vec2(nn.x*c-nn.y*s,nn.x*s+nn.y*c);}nn=g(uQ,nn);return g(uQ,v)+uO;}`;
HD.srcArma=(R,nm)=>[`#version 300 es
precision highp float;${ARMV(R,nm)}uniform vec4 uPal[${nm}];uniform float uSk[${nm}];out vec3 vN,vW,vP,vL,vD;out vec4 vC;out float vA,vS;flat out vec4 vE0,vE1,vE2;flat out int vK;
void main(){vec3 n,w=pieza(n);vN=n;vL=aN;vW=w;vP=aP*${R.toFixed(2)};int i=int(aG.y+.5);vC=uPal[i];vS=uSk[i];vA=aC;vK=i;vD=aD;vE0=vec4(giraN(aE0.xyz),aE0.w);vE1=vec4(giraN(aE1.xyz),aE1.w);vE2=vec4(giraN(aE2.xyz),aE2.w);gl_Position=uVP*vec4(w,1.);}`,HD.glsl()+`
`+HD.glslGraf+`in vec3 vN,vW,vP,vL,vD;in vec4 vC;in float vA,vS;flat in vec4 vE0,vE1,vE2;flat in int vK;uniform sampler2DArray uTc,uTr;out vec4 oC;uniform float uPt,uLz;uniform vec3 uA1,uA2,uA3,uD1,uD2;uniform vec4 uAd;
float camo(vec3 p){return sin(p.x*21.+sin(p.y*16.+p.z*7.)*1.8)+sin(p.y*19.+sin(p.z*18.+p.x*8.)*1.9)+.7*sin(p.z*24.+p.x*13.+p.y*5.);}
vec3 dibujo(vec3 p){if(uPt<.5)return uA1;if(uPt<1.5){float k=camo(p*3.2);return k>.7?uA2:k<-.9?uA3:uA1;}
  if(uPt<2.5){vec2 g=vec2(p.z,p.y)/.02,h=vec2(1.,1.732),a=mod(g,h)-h*.5,b=mod(g-h*.5,h)-h*.5,c=dot(a,a)<dot(b,b)?a:b;c=abs(c);float d=max(dot(c,normalize(h)),c.x);return mix(uA1,uA2,smoothstep(.4,.45,d)+.12*step(d,.2));}
  float k=sin(p.z*70.+sin(p.y*60.)*1.5+sin(p.z*23.)*2.);return k>.25?uA2:uA1;}
void main(){float em=0.;bool gr=uGr.x>-.5&&vS>.01;if(uAd.x>.5)gr=false;vec3 cb=uAd.x>.5?mix(uD1,uD2,vA*vA):gr?mix(vC.rgb,graf(cara2(vP,vL)/uGr.z,em),vS):vS>.01?mix(vC.rgb,dibujo(vP),vS):vC.rgb;vec3 N=normalize(vN),V=normalize(uCam-vW),P=vW;float D=distance(uCam,vW),m=vC.a;if(uMo>.5){N=normalize(uR*N);V=normalize(uR*V);P=uR*P;}if(uAd.x>.5)m=uAd.y;
  float rug=mix(.62,.4,m),cer=clamp(1.-D/4.5,0.,1.),alt=0.;bool ad=uAd.x>.5,mad=!ad&&vK==6,met=ad?uAd.y>.4:vK==0||vK==1||vK==4;if(gr){cb=mix(vec3(dot(cb,vec3(.3,.55,.15))),cb,.74)*.4;em*=.55;m=.1;}gEsp=mix(.4,1.,m);if(!gr&&!mad&&!ad)cb=mix(cb,vec3(dot(cb,vec3(.33)))*vec3(1.05,1.,.94),.6)+vec3(.017,.0162,.015);
#if CAL>0
  if(cer>0.){vec2 q=cara2(vP,vL);float gz=fb(q*vec2(26.,34.)),fi=vn(q*vec2(120.,900.));
    // textura propia de cada material
    if(mad){vec3 w=texture(uTc,vec3(q/.3,21.)).rgb;float l=pow(dot(w,vec3(.4,.5,.1)),2.2)/.22;cb=mix(cb*1.5,cb*(.35+1.15*l),cer);alt=l*.00025;rug=.42+.18*gz;}
    else if(met||gr){vec3 w=texture(uTc,vec3(q/.34,20.)).rgb,e=texture(uTr,vec3(q/.34,20.)).rgb;float l=pow(dot(w,vec3(.33)),2.2)/.22;cb*=mix(1.,.7+.32*l,cer);rug=mix(rug,clamp(.2+e.b*.42+(gz-.5)*.35+(fi-.5)*.1,.18,.85),cer);float ra=smoothstep(.73,.8,vn(q*vec2(35.,420.)+7.))*smoothstep(.5,.62,gz);cb=mix(cb,vec3(.32,.31,.29),ra*.5*cer);}
    else{alt=vn(q*1500.)*.00006*clamp(1.-D/1.3,0.,1.);cb*=mix(1.,.8+.45*gz,cer);rug=mix(rug,.58+.25*(gz-.5),cer);}
    // bisel y desgaste del filo
    float bi=.0017,an=.0052*smoothstep(.3,.62,fb(q*60.+3.)),de=0.;vec3 M=N;vec3 d=vD;mat3 I=uMo>.5?uR:mat3(1.);
    M+=I*vE0.xyz*(1.-smoothstep(0.,bi,d.x))*.95;M+=I*vE1.xyz*(1.-smoothstep(0.,bi,d.y))*.95;M+=I*vE2.xyz*(1.-smoothstep(0.,bi,d.z))*.95;N=normalize(mix(N,M,cer));
    de=max(step(.5,vE0.w)*(1.-smoothstep(an*.45,an+.0002,d.x)),max(step(.5,vE1.w)*(1.-smoothstep(an*.45,an+.0002,d.y)),step(.5,vE2.w)*(1.-smoothstep(an*.45,an+.0002,d.z))))*cer;
    vec3 dc=mad?vec3(.24,.13,.06):(met||gr)?vec3(.36,.35,.33):cb*2.4+.02;cb=mix(cb,dc,de*.8);if(met||gr){m=mix(m,1.,de*.8);rug=mix(rug,.34,de*.7);}
    // mugre en los rincones
    cb*=mix(1.,smoothstep(.0,.75,vA)*.75+.25,cer*.8);cb=mix(cb,vec3(.045,.036,.026),smoothstep(.62,.35,vA)*smoothstep(.4,.6,gz)*.5*cer);
    vec3 px=dFdx(P),py=dFdy(P);float hx=dFdx(alt),hy=dFdy(alt);vec3 r1=cross(py,N),r2=cross(N,px);float det=dot(px,r1);N=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)+1e-10*N);}
#endif
  float oc=uMo>.5?uPl.y:abierto(P,N*.2).x,sh=uMo>.5?uPl.x:sombra(P,N);gDes=.7;
  vec3 c=iluminar(P,N,V,max(cb*mix(1.25,1.7,m),vec3(.008)),rug,m*.9,oc*(.4+.6*vA),sh);{float nv=max(dot(N,V),0.),ct=max(dot(-V,uSl)*.5+.5,0.);c+=(uAmbC*.22+uSolC*sh*.6*ct*ct*smoothstep(-.35,.3,dot(N,uSl)))*pow(1.-nv,3.)*(.18+cb);c+=cb*farol(P,N*.2)*.8;}if(gr)c+=cb*em*2.6;if(ad){c+=cb*uAd.z*(.35+.65*vA);c+=(uAmbC+uSolC*.2)*uD2*pow(1.-max(dot(N,V),0.),3.)*uAd.w;}if(uMo<.5)c=niebla(c,P,V,D);oC=sale(c);}`];
HD.srcArmaProf=(R,nm)=>[`#version 300 es
precision highp float;${ARMV(R,nm)}void main(){vec3 n,w=pieza(n);gl_Position=uVP*vec4(w,1.);}`,`#version 300 es
precision mediump float;void main(){}`];
HD.srcArmaRef=(R,nm)=>[`#version 300 es
precision highp float;${ARMV(R,nm)}out vec3 vN3;void main(){vec3 n,w=pieza(n);vN3=n;gl_Position=uVP*vec4(w,1.);}`,`#version 300 es
precision mediump float;in vec3 vN3;uniform float uLz;out vec4 oC;void main(){oC=vec4(vec3(.075,.07,.07)*(.5+.5*(normalize(vN3).y*.5+.5))*uLz,1.);}`];
HD.srcCielo=()=>[`#version 300 es
precision highp float;layout(location=0)in vec2 aP;uniform vec3 uA,uRg,uU;out vec3 vD;void main(){vD=uA+uRg*aP.x+uU*aP.y;gl_Position=vec4(aP,0.,1.);}`,HD.glsl()+`
in vec3 vD;out vec4 oC;void main(){vec3 d=normalize(vD);float s=max(dot(d,uSl),0.);vec3 c=cielo(vec3(d.x,max(d.y,.0),d.z),0.);vec3 n=mix(uNiebC,cielo(normalize(vec3(d.x,.09,d.z)),4.),.55)+uSolC*pow(s,6.)*.1;c=mix(n,c,smoothstep(-.01,.2,d.y));
  c+=uSolC*(smoothstep(.99965,.99985,s)*14.+pow(s,1400.)*1.4+pow(s,90.)*.12);if(uNoche>.01){vec3 q=d*420.,iq=floor(q);float hs=fract(sin(dot(iq,vec3(12.9898,78.233,37.719)))*43758.5453);vec3 fq=fract(q)-.5;c+=vec3(.85,.92,1.)*step(.9965,hs)*smoothstep(.5,.1,length(fq))*smoothstep(.03,.3,d.y)*uNoche*(.4+2.*fract(hs*91.7));c+=uSolC*smoothstep(.9992,.99945,s)*3.*uNoche;}oC=sale(c);}`];
HD.srcMancha=()=>[`#version 300 es
precision highp float;layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uC,uX,uY;out vec2 v;void main(){v=aP;gl_Position=uVP*vec4(uC+uX*aP.x+uY*aP.y,1.);}`,`#version 300 es
precision highp float;in vec2 v;out vec4 oC;uniform vec3 uCl,uHu;uniform float uA,uTp,uG,uHdr;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
void main(){float r=length(v),a;vec3 c=uCl;if(uTp<.5)a=uA*pow(max(0.,1.-r),1.3);
  else if(uTp>1.5){vec2 q=v*1.7+uG*3.;float n=vn(q)*.5+vn(q*2.2+uG)*.3+vn(q*4.7)*.2;a=uA*smoothstep(1.,.3,r+(n-.5)*.9);c=uCl*(.62+.5*n+.2*v.y);}
  else{float g=atan(v.y,v.x)+uG,p=.42+.3*abs(cos(g*2.5))+.18*abs(cos(g*4.+1.));a=uA*smoothstep(1.,0.,r/p);c=mix(uCl,vec3(1.,.97,.85),smoothstep(.5,.0,r));}
  if(uHdr>.5){c=pow(c,vec3(2.2))*(uTp<.5?vec3(1.):uTp>1.5?uHu:vec3(5.5));}oC=vec4(c*a,uTp<.5||uTp>1.5?a:0.);}`];

// ── Arranque
// programas pedidos de antemano: el navegador los arma en segundo plano y acá se retiran ya listos
HD.pre={};HD.prog=(s,nom)=>{const g=HD.pre[nom];if(g&&!HD.pidiendo&&g[1]===s[0]&&g[2]===s[1]){delete HD.pre[nom];return g[0]}const p=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,s[0]],[gl.FRAGMENT_SHADER,s[1]]]){const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);gl.attachShader(p,o);p['s'+(t===gl.VERTEX_SHADER?'v':'f')]=o}gl.linkProgram(p);p.nom=nom;return p};
HD.revisar=p=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('HD '+p.nom+': '+(gl.getShaderInfoLog(p.sv)||'')+(gl.getShaderInfoLog(p.sf)||'')+gl.getProgramInfoLog(p));
  p.U={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;p.U[k.replace('[0]','')]=gl.getUniformLocation(p,k)}
  HD.usa0(p);for(const[k,u]of[['uS',0],['uCielo',2],['uSE',3],['uSD',4],['uSN',16],['uOc',5],['uFar',13],['uRf',14],['uIm',15],['uEn',1],['uCb',9],['uTc',6],['uTr',7],['uHo',8],['uGf',12]])if(p.U[k])gl.uniform1i(p.U[k],u);if(p.U.uEsc)gl.uniform1fv(p.U.uEsc,HD.ESC);return p};
const uNom=(p,l)=>{const o={};for(const k of l)o[k]=p.U[k]||null;return o};
HD.compilar=()=>{const l=[];const P=HD.P||{};for(const k of['mundo','pj','arma','cielo','esc'])if(P[k])gl.deleteProgram(P[k]);
  const n={mundo:HD.prog(HD.srcMundo(),'mundo'),cielo:HD.prog(HD.srcCielo(),'cielo')};if(!P.prof){n.prof=HD.prog(HD.srcProf(),'prof');n.mancha=HD.prog(HD.srcMancha(),'mancha')}
  if(PJ.listo||PJ.anim){const R=PJ.arm.R,m=PJ.arm.mat.length;n.pj=HD.prog(HD.srcPJ(NB),'pj');n.esc=HD.prog(HD.srcEsc(NB),'esc');n.arma=HD.prog(HD.srcArma(R,m),'arma');if(!P.pjRef)n.pjRef=HD.prog(HD.srcPJref(NB),'pjRef');if(!P.armaRef)n.armaRef=HD.prog(HD.srcArmaRef(R,m),'armaRef');if(!P.pjProf){n.pjProf=HD.prog(HD.srcPJprof(NB),'pjProf');n.armaProf=HD.prog(HD.srcArmaProf(R,m),'armaProf')}}
  for(const k in n)HD.revisar(n[k]);HD.P=Object.assign(P,n);for(const k of['mundo','pj','arma','cielo','mancha','esc'])if(HD.P[k])HD.P[k].hd=true;
  prog=HD.P.mundo;const U=prog.U;uVP=U.uVP;uModel=U.uM;uTint=U.uT;uFog=null;uSh=null;uSf=null;uCam=null;uSz=null;uTm=null;
  if(HD.P.pj){pjProg=HD.P.pj;pjU=uNom(pjProg,['uVP','uO','uS','uT','uE','uBz','uMx','uAx','uS1','uS2','uS3','uLm','uQ','uB']);pjU.uR=pjProg.U.uR0;pjU.uF=null;
    paProg=HD.P.arma;paU=uNom(paProg,['uVP','uQ','uO','uMg','uCam','uCo','uGi','uTb','uEj','uLz','uPt','uA1','uA2','uA3','uPal','uSk']);paU.uOc=paProg.U.uOc1;paU.uF=paU.uL=paU.uUp=null;
    mnProg=HD.P.mancha;mnU=uNom(mnProg,['uVP','uC','uX','uY','uCl','uA','uTp','uG'])}
  HD.ver++;gl.useProgram(prog)};
// pide todos los programas de una calidad y espera sin congelar la pantalla (hasta 60 s). Sin esa función del navegador no hace nada: se arman como antes
HD.precarga=async cal=>{const K=gl.getExtension('KHR_parallel_shader_compile');if(!K)return;const c0=HD.cal,P=HD.P||{},L=[];const pide=(n,f)=>{try{const x=f(),p=HD.prog(x,n);L.push([n,p,x[0],x[1]])}catch(e){console.warn('precarga',n,e)}};
  HD.cal=cal;HD.pidiendo=true;try{pide('mundo',HD.srcMundo);pide('cielo',HD.srcCielo);if(!P.prof){pide('prof',HD.srcProf);pide('mancha',HD.srcMancha)}
    if(PJ.listo||PJ.anim){const R=PJ.arm.R,m=PJ.arm.mat.length;pide('pj',()=>HD.srcPJ(NB));pide('esc',()=>HD.srcEsc(NB));pide('arma',()=>HD.srcArma(R,m));if(!P.pjRef)pide('pjRef',()=>HD.srcPJref(NB));if(!P.armaRef)pide('armaRef',()=>HD.srcArmaRef(R,m));if(!P.pjProf){pide('pjProf',()=>HD.srcPJprof(NB));pide('armaProf',()=>HD.srcArmaProf(R,m))}}
    pide('hojas',()=>[HD.HOJA_VS,HD.glsl()+HD.HOJA_FS]);pide('pasto',()=>[HD.PASTO_VS,HD.glsl()+HD.PASTO_FS]);if(typeof BR!=='undefined'&&BR.PASTO_VS){pide('brPasto',()=>[BR.PASTO_VS,HD.glsl()+BR.PASTO_FS]);pide('brHojas',()=>[BR.HOJA_VS,HD.glsl()+BR.HOJA_FS])}for(const n in HD.POST)if(!(HD.Q&&HD.Q[n]))pide(n,()=>[PV,HD.POST[n]])}finally{HD.cal=c0;HD.pidiendo=false}
  for(const n in HD.pre)gl.deleteProgram(HD.pre[n][0]);HD.pre={};for(const[n,p,a,b]of L)HD.pre[n]=[p,a,b];
  const t0=performance.now();while(performance.now()-t0<60000&&!gl.isContextLost()&&L.some(x=>gl.isProgram(x[1])&&!gl.getProgramParameter(x[1],K.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,40))};
HD.imagen=u=>new Promise((ok,no)=>{const i=new Image;i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>no(Error(u));i.src=u});
HD.cargar=async av=>{if(!V2)return;try{const t=512;HD.tam=t;const l=[];for(let i=0;i<HD.NC;i++)l.push('c'+i+'_'+t,'r'+i+'_'+t);l.push('hojas');for(let i=0;i<8;i++)l.push('g'+i);for(let i=0;i<4;i++)l.push('cielo'+i);let n=0;
    const r=await Promise.all(l.map(u=>HD.imagen('tex/'+u+(u==='hojas'?'3':'')+'.webp').then(i=>{av&&av(++n/l.length);return i})));HD.img={};l.forEach((u,i)=>HD.img[u]=r[i])}catch(e){console.error(e);HD.img=null}};
HD.movil=()=>matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<700;
HD.iniciar=()=>{HD.usa0=gl.useProgram.bind(gl);gl.useProgram=p=>{HD.usa0(p);if(p&&p.hd&&p.v!==HD.ver)HD.comunes(p)};
  HD.hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');const an=gl.getExtension('EXT_texture_filter_anisotropic');
  const t=HD.tam||512,arr=(u,pre,f,s)=>{if(s&&HD.img&&s<t){const x=gl.createTexture(),cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=cv.height=s;gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(s)+1|0,gl.RGBA8,s,s,HD.NC);for(let i=0;i<HD.NC;i++){g.clearRect(0,0,s,s);g.drawImage(HD.img[pre+i+'_'+t],0,0,s,s);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,s,s,1,gl.RGBA,gl.UNSIGNED_BYTE,cv)}gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);cv.width=cv.height=1;return} // celular: el relieve fino de los materiales va a la mitad de tamaño (37 MB menos de placa)
    const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);const lv=Math.log2(HD.img?t:4)+1|0;gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,HD.img?t:4,HD.img?t:4,HD.NC);
    for(let i=0;i<HD.NC;i++)if(HD.img)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,t,t,1,gl.RGBA,gl.UNSIGNED_BYTE,HD.img[pre+i+'_'+t]);else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,4,4,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(64).map((_,j)=>f[j%4]));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,HD.movil()?4:8)};
  HD.arrOk=!!HD.img;arr(6,'c',[128,128,128,255]);arr(7,'r',[128,128,210,255],HD.movil()?256:0);
  const tex=(im,col,rs)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(col));gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rs);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return x};
  {const x=gl.createTexture(),q=!!HD.img,n=q?512:4;gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,q?10:1,gl.RGBA8,n,n,8);for(let i=0;i<8&&q;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,HD.img['g'+i]);if(q)gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,q?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}
  gl.activeTexture(gl.TEXTURE8);tex(HD.img&&HD.img.hojas,[120,140,90,255],gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE2);HD.cielos=[0,1,2,3].map(i=>tex(HD.img&&HD.img['cielo'+i],[150,175,205,255],gl.REPEAT));HD.img=null;
  const som=(u,n)=>{gl.activeTexture(gl.TEXTURE0+u);const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,x,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{f,x,n}};
  HD.som=som;HD.sE=som(3,HD.movil()?2048:4096);HD.sD=som(4,1024);HD.sN=som(16,HD.movil()?1024:2048);HD.vN=IDENT;
  gl.activeTexture(gl.TEXTURE5);HD.oc=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,HD.oc);gl.activeTexture(gl.TEXTURE0);
  HD.vE=IDENT;HD.vD=IDENT;HD.nivel();HD.cuadB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,HD.cuadB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)};
// calidad: 0 baja, 1 media, 2 alta. En automática arranca según el equipo y se acomoda sola
HD.nivel=()=>{if(HD.calA===undefined)try{const g=JSON.parse(localStorage.getItem('br.hz.cal')||'null');if(g&&Date.now()-g[2]<12096e5){HD.calA=g[0];HD.escA=g[1]}}catch(e){}const c=cfg.calidad;HD.auto=!(c==='0'||c==='1'||c==='2');HD.cal=HD.auto?(HD.calA??(HD.calA=HD.movil()?1:2)):+c;if(HD.cal>1&&typeof BR!=='undefined'&&BR.ven)HD.cal=1;if(HD.auto){HD.esc=HD.escA||1}else{HD.esc=1;if(HD.cal<2)try{const g=JSON.parse(localStorage.getItem('br.hz.escG')||'null');if(g&&g[0]===HD.cal&&Date.now()-g[2]<12096e5)HD.esc=clamp(+g[1]||1,HD.cal?.65:.6,1)}catch(e){}}HD.gt=HD.gn=HD.gb=0;HD.gp=null;HD.gpiso=0;HD.gmax=1;HD.gup=-99;HD.lento=0;HD.bien=0;HD.mt=0;HD.mn=0};
// cambiar de calidad: se sigue jugando con la de antes hasta que la nueva está lista
HD.cambiar=()=>{if(!V2)return;const a=HD.cal,id=HD.cbId=(HD.cbId|0)+1;HD.nivel();const b=HD.cal;HD.espera=false;if(a===b)return;HD.cal=a;HD.espera=true;
  HD.precarga(b).catch(e=>console.warn('precarga',e)).then(()=>{if(id!==HD.cbId)return;HD.espera=false;HD.nivel();if(HD.cal!==a)HD.compilar()})};
// media y liviana fijas: la definición se acomoda sola para sostener los cuadros por segundo (meta 60, nunca quedarse por debajo de 50 si bajando definición alcanza). Alta no se toca: va con todo
HD.regula=dt=>{if(HD.cal>1||HD.soft)return;HD.gt+=dt;HD.gn++;if(HD.gt<1.2)return;const tp=+cfg.fps||0,ob=tp&&tp<50?tp:0,lo=ob?ob*.9:50,al=ob?ob*.965:57,m=HD.gt/HD.gn,mn=HD.cal?.65:.6,ah=tiempoTot; // con tope de cuadros (30) también regula, apuntando a ese tope
  HD.gt=HD.gn=0;let e=HD.esc;
  // si bajar la definición no dio más cuadros (tope del teléfono, ahorro de batería, o frena el procesador), se devuelve y no se insiste por un rato
  if(HD.gp&&e<HD.gp[0]){const g=HD.gp;HD.gp=null;if(m>g[1]*.95){HD.esc=g[0];HD.gpiso=g[0];HD.gpT=ah;HD.gb=0;try{localStorage.setItem('br.hz.escG',JSON.stringify([HD.cal,HD.esc,Date.now()]))}catch(_){}return}}
  const piso=Math.max(mn,HD.gpiso&&ah-HD.gpT<600?HD.gpiso:0);
  if(m>1/lo){HD.gb=0;if(e>piso){HD.gp=[e,m];e=Math.max(piso,e-(m>1.35/lo?.15:.08));if(ah-HD.gup<12)HD.gmax=e,HD.gmT=ah}}
  else if(m<1/al){if(HD.gmax<1&&ah-(HD.gmT||0)>90)HD.gmax=1;if(++HD.gb>=5&&e<HD.gmax){HD.gb=0;e=Math.min(HD.gmax,e+.05);HD.gup=ah}}else HD.gb=0;
  if(e!==HD.esc){HD.esc=e;try{localStorage.setItem('br.hz.escG',JSON.stringify([HD.cal,e,Date.now()]))}catch(_){}}};
HD.medir=dt=>{if(!V2||HD.espera||document.hidden||dt<=0||dt>.25)return;if(!HD.auto){HD.regula(dt);return}HD.mt+=dt;HD.mn++;if(HD.mt<1.5)return;const m=HD.mt/HD.mn;HD.mt=HD.mn=0;
  if(m>1/43){HD.lento++;HD.bien=0;if(HD.lento>=2){HD.lento=0;if(HD.esc>.75)HD.esc-=.125;else if(HD.cal>0){HD.calA=HD.cal-1;HD.escA=HD.calA?1:.9;try{localStorage.setItem('br.hz.cal',JSON.stringify([HD.calA,HD.escA,Date.now()]))}catch(e){}HD.cambiar();return}else if(HD.esc>.55)HD.esc-=.1;HD.escA=HD.esc;try{localStorage.setItem('br.hz.cal',JSON.stringify([HD.cal,HD.esc,Date.now()]))}catch(e){}}}else HD.lento=0};
// alta al levantar el juego: qué resolución usar
HD.mf=1;HD.dpr=()=>Math.min([1.15,1.5,HD.movil()?1.7:2][HD.cal],window.devicePixelRatio||1)*HD.esc*HD.mf;
// ───────── Hora del día: cambia la altura y el lado del sol, su color, el ambiente, la bruma y el tinte del cielo. La 0 es la luz de siempre
HD.HORAS=[{k:'tarde',e:null,cz:[1,1,1],ch:[1,1,1],es:0},
 {k:'manana',e:.4,az:2.6,fs:[.98,.84,.72],fa:[.92,1,1.12],nb:[.86,.8,.8],kn:.45,fx:1.06,cz:[.8,.92,1.08],ch:[1.3,1.02,.86],es:0},
 {k:'mediodia',e:1.2,az:0,fs:[1.28,1.27,1.22],fa:[.78,.84,.9],nb:null,kn:0,fx:.9,cz:[.92,.98,1.08],ch:[1,1,1],es:0},
 {k:'atardecer',e:.25,az:0,fs:[1.55,.84,.4],fa:[.58,.64,1.02],nb:[.96,.6,.42],kn:.7,fx:1.1,cz:[.5,.46,.74],ch:[1.75,.82,.42],es:0},
 {k:'noche',e:.85,az:1.2,fs:[.15,.2,.34],fa:[.2,.27,.5],nb:[.035,.05,.1],kn:.95,fx:1.9,cz:[.015,.025,.06],ch:[.05,.07,.15],es:1}];
HD.hora=0;
HD.luzM=()=>{const B=HD.MAPA[mapaAct]||HD.MAPA[0],H=HD.HORAS[HD.hora|0];if(!H||H.e==null)return B;const k=mapaAct+'|'+HD.hora;if(HD._lmk===k)return HD._lm;const m=(a,b)=>a.map((q,i)=>q*b[i]);HD._lmk=k;return HD._lm=Object.assign({},B,{sol:m(B.sol,H.fs),amb:m(B.amb,H.fa),niebla:H.nb?B.niebla.map((q,i)=>q+(H.nb[i]-q)*H.kn):B.niebla,exp:B.exp*H.fx})};
HD.horaPone=k=>{HD.hora=clamp(k|0,0,HD.HORAS.length-1);const H=HD.HORAS[HD.hora];if(!HD.sol0)HD.sol0=SOL.slice();const b=HD.sol0;if(H.e==null){SOL[0]=b[0];SOL[1]=b[1];SOL[2]=b[2];return}const a=Math.atan2(b[0],b[2])+H.az,c=Math.cos(H.e);SOL[0]=Math.sin(a)*c;SOL[1]=Math.sin(H.e);SOL[2]=Math.cos(a)*c};
HD.comunes=p=>{const U=p.U,M=HD.luzM(),HR=HD.HORAS[HD.hora|0]||HD.HORAS[0],f3=(k,v)=>U[k]&&gl.uniform3f(U[k],v[0],v[1],v[2]),f1=(k,v)=>U[k]&&gl.uniform1f(U[k],v);p.v=HD.ver;
  const vm=HD.modo===1;f3('uCam',vm||HD.modo===3?[0,0,0]:[cam.x,cam.y,cam.z]);f3('uSl',HD.modo>1?HD.solF:SOL);f3('uSolC',HD.modo>1?[3,2.85,2.6]:M.sol);f3('uAmbC',HD.modo>1?[.75,.8,.9]:M.amb);f3('uNiebC',M.niebla);f1('uHdr',HD.enHdr?1:0);f1('uExp',M.exp*(HD.modo>1?1.15:HD.expo));f1('uTm',tiempoTot);f3('uCz',HR.cz);f3('uCh',HR.ch);f1('uNoche',HR.es);f1('uMo',HD.modo?1:0);f1('uDin',HD.din?1:0);f1('uCer',HD.cer?1:0);if(U.uVN)gl.uniformMatrix4fv(U.uVN,false,HD.vN);
  if(U.uPl){const s=HD.modo>1||!P?1:solJ(),o=HD.modo>1||!P?1:HD.cieloEn(P.x,P.py+1.4,P.z);gl.uniform2f(U.uPl,s,o)}if(U.uSz)gl.uniform2f(U.uSz,W*CELL,H*CELL);if(U.uFw){const f=HD.fw||[0,0,W*CELL,H*CELL];gl.uniform4f(U.uFw,f[0],f[1],f[2],f[3])}if(U.uVE)gl.uniformMatrix4fv(U.uVE,false,HD.vE);if(U.uVD)gl.uniformMatrix4fv(U.uVD,false,HD.vD);
  if(U.uTe)gl.uniform4f(U.uTe,M.calle,M.techo,M.agua,0);if(U.uInt)gl.uniform1f(U.uInt,M.int||0);if(U.uTp)gl.uniform4f(U.uTp,M.pared==null?3:M.pared,M.zocalo==null?5:M.zocalo,M.vereda==null?1:M.vereda,M.pela||0);if(U.uL1){const l=HD.luz1;gl.uniform4f(U.uL1,vm?l[0]-cam.x:l[0],vm?l[1]-cam.y:l[1],vm?l[2]-cam.z:l[2],HD.modo>1?0:l[3])}f3('uL1c',HD.col1);
  if(U.uR){const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),m=vm&&cfg.mano==='izq'?-1:1;gl.uniformMatrix3fv(U.uR,false,vm?[cy*m,0,sy*m,-sy*sp,cp,cy*sp,-sy*cp,-sp,cy*cp]:[1,0,0,0,1,0,0,0,1])}
  if(U.uHu){const s=M.sol,a=M.amb;gl.uniform3f(U.uHu,s[0]*.32+a[0],s[1]*.32+a[1],s[2]*.32+a[2])}};
HD.graf=(p,g,a,b,c,d)=>{const U=p.U;if(!U.uGr)return;gl.uniform4f(U.uGr,g?g[0]:-1,g?g[1]:0,g?g[2]:1,g?g[3]:0);if(!g)return;const f=(k,v)=>U[k]&&gl.uniform3f(U[k],v[0],v[1],v[2]);f('uG0',a);f('uG1',b);f('uG2',c);f('uG3',d)};
HD.pone=m=>{HD.modo=m;HD.ver++;gl.useProgram(prog)};

// ── Lo que se calcula una vez por mapa: cielo visible, sombra de todo lo quieto y texturas del cielo
// celular, isla grande: el color de los materiales pasa a la mitad de tamaño (37 MB menos de placa). Se copia del nivel 1 de la textura que ya está; queda así hasta recargar la página
// un cielo soltado se vuelve a pedir si otro mapa lo necesita: primero un color liso y, al llegar la imagen, la textura de siempre
HD.cieloPide=k=>{const x=gl.createTexture(),pone=im=>{const a=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE2);const ant=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,x);if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,175,205,255]));gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindTexture(gl.TEXTURE_2D,ant);gl.activeTexture(a)};pone(null);HD.cielos[k]=x;HD.imagen('tex/cielo'+k+'.webp').then(im=>{if(HD.cielos[k]===x)pone(im)}).catch(()=>{});return x};
HD.achica=()=>{if(HD.chico)return;HD.chico=1;if(HD.cielos)for(let i=0;i<4;i++)if(i!==mapaAct%4&&HD.cielos[i]){gl.deleteTexture(HD.cielos[i]);HD.cielos[i]=null} // en la isla se usa un solo cielo de los cuatro (16 MB de placa)
  if(!HD.arrOk)return;const a=gl.getParameter(gl.ACTIVE_TEXTURE),f0=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);gl.activeTexture(gl.TEXTURE6);const o=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY);if(o){const s=256,x=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,9,gl.RGBA8,s,s,HD.NC);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);let ok=1;for(let i=0;i<HD.NC&&ok;i++){gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,o,1,i);if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){ok=0;break}gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,0,0,s,s)}gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f0);gl.deleteFramebuffer(fb);if(ok){gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);gl.deleteTexture(o)}else{gl.bindTexture(gl.TEXTURE_2D_ARRAY,o);gl.deleteTexture(x)}}gl.activeTexture(a)};
HD.cieloEn=(x,y,z)=>{const O=HD.ocD;if(!O)return 1;const R=O.r||4,c=clamp(x/CELL*R|0,0,O.w-1),r=clamp(z/CELL*R|0,0,O.h-1),i=(r*O.w+c)*4,h=y-(O.d[i+2]/255*14-2);return(O.d[i]+(O.d[i+1]-O.d[i])*clamp(h/3,0,1))/255};
HD.mapa=Hs=>{const R=4,w=W*R,h=H*R,t=CELL/R,d=new Uint8Array(w*h*4),al=(x,z)=>Hs[z*(SHR/R)|0,((z*SHR/R)|0)*W*SHR+((x*SHR/R)|0)],D=[];for(let k=0;k<10;k++){const a=k/10*6.283;D.push([Math.cos(a),Math.sin(a)])}
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){const cx=x/R|0,cz=z/R|0,i=cz*W+cx,g=gh[i]||0,cb=tc[i]?1:0,o=(z*w+x)*4;let a=0,b=0;
    for(const[dx,dz]of D){let m1=0,m2=0;for(const r of[1.5,3,5,8,13,20]){const X=Math.round(x+dx*r),Z=Math.round(z+dz*r);if(X<0||Z<0||X>=w||Z>=h)break;const q=al(X,Z)-g,l=r*t;m1=Math.max(m1,(q-.1)/l);m2=Math.max(m2,(q-3)/l)}const s=Math.atan(m1)/1.5708,u=Math.atan(m2)/1.5708;a+=(1-s)*(1-s*.5);b+=(1-u)*(1-u*.5)}
    a/=10;b/=10;if(cb){a=.52;b=.46}d[o]=clamp(a*1.05,0,1)*255;d[o+1]=clamp(b*1.05,0,1)*255;d[o+2]=clamp((g+2)/14,0,1)*255;d[o+3]=cb*255}
  HD.ocD={d,w,h};if(typeof BR!=='undefined'&&BR.movil&&W>300){const d2=new Uint8Array(W*H*4);for(let z=0;z<H;z++)for(let x=0;x<W;x++){const a=((z*R+1)*w+x*R+1)*4,b=(z*W+x)*4;d2[b]=d[a];d2[b+1]=d[a+1];d2[b+2]=d[a+2];d2[b+3]=d[a+3]}HD.ocD={d:d2,w:W,h:H,r:1}} // celular, isla grande: la copia de consulta va a una muestra por casilla (15 MB menos); la placa recibe la completa
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,HD.oc);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v);HD.Hs=Hs;HD.faros=[];HD.arbs=[];HD.rompe=[];HD.vid=[];HD.grL=[];HD.grSucio=1;HD.fSucio=1;if(!HD.hjK&&typeof dibujarMarcas==='function'){HD.hjK=1;const o=dibujarMarcas;dibujarMarcas=function(){try{HD.grDib()}catch(e){}try{HD.hojasDib()}catch(e){}try{HD.quemDib()}catch(e){}return o.apply(this,arguments)}}
  gl.activeTexture(gl.TEXTURE0)};
// cámara del sol: caja de vista que encierra los puntos dados
HD.camSol=(ps,n)=>{const f=SOL,l=Math.hypot(f[2],f[0]),r=[f[2]/l,0,-f[0]/l],u=[f[1]*r[2]-0,f[2]*r[0]-f[0]*r[2],-f[1]*r[0]],a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const p of ps){[r,u,f].forEach((e,i)=>{const v=p[0]*e[0]+p[1]*e[1]+p[2]*e[2];a[i]=Math.min(a[i],v);b[i]=Math.max(b[i],v)})}
  if(n){const s=b[0]-a[0],q=s/n;for(const i of[0,1]){const c=Math.round((a[i]+b[i])/2/q)*q;a[i]=c-s/2;b[i]=c+s/2}}const o=new Float32Array(16);[r,u].forEach((e,i)=>{const k=2/(b[i]-a[i]);o[i]=e[0]*k;o[4+i]=e[1]*k;o[8+i]=e[2]*k;o[12+i]=-(b[i]+a[i])/(b[i]-a[i])});const k=-2/(b[2]-a[2]);o[2]=f[0]*k;o[6]=f[1]*k;o[10]=f[2]*k;o[14]=(b[2]+a[2])/(b[2]-a[2]);o[15]=1;return o};
HD.sombraCerca=()=>{if(!HD.cerOK||typeof BR==='undefined'||!BR.sec||!nMapa||HD.cal<1||!MAPAS[mapaAct].tema.isla||!enJuego&&!BR.pod){HD.cer=false;return}
  const gy=sueloEn(clamp(cam.x,1,W*CELL-1),clamp(cam.z,1,H*CELL-1));if(cam.y-gy>40){HD.cer=false;return}const c=HD.cN;
  if(!HD.cer||!c||Math.hypot(cam.x-c[0],cam.z-c[2])>9||Math.abs(gy-c[1])>5||c[3]!==SOL[0]||c[4]!==nMapa){const r=34,ps=[];for(const x of[-r,r])for(const z of[-r,r])for(const y of[-9,20])ps.push([cam.x+x,gy+y,cam.z+z]);
    HD.vN=HD.camSol(ps,HD.sN.n);HD.cN=[cam.x,gy,cam.z,SOL[0],nMapa];const p=HD.P.prof;HD.usa0(p);gl.uniformMatrix4fv(p.U.uVP,false,HD.vN);gl.bindFramebuffer(gl.FRAMEBUFFER,HD.sN.f);gl.viewport(0,0,HD.sN.n,HD.sN.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);usarMapa();BR.dibMapa(1);
    gl.disableVertexAttribArray(2);gl.vertexAttrib1f(2,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);usar(bufCubo)}HD.cer=true};
HD.sombraMapa=()=>{const X=W*CELL,Z=H*CELL,ps=[];for(const x of[0,X])for(const z of[0,Z])for(const y of[-1.5,13])ps.push([x,y,z]);HD.vE=HD.camSol(ps);const p=HD.P.prof;HD.usa0(p);gl.uniformMatrix4fv(p.U.uVP,false,HD.vE);gl.bindFramebuffer(gl.FRAMEBUFFER,HD.sE.f);gl.viewport(0,0,HD.sE.n,HD.sE.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);usarMapa();gl.drawArrays(gl.TRIANGLES,0,nMapa);gl.disableVertexAttribArray(2);gl.vertexAttrib1f(2,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,HD.cielos[mapaAct%4]||HD.cieloPide(mapaAct%4));gl.activeTexture(gl.TEXTURE0);HD.din=false;HD.par=[];HD.ver++;gl.useProgram(prog);usar(bufCubo)};
// malla: de listas sueltas a un búfer compacto
HD.sube=v=>{const n=v.length/12,VN=typeof BR!=='undefined'&&BR.ven,b=VN?(HD.sbB&&HD.sbB.byteLength>=n*28?HD.sbB:(HD.sbB=new ArrayBuffer(Math.ceil(n*1.3)*28))):new ArrayBuffer(n*28),f=new Float32Array(b),u=new Uint8Array(b),s=new Int8Array(b),h=new Int16Array(b),ord=typeof BR!=='undefined'?BR.sectores(v,nMapa):null;for(let i=0;i<n;i++){const o=(ord&&i<nMapa?ord[i/3|0]*3+i%3:i)*12,F=i*7,B=i*28;f[F]=v[o];f[F+1]=v[o+1];f[F+2]=v[o+2];for(let c=0;c<3;c++){u[B+12+c]=clamp(v[o+3+c],0,1)*255;s[B+16+c]=clamp(v[o+7+c],-1,1)*127}u[B+15]=255;h[i*14+10]=v[o+10]/8*32767;h[i*14+11]=v[o+11]/8*32767;f[F+6]=v[o+6];if(v[o+6]>=35&&v[o+6]<=37){const q=v[o+11]|0;h[i*14+11]=(q&127)/100*32767;u[B+15]=(q>>7&127)/100*255;s[B+19]=(q>>14&127)/100*127}}return VN?new Uint8Array(b,0,n*28):b};
// ── Mapa por trozos: el mapa se dibujaba entero en cada cuadro (hasta 840 mil puntos), también lo que queda a la espalda.
// Se reparte en trozos de 6 casillas; en cada cuadro se dibujan solo los que entran en la vista. No reordena el búfer (las roturas guardan posiciones).
HD.trozos=(v,nv)=>{HD.trz=null;try{const TC=6*CELL,nx=Math.ceil(W*CELL/TC),nz=Math.ceil(H*CELL/TC),NT=nx*nz,nt=nv/3|0,de=new Int16Array(nt),cu=new Uint32Array(NT+1),bb=[];
  for(let k=0;k<=NT;k++)bb.push([1e9,1e9,1e9,-1e9,-1e9,-1e9]);
  for(let t=0;t<nt;t++){const o=t*36,x0=Math.min(v[o],v[o+12],v[o+24]),x1=Math.max(v[o],v[o+12],v[o+24]),z0=Math.min(v[o+2],v[o+14],v[o+26]),z1=Math.max(v[o+2],v[o+14],v[o+26]);
    let k=NT;if(x1-x0<TC*1.2&&z1-z0<TC*1.2&&x0>-TC&&z0>-TC&&x1<W*CELL+TC&&z1<H*CELL+TC){const cx=clamp(((x0+x1)*.5/TC)|0,0,nx-1),cz=clamp(((z0+z1)*.5/TC)|0,0,nz-1);k=cz*nx+cx;const b=bb[k];b[0]=Math.min(b[0],x0);b[3]=Math.max(b[3],x1);b[2]=Math.min(b[2],z0);b[5]=Math.max(b[5],z1);b[1]=Math.min(b[1],v[o+1],v[o+13],v[o+25]);b[4]=Math.max(b[4],v[o+1],v[o+13],v[o+25])}
    de[t]=k;cu[k]++}
  const ini=new Uint32Array(NT+2);for(let k=0;k<=NT;k++)ini[k+1]=ini[k]+cu[k]*3;const pos=ini.slice(0,NT+1),ix=new Uint32Array(nt*3);
  for(let t=0;t<nt;t++){const q=pos[de[t]];ix[q]=t*3;ix[q+1]=t*3+1;ix[q+2]=t*3+2;pos[de[t]]+=3}
  const eb=HD.trzB||(HD.trzB=gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
  for(const b of bb){b[0]-=.6;b[1]-=.6;b[2]-=.6;b[3]+=.6;b[4]+=.6;b[5]+=.6}HD.trz={NT,ini,bb,eb,n:nt*3}}catch(e){HD.trz=null}};
// dibuja los trozos que tocan la vista; si un trozo queda entero fuera de alguno de los seis lados de la vista, no se dibuja
HD.mapaDib=m=>{const Z=HD.trz;if(!Z||window.SINTROZOS)return gl.drawArrays(gl.TRIANGLES,0,nMapa);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,Z.eb);let a=-1,fin=0,nd=0;
  const sale=()=>{if(a>=0){gl.drawElements(gl.TRIANGLES,fin-a,gl.UNSIGNED_INT,a*4);nd+=fin-a;a=-1}};
  for(let k=0;k<=Z.NT;k++){const i0=Z.ini[k],i1=Z.ini[k+1];if(i1===i0)continue;let ve=true;
    if(k<Z.NT){const b=Z.bb[k];let f0=0,f1=0,f2=0,f3=0,f4=0;for(let c=0;c<8;c++){const x=b[c&1?3:0],y=b[c&2?4:1],z=b[c&4?5:2],cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cx<-cw)f0++;if(cx>cw)f1++;if(cy<-cw)f2++;if(cy>cw)f3++;if(cw<0)f4++}ve=!(f0===8||f1===8||f2===8||f3===8||f4===8)}
    if(ve){if(a<0)a=i0;else if(i0!==fin){sale();a=i0}fin=i1}else sale()}
  sale();HD.trzN=nd};
HD.entorno=v=>{const n=W*H,VN=typeof BR!=='undefined'&&BR.ven||null,A=VN&&HD.enB&&HD.enB.n===n?HD.enB:null,hh=A?A.hh:new Float32Array(n),cw=A?A.cw.fill(0):new Float32Array(n*4),cg=A?A.cg.fill(0):new Float32Array(n*4),d=A?A.d:new Uint8Array(n*4),xa=VN?Math.max(0,VN.x0-8):0,xb=VN?Math.min(W,VN.x1+9):W,za=VN?Math.max(0,VN.z0-8):0,zb=VN?Math.min(H,VN.z1+9):H,NO={10:1,22:1,31:1,21:1,13:1,25:1,24:1,15:1,26:1,29:1,14:1};
  for(let i=0;i<n;i++)hh[i]=solid[i]?-9:(gh[i]||0);
  for(let o=0;o+36<=v.length;o+=36){const a=o,b=o+12,c=o+24,mt=Math.round(v[a+6]);if(NO[mt])continue;const nx=v[a+7],ny=v[a+8],nz=v[a+9],cx=(v[a]+v[b]+v[c])/3,cz=(v[a+2]+v[b+2]+v[c+2])/3,my=Math.max(v[a+1],v[b+1],v[c+1]);
    const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],wx=v[c]-v[a],wy=v[c+1]-v[a+1],wz=v[c+2]-v[a+2],ar=Math.hypot(uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx);if(!(ar>.02))continue;
    if(Math.abs(ny)<.5){const X=Math.floor((cx-nx*.3)/CELL),Z=Math.floor((cz-nz*.3)/CELL);if(X<0||Z<0||X>=W||Z>=H)continue;const i=Z*W+X;if(!solid[i])continue;if(my>hh[i])hh[i]=my;for(let k=0;k<3;k++)cw[i*4+k]+=(v[a+3+k]+v[b+3+k]+v[c+3+k])/3*ar;cw[i*4+3]+=ar}
    else if(ny>.7){const X=Math.floor(cx/CELL),Z=Math.floor(cz/CELL);if(X<0||Z<0||X>=W||Z>=H)continue;const i=Z*W+X;if(solid[i]||my>(gh[i]||0)+.35)continue;for(let k=0;k<3;k++)cg[i*4+k]+=(v[a+3+k]+v[b+3+k]+v[c+3+k])/3*ar;cg[i*4+3]+=ar}}
  if(VN&&!A)HD.enB={n,hh,cw,cg,d};for(let p=0;p<6;p++){const h2=VN?hh:hh.slice(),c2=VN?cw:cw.slice();for(let z=za;z<zb;z++)for(let x=xa;x<xb;x++){const i=z*W+x;if(!solid[i]||cw[i*4+3]>0)continue;let m=-9,s=[0,0,0,0];for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=W||Z>=H)continue;const j=Z*W+X;if(solid[j]&&cw[j*4+3]>0){m=Math.max(m,hh[j]);for(let k=0;k<4;k++)s[k]+=cw[j*4+k]}}if(s[3]>0){h2[i]=m;for(let k=0;k<4;k++)c2[i*4+k]=s[k]}}if(!VN){hh.set(h2);cw.set(c2)}}
  let G=[0,0,0,0];for(let i=0;i<n;i++)for(let k=0;k<4;k++)G[k]+=cg[i*4+k];const gm=G[3]>0?[G[0]/G[3],G[1]/G[3],G[2]/G[3]]:[.4,.38,.35];
  for(let i=0;i<n;i++){const S=solid[i],q=S?cw:cg,a=q[i*4+3],hv=S?(hh[i]>-8?hh[i]:6):(gh[i]||0);for(let k=0;k<3;k++)d[i*4+k]=clamp(a>0?q[i*4+k]/a:S?.55:gm[k],0,1)*255;d[i*4+3]=clamp((hv+2)/26,0,1)*255}
  HD.enT=HD.enT||gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,HD.enT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.activeTexture(gl.TEXTURE0)};
{const s0=HD.sube;HD.sube=v=>{try{HD.entorno(v)}catch(e){console.error(e)}return s0(v)}}
HD.usarMapa=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,bufMapa);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,28,12);gl.enableVertexAttribArray(1);for(const i of[2,3,4])gl.enableVertexAttribArray(i);gl.vertexAttribPointer(3,4,gl.BYTE,true,28,16);gl.vertexAttribPointer(4,2,gl.SHORT,true,28,20);gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,24)};
HD.usarCubo=b=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(3,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(3);gl.disableVertexAttribArray(4);gl.disableVertexAttribArray(1);gl.vertexAttrib4f(1,1,1,1,1);gl.vertexAttrib1f(2,0)};
HD.cubo=()=>{const v=[],q=.5,c=(n,l)=>{for(const i of[0,1,2,0,2,3])v.push(...l[i],...n)};for(let a=0;a<3;a++)for(const s of[-1,1]){const b=(a+1)%3,d=(a+2)%3,n=[0,0,0];n[a]=s;c(n,[[-q,-q],[q,-q],[q,q],[-q,q]].map(p=>{const r=[0,0,0];r[a]=s*q;r[b]=p[0];r[d]=p[1];return r}))}return new Float32Array(v)};

// ── Cuadro: sombras de personajes, lienzo HDR, oclusión, resplandor y color final
HD.guarda=(e,m,sk)=>{e.hdE=HD.escDe(skinP(e===HD.yo?P:e));const s=e.hdS||(e.hdS={q:new Float32Array(NB*4),t:new Float32Array(NB*4)});s.q.set(QB);s.t.set(TB);s.m=m;s.w=null;s.f=HD.nf;s.x=e.x;s.z=e.z;return s};
HD.sombrasDin=()=>{const L=[];HD.nf=(HD.nf|0)+1;HD.din=false;if(!PJ.listo||HD.cal<1||!ents.length||!(enJuego||RPL.on||POD.on))return;
  for(const e of ents)if(e.vivo&&e!==P&&e.hdS&&HD.nf-e.hdS.f<30&&Math.hypot(e.x-cam.x,e.z-cam.z)<26)L.push([e,e.hdS]);
  if(P.vivo&&P.at){const q=HD.yo||(HD.yo=Object.create(P));if(Object.getPrototypeOf(q)!==P)HD.yo=Object.create(P);const y=HD.yo;y.lanza=y.golpe=y.gol=undefined;y.obj=null;const A=poseDe(y,dtDib||.016),m=modVis(P);armarHuesos(m,A,0);if(typeof piesIK==='function'&&cfg.piesIK!==false)try{piesIK(m,A,y,P.py||0,dtDib||.016)}catch(x){}const s=HD.guarda(y,m);L.push([P,s])}
  const c=[cam.x+Math.sin(cam.yaw)*13,0,cam.z-Math.cos(cam.yaw)*13],r=20,ps=[];for(const x of[-r,r])for(const z of[-r,r])for(const y of[-1,5])ps.push([c[0]+x,y,c[2]+z]);HD.vD=HD.camSol([[...c]].flatMap(()=>ps),1024);
  gl.bindFramebuffer(gl.FRAMEBUFFER,HD.sD.f);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);const p=HD.P.pjProf,U=p.U;
  if(L.length){HD.usa0(p);gl.uniformMatrix4fv(U.uVP,false,HD.vD);for(let i=2;i<5;i++)gl.enableVertexAttribArray(i);gl.enableVertexAttribArray(1);
    for(const[e,s]of L){const m=s.m;gl.uniform4fv(U.uQ,s.q);gl.uniform4fv(U.uB,s.t);gl.uniform4f(U.uO,e.x,(e===P?P.py:e.y||0)+(e.hop||0),e.z,e.yaw);gl.uniform1f(U.uR0,m.R);gl.uniform1f(U.uMx,9);const X=e===P?HD.yo.hdE:e.hdE;gl.uniform1f(U.uCa,X?X.ca:0);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);
      gl.vertexAttribPointer(0,3,gl.SHORT,true,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,28,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,28,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,20);gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0);if(X){gl.uniform1f(U.uCa,0);gl.uniform1f(U.uR0,X.R);HD.atrEsc(X);gl.drawElements(gl.TRIANGLES,X.ni,gl.UNSIGNED_SHORT,0)}}
    if(POD.on&&POD.vb)HD.podSombra();
    const g=HD.P.armaProf,G=g.U;HD.usa0(g);gl.uniformMatrix4fv(G.uVP,false,HD.vD);gl.uniform3f(G.uMg,0,0,0);gl.disableVertexAttribArray(4);gl.enableVertexAttribArray(1);for(const[e,s]of L)if(s.w&&s.w.f===HD.nf-1){const a=PJ.arm.a[s.w.k];gl.uniform4fv(G.uQ,s.w.q);gl.uniform3fv(G.uO,s.w.o);gl.uniform4f(G.uTb,0,0,0,a.tam?a.tam[1]:0);gl.uniform2f(G.uEj,0,a.boca[1]);
      gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.ib);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,12,6);gl.vertexAttribPointer(2,3,gl.BYTE,true,12,8);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,true,12,11);gl.drawElements(gl.TRIANGLES,a.nc,gl.UNSIGNED_SHORT,0)}
    gl.disableVertexAttribArray(2)}
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);HD.din=true};
HD.blanco=(w,h,fi,ff,ft,fl)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,fi,w,h,0,ff,ft,null);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,fl],[gl.TEXTURE_MAG_FILTER,fl],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const dp=ff===gl.DEPTH_COMPONENT;gl.framebufferTexture2D(gl.FRAMEBUFFER,dp?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);if(dp){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}return{x,f,w,h}};
HD.lienzos=(w,h)=>{const k=w+'x'+h+'/'+HD.cal;if(HD.lk===k)return HD.T;HD.lk=k;if(HD.T){const T=HD.T;for(const o of[T.c,T.d,T.o,T.o2,T.r,T.pd,...T.b])if(o){gl.deleteTexture(o.x);gl.deleteFramebuffer(o.f)}gl.deleteRenderbuffer(T.rc);gl.deleteRenderbuffer(T.rd);gl.deleteFramebuffer(T.fm)}
  const T=HD.T={b:[],w,h},HF=gl.HALF_FLOAT,F=[gl.RGBA16F,gl.RGBA,HF,gl.LINEAR];T.c=HD.blanco(w,h,...F);const mx=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),s=Math.min(mx&&mx[0]||0,window.MSX??(HD.cal>1?(HD.movil()?2:4):0));
  T.fm=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,T.fm);T.rc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,T.rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,T.rc);T.rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,T.rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,T.rd);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){HD.hdr=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return null}
  let a=w,b=h;for(let i=0;i<(HD.cal>1?6:5);i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);T.b.push(HD.blanco(a,b,...F))}if(HD.cal>1){T.d=HD.blanco(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);const O=[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR];T.o=HD.blanco(w>>1,h>>1,...O);T.o2=HD.blanco(w>>1,h>>1,...O);T.r=HD.blanco(w>>2,h>>2,...F)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);return T};
const PV=`#version 300 es
layout(location=0)in vec2 aP;out vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,PF=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uX,uY,uZ;uniform vec4 uK,uJ;
`;
HD.POST={baja:PF+`void main(){vec2 t=uK.xy;vec3 c=texture(uX,v).rgb*4.+texture(uX,v+vec2(-t.x,-t.y)).rgb+texture(uX,v+vec2(t.x,-t.y)).rgb+texture(uX,v+vec2(-t.x,t.y)).rgb+texture(uX,v+t).rgb;c/=8.;if(uK.z>.5){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=max(l-uK.w,0.)/max(l,1e-4);}o=vec4(c,1.);}`,
 sube:PF+`void main(){vec2 t=uK.xy;vec3 c=texture(uX,v+vec2(-t.x*2.,0.)).rgb+texture(uX,v+vec2(t.x*2.,0.)).rgb+texture(uX,v+vec2(0.,t.y*2.)).rgb+texture(uX,v+vec2(0.,-t.y*2.)).rgb+2.*(texture(uX,v+t).rgb+texture(uX,v-t).rgb+texture(uX,v+vec2(t.x,-t.y)).rgb+texture(uX,v+vec2(-t.x,t.y)).rgb);o=vec4(c/12.*uK.z,1.);}`,
 oclu:PF+`float zl(float d){return 2.*.06*220./(220.06-(d*2.-1.)*219.94);}vec3 ps(vec2 u){float z=zl(textureLod(uX,u,0.).r);return vec3((u*2.-1.)*uJ.xy*z,-z);}
  void main(){vec3 p=ps(v);if(-p.z>60.){o=vec4(1.);return;}vec2 e=uK.xy*2.;vec3 a=ps(v+vec2(e.x,0.))-p,a2=p-ps(v-vec2(e.x,0.)),b=ps(v+vec2(0.,e.y))-p,b2=p-ps(v-vec2(0.,e.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
  ivec2 fc=ivec2(gl_FragCoord.xy)&3;const int BY[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);float an=(float(BY[fc.y*4+fc.x])+.5)/16.*6.283,R=.75,s=0.;vec2 k=R/(-p.z)/uJ.xy*.5;k=min(k,vec2(.12));for(int i=0;i<11;i++){float r=(float(i)+.6)/11.,t=an+float(i)*2.399;vec3 q=ps(v+vec2(cos(t),sin(t))*r*k)-p;float d=length(q);s+=max(dot(n,q)/max(d,.02)-.2,0.)*1.1*smoothstep(R*1.6,R*.3,d)*step(.05,d);}
  float ao=clamp(1.-s/11.*2.1,0.,1.);o=vec4(vec3(mix(ao,1.,smoothstep(30.,60.,-p.z))),1.);}`,
 suav:PF+`void main(){float s=0.;for(int i=-1;i<3;i++)for(int j=-1;j<3;j++)s+=texture(uX,v+(vec2(float(i),float(j))-.5)*uK.xy).r;s/=16.;o=vec4(vec3(s),1.);}`,
 foco:PF+`float zl(float d){return 2.*.06*220./(220.06-(d*2.-1.)*219.94);}float cc(float z){return clamp((z-uJ.x-uJ.y)/max(z*.55,.1),0.,1.)+clamp((uJ.x-uJ.y-z)/max(uJ.x,.1),0.,1.)*.6;}
  void main(){float z0=zl(textureLod(uY,v,0.).r),c0=cc(z0);vec3 s=min(texture(uX,v).rgb,vec3(18.));float w=1.;float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(int i=1;i<30;i++){float r=sqrt(float(i)/30.),a=an+float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*uJ.z*uK.xy;float z=zl(textureLod(uY,q,0.).r),c=cc(z);float k=z>z0-.3?min(c,c0):c;k=smoothstep(r-.12,r+.12,k*1.05)*step(.03,k);s+=min(texture(uX,q).rgb,vec3(18.))*k;w+=k;}o=vec4(s/w,1.);}`,
 rayos:PF+`void main(){vec2 d=(uJ.xy-v)/22.;vec3 c=vec3(0.);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 p=v+d*n;float k=1.;for(int i=0;i<20;i++){p+=d;float ci=step(.99999,textureLod(uY,p,0.).r)*step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);c+=min(texture(uX,p).rgb,vec3(3.))*k*ci;k*=.94;}o=vec4(c/20.,1.);}`,
 fin:PF+`uniform sampler2D uW;vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
  void main(){vec3 c=texture(uX,v).rgb;vec2 t=uK.xy;vec3 m=min(texture(uX,v+vec2(t.x,0.)).rgb,8.)+min(texture(uX,v-vec2(t.x,0.)).rgb,8.)+min(texture(uX,v+vec2(0.,t.y)).rgb,8.)+min(texture(uX,v-vec2(0.,t.y)).rgb,8.);vec3 m4=m*.25;float sv=1.;if(uJ.x>0.){vec3 L=vec3(.3,.59,.11);float l0=dot(c,L),la=dot(min(texture(uX,v+vec2(t.x,0.)).rgb,8.),L),lb=dot(min(texture(uX,v-vec2(t.x,0.)).rgb,8.),L),lc=dot(min(texture(uX,v+vec2(0.,t.y)).rgb,8.),L),ld=dot(min(texture(uX,v-vec2(0.,t.y)).rgb,8.),L),mx=max(max(max(la,lb),max(lc,ld)),l0),mn=min(min(min(la,lb),min(lc,ld)),l0),e=smoothstep(.12,.45,(mx-mn)/(mx+.04))*uJ.x;vec2 g=vec2(abs(la-lb),abs(lc-ld));vec2 d=g.x>g.y?vec2(0.,t.y):vec2(t.x,0.);vec3 b=(min(texture(uX,v+d*.75).rgb,8.)+min(texture(uX,v-d*.75).rgb,8.))*.5;c=mix(c,mix(c,b,.52),e);sv=1.-e;}c+=clamp(c-m4,-.25*m4-.02,.25*m4+.02)*uJ.w*sv;c=max(c,0.);
  c+=texture(uY,v).rgb*.055;c+=texture(uZ,v).rgb*uJ.z;c=aces(c*uK.z);
  float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.04);{vec2 vv=v-.5;c*=1.-.17*smoothstep(.3,1.,dot(vv,vv)*2.);}c=pow(max(c,0.),vec3(.4545));c=mix(c,c*c*(3.-2.*c),.18);c=c*.985+.015;l=dot(c,vec3(.25,.6,.15));c+=mix(vec3(-.008,.002,.016),vec3(.014,.004,-.012),smoothstep(.1,.75,l));
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uK.w*60.,vec2(.06711056,.00583715))))-.5;c+=g*.012;o=vec4(c,1.);}`};
HD.pase=(n,dst,tx,k,j)=>{const Q=HD.Q||(HD.Q={});let p=Q[n];if(!p){p=Q[n]=HD.prog([PV,HD.POST[n]],n);HD.revisar(p);['uX','uY','uZ'].forEach((u,i)=>p.U[u]&&gl.uniform1i(p.U[u],9+i))}HD.usa0(p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:cv.width,dst?dst.h:cv.height);tx.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE9+i);gl.bindTexture(gl.TEXTURE_2D,t.x)});gl.activeTexture(gl.TEXTURE0);if(p.U.uK)gl.uniform4f(p.U.uK,...k);if(p.U.uJ)gl.uniform4f(p.U.uJ,...(j||[0,0,0,0]));
  gl.bindBuffer(gl.ARRAY_BUFFER,HD.cuadB);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let i=1;i<5;i++)gl.disableVertexAttribArray(i);gl.drawArrays(gl.TRIANGLES,0,3)};
HD.antes=(w,h)=>{HD.enHdr=false;HD.T0=null;if(HD.hdr&&HD.cal>0||HD.hdr&&HD.foto){HD.T0=HD.lienzos(w,h);HD.enHdr=!!HD.T0}gl.bindFramebuffer(gl.FRAMEBUFFER,HD.T0?HD.T0.fm:null);HD.modo=0;HD.ver++};
HD.oclusion=()=>{const T=HD.T0;if(!T||HD.cal<2||!T.d)return;const w=T.w,h=T.h,t=Math.tan(cam.fov/2);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fm);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.d.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  HD.pase('oclu',T.o,[T.d],[1/w,1/h,0,0],[t*w/h,t,0,0]);HD.pase('suav',T.o2,[T.o],[2/w,2/h,0,0]);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);HD.pase('suav',{f:T.fm,w,h},[T.o2],[1/w,1/h,0,0]);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(1);gl.useProgram(prog);usar(bufCubo)};
// podio: las tres bases (sombra en el mapa) y el fondo fuera de foco
HD.podSombra=()=>{const p=HD.P.prof;if(!p)return;HD.usa0(p);gl.uniformMatrix4fv(p.U.uVP,false,HD.vD);gl.bindBuffer(gl.ARRAY_BUFFER,POD.vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);for(let i=1;i<5;i++)gl.disableVertexAttribArray(i);gl.vertexAttrib1f(2,0);gl.vertexAttrib2f(4,0,0);gl.drawArrays(gl.TRIANGLES,0,POD.n)};
HD.enfoque=(T,w,h)=>{if(!T.pd){if(!T.d)T.d=HD.blanco(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST),T.dx=1;T.pd=HD.blanco(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR)}
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fm);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.d.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);HD.pase('foco',T.pd,[T.c,T.d],[1/w,1/h,0,0],[POD.foco,1.5,h*.017,0]);return T.pd};
HD.enfoqueFuera=()=>{const T=HD.T;if(!T||!T.pd)return;gl.deleteTexture(T.pd.x);gl.deleteFramebuffer(T.pd.f);T.pd=null;if(T.dx){gl.deleteTexture(T.d.x);gl.deleteFramebuffer(T.d.f);T.d=null;T.dx=0}};
HD.fin=()=>{const T=HD.T0;HD.modo=0;HD.ver++;if(T){const w=T.w,h=T.h;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fm);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.c.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);let TC=T.c;if(POD.on&&POD.foco>0)try{TC=HD.enfoque(T,w,h)}catch(e){POD.foco=0}gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fm);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
    let a=TC;T.b.forEach((b,i)=>{HD.pase('baja',b,[a],[1/a.w,1/a.h,i?0:1,1.1]);a=b});
    let rk=0;if(T.r){const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),t=Math.tan(cam.fov/2),d=SOL[0]*sy*cp+SOL[1]*sp-SOL[2]*cy*cp;if(d>.15){const X=(SOL[0]*cy+SOL[2]*sy)/d/(t*w/h),Y=(-SOL[0]*sy*sp+SOL[1]*cp+SOL[2]*cy*sp)/d/t;rk=.16*clamp((d-.15)*2,0,1)*clamp(2.2-Math.hypot(X,Y),0,1);if(rk>0)HD.pase('rayos',T.r,[T.b[1],T.d],[0,0,0,0],[X*.5+.5,Y*.5+.5,0,0])}}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=T.b.length-1;i>0;i--){const s=T.b[i];HD.pase('sube',T.b[i-1],[s],[.5/s.w,.5/s.h,1,0])}gl.disable(gl.BLEND);
    const M=HD.luzM();HD.enHdr=false;HD.pase('fin',null,[TC,T.b[0],T.r||T.b[0]],[1/w,1/h,M.exp*HD.expo,tiempoTot%1],[HD.cal<2?1:0,0,T.r?rk:0,.45]);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.enableVertexAttribArray(1)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);HD.enHdr=false;HD.ver++;gl.useProgram(prog);usar(bufCubo)};
HD.cielo=asp=>{const p=HD.P.cielo,U=p.U,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),t=Math.tan(cam.fov/2);gl.useProgram(p);gl.uniform3f(U.uA,sy*cp,sp,-cy*cp);gl.uniform3f(U.uRg,cy*t*asp,0,sy*t*asp);gl.uniform3f(U.uU,-sy*sp*t,cp*t,cy*sp*t);gl.bindBuffer(gl.ARRAY_BUFFER,HD.cuadB);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(3);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.useProgram(prog)};
// luz del fogonazo y de las explosiones, y ojo que se adapta bajo techo
HD.luces=dt=>{let b=0,p=null,c=null,r=0;const pon=(q,k,col,al)=>{const d=1/(1+Math.hypot(q[0]-cam.x,q[2]-cam.z)*.12)*k;if(d>b){b=d;p=q;c=col.map(v=>v*k);r=al}};if(POD.on&&POD.luz)pon(POD.luz,POD.luzK,[7,5.6,4],11);
  if(P&&P.vivo&&fogonazo>0&&!armaDe(P).def.melee){const f=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),-Math.cos(cam.yaw)*Math.cos(cam.pitch)];pon([cam.x+f[0]*.95,cam.y+f[1]*.95-.08,cam.z+f[2]*.95],1,[5.5,3.2,1.2],9)}for(const[q]of HD.fg||[])pon(q,1,[5.5,3.2,1.2],8);
  for(const f of efectos)if(f.tipo==='bum'){const u=clamp(f.t/.35,0,1);pon([f.p[0],f.p[1]+.6,f.p[2]],u,[32,17,6.5],24)}HD.luz1=p?[...p,r]:[0,0,0,0];HD.col1=c||[0,0,0];HD.fg=null;
  const m=ents.length&&P?1+1.1*(1-clamp(HD.cieloEn(cam.x,cam.y,cam.z)*1.25,0,1)):1;HD.expo+=(m-HD.expo)*Math.min(1,dt*2.2)};
// polvo del impacto, esquirlas y motas que flotan en el aire
// polvo y esquirlas del impacto según el material: revoque claro, astillas de madera, chispazos de metal, tierra del piso
HD.impacto=(p,n,mt)=>{if(!V2)return;if(mt==='vidrio')HD.sonRot('vidrio'+(1+(Math.random()*2|0)),p,1.1);if(HD.par.length>90)return;const R=Math.random,vi=mt==='vidrio',me=mt==='metal'||vi,ma=mt==='madera',pi=mt==='piso',cp=ma?[.62,.52,.38]:pi?HD.polvoCol():undefined,ce=vi?[.82,.9,.92]:ma?[.66,.5,.3]:me?[.95,.8,.5]:pi?[.4,.38,.34]:undefined;
  for(let i=0;i<(me?1:3);i++)HD.par.push({k:0,p:p.slice(),v:n.map(v=>v*(.7+R()*1.3)+(R()-.5)*.8),t:.55+R()*.35,d:.9,r:.05+R()*.05,c:cp,a:me?.25:.5});
  for(let i=0;i<(me?7:5);i++)HD.par.push({k:1,p:p.slice(),v:n.map((v,j)=>v*(1+R()*(me?4.5:2.6))+(R()-.5)*(me?3.4:2.4)+(j===1?1.4:0)),t:vi?.7+R()*.5:me?.25+R()*.25:.6+R()*.4,d:1,b:vi?1:0,r:vi?.007+R()*.012:me?.005+R()*.006:ma?.006+R()*.018:.008+R()*.014,c:ce})};
// explosión por capas: bola de fuego que se enfría, polvo a ras del piso, pedazos que rebotan, columna de humo y mancha quemada
HD.bum=(x,y,z,r)=>{if(!V2)return;const R=Math.random,k=clamp(r/7.5,.5,1.7),g=supPiso(x,z,y+.3),bajo=y-g<1.4,n=HD.cal<1?.5:1;if(HD.par.length>260)HD.par.splice(0,90);
  for(let i=0;i<Math.round(9*n);i++){const a=R()*6.283,e=R()*1.2,v=(1.5+R()*3)*k;HD.par.push({k:2,p:[x,y+.1,z],v:[Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v+1,Math.sin(a)*Math.cos(e)*v],t:.7+R()*.2,d:.9,r:(.5+R()*.4)*k,f:3})}
  if(bajo)for(let i=0;i<Math.round(16*n);i++){const a=i/16*6.283+R()*.3,v=(5+R()*3.5)*k;HD.par.push({k:0,p:[x,g+.12,z],v:[Math.cos(a)*v,.25+R()*.5,Math.sin(a)*v],t:.9+R()*.5,d:1.4,r:.25+R()*.2,g:1.5*k,a:.6,f:2.6})}
  for(let i=0;i<Math.round(16*n);i++){const a=R()*6.283,e=.25+R()*1.1,v=(4+R()*6)*Math.sqrt(k),o=.2+R()*.25;HD.par.push({k:1,p:[x,y+.15,z],v:[Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v,Math.sin(a)*Math.cos(e)*v],t:1.6+R()*1.2,d:2.8,r:.018+R()*.035,b:2,c:[o,o*.93,o*.84]})}
  for(let i=0;i<Math.round(6*n);i++)HD.par.push({k:3,p:[x+(R()-.5)*.9*k,y+.3+R()*.8,z+(R()-.5)*.9*k],v:[(R()-.5)*.5,.9+R()*.9,(R()-.5)*.5],t:3.2,d:3.2+R()*.01,r:.55*k,g:(1.5+R()*.9)*k,f:.7});
  if(bajo){HD.quem=HD.quem||[];const m=[],H=(a,b)=>supPiso(a,b,y+.3);for(let i=0;i<7;i++){const a=i*1.05+R(),d=i?(.45+R()*.4)*k:0,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,rr=(i?.5+R()*.3:.85)*k,e=rr*.5,h=H(px,pz);if(Math.abs(h-g)>.6)continue;
      const sx=clamp((H(px+e,pz)-H(px-e,pz))/(2*e),-.7,.7),sz=clamp((H(px,pz+e)-H(px,pz-e))/(2*e),-.7,.7);m.push({p:[px,h+.035,pz],X:[rr,sx*rr,0],Y:[0,sz*rr,rr],a:i?.45:.75,g:R()*6})}
    HD.quem.push({p:[x,g,z],t0:tiempoTot,m});if(HD.quem.length>10)HD.quem.shift()}};
HD.quemDib=()=>{const Q=HD.quem;if(!Q||!Q.length)return;for(const q of Q){const e=tiempoTot-q.t0;if(e>60||!delante(q.p[0],q.p[2]))continue;const a=Math.min(1,e*5)*clamp((60-e)/12,0,1);for(const b of q.m)mancha(0,b.p,b.X,b.Y,[.03,.028,.025],b.a*a,b.g)}HD.quem=Q.filter(q=>tiempoTot-q.t0<60)};
// ───────── Roturas de adorno: macetas que estallan con un tiro o una explosión, y vidrios de ventana que se astillan. No cambian choques ni tiros
HD.vidrioEn=p=>{const V=HD.vid;if(!V)return 0;for(let i=0;i<V.length;i++){const q=V[i],ex=q[1]-q[0]<.01?.3:0,ez=q[5]-q[4]<.01?.3:0;const mx=ex?ex:-.1,mz=ez?ez:-.1;if(p[1]>q[2]+.06&&p[1]<q[3]-.06&&p[0]>q[0]-mx&&p[0]<q[1]+mx&&p[2]>q[4]-mz&&p[2]<q[5]+mz)return q[6]}return 0};
HD.sonRot=(n,p,v)=>{try{if(!SND[n]){pedirSon(n);return}const d=distCam(p[0],p[2]);if(d<45)tocar(n,(v||1)*volDist(d,8),.92+Math.random()*.16,p[0],p[2])}catch(e){}};
HD.romper=o=>{const R=Math.random,[x,y,z]=o.p;if(o.fijo){if(tiempoTot-(o.tc||-9)<.12)return;o.tc=tiempoTot;HD.sonRot('lata1',o.p,.9);for(let i=0;i<6;i++){const a=R()*6.283,v=1.5+R()*3;HD.par.push({k:1,p:[x+Math.cos(a)*.2,y,z+Math.sin(a)*.2],v:[Math.cos(a)*v,1+R()*2.5,Math.sin(a)*v],t:.25+R()*.25,d:1,r:.005+R()*.006,c:[.95,.8,.5]})}return}
  if(o.x)return;o.x=1;try{const a=gl.getParameter(gl.ARRAY_BUFFER_BINDING);gl.bindBuffer(gl.ARRAY_BUFFER,bufMapa);gl.bufferSubData(gl.ARRAY_BUFFER,o.i0*28,new Uint8Array((o.i1-o.i0)*28));gl.bindBuffer(gl.ARRAY_BUFFER,a)}catch(e){}
  const tp=o.tp||'maceta',pz=(n,c,r0,r1,vy,t,b)=>{for(let i=0;i<n;i++){const a=R()*6.283,v=.8+R()*2.4,q=.8+R()*.4;HD.par.push({k:1,p:[x+Math.cos(a)*.1,y+R()*.15,z+Math.sin(a)*.1],v:[Math.cos(a)*v,vy+R()*2.2,Math.sin(a)*v],t:t+R()*1.4,d:t+1.6,r:r0+R()*(r1-r0),b,c:c.map(k=>k*q)})}},
    nube=(n,c)=>{for(let i=0;i<n;i++){const a=R()*6.283;HD.par.push({k:0,p:[x,y,z],v:[Math.cos(a)*.9,.5+R()*.6,Math.sin(a)*.9],t:.6+R()*.4,d:1,r:.1+R()*.06,g:.5,a:.5,c,f:3})}};
  if(tp==='maceta'){pz(13,[.5,.26,.17],.016,.046,1.2,2.6,2);nube(5,[.36,.27,.19]);pz(5,[.24,.4,.15],.012,.024,1.5,1.2,1);HD.sonRot('maceta1',o.p,1.1)}
  else if(tp==='bolsa'){pz(9,[.07,.07,.08],.02,.05,1,1.6,1);pz(10,[.72,.7,.62],.012,.03,1.6,2.2,1);pz(4,[.5,.3,.12],.014,.03,1.4,2.2,2);HD.sonRot('bolsa1',o.p,1)}
  else if(tp==='caja'){pz(14,[.62,.48,.3],.02,.06,1.2,2.4,1);nube(3,[.6,.52,.4]);HD.sonRot('bolsa1',o.p,.9)}
  else{pz(16,[.6,.46,.28],.018,.07,1.4,2.8,2);nube(4,[.62,.52,.38]);HD.sonRot('imp_madera'+(1+(R()*2|0)),o.p,1.2)}
  HD.quem=HD.quem||[];HD.quem.push({p:[x,o.g,z],t0:tiempoTot,m:[{p:[x,o.g+.03,z],X:[.3,0,0],Y:[0,0,.3],a:tp==='maceta'?.6:.3,g:R()*6}]});if(HD.quem.length>10)HD.quem.shift()};
HD.rompeChk=()=>{const L=HD.rompe;if(!L||!L.length||typeof efectos==='undefined')return;for(const f of efectos){if(f._r)continue;if(f.tipo==='traza'&&f.a&&f.b){f._r=1;const ax=f.a[0],ay=f.a[1],az=f.a[2],dx=f.b[0]-ax,dy=f.b[1]-ay,dz=f.b[2]-az,l2=dx*dx+dy*dy+dz*dz||1;
      if(!HD.sonOk&&typeof AC!=='undefined'&&AC){HD.sonOk=1;for(const n of['vidrio1','vidrio2','maceta1','bolsa1','lata1'])pedirSon(n)}for(const o of L){if(o.x)continue;const t=clamp(((o.p[0]-ax)*dx+(o.p[1]-ay)*dy+(o.p[2]-az)*dz)/l2,0,1);if(Math.hypot(ax+dx*t-o.p[0],ay+dy*t-o.p[1],az+dz*t-o.p[2])<o.r)HD.romper(o)}}
    else if(f.tipo==='bum'&&f.p&&f.r>3.5){f._r=1;for(const o of L)if(!o.x&&Math.hypot(f.p[0]-o.p[0],f.p[2]-o.p[2])<f.r*.75)HD.romper(o)}}};
// polvo de pies: al correr, al saltar y al caer, del color del piso del mapa. No sale con piso mojado ni lejos de la cámara
HD.polvoCol=()=>{const T=MAPAS[mapaAct].tema||{};return T.piedra?[.66,.6,.5]:T.adoquin?[.66,.64,.6]:[.76,.72,.65]};
HD.pies=dt=>{if(typeof ents==='undefined'||dt<=0)return;const c=HD.polvoCol(),R=Math.random;for(const e of ents){if(!e.vivo){e._pv=null;continue}const y=e===P&&P.py!==undefined?P.py:(e.y||0),v=e._pv;e._pv=[e.x,y,e.z,v?(y-v[1])/dt:0,v?v[4]:0];if(!v)continue;
    const dx=e.x-v[0],dz=e.z-v[2],d=Math.hypot(dx,dz),cd=Math.hypot(e.x-cam.x,e.z-cam.z);if(d>2||cd>32||HD.par.length>220)continue;const g=supPiso(e.x,e.z,y+.3),ap=y-g<.06;
    if(ap&&v[3]<-3.2){const n=Math.min(9,3+Math.round(-v[3]));for(let i=0;i<n;i++){const a=i/n*6.283+R(),q=1.2+R()*1.3;HD.par.push({k:0,p:[e.x+Math.cos(a)*.15,g+.06,e.z+Math.sin(a)*.15],v:[Math.cos(a)*q,.25+R()*.3,Math.sin(a)*q],t:.7+R()*.4,d:1.1,r:.11+R()*.07,g:.62,a:.62,c,f:3.2})}}
    const vel=d/dt;e._pv[4]=ap&&vel>4.6?v[4]+d:0;if(e._pv[4]>.95){e._pv[4]=0;const s=(R()-.5)*.3;HD.par.push({k:0,p:[e.x-dx/d*.25+dz/d*s,g+.05,e.z-dz/d*.25-dx/d*s],v:[-dx/d*.5+(R()-.5)*.4,.35+R()*.3,-dz/d*.5+(R()-.5)*.4],t:.55+R()*.35,d:.9,r:.09+R()*.05,g:.5,a:e===P?.26:.48,c,f:3})}}};
HD.particulas=(dt,pon)=>{try{HD.pies(dt)}catch(e){}try{HD.rompeChk()}catch(e){}for(const q of HD.par){q.t-=dt;const u=clamp(1-q.t/q.d,0,1);
    if(q.k===1){q.v[1]-=10*dt;for(let i=0;i<3;i++)q.p[i]+=q.v[i]*dt;const s=supPiso(q.p[0],q.p[2],q.p[1]+.3)+.01;if(q.p[1]<s){q.p[1]=s;if(q.b&&q.v[1]<-1.6){q.b--;q.v=[q.v[0]*.55,-q.v[1]*.34,q.v[2]*.55]}else q.v=[0,0,0]}caja(q.p[0],q.p[1],q.p[2],q.t*9*(q.v[0]||q.v[2]?1:0)+q.r*70,0,0,0,q.r,q.r,q.r,q.c||[.5,.46,.4])}
    else{const fr=1-dt*(q.f||3.4);for(let i=0;i<3;i++)q.v[i]*=fr;if(q.k>=2)q.v[1]+=dt*(q.k===2?2.2:.5);for(let i=0;i<3;i++)q.p[i]+=q.v[i]*dt;
      if(q.k===2){const c=u<.18?[1,.93,.66]:u<.62?[1,.42+.45*(.62-u)/.44,.1]:[.2+.5*(1-u),.16+.2*(1-u),.14];if(u>.3)pon(2,q.p,q.r*(.5+1.4*u),[.16,.13,.11],.7*Math.min(1,(u-.3)*4)*(1-u*u),q.r*31);if(u<.62)pon(1,q.p,q.r*(.6+1.2*u),c,1-u*.6,q.r*17)}
      else if(q.k===3)pon(2,q.p,q.r+u*q.g,[.15+.22*u,.14+.21*u,.13+.2*u],Math.min(u*8,1)*(1-u)*.95,q.r*57)
      else pon(2,q.p,q.r+u*(q.g||.42),q.c||[.7,.66,.59],(q.a||.5)*(1-u)*(1-u),q.r*90)}}HD.par=HD.par.filter(q=>q.t>0);
  if(HD.cal>0){const c=Math.floor(tiempoTot*.0);for(let i=0;i<34;i++){const a=(k,s)=>{const v=Math.sin(i*k+c)*43758.5;return(v-Math.floor(v))*s},R=9,x=((a(12.98,R)+tiempoTot*.22-cam.x)%R+R)%R-R/2,y=((a(78.2,4)+Math.sin(tiempoTot*.3+i)*.25)%4),z=((a(37.7,R)+tiempoTot*.12-cam.z)%R+R)%R-R/2;const X=cam.x+x,Z=cam.z+z,Y=sueloEn(X,Z)+y+.1,d=Math.hypot(x,z,Y-cam.y);if(d<.7)continue;const s=solEn(X,Y,Z)*(tc[idxAt(X,Z)]?0:1);if(s>.3)pon(1,[X,Y,Z],.011,[.5,.45,.34],.22*s*clamp((R/2-d)/2,0,1),i)}}};

// ── Objetos y fachadas con más detalle. t: trazos que da el constructor del mapa
HD.kit=(v,T)=>{const K={mt:0,dec:[]};HD.K=K;K.nv=()=>v.length/12;const N3=(a,b,c)=>{const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1;return n.map(q=>q/l)};
  const V=K.V=(p,c,n,u,w)=>v.push(p[0],p[1],p[2],c[0],c[1],c[2],K.mt,n[0],n[1],n[2],u||0,w||0);
  K.cuad=(a,b,c,d,col,g,uv)=>{let n=N3(a,b,c);if(n[0]*g[0]+n[1]*g[1]+n[2]*g[2]<0)n=n.map(q=>-q);const P=[a,b,c,d];for(const i of[0,1,2,0,2,3])V(P[i],col,n,uv?uv[i][0]:0,uv?uv[i][1]:0)};
  K.cuadC=(a,b,c,d,cols,g,pe)=>{let n=N3(a,b,c);if(n[0]*g[0]+n[1]*g[1]+n[2]*g[2]<0)n=n.map(q=>-q);const P=[a,b,c,d];for(const i of[0,1,2,0,2,3])V(P[i],cols[i],n,0,pe?pe[i]:0)};
  K.caja=(x0,x1,y0,y1,z0,z1,c,sinAb)=>{const q=(a,b,e,d,n)=>{const P=[a,b,e,d];for(const i of[0,1,2,0,2,3])V(P[i],c,n)};q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0]);if(!sinAb)q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1]);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0])};
  // cilindro entre dos puntos, con radios propios
  K.tubo=(a,b,r0,r1,n,c,tapa,u)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,w=d.map(q=>q/l),h=Math.abs(w[1])>.9?[1,0,0]:[0,1,0],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let e=X(w,h);const m=Math.hypot(...e);e=e.map(q=>q/m);const f=X(w,e),nr=k=>{const s=k/n*6.2832,i=Math.cos(s),j=Math.sin(s);return e.map((q,o)=>q*i+f[o]*j)},pt=(o,r,z)=>o.map((q,i)=>q+z[i]*r);
    for(let k=0;k<n;k++){const p=nr(k),q=nr(k+1),A=pt(a,r0,p),B=pt(a,r0,q),C=pt(b,r1,q),D=pt(b,r1,p),s=u||1,L=l*(u||1);for(const[z,m2,i,j]of[[A,p,k,0],[B,q,k+1,0],[C,q,k+1,1],[A,p,k,0],[C,q,k+1,1],[D,p,k,1]])V(z,c,m2,i/n*s*2,(1-j)*L);if(tapa)for(const z of[b,D,C])V(z,c,w,.5+(z[0]-b[0]),.5+(z[2]-b[2]))}};
  return K};

// ───────── Copas hoja por hoja, traídas de la versión Battle Royale: cada hoja se calcula en la placa alrededor de la copa de la malla y se mueve con ráfagas de viento
HD.VERDES=[[.36,.42,.2],[.32,.385,.2],[.41,.435,.2],[.3,.365,.215],[.385,.4,.235],[.34,.4,.17]];
// forma de cada árbol, siempre la misma para el mismo lugar: alto, tronco, seis lóbulos y color
HD.lob=(x,z,col)=>{let s=(Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1*2147483000|0)+7;const r=()=>(s=(s*16807)%2147483647)/2147483647;r();const tp=r()<.55?0:r()<.6?1:2,k=.82+r()*.62,lo=[],H=(tp===1?4.6:tp===2?3.55:3.9)*(.7+.3*k),L=[r()-.5,r()-.5],R=tp===0?1.75:tp===1?.95:1.35;
  lo.push([L[0]*.5,.75*k,L[1]*.5,(tp===1?1.15:1.35)*k]);const a0=r()*6.283;for(let i=0;i<5;i++){const a=a0+i*1.2566+(r()-.5)*.7,d=R*k*(.7+.45*r());lo.push([Math.cos(a)*d+L[0]*.4,(tp===1?(i-2)*.62+.1:-.28+.6*r())*k,Math.sin(a)*d+L[1]*.4,(.86+.42*r())*k])}
  let c=col;if(typeof MAPAS!=='undefined'&&MAPAS[mapaAct].tema.isla){const q=HD.VERDES[r()*HD.VERDES.length|0],v=.9+.2*r(),f=r();c=f<.035?[.72,.4,.52]:f<.055?[.78,.62,.16]:[(q[0]*.8+col[0]*.2)*v,(q[1]*.85+col[1]*.15)*v,(q[2]*.8+col[2]*.2)*v]}return{k,H,lo,c,L,tp}};
HD.HOJA_VS=`#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uCam,uCol;uniform vec4 uTr,uLo[6];uniform float uTm,uTam,uK;out vec3 vN,vP,vC;out vec2 vU;out float vA;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){int id=gl_InstanceID;float fi=float(id)+uTr.w*17.;float a=h(vec2(fi,1.)),b=h(vec2(fi,2.)),c=h(vec2(fi,3.)),e=h(vec2(fi,4.));
 vec4 lo=uLo[id%6];float u=a*1.75-.75,an=b*6.283,s=sqrt(max(0.,1.-u*u));vec3 d=vec3(cos(an)*s,u,sin(an)*s);float R=lo.w*(.74+.36*sqrt(c));
 vec3 w=uTr.xyz+(lo.xyz+d*vec3(1.,.8,1.)*R)*uK;
 vec3 nn=normalize(d+(vec3(h(vec2(fi,5.)),h(vec2(fi,6.)),h(vec2(fi,7.)))-.5)*1.5),sd=normalize(cross(nn,vec3(.1,1.,.07))),t=cross(sd,nn);float gi=e*6.283;vec3 s2=sd*cos(gi)+t*sin(gi);t=t*cos(gi)-sd*sin(gi);sd=s2;
 vec2 q=w.xz-vec2(.8,.6)*uTm*6.8;float rf=(.5+.5*sin(dot(q,vec2(.09,.07))))*(.5+.5*sin(dot(q,vec2(-.05,.11))+1.7)),k=.03*(.5+2.2*rf);
 vec3 w0=w;w.xz+=vec2(.8,.6)*rf*k*1.8;w.x+=sin(uTm*1.7+w0.x*.8+w0.z*.6)*k;w.z+=cos(uTm*1.3+w0.z*.9+w0.y)*k*.8;
 float al=sin(uTm*(2.+e*2.5)+e*40.)*(.05+.22*rf);t=normalize(t+nn*al);
 int v=gl_VertexID;vec2 o=vec2(float(v&1)-.5,float(v>>1)-.5);float L=uTam*(.75+.6*e);vec3 P=w+(sd*o.x+t*o.y)*L;
 vec3 g=normalize(lo.xyz*vec3(.55,.8,.55)+d*lo.w);vN=normalize(mix(d,g,.55)+vec3(0.,.18,0.));vP=P;vU=o+.5;
 float ho=dot(lo.xyz+d*R,vec3(0.,1.,0.))/2.4;vA=clamp(.5+.5*ho,0.,1.)*mix(.55,1.,smoothstep(.74,1.05,R/lo.w));vC=uCol*(.72+.5*e)*mix(vec3(1.),vec3(1.12,1.02,.8),c);
 gl_Position=uVP*vec4(P,1.);}`;
HD.HOJA_FS=`in vec3 vN,vP,vC;in vec2 vU;in float vA;out vec4 oC;uniform sampler2D uHo;
void main(){vec4 t=texture(uHo,vec2(clamp(vU.x,.01,.99)*.25,vU.y));if(t.a<.45)discard;gSol=.12;gEsp=.4;vec3 V=normalize(uCam-vP),N=normalize(vN);float D=distance(uCam,vP),sh=mix(sombra(vP,N),1.,.18*vA),L=dot(pow(t.rgb,vec3(2.2)),vec3(.3,.6,.1));vec3 al=vC*(.42+1.75*L);
 vec3 c=iluminar(vP,N,V,al,.75,0.,mix(.32,1.,vA),sh);c+=al*vec3(1.25,1.2,.45)*uSolC*pow(max(dot(-V,uSl),0.),2.)*.55*sh*vA;oC=sale(niebla(c,vP,V,D));}`;
HD.LOBU=[[0,.3,0,1.1],[.7,-.05,.3,.85],[-.62,-.1,.36,.9],[.1,0,-.75,.85],[.5,.1,-.4,.8],[-.45,.15,-.35,.85]];
HD.hojasDib=function(){if(typeof BR!=='undefined'&&BR.dx&&BR.dx.ho)return;const A=HD.arbs;if(!A||!A.length||typeof vpAct==='undefined')return;if(HD.hj===undefined||HD.hjCal!==HD.cal){HD.hj=null;HD.hjCal=HD.cal;try{const q=HD.prog([HD.HOJA_VS,HD.glsl()+HD.HOJA_FS],'hojas');HD.revisar(q);q.hd=true;HD.hj=q;HD.hjV=HD.hjV||gl.createVertexArray()}catch(e){console.warn('hojas',e)}}
  const p=HD.hj;if(!p)return;const rk=typeof BR!=='undefined'&&BR.rk||1,U=p.U,lej=(HD.cal<1?34:HD.cal<2?55:80)*(.4+.6*rk),fx=Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),cu=gl.isEnabled(gl.CULL_FACE),ab=Math.abs(cam.pitch)>1,m=HD.cal<1?.45:HD.cal<2?.75:1,V=[];
  for(let i=0;i<A.length;i+=6){const dx=A[i]-cam.x,dz=A[i+2]-cam.z;if(Math.abs(dx)>lej||Math.abs(dz)>lej)continue;const d=Math.hypot(dx,dz);if(d>lej||!ab&&d>7&&(dx*fx+dz*fz)/d<.3||A[i+3]<0&&d>lej*.7)continue;V.push([d,i])}
  if(!V.length)return;V.sort((a,b)=>a[0]-b[0]);const tope=Math.round((HD.cal<1?12e3:HD.cal<2?30e3:64e3)*rk);let us=0;const LU=HD.LOBA=HD.LOBA||new Map();
  gl.useProgram(p);gl.uniformMatrix4fv(U.uVP,false,vpAct);gl.bindVertexArray(HD.hjV);if(cu)gl.disable(gl.CULL_FACE);
  for(const[d,i]of V){const bu=A[i+3]<0,g2=Math.abs(A[i+3]);let q=LU.get(i);if(!q||q.x!==A[i]||q.z!==A[i+2]){const l=bu?{H:0,lo:HD.LOBU,k:1}:HD.lob(A[i],A[i+2],[g2,A[i+4],A[i+5]]);q={x:A[i],z:A[i+2],H:l.H,f:new Float32Array(l.lo.flat()),k:l.k};LU.set(i,q)}
    const uk=bu?.34+.24*((i*.618)%1):1,n=Math.round((d<20?1500:d<42?800:380)*m*(bu?.2:q.k)*rk);if(us+n>tope)break;us+=n;gl.uniform1f(U.uK,uk);gl.uniform4fv(U.uLo,q.f);gl.uniform4f(U.uTr,A[i],A[i+1]+(bu?.75*uk:q.H),A[i+2],i/6);gl.uniform3f(U.uCol,Math.pow(g2,2.2),Math.pow(A[i+4],2.2),Math.pow(A[i+5],2.2));gl.uniform1f(U.uTam,(d<20?.62:d<42?.8:1.1)*(bu?.62:1));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  HD.hjN=us;gl.bindVertexArray(null);if(cu)gl.enable(gl.CULL_FACE);gl.useProgram(prog);usar(bufCubo)};
HD.arbol=(K,x,y,z,col,r,palma)=>{if(palma){if(typeof MAPAS!=='undefined'&&MAPAS[mapaAct].tema.isla)col=HD.VERDES[r()*4|0].map((q,j)=>q*[.95,1,.85][j]);K.mt=18;const a=r()*6.28,k=[0,1,2,3,4].map(i=>[x+Math.cos(a)*i*i*.035,y+i*1.02-.1,z+Math.sin(a)*i*i*.035]);for(let i=0;i<4;i++)K.tubo(k[i],k[i+1],.2-.018*i,.182-.018*i,8,[.62,.52,.4],false,2);const t=k[4];K.mt=13;for(let i=0;i<17;i++){const g=i*2.4+r()*.4,el=.75-(i/17)*1.15,L=1.75+r()*.4,d=[Math.cos(g),Math.sin(g)],w=.62;let p=[t[0],t[1]+.05,t[2]],e=el;const sg=4,c=col.map(q=>q*(.8+r()*.45));for(let s=0;s<sg;s++){const q=[p[0]+d[0]*Math.cos(e)*L/sg,p[1]+Math.sin(e)*L/sg,p[2]+d[1]*Math.cos(e)*L/sg],n=[-d[0]*Math.sin(e),Math.cos(e),-d[1]*Math.sin(e)],l=[-d[1]*w,0,d[0]*w],u0=2.01+s/sg*.97,u1=2.01+(s+1)/sg*.97,dr=.16;const P=[[p,-1,u0,0],[q,-1,u1,0],[q,0,u1,.5],[p,0,u0,.5],[p,1,u0,1],[q,1,u1,1]].map(([o,m,u,vv])=>[[o[0]+l[0]*m,o[1]-Math.abs(m)*dr,o[2]+l[2]*m],u,vv]);for(const i2 of[0,1,2,0,2,3,3,2,5,3,5,4])K.V(P[i2][0],c,n,P[i2][1],P[i2][2]);p=q;e-=.42}}return}
  const A=HD.lob(x,z,col),k=A.k;col=A.c;(HD.arbs=HD.arbs||[]).push(x,y,z,col[0],col[1],col[2]);const co=[.5,.43,.35],liv=typeof BR!=='undefined'&&BR.liv,gr=liv&&BR.grande,yc=y+A.H,hf=y+A.H*(A.tp===1?.42:.5),bx=A.L[0]*.5,bz=A.L[1]*.5;
  K.mt=18;K.tubo([x,y-.2,z],[x+bx*.15,y+.42,z+bz*.15],.5*k,.3*k,9,co,false,2);K.tubo([x+bx*.15,y+.42,z+bz*.15],[x+bx,hf,z+bz],.3*k,.17*k,9,co,false,2);A.lo.forEach((l,i)=>{if(liv&&i>3)return;const p=[x+l[0]*.55+bx*.4,hf+(yc+l[1]-hf)*.62,z+l[2]*.55+bz*.4];K.tubo([x+bx*.9,hf-.12-.09*i,z+bz*.9],p,(i?.14:.17)*k,.06*k,7,co,false,2);if(!liv)K.tubo(p,[x+l[0],yc+l[1]+.15,z+l[2]],.06*k,.02,4,co,false,2)});
  K.mt=13;const nC=liv?(gr?48:66):132,cg=nC<100?1.45:1.08;for(let i=0;i<nC;i++){const l=A.lo[i%6],u=r()*1.8-.8,a=r()*6.283,s=Math.sqrt(1-u*u),q=.5+.5*Math.sqrt(r()),R=l[3]*q,d=[Math.cos(a)*s,u,Math.sin(a)*s],c=[x+l[0]+d[0]*R,yc+l[1]+d[1]*.8*R,z+l[2]+d[2]*R],b=r()*6.283,e=r()*1.5-.75,w=(.3+r()*.2)*cg*(.75+.25*k),X=[Math.cos(b)*w,Math.sin(e)*w*.5,Math.sin(b)*w],Y=[-Math.sin(b)*Math.sin(e)*w,Math.cos(e)*w,Math.cos(b)*Math.sin(e)*w];
    let n=[l[0]*.5+d[0]*l[3],l[1]*.7+d[1]*l[3]+.25,l[2]*.5+d[2]*l[3]];const nl=Math.hypot(...n)||1;n=n.map(v=>v/nl);const lu=(.42+.6*Math.max(0,q-.5)*2*(.6+.4*d[1])+.1*(l[1]+d[1]*R)/k)*(.85+.3*r()),cl=col.map(v=>v*Math.min(1.15,Math.max(.35,lu))),P4=(i,j)=>[c[0]+X[0]*i+Y[0]*j,c[1]+X[1]*i+Y[1]*j,c[2]+X[2]*i+Y[2]*j],P=[[P4(-1,-1),.01,.99],[P4(1,-1),.98,.99],[P4(1,1),.98,.01],[P4(-1,1),.01,.01]];for(const i2 of[0,1,2,0,2,3])K.V(P[i2][0],cl,n,P[i2][1],P[i2][2])}};

// ───────── Pasto hoja por hoja, traído de la versión Battle Royale. Cada mata que antes era un rectángulo queda anotada en HD.grL y de ahí sale el mapa de dónde crece
HD.PASTO_VS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uVP;uniform vec3 uCam;uniform sampler2D uMapa;uniform vec2 uOri,uDir;uniform vec4 uMun;
uniform float uPaso,uTm,uAncho,uViento;uniform int uLado,uSeg;out vec3 vN,vP;out float vA,vC;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 suelo(vec2 w){vec2 t=(w-uMun.xy)/uMun.zw*vec2(textureSize(uMapa,0))-.5;ivec2 i=ivec2(floor(t)),m=textureSize(uMapa,0)-1;vec2 f=fract(t);
#define M(a,b) texelFetch(uMapa,clamp(i+ivec2(a,b),ivec2(0),m),0).rg
 return mix(mix(M(0,0),M(1,0),f.x),mix(M(0,1),M(1,1),f.x),f.y);}
void main(){
 vec2 c=floor(uOri/uPaso+.5)+vec2(gl_InstanceID%uLado,gl_InstanceID/uLado);
 float a=h(c),b=h(c+71.7);vec2 w=(c+vec2(a,b))*uPaso;
 vec2 s=suelo(w);
 vec2 k=floor(w/1.3+1.1*vec2(n(w*.9),n(w*.9+40.)));
 float ma=h(k+5.),md=h(k+19.)*6.283;
 float alto=s.y*(.55+.6*ma)*(.8+.4*a);
 float ang=md+(b-.5)*1.9;vec2 d=vec2(cos(ang),sin(ang));
 float r=n(w*.11-uDir*uTm*.75);r=smoothstep(.3,.85,r)*uViento;
 float me=sin(uTm*(1.6+a*1.4)+b*6.283)*.07*(.4+uViento);
 vec2 in2=d*(.28+.3*ma)+uDir*(r*.95+me);float il=length(in2);in2*=min(il,1.15)/max(il,1e-3);il=min(il,1.15);
 int f=gl_VertexID/2,lado=gl_VertexID&1;float t=float(f)/float(uSeg);
 float an=uAncho*min(1.,alto*2.2)*(1.-t*t)*(f==uSeg?0.:1.);
 vec2 pe=vec2(-d.y,d.x);vec3 V=normalize(uCam-vec3(w.x,s.x,w.y));
 vec2 cv=vec2(-V.z,V.x);if(dot(cv,pe)<0.)cv=-cv;pe=normalize(mix(pe,cv,.45));
 float x=t*il;
 vec3 P=vec3(w.x,s.x,w.y);P.xz+=in2/max(il,1e-3)*alto*(1.-cos(x))/max(il,.05);P.y+=alto*sin(x)/max(il,.05);
 P.xz+=pe*an*(float(lado)-.5);
 vec3 tg=vec3(in2/max(il,1e-3)*sin(x),cos(x)).xzy;
 vN=normalize(cross(vec3(pe.x,0,pe.y),tg)+vec3(pe.x,0,pe.y)*(float(lado)-.5)*1.4);if(vN.y<0.)vN=-vN;
 vA=t;vC=ma*.7+a*.3+r*.25;vP=P;
 gl_Position=s.y<.03+.3*h(c+9.)*step(s.y,.2)?vec4(2,2,2,1):uVP*vec4(P,1);}`;
HD.PASTO_FS=`in vec3 vN,vP;in float vA,vC;out vec4 oC;uniform vec3 uBase,uPunta;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);float D=distance(uCam,vP);
 N=normalize(mix(N,vec3(0.,1.,0.),.4+smoothstep(15.,60.,D)*.45));
 vec3 alb=mix(uBase,uPunta*(.7+.6*vC),vA);alb=mix(alb,alb*vec3(1.5,1.15,.55),smoothstep(.42,.7,fb(vP.xz*.03+7.))*.75);float oc=mix(.4,1.,vA),sh=sombra(vP,vec3(0.,1.,0.));
 vec3 c=iluminar(vP,N,V,alb,.85,0.,oc,sh);
 c+=alb*uSolC*pow(max(dot(-V,uSl),0.),3.)*vA*.6*sh;
 oC=sale(niebla(c,vP,V,D));}`;
HD.grIni=function(){if(typeof BR!=='undefined'&&typeof MAPAS!=='undefined'&&MAPAS[mapaAct]&&MAPAS[mapaAct].tema&&MAPAS[mapaAct].tema.isla){HD.gr=null;HD.grCal=-1;return false}if(HD.gr!==undefined&&HD.grCal===HD.cal)return!!HD.gr;HD.grCal=HD.cal;const tx=HD.gr&&HD.gr.tex||null;HD.gr=null;try{if(!V2||!HD.prog)return false;const p=HD.prog([HD.PASTO_VS,HD.glsl()+HD.PASTO_FS],'pasto');HD.revisar(p);p.hd=true;HD.gr={p,vao:gl.createVertexArray(),tex:tx};gl.useProgram(prog)}catch(e){console.warn('pasto',e);HD.gr=null}return!!HD.gr};
HD.grMapa=function(){const G=HD.gr;if(!G||!HD.grSucio)return;HD.grSucio=0;const SX=W*8,SZ=H*8,t=CELL/8,d=new Float32Array(SX*SZ*2),LX=W*CELL,LZ=H*CELL,PW=Math.ceil(W/2),PH=Math.ceil(H/2),hay=new Uint8Array(PW*PH);
  for(let j=0;j<SZ;j++)for(let i=0;i<SX;i++)d[(j*SX+i)*2]=sueloEn(clamp((i+.5)*t,.01,LX-.01),clamp((j+.5)*t,.01,LZ-.01));
  for(const[x,z,h,ar]of HD.grL||[]){const R=Math.max(ar*.5,.24),i0=Math.max(0,Math.floor((x-R)/t)),i1=Math.min(SX-1,Math.floor((x+R)/t)),j0=Math.max(0,Math.floor((z-R)/t)),j1=Math.min(SZ-1,Math.floor((z+R)/t));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=(i+.5)*t,cz=(j+.5)*t;if(ar<CELL*.9&&Math.hypot(cx-x,cz-z)>R+t*.5)continue;const cc=Math.floor(cz/CELL)*W+Math.floor(cx/CELL);if(solid[cc]&&MAP[Math.floor(cz/CELL)][Math.floor(cx/CELL)]!=='t')continue;
      const o=(j*SX+i)*2+1,k=Math.abs(Math.sin(i*12.99+j*78.23)*43758.5)%1;d[o]=Math.max(d[o],Math.min(.3,h*(1+.3*k)));hay[Math.min(PH-1,Math.floor(cz/(CELL*2)))*PW+Math.min(PW-1,Math.floor(cx/(CELL*2)))]=1}}
  G.hay=hay;G.PW=PW;G.PH=PH;G.tex=G.tex||gl.createTexture();gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,SX,SZ,0,gl.RG,gl.FLOAT,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)};
HD.grDib=function(){if(!HD.grIni()||!HD.grL||!HD.grL.length||typeof vpAct==='undefined')return 0;HD.grMapa();const G=HD.gr;if(!G.tex||!G.hay)return 0;
  const q=HD.cal<1?{paso:.24,ancho:.07,cerca:10,lejos:28}:HD.cal<2?{paso:.17,ancho:.052,cerca:14,lejos:44}:{paso:.12,ancho:.038,cerca:18,lejos:60},p=G.p,U=p.U,Lp=CELL*2,cu=gl.isEnabled(gl.CULL_FACE);let on=false,tot=0;
  const fx=Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),cx=Math.floor(cam.x/Lp),cz=Math.floor(cam.z/Lp),R=Math.ceil(q.lejos/Lp),ab=Math.abs(cam.pitch)>1;
  for(let z=Math.max(0,cz-R);z<=Math.min(G.PH-1,cz+R);z++)for(let x=Math.max(0,cx-R);x<=Math.min(G.PW-1,cx+R);x++){if(!G.hay[z*G.PW+x])continue;const mx=(x+.5)*Lp,mz=(z+.5)*Lp,dx=mx-cam.x,dz=mz-cam.z,d=Math.hypot(dx,dz);if(d>q.lejos)continue;
    if(!ab&&d>Lp*1.5&&(dx*fx+dz*fz)/d<.42)continue;
    if(!on){on=true;gl.useProgram(p);gl.uniformMatrix4fv(U.uVP,false,vpAct);gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.uniform1i(U.uMapa,11);gl.activeTexture(gl.TEXTURE0);gl.uniform4f(U.uMun,0,0,W*CELL,H*CELL);gl.uniform2f(U.uDir,.8,.6);gl.uniform1f(U.uViento,.65);gl.uniform3f(U.uBase,.035,.075,.02);gl.uniform3f(U.uPunta,.2,.34,.085);gl.bindVertexArray(G.vao);if(cu)gl.disable(gl.CULL_FACE)}
    const lj=d>q.cerca,n=Math.round(Lp/(lj?q.paso*2:q.paso)),sg=lj?3:7;gl.uniform2f(U.uOri,x*Lp,z*Lp);gl.uniform1f(U.uPaso,Lp/n);gl.uniform1i(U.uLado,n);gl.uniform1i(U.uSeg,sg);gl.uniform1f(U.uAncho,lj?q.ancho*2:q.ancho);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,sg*2+1,n*n);tot+=n*n}
  if(on){gl.bindVertexArray(null);if(cu)gl.enable(gl.CULL_FACE);gl.useProgram(prog);usar(bufCubo)}HD.grN=tot;return tot};
// pasos: ¿hay un manchón de pasto (no un yuyo suelto) bajo este punto?
HD.enPasto=(x,z)=>{const L=HD.grL;if(!L)return false;for(let i=0;i<L.length;i++){const g=L[i];if(g[3]>=1&&Math.abs(x-g[0])<g[3]*.5&&Math.abs(z-g[1])<g[3]*.5)return true}return false};
HD.pasto=(K,x,y,z,r,n,h,ar)=>{K.mt=25;const bl=(typeof y==='function'||Math.abs(y-sueloEn(x,z))<.02)&&HD.grIni();if(bl)(HD.grL=HD.grL||[]).push([x,z,h,ar]);for(let i=0;i<n;i++){const px=x+(r()-.5)*ar,pz=z+(r()-.5)*ar,a=r()*3.14,w=.2+r()*.16,l=h*(.6+r()*.6),d=[Math.cos(a)*w,Math.sin(a)*w],c=[.3+r()*.16,.4+r()*.12,.16],Y=typeof y==='function'?y(px,pz):y,P=[[[px-d[0],Y-.02,pz-d[1]],.02,.99],[[px+d[0],Y-.02,pz+d[1]],.98,.99],[[px+d[0],Y+l,pz+d[1]],.98,.03],[[px-d[0],Y+l,pz-d[1]],.02,.03]];if(!bl)for(const k of[0,1,2,0,2,3])K.V(P[k][0],c,[0,1,0],P[k][1],P[k][2])}};
HD.tambor=(K,x,y,z,c)=>{K.mt=19;const r=.32,s=[[0,.31],[.02,r],[.29,r],[.31,r+.018],[.33,r],[.62,r],[.64,r+.018],[.66,r],[.93,r],[.95,r+.012]];for(let i=0;i<s.length-1;i++)K.tubo([x,y+s[i][0],z],[x,y+s[i+1][0],z],s[i][1],s[i+1][1],16,c,false,1);K.tubo([x,y+.9,z],[x,y+.925,z],.3,.3,16,c,true,1);K.mt=21;K.tubo([x+.16,y+.92,z],[x+.16,y+.945,z],.035,.035,8,[.3,.3,.3],true)};
// caja pegada a una cara de la casilla: u a lo largo, y en altura, o hacia afuera
HD.enCara=(K,x,z,d,u0,u1,y0,y1,o0,o1,c)=>{const X=x*CELL,Z=z*CELL,e=CELL;if(d==='N')K.caja(X+u0,X+u1,y0,y1,Z-o1,Z-o0,c);else if(d==='S')K.caja(X+u0,X+u1,y0,y1,Z+e+o0,Z+e+o1,c);else if(d==='W')K.caja(X-o1,X-o0,y0,y1,Z+u0,Z+u1,c);else K.caja(X+e+o0,X+e+o1,y0,y1,Z+u0,Z+u1,c)};
HD.enPunto=(x,z,d,u,y,o)=>{const X=x*CELL,Z=z*CELL,e=CELL;return d==='N'?[X+u,y,Z-o]:d==='S'?[X+u,y,Z+e+o]:d==='W'?[X-o,y,Z+u]:[X+e+o,y,Z+u]};
HD.fachada=(K,x,z,d,b0,h,col,T,r,rf,solo)=>{ // solo: 1 = nada en la planta baja, 2 = solo cornisa y remate
const B=(mt,u0,u1,y0,y1,o0,o1,c)=>{K.mt=mt;HD.enCara(K,x,z,d,u0,u1,y0,y1,o0,o1,c);if(mt===10&&u1-u0>.25&&y1-y0>.25){const a=HD.enPunto(x,z,d,u0,y0,o1),b=HD.enPunto(x,z,d,u1,y1,o1);HD.vid.push([Math.min(a[0],b[0]),Math.max(a[0],b[0]),a[1],b[1],Math.min(a[2],b[2]),Math.max(a[2],b[2]),Math.max(o1,.01)])}},m=(c,k)=>c.map(q=>Math.min(1,q*k)),L=CELL,eur=mapaAct===0||mapaAct===1,mol=[Math.min(1,col[0]*.4+.55),Math.min(1,col[1]*.4+.53),Math.min(1,col[2]*.4+.49)];
  if(solo);else if(rf<.17&&h>b0+2.5){B(8,0,.6,b0+.86,b0+.94,0,.045,mol);B(8,1.8,L,b0+.86,b0+.94,0,.045,mol)}else B(8,0,L,b0+.86,b0+.94,0,.045,mol);B(8,0,L,h-.2,h+.02,0,.17,mol);B(8,0,L,h-.32,h-.2,0,.09,mol);for(let y=b0+3.55;y<h-2.4;y+=3)B(8,0,L,y,y+.13,0,.06,mol);
  {const bh=Math.abs(Math.sin((x/3|0)*127.1+(z/3|0)*311.7)*43758.5)%1,P=(u,y,o)=>HD.enPunto(x,z,d,u,y,o),nv=P(0,0,1).map((q,i)=>q-P(0,0,0)[i]);
    if(bh<.3){B(4,0,L,h,h+.52,-.2,0,col);B(8,-.03,L+.03,h+.52,h+.6,-.25,.05,mol)}
    else if(bh<.56){const tj=eur||mapaAct===2||mapaAct===6?[.66,.33,.22]:[.5,.3,.24];K.mt=6;K.cuad(P(-.45,h+.36,-.3),P(L+.45,h+.36,-.3),P(L+.45,h+.03,.55),P(-.45,h+.03,.55),tj,[nv[0]*.4,1,nv[2]*.4]);for(let i=0;i<5;i++){const o=-.13+i*.17,y=h+.3-i*.066;B(6,-.45,L+.45,y,y+.035,o,o+.03,m(tj,.72))}B(8,-.45,L+.45,h-.05,h+.03,.17,.56,m(mol,.8))}
    else if(bh<.76){const f=[.1,.1,.11];for(const y of[h+.45,h+.86])B(21,0,L,y,y+.035,-.06,-.025,f);for(let i=0;i<4;i++){const u=.3+i*.6;B(21,u-.018,u+.018,h,h+.88,-.06,-.025,f)}}}
  const pst=T.puertas[(r()*T.puertas.length)|0];
  const vent=(y0,y1,alto)=>{const a=.55,b=1.85,cm=(a+b)/2;B(10,a,b,y0,y1,.005,.02,T.vidrio);const mk=[.9,.89,.85],w=eur?[.32,.22,.15]:mk;for(const[u0,u1,p,q]of[[a-.07,a+.03,y0-.02,y1+.07],[b-.03,b+.07,y0-.02,y1+.07],[a-.07,b+.07,y1-.03,y1+.07],[cm-.03,cm+.03,y0,y1]])B(eur?9:21,u0,u1,p,q,0,.075,w);B(eur?9:21,a,b,y0+(y1-y0)*.62,y0+(y1-y0)*.62+.045,0,.055,w);
    B(8,a-.14,b+.14,y0-.12,y0-.02,0,.15,mol);if(eur){B(8,a-.12,b+.12,y1+.07,y1+.19,0,.08,mol);if(rf<.62){B(17,.05,a-.09,y0,y1+.03,.012,.06,pst);B(17,b+.09,L-.05,y0,y1+.03,.012,.06,pst)}}
    else if(alto&&r()<.4){B(21,a+.1,a+.95,y0-.62,y0-.16,.02,.34,[.8,.8,.78]);B(0,a+.18,a+.6,y0-.56,y0-.22,.34,.345,[.12,.12,.12])}
    if(!alto&&!eur&&r()<.45){for(let i=0;i<7;i++){const u=a+.08+i*(b-a-.16)/6;B(21,u-.012,u+.012,y0-.02,y1+.02,.11,.134,[.13,.13,.14])}for(const y of[y0+.1,y1-.12])B(21,a-.02,b+.02,y-.015,y+.015,.105,.139,[.13,.13,.14])}};
  if(solo);else if(rf<.17&&h>b0+2.5){const mt=r()<.5?17:9;B(mt,.72,1.68,b0-.3,b0+2.12,.0,.035,pst);for(const[u0,u1,y0,y1]of[[.6,.74,b0-.3,b0+2.26],[1.66,1.8,b0-.3,b0+2.26],[.6,1.8,b0+2.1,b0+2.3]])B(8,u0,u1,y0,y1,0,.11,mol);B(21,1.54,1.6,b0+.95,b0+1.12,.035,.09,[.7,.6,.3]);B(8,.52,1.88,b0-.3,b0+.04,0,.3,m(mol,.86));
    if(mt===17){for(let i=0;i<9;i++){const y=b0+.2+i*.21;B(17,.74,1.66,y,y+.03,.035,.05,m(pst,.72))}B(21,.72,1.68,b0+.04,b0+.13,.035,.065,m(pst,.55));B(21,.66,1.74,b0+1.98,b0+2.12,.02,.13,m(pst,.6))}
    else{const o=m(pst,.74);for(const[u0,u1,y0,y1]of[[.8,1.6,b0+.14,b0+.2],[.8,1.6,b0+.98,b0+1.04],[.8,1.6,b0+1.9,b0+1.96],[.8,.86,b0+.14,b0+1.96],[1.54,1.6,b0+.14,b0+1.96],[1.17,1.23,b0+.2,b0+.98]])B(9,u0,u1,y0,y1,.035,.052,o)}
    {const A=HD.enPunto(x,z,d,1.2,b0+2.72,0),E=HD.enPunto(x,z,d,1.2,b0+2.8,.3),F=HD.enPunto(x,z,d,1.2,b0+2.66,.3),f=[.09,.09,.1];K.mt=21;B(21,1.13,1.27,b0+2.64,b0+2.8,0,.03,f);K.tubo(A,E,.016,.016,5,f);K.tubo(E,F,.022,.022,5,f);K.tubo(F,[F[0],F[1]+.04,F[2]],.12,.035,7,f,true);K.mt=31;K.tubo(F,[F[0],F[1]-.15,F[2]],.045,.07,6,[.96,.9,.76],true);(HD.faros=HD.faros||[]).push([F[0],F[1]-.12,F[2],.42]);HD.fSucio=1}
    if(r()<.6){const c=T.toldos[(r()*T.toldos.length)|0],P=(u,y,o)=>HD.enPunto(x,z,d,u,y,o),n=P(0,1,1).map((q,i)=>i===1?1:q-P(0,0,0)[i]);K.mt=24;K.cuad(P(.45,b0+3.1,.03),P(1.95,b0+3.1,.03),P(1.95,b0+2.72,.95),P(.45,b0+2.72,.95),c,n,[[1.1,0],[4.1,0],[4.1,.3],[1.1,.3]]);K.cuad(P(.45,b0+2.72,.95),P(1.95,b0+2.72,.95),P(1.95,b0+2.5,.96),P(.45,b0+2.5,.96),c,n,[[1.1,.3],[4.1,.3],[4.1,1],[1.1,1]])}}
  else if(rf<.82&&h>b0+2.95)vent(b0+1.35,b0+2.6,false);
  else if(h>b0+2.6&&L>2.2&&r()<.34){// portón de garaje cerrado, con guías, cajón y umbral
    const c=m(pst,.8),f=[.1,.1,.11];B(17,.42,L-.42,b0-.3,b0+2.18,.0,.052,c);for(let i=0;i<10;i++){const y=b0-.1+i*.22;B(17,.44,L-.44,y,y+.03,.052,.066,m(c,.72))}
    B(21,.36,.44,b0-.3,b0+2.2,0,.085,f);B(21,L-.44,L-.36,b0-.3,b0+2.2,0,.085,f);B(21,.34,L-.34,b0+2.18,b0+2.4,0,.14,m(c,.6));B(21,L*.5-.07,L*.5+.07,b0-.22,b0-.16,.066,.09,[.5,.5,.5]);B(8,.3,L-.3,b0-.3,b0-.24,0,.2,m(mol,.8))}
  else if(h>b0+2.95&&r()<.45){// ventana tapiada: queda el marco y el hueco relleno
    const a=L*.5-.48,b=L*.5+.48,y0=b0+1.2,y1=b0+2.5;B(8,a,b,y0,y1,0,.012,m(mol,.78));for(const[u0,u1,p,q]of[[a-.09,a,y0-.02,y1+.09],[b,b+.09,y0-.02,y1+.09],[a-.09,b+.09,y1,y1+.1]])B(8,u0,u1,p,q,0,.08,mol);B(8,a-.14,b+.14,y0-.11,y0-.02,0,.14,mol);for(let i=1;i<4;i++)B(21,a+i*.24-.012,a+i*.24+.012,y0,y1,.012,.05,[.09,.09,.1])}
  else if(h>b0+2.6&&r()<.75){// afiches viejos pegados, gastados y encimados
    const n=1+(r()*2|0),PA=[[.62,.58,.5],[.5,.46,.4],[.56,.5,.4],[.44,.43,.42],[.58,.52,.36]];let u=.25+r()*.5;for(let i=0;i<n&&u<L-.6;i++){const w=.34+r()*.16,a=w*(1.25+r()*.3),y=b0+1.1+r()*.5,c=PA[r()*PA.length|0];B(8,u,u+w,y,y+a,0,.005,c);if(r()<.6)B(8,u+w*.08,u+w*.92,y+a*.55,y+a*.92,.005,.007,PA[r()*PA.length|0].map(q=>q*.8));if(r()<.5)B(8,u+w*.55,u+w*1.25,y-a*.3,y+a*.45,.007,.009,PA[r()*PA.length|0]);u+=w+.3+r()*.5}}
  if(solo===2)return;
  if(rf>.08&&h>=b0+6.25){let fl=0;for(let y0=b0+4.3;y0+1.95<=h;y0+=3,fl++){vent(y0,y0+1.2,true);
    if(eur&&r()<(fl?.2:.42)){const y=y0-.32;B(8,.25,L-.25,y-.14,y,0,.62,mol);for(const u of[.4,L-.52])B(8,u,u+.12,y-.38,y-.14,0,.34,mol);const f=[.08,.08,.09];B(21,.27,L-.27,y+.92,y+.96,.56,.6,f);B(21,.27,L-.27,y+.08,y+.11,.565,.595,f);for(let i=0;i<=14;i++){const u=.28+i*(L-.58)/14;B(21,u,u+.02,y,y+.93,.57,.59,f)}for(const u of[.27,L-.29]){B(21,u,u+.03,y+.92,y+.96,0,.6,f);for(let i=1;i<5;i++)B(21,u,u+.02,y,y+.93,i*.115,i*.115+.02,f)}
      if(r()<.6)for(let i=0;i<3;i++){const p=HD.enPunto(x,z,d,.55+i*.6,y+.02,.42);K.mt=9;K.tubo(p,[p[0],p[1]+.24,p[2]],.09,.13,8,[.72,.36,.22],false,1);HD.pasto(K,p[0],p[1]+.2,p[2],r,4,.42,.16)}}}}
  else if(rf>.3&&h>=b0+4.7){const y0=h-1.45,y1=h-.82,w=eur?[.32,.22,.15]:[.9,.89,.85],mf=eur?9:21;B(10,.8,1.6,y0,y1,.005,.02,T.vidrio);for(const[u0,u1,p,q]of[[.74,.82,y0-.02,y1+.06],[1.58,1.66,y0-.02,y1+.06],[.74,1.66,y1-.02,y1+.06],[1.17,1.23,y0,y1]])B(mf,u0,u1,p,q,0,.07,w);B(8,.66,1.74,y0-.11,y0-.02,0,.13,mol)}
  if(r()<.16){K.mt=21;const u=r()<.5?.12:L-.12,a=HD.enPunto(x,z,d,u,solo?b0+3:b0-.1,.07),b=HD.enPunto(x,z,d,u,h-.3,.07);K.tubo(a,b,.045,.045,7,[.45,.44,.42]);for(let y=b0+(solo?3.2:.8);y<h-.6;y+=1.7)B(21,u-.07,u+.07,y,y+.05,0,.12,[.35,.34,.33])}
  if(!solo&&r()<.12){B(21,.25,.62,b0+1.2,b0+1.75,0,.14,[.5,.52,.5]);B(21,.28,.59,b0+1.24,b0+1.71,.14,.15,[.44,.46,.44]);B(21,.55,.58,b0+1.42,b0+1.5,.15,.17,[.2,.2,.2]);K.mt=21;K.tubo(HD.enPunto(x,z,d,.44,b0+1.75,.06),HD.enPunto(x,z,d,.44,Math.min(h-.4,b0+3.5),.06),.022,.022,5,[.4,.4,.39])}};
HD.cajon=(K,x0,x1,z0,z1,g,n,b)=>{const m=(c,k)=>c.map(q=>Math.min(1,q*k)),A=x0+.29,B=x1-.29,C=z0+.29,D=z1-.29,y0=g+.14,y1=g+1.76;
  if(n>.5){K.mt=12;const o=m(b,.92);for(let i=0;i<7;i++){const t=C+.14+i*(D-C-.37)/6;K.caja(A-.028,A,y0,y1,t,t+.09,o);K.caja(B,B+.028,y0,y1,t,t+.09,o)}
    for(const t of[A+.45,B-.55])K.caja(t,t+.1,g+1.8,g+1.84,C,D,o);K.mt=21;for(const zz of[C-.03,D]){K.caja(x0+.45,x1-.45,g+.9,g+.94,zz,zz+.03,[.5,.5,.51]);K.caja((x0+x1)/2-.01,(x0+x1)/2+.01,y0,y1,zz+.005,zz+.02,[.08,.08,.08])}}
  else{K.mt=9;const o=m(b,.5),t=m(b,.78);for(let i=1;i<6;i++){const y=g+i*.3;K.caja(A-.004,B+.004,y,y+.018,C-.004,D+.004,o)}
    for(const[p,q,nx,nz]of[[[A-.02,C+.08],[A-.02,D-.08],-1,0],[[B+.02,D-.08],[B+.02,C+.08],1,0],[[B-.08,C-.02],[A+.08,C-.02],0,-1],[[A+.08,D+.02],[B-.08,D+.02],0,1]]){const w=.13;K.cuad([p[0],y0,p[1]],[p[0],y0+w,p[1]],[q[0],y1,q[1]],[q[0],y1-w,q[1]],t,[nx,0,nz])}
    for(let i=1;i<5;i++){const u=A+i*(B-A)/5;K.caja(u,u+.016,g+1.8,g+1.806,C,D,o)}}};
// cada mapa viste sus cajones y contenedores a su manera (misma caja de choque: solo cambia lo que se ve, nada sobresale más de 14 cm)
HD.cajonMapa=(K,x0,x1,z0,z1,g,n,b)=>{const A=x0+.29,B=x1-.29,C=z0+.29,D=z1-.29,T=g+1.9,mx=(A+B)/2,mz=(C+D)/2,cont=n>.5;let sd=Math.abs(Math.sin(x0*12.9898+z0*78.233)*43758.5453)%1;const rr=()=>{sd=(sd*9301+.49297)%1;return sd},h=rr(),m=mapaAct;
  const banda=(y,al,c,mt)=>{K.mt=mt||21;K.caja(A-.012,B+.012,g+y,g+y+al,C-.012,C-.004,c);K.caja(A-.012,B+.012,g+y,g+y+al,D+.004,D+.012,c);K.caja(A-.012,A-.004,g+y,g+y+al,C,D,c);K.caja(B+.004,B+.012,g+y,g+y+al,C,D,c)};
  const rollo=(cx,cz,R,c)=>{K.mt=21;for(let v=0;v<3;v++)for(let i=0;i<10;i++){const a=i*.6283,b2=a+.6283,r2=R-v*.035;K.tubo([cx+Math.cos(a)*r2,T+.03+v*.035,cz+Math.sin(a)*r2],[cx+Math.cos(b2)*r2,T+.03+v*.035,cz+Math.sin(b2)*r2],.022,.022,5,c,false,1)}};
  const red=c=>{K.mt=21;for(let i=0;i<=6;i++){const u=A+i*(B-A)/6,w=C+i*(D-C)/6;K.caja(u-.008,u+.008,T,T+.012,C,D,c);K.caja(A,B,T,T+.012,w-.008,w+.008,c)}};
  const lona=c=>{K.mt=21;K.caja(A-.03,B+.03,T,T+.025,C-.03,D+.03,c);for(const[a,b2,c2,d]of[[A-.035,A-.02,C-.03,D+.03],[B+.02,B+.035,C-.03,D+.03],[A-.03,B+.03,C-.035,C-.02],[A-.03,B+.03,D+.02,D+.035]]){const cae=.22+rr()*.3;K.caja(a,b2,T-cae,T+.02,c2,d,c.map(q=>q*.88))}};
  if(m===0){rollo(mx+(h-.5)*.5,mz+(rr()-.5)*.5,.3,[.72,.62,.42]);if(!cont){K.mt=21;const zc=C-.045,cy=g+1.05;for(let i=0;i<12;i++){const a=i*.5236,b2=a+.5236;K.tubo([mx+Math.cos(a)*.3,cy+Math.sin(a)*.3,zc],[mx+Math.cos(b2)*.3,cy+Math.sin(b2)*.3,zc],.05,.05,6,i%3===0?[.9,.9,.86]:[.82,.26,.12],false,1)}}}
  else if(m===1){if(!cont)HD.fruta(K,A+.1,B-.1,C+.1,D-.1,T-.02,h<.5?[.92,.52,.1]:[.5,.66,.2],rr);else banda(.5,.16,[.86,.84,.78])}
  else if(m===2){banda(1.2,.11,[.45,.68,.86]);banda(1.31,.11,[.9,.9,.88]);banda(1.42,.11,[.45,.68,.86])}
  else if(m===3){red([.12,.12,.13]);for(let i=0;i<8;i++){const u=A+i*(B-A)/8,c=i%2?[.1,.1,.1]:[.9,.7,.1];K.mt=21;K.caja(u,u+(B-A)/8,g+.14,g+.3,C-.012,C-.004,c);K.caja(u,u+(B-A)/8,g+.14,g+.3,D+.004,D+.012,c)}}
  else if(m===4){banda(.95,.2,[.7,.36,.2]);banda(1.17,.05,[.86,.7,.3]);if(!cont){K.mt=21;for(let i=0;i<5;i++){const u=A+.2+rr()*(B-A-.9),w=C+.2+rr()*(D-C-.6);K.caja(u,u+.6,T+i*.012,T+i*.012+.02,w,w+.3,[.42,.3,.14].map(q=>q*(.8+rr()*.4)))}}}
  else if(m===5){rollo(mx+(h-.5)*.4,mz,.26,[.3,.42,.62]);K.mt=21;K.caja(mx-.3,mx+.3,g+1.0,g+1.5,C-.012,C-.004,[.9,.9,.86]);K.caja(mx-.2,mx+.2,g+1.1,g+1.4,C-.014,C-.006,b.map(q=>q*.7))}
  else if(m===6){lona(h<.5?[.16,.36,.7]:[.86,.5,.12]);banda(1.5,.03,[.8,.76,.6])}
  else if(m===7){K.mt=21;K.caja(A+.1,B-.2,T,T+.04,C+.15,D-.1,[.78,.66,.42]);K.caja(A+.4,B-.6,T+.04,T+.08,C+.5,D-.5,[.74,.62,.4]);banda(.6,.035,[.62,.5,.3]);banda(1.3,.035,[.62,.5,.3]);for(const[u,w]of[[A-.2,C-.2],[B+.2,D+.2]]){K.tubo([u,g,w],[u,g+.55,w],.014,.014,5,[.5,.38,.22],false,1);K.caja(u,u+.16,g+.42,g+.53,w-.004,w+.004,[.8,.2,.14])}}};
HD.techo=(K,x,z,h,T,r)=>{const X=x*CELL,Z=z*CELL,k=r();if(k<.1){K.mt=8;for(const[a,b]of[[.6,.6],[1.5,.6],[.6,1.5],[1.5,1.5]])K.caja(X+a,X+a+.12,h,h+.7,Z+b,Z+b+.12,[.6,.58,.55]);K.mt=mapaAct===3?0:19;K.tubo([X+1.12,h+.7,Z+1.12],[X+1.12,h+1.85,Z+1.12],.62,.62,16,mapaAct===3?[.09,.09,.1]:[.4,.55,.65],true,1);K.tubo([X+1.12,h+1.85,Z+1.12],[X+1.12,h+2.05,Z+1.12],.62,.2,16,mapaAct===3?[.09,.09,.1]:[.4,.55,.65],true,1)}
  else if(k<.2){K.mt=21;const c=[.35,.35,.36];K.tubo([X+1,h,Z+1],[X+1,h+2.3,Z+1],.025,.02,5,c);for(let i=0;i<5;i++)K.caja(X+.99-.45+i*.06,X+1.01+.45-i*.06,h+2.2-i*.02,h+2.215-i*.02,Z+.6+i*.2,Z+.62+i*.2,c);K.caja(X+.99,X+1.01,h+2.18,h+2.2,Z+.55,Z+1.5,c)}
  else if(k<.27){K.mt=5;K.caja(X+.8,X+1.5,h,h+1.1,Z+.8,Z+1.4,[.6,.42,.34]);K.mt=8;K.caja(X+.72,X+1.58,h+1.1,h+1.2,Z+.72,Z+1.48,[.6,.58,.55])}};
// cables y ropa tendida de vereda a vereda
HD.cables=(K,ch,r,hEd,gh)=>{let n=0;const V=typeof BR!=='undefined'&&BR.ven||null,xa=V?Math.max(1,V.x0):1,xb=V?Math.min(W-1,V.x1+1):W-1,za=V?Math.max(1,V.z0):1,zb=V?Math.min(H-1,V.z1+1):H-1;for(let z=za;z<zb;z++)for(let x=xa;x<xb;x++)for(const[dx,dz]of[[1,0],[0,1]]){if(ch(x-dx,z-dz)!=='#'||ch(x,z)==='#'||r()>.2)continue;let l=0;while(l<7&&ch(x+dx*l,z+dz*l)!=='#')l++;if(l<2||l>6||ch(x+dx*l,z+dz*l)!=='#')continue;const g=gh[z*W+x],y=Math.min(hEd(x-dx,z-dz),hEd(x+dx*l,z+dz*l))-.7;if(y<g+4.2||tc[z*W+x]||n++>70)continue;
    const o=.4+r()*1.6,a=dx?[x*CELL,y,z*CELL+o]:[x*CELL+o,y,z*CELL],b=dx?[(x+l)*CELL,y+r()*.3,z*CELL+o]:[x*CELL+o,y+r()*.3,(z+l)*CELL],S=8,p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*3.1416)*.32,a[2]+(b[2]-a[2])*t];K.mt=0;for(let i=0;i<S;i++)K.tubo(p(i/S),p((i+1)/S),.014,.014,4,[.07,.07,.08]);
    if((mapaAct===0||mapaAct===1||mapaAct===4||mapaAct===5||mapaAct===6)&&r()<(mapaAct===0?.62:.45)){K.mt=24;const N=l*2,C=[[.92,.9,.86],[.75,.25,.2],[.25,.42,.62],[.9,.78,.4],[.85,.6,.62],[.35,.5,.42]];for(let i=1;i<N;i++){if(r()<.25)continue;const t=i/N,q=p(t),e=p(t+.55/(l*2)),h=.5+r()*.55,c=C[r()*C.length|0];K.cuad(q,e,[e[0],e[1]-h,e[2]],[q[0],q[1]-h,q[2]],c,[dz,0,dx],[[0,0],[1,0],[1,1],[0,1]])}}}};
HD.monte=(K,cx,cz,R,h,cr,s)=>{K.mt=23;const N=56,A=14,P=(i,j)=>{const a=i/N*6.2832,t=j/A,f=Math.pow(1-t,1.75),r=cr+(R-cr)*(1-t),w=1+.09*Math.sin(a*7+s)+.06*Math.sin(a*13+s*2)+.04*Math.sin(a*23),y=h*(1-Math.pow(1-t,1.0))*(.55+.45*t)+(t>.02?Math.sin(a*9+j)*1.1+Math.sin(a*17+j*2)*.7:0)*(1-t*.5);return[cx+Math.cos(a)*r*(t<1?w:1),y-1,cz+Math.sin(a)*r*(t<1?w:1)]};
  const nr=(i,j)=>{const a=P(i-1,j),b=P(i+1,j),c=P(i,Math.max(0,j-1)),d=P(i,Math.min(A,j+1)),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;if(n[1]<0)n=n.map(q=>-q);return n.map(q=>q/l)};
  for(let j=0;j<A;j++)for(let i=0;i<N;i++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]];for(const[a,b]of q)K.V(P(a,b),[.3,.34,.3],nr(a,b))}};

// ───────── Autos: carrocería en secciones con normales suaves, vidrios, ruedas y detalles. Cinco tipos sin marca
HD.AUTOS={
 sedan:{S:[[0,.78,.3,.62,.66],[.04,.85,.24,.72,.78],[.3,.86,.22,.85,.9],[.55,.86,.22,.86,.86],[.79,.86,.22,.86,.9],[.96,.85,.24,.82,.86],[1,.78,.32,.7,.74]],G:[.29,.42,.67,.81],yr:1.4,hr:.63,rd:[.17,.82]},
 hatch:{S:[[0,.78,.3,.62,.66],[.05,.85,.24,.72,.78],[.33,.86,.22,.86,.9],[.6,.86,.22,.87,.87],[.9,.86,.22,.87,.88],[.98,.84,.26,.82,.84],[1,.78,.32,.72,.74]],G:[.31,.45,.83,.97],yr:1.43,hr:.65,rd:[.19,.8]},
 van:{S:[[0,.8,.32,.84,.9],[.03,.88,.25,.98,1.02],[.3,.88,.23,1,1],[.7,.88,.23,1,1],[.97,.88,.25,1,1],[1,.82,.32,.9,.92]],G:[.035,.14,.95,.995],yr:1.86,hr:.77,rd:[.19,.8]},
 pickup:{S:[[0,.78,.32,.68,.72],[.04,.86,.25,.78,.84],[.28,.87,.23,.9,.95],[.45,.87,.23,.92,.92],[.57,.87,.23,.92,.92],[.97,.87,.25,.92,.92],[1,.82,.32,.86,.86]],G:[.27,.38,.52,.565],yr:1.55,hr:.66,rd:[.17,.8],caja:[.6,.97]},
 clasico:{S:[[0,.72,.38,.66,.74],[.07,.87,.25,.86,.96],[.34,.88,.23,.92,1],[.6,.88,.23,.92,.92],[.8,.88,.23,.92,.96],[.93,.87,.25,.88,.92],[.985,.82,.3,.8,.84],[1,.72,.38,.7,.74]],G:[.33,.45,.64,.83],yr:1.47,hr:.6,rd:[.18,.81]}};
HD.coche=(K,xa,za,g0,g1,hz,L,n,r,mp)=>{const corto=L<3,tp=corto?'hatch':mp===4?(r()<.72?'clasico':'sedan'):['sedan','sedan','hatch','hatch','van','pickup','clasico'][r()*7|0],D=HD.AUTOS[tp],flip=r()<.5,viejo=tp==='clasico';
  const PAL=mp===4?[[.05,.42,.45],[.7,.2,.3],[.6,.08,.07],[.8,.72,.5],[.25,.5,.75],[.1,.3,.16],[.75,.42,.08]]:[[.8,.8,.78],[.5,.52,.55],[.11,.12,.14],[.03,.03,.035],[.07,.13,.3],[.5,.07,.06],[.62,.55,.4],[.1,.25,.16],[.72,.5,.06],[.3,.42,.55]],col=PAL[r()*PAL.length|0],col2=viejo&&r()<.6?[.82,.8,.74]:col;
  const cromo=[.72,.72,.75],goma=[.045,.045,.05],negro=[.02,.02,.022],dur=viejo||r()<.3;
  const Pt=(u,y,w)=>{const uu=flip?L-u:u,ww=flip?-w:w,yy=g0+(g1-g0)*uu/L+y;return hz?[xa+uu,yy,za+ww]:[xa+ww,yy,za+uu]},Nt=n=>{const a=flip?-n[0]:n[0],b=flip?-n[2]:n[2];return hz?[a,n[1],b]:[b,n[1],a]};
  const caja=(u0,u1,y0,y1,w0,w1,c,mt)=>{const A=Pt(u0,y0,w0),B=Pt(u1,y1,w1);K.mt=mt;K.caja(Math.min(A[0],B[0]),Math.max(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[1],B[1]),Math.min(A[2],B[2]),Math.max(A[2],B[2]),c)},tubo=(a,b,r0,r1,nn,c,mt,tapa)=>{K.mt=mt;K.tubo(Pt(...a),Pt(...b),r0,r1,nn,c,tapa)};
  // malla entre secciones con normales promediadas; mat(i,j) da [material,color] de cada cara
  const malla=(S,yc,mat)=>{const ns=S.length,m=S[0].length,Nn=S.map(q=>q.map(()=>[0,0,0])),F=[],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    for(let i=0;i<ns-1;i++)for(let j=0;j<m-1;j++){const A=S[i][j],B=S[i+1][j],C=S[i+1][j+1],E=S[i][j+1];let nn=X(sub(C,A),sub(E,B)),l=Math.hypot(...nn);if(l<1e-7)continue;nn=nn.map(q=>q/l);const cy=(A[1]+B[1]+C[1]+E[1])/4-yc,cw=(A[2]+B[2]+C[2]+E[2])/4;if(nn[1]*cy+nn[2]*cw<0)nn=nn.map(q=>-q);F.push([i,j,nn]);for(const[a,b]of[[i,j],[i+1,j],[i+1,j+1],[i,j+1]])for(let k=0;k<3;k++)Nn[a][b][k]+=nn[k]}
    for(const[i,j,fn]of F){const[mt,c,plano]=mat(i,j);K.mt=mt;for(const[a,b]of[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){let nn=Nn[a][b];const l=Math.hypot(...nn)||1;K.V(Pt(...S[a][b]),c,Nt(plano?fn:nn.map(q=>q/l)))}}};
  // carrocería
  const fino=A=>{const o=[];for(let i=0;i<A.length-1;i++){const p0=A[Math.max(i-1,0)],p1=A[i],p2=A[i+1],p3=A[Math.min(i+2,A.length-1)];o.push(p1);o.push(p1.map((_,k)=>k===0?(p1[0]+p2[0])/2:(-p0[k]+9*p1[k]+9*p2[k]-p3[k])/16))}o.push(A[A.length-1]);return o},SS=fino(fino(D.S));
  const B=SS.map(([f,hw,yb,y1,top])=>{const u=f*L,p=[[hw*.84,yb],[hw*.965,yb+.07],[hw,yb+.17],[hw*1.006,(yb+y1)/2+.02],[hw*.988,y1-.15],[hw*.945,y1-.03],[hw*.82,y1+(top-y1)*.5],[hw*.5,top-.004],[0,top+.022]],o=[];for(let k=0;k<9;k++)o.push([u,p[k][1],-p[k][0]]);for(let k=7;k>=0;k--)o.push([u,p[k][1],p[k][0]]);return o});
  malla(B,.6,(i,j)=>[14,col]);
  K.mt=0;for(let i=0;i<B.length-1;i++){const a=B[i],b=B[i+1];for(const q of[a[0],b[0],b[16],a[0],b[16],a[16]])K.V(Pt(...q),negro,[0,-1,0])}
  for(const[S,sg]of[[B[0],-1],[B[B.length-1],1]]){const c=[S[0][0],(S[0][1]+S[8][1])/2,0];K.mt=14;for(let j=0;j<16;j++)for(const q of[c,S[j],S[j+1]])K.V(Pt(...q),col,Nt([sg,0,0]))}
  // cabina: parabrisas, luneta y laterales de vidrio; techo pintado
  const[ga,gb,gc,gd]=D.G.map(f=>f*L),yB0=D.S[2][3],yr=D.yr,hr=D.hr,hb=D.S[2][1]*.93,sec=(u,k)=>{const y=yB0+(yr-yB0)*k,h=hb+(hr-hb)*k,p=[[hb+(hr-hb)*k*.0,yB0],[h,y-.06*k],[h*.82,y],[0,y+.02*k]];if(k<1){p[1]=[hb*.96,yB0+.02];p[2]=[hb*.7,yB0+.03];p[3]=[0,yB0+.04]}return[[u,p[0][1],-p[0][0]],[u,p[1][1],-p[1][0]],[u,p[2][1],-p[2][0]],[u,p[3][1],0],[u,p[2][1],p[2][0]],[u,p[1][1],p[1][0]],[u,p[0][1],p[0][0]]]},C=[sec(ga,0),sec(gb,1),sec(gc,1),sec(gd,0)];
  malla(C,1.05,(i,j)=>i===1&&j>0&&j<5?[14,col2]:[29,[.05,.085,.095],i===1]);
  for(const sg of[-1,1]){const q=k=>[C[k][sg<0?1:5][0],C[k][sg<0?1:5][1],C[k][sg<0?1:5][2]],b=k=>[C[k][sg<0?0:6][0],C[k][sg<0?0:6][1],C[k][sg<0?0:6][2]];
    tubo(b(0),q(1),.036,.032,5,col2,14);tubo(b(3),q(2),.04,.034,5,col2,14);tubo(q(1),q(2),.03,.03,5,col2,14);const um=(gb+gc)/2;if(gc-gb>.9)tubo([um,yB0,sg*hb],[um,yr-.06,sg*hr],.032,.03,5,col2,14);if(tp==='van')for(const f of[.33,.66])tubo([gb+(gc-gb)*f,yB0,sg*hb],[gb+(gc-gb)*f,yr-.06,sg*hr],.035,.035,5,col2,14);
    tubo([ga+.02,yB0+.005,sg*(hb+.03)],[gd-.02,yB0+.005,sg*(hb+.03)],.018,.018,4,dur?cromo:negro,dur?21:30);
    // ruedas, pasarruedas y tazas
    const hw=D.S[2][1],rw=.315;for(const f of D.rd){const cu=f*L;K.mt=0;for(let k=0;k<10;k++){const a=k/10*3.1416,b=(k+1)/10*3.1416;for(const q of[[cu,rw,sg*(hw+.004)],[cu+Math.cos(a)*.41,rw+Math.sin(a)*.41,sg*(hw+.004)],[cu+Math.cos(b)*.41,rw+Math.sin(b)*.41,sg*(hw+.004)]])K.V(Pt(...q),negro,Nt([0,0,sg]))}
      tubo([cu,rw,sg*(hw-.23)],[cu,rw,sg*(hw+.02)],rw,rw,14,goma,30,true);if(viejo)tubo([cu,rw,sg*(hw+.02)],[cu,rw,sg*(hw+.024)],.25,.25,14,[.8,.8,.76],0,true);tubo([cu,rw,sg*(hw+.02)],[cu,rw,sg*(hw+.035)],.195,.17,12,dur?cromo:[.4,.41,.43],21,true);tubo([cu,rw,sg*(hw+.035)],[cu,rw,sg*(hw+.055)],.07,.045,8,dur?cromo:[.25,.25,.27],21,true)}
    // espejo, juntas de puertas, manijas y moldura
    caja(ga+.06,ga+.17,yB0+.02,yB0+.13,sg*hb,sg*(hb+.15),tp==='clasico'?cromo:negro,tp==='clasico'?21:30);
    const pu=tp==='van'?[gb+.1,gb+1.05]:tp==='pickup'?[gb-.05,gc+.05]:gc-gb>.9?[gb-.12,um,gc+.08]:[gb-.12,gc+.06];for(const u of pu)caja(u,u+.012,.34,yB0-.02,sg*hw,sg*(hw+.005),negro,0);for(let k=1;k<pu.length;k++)caja(pu[k]-.2,pu[k]-.08,yB0-.16,yB0-.135,sg*hw,sg*(hw+.022),dur?cromo:negro,dur?21:30);
    caja(.55,L-.55,.5,.53,sg*hw,sg*(hw+.008),dur?cromo:negro,dur?21:30);
    // faros y luces traseras
    if(viejo){tubo([.02,.66,sg*.55],[-.03,.66,sg*.55],.095,.085,10,[.88,.88,.8],21,true);tubo([.03,.66,sg*.55],[-.02,.66,sg*.55],.115,.115,10,cromo,21,false);{const y0=D.S[4][3]-.05,F=[];for(let k=0;k<=6;k++){const t=k/6,u=L*.62+(L*.985-L*.62)*t,h=.02+.15*Math.pow(t,1.6),wo=hw-.012-.02*t,wi=hw-.085-.02*t;F.push([[u,y0,sg*wo],[u,y0+h*.75,sg*(wo-.004)],[u,y0+h,sg*(wo+wi)/2],[u,y0+h*.7,sg*wi],[u,y0,sg*wi]])}malla(F,y0-.3,()=>[14,col]);const e=F[6];K.mt=14;for(const q of[e[0],e[1],e[2],e[0],e[2],e[3],e[0],e[3],e[4]])K.V(Pt(...q),col,Nt([1,0,0]))}caja(L-.03,L+.012,.6,D.S[4][3]+.1,sg*(hw-.1),sg*(hw-.02),[.45,.02,.02],14)}
    else{caja(-.025,.02,.5+(tp==='van'?.2:0),.64+(tp==='van'?.2:0),sg*(hw-.38),sg*(hw-.1),[.86,.86,.8],21);caja(-.027,.02,.5+(tp==='van'?.2:0),.64+(tp==='van'?.2:0),sg*(hw-.09),sg*(hw-.03),[.8,.4,.05],14);caja(L-.02,L+.022,.58+(tp==='van'?.2:0),.72+(tp==='van'?.2:0),sg*(hw-.36),sg*(hw-.06),[.45,.02,.02],14)}}
  // paragolpes, parrilla, chapas, escape y antena
  const hw=D.S[2][1],pc=dur?cromo:goma,pm=dur?21:30;caja(-.06,.1,.3,.45,-hw*.98,hw*.98,pc,pm);caja(L-.1,L+.06,.3,.45,-hw*.98,hw*.98,pc,pm);
  if(viejo){caja(-.035,.02,.5,.62,-.4,.4,cromo,21);for(let k=-3;k<=3;k++)caja(-.045,.0,.5,.62,k*.11-.012,k*.11+.012,negro,0)}else if(tp!=='van'){caja(-.022,.02,.5,.64,-(hw-.42),hw-.42,goma,30);caja(-.03,.0,.56,.58,-(hw-.44),hw-.44,dur?cromo:[.3,.3,.32],21)}
  caja(-.068,-.058,.32,.43,-.17,.17,[.8,.8,.76],0);caja(L+.058,L+.068,.32,.43,-.17,.17,[.8,.8,.76],0);tubo([L-.1,.24,hw*.55],[L+.07,.24,hw*.55],.03,.03,6,[.3,.3,.3],21,true);
  if(r()<.6)tubo([ga-.06,yB0+.03,-(hw-.12)],[ga+.06,yB0+.8,-(hw-.12)],.006,.004,4,cromo,21);
  if(D.caja){const[a,b]=D.caja.map(f=>f*L),y=D.S[4][3];K.mt=30;K.cuad(Pt(a,y-.3,-(hw-.1)),Pt(b,y-.3,-(hw-.1)),Pt(b,y-.3,hw-.1),Pt(a,y-.3,hw-.1),[.08,.08,.085],[0,1,0]);for(const sg of[-1,1])caja(a,b,y-.3,y+.005,sg*(hw-.1),sg*(hw-.085),col,14);caja(a,a+.02,y-.3,y,-(hw-.1),hw-.1,col,14);caja(b-.02,b,y-.3,y,-(hw-.1),hw-.1,col,14)}
  if(tp==='van'&&r()<.6){for(const sg of[-1,1])tubo([gb+.2,yr+.1,sg*(hr-.08)],[gc-.2,yr+.1,sg*(hr-.08)],.018,.018,4,goma,21);for(const f of[.1,.5,.9]){const u=gb+.2+(gc-gb-.4)*f;tubo([u,yr+.1,-(hr-.08)],[u,yr+.1,hr-.08],.016,.016,4,goma,21);for(const sg of[-1,1])tubo([u,yr,sg*(hr-.08)],[u,yr+.1,sg*(hr-.08)],.014,.014,4,goma,21)}}};
// ───────── Avión de carga de La terminal: fuselaje redondeado sobre las mismas casillas, morro levantado, ala alta con cuatro motores y cola en T
HD.lam=(K,S,cen,mat)=>{const ns=S.length,m=S[0].length,Nn=S.map(q=>q.map(()=>[0,0,0])),F=[],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  for(let i=0;i<ns-1;i++)for(let j=0;j<m-1;j++){const A=S[i][j],B=S[i+1][j],C=S[i+1][j+1],E=S[i][j+1];let nn=X(sub(C,A),sub(E,B)),l=Math.hypot(...nn);if(l<1e-7)continue;nn=nn.map(q=>q/l);const g=[0,1,2].map(k=>(A[k]+B[k]+C[k]+E[k])/4),h=cen(g);if(nn[0]*h[0]+nn[1]*h[1]+nn[2]*h[2]<0)nn=nn.map(q=>-q);F.push([i,j,nn]);for(const[a,b]of[[i,j],[i+1,j],[i+1,j+1],[i,j+1]])for(let k=0;k<3;k++)Nn[a][b][k]+=nn[k]}
  for(const[i,j,fn]of F){const q=mat(i,j);if(!q)continue;K.mt=q[0];for(const[a,b]of[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){const nn=Nn[a][b],l=Math.hypot(...nn)||1;K.V(S[a][b],q[1],q[2]?fn:nn.map(v=>v/l))}}};
// cabina de carga por dentro: revestimiento, cuadernas, asientos plegados, luces, rieles y cañerías
HD.avionInt=K=>{const X0=14*CELL,X1=30*CELL,zc=17*CELL,F=2,VE=[.44,.48,.42],CL=[.6,.63,.6],ME=[.46,.49,.51],OS=[.17,.18,.19],RO=[.5,.055,.05],AM=[.85,.6,.05];
  const PU=[[X0+3*CELL,X0+4*CELL],[X0+11*CELL,X0+12*CELL]],enP=(a,b)=>PU.some(([p,q])=>b>p+.001&&a<q-.001),SE=[[2.375,4.2],[1.95,4.6],[1.2,4.8]];
  const q4=(a,b,sg,p,r,c,g)=>K.cuad([a,p[1],zc+sg*p[0]],[b,p[1],zc+sg*p[0]],[b,r[1],zc+sg*r[0]],[a,r[1],zc+sg*r[0]],c,g);
  const caj=(mt,x0,x1,y0,y1,sg,d0,d1,c)=>{K.mt=mt;K.caja(x0,x1,y0,y1,zc+sg*(sg>0?d0:d1),zc+sg*(sg>0?d1:d0),c)};
  // tramos de un metro y pico, para que la luz y el choque se calculen por partes chicas
  for(let i=0;i<32;i++){const a=X0+i*1.2,b=a+1.2,pu=enP(a,b);
    for(const sg of[-1,1]){const n=[0,.0,-sg];
      if(!pu){K.mt=32;q4(a,b,sg,[2.36,F],[2.36,F+.62],ME,n);K.mt=33;q4(a,b,sg,[2.375,F+.62],SE[0],VE,n)}
      else{K.mt=32;q4(a,b,sg,[2.375,F],[2.375,F+1],ME,n)}
      K.mt=33;q4(a,b,sg,SE[0],SE[1],VE,[0,-.7,-sg]);K.mt=32;q4(a,b,sg,SE[1],SE[2],CL,[0,-1,-sg*.2])}
    K.mt=32;K.cuad([a,4.8,zc-1.2],[b,4.8,zc-1.2],[b,4.8,zc+1.2],[a,4.8,zc+1.2],CL.map(q=>q*.92),[0,-1,0])}
  // cuadernas
  for(let i=0;i<=32;i++){const x=clamp(X0+i*1.2,X0+.05,X1-.05),pu=PU.some(([p,q])=>x>p+.01&&x<q-.01);K.mt=32;for(const sg of[-1,1]){if(!pu)caj(32,x-.045,x+.045,F,4.22,sg,2.29,2.38,CL);
      for(let k=0;k<2;k++){const p=SE[k],r=SE[k+1],w=.07,l=Math.hypot(p[0]-r[0],p[1]-r[1]),nx=-(r[1]-p[1])/l*w,ny=-(p[0]-r[0])/l*w,A=[p[0]+nx,p[1]+ny],B=[r[0]+nx,r[1]+ny];K.mt=32;q4(x-.045,x+.045,sg,A,B,CL,[0,-1,-sg]);for(const s of[-1,1]){const o=x+s*.045;K.cuad([o,p[1],zc+sg*p[0]],[o,r[1],zc+sg*r[0]],[o,B[1],zc+sg*B[0]],[o,A[1],zc+sg*A[0]],CL.map(q=>q*.8),[s,0,0])}}}
    K.mt=32;K.caja(x-.045,x+.045,4.73,4.81,zc-1.2,zc+1.2,CL)}
  // luces del techo
  for(let i=0;i<32;i++)for(const z of[-.75,.75]){const a=X0+i*1.2+.12,b=a+.96;K.mt=32;K.caja(a-.03,b+.03,4.765,4.8,zc+z-.1,zc+z+.1,OS);K.mt=22;K.caja(a,b,4.75,4.768,zc+z-.065,zc+z+.065,i%8===5?[.5,.06,.04]:[.62,.61,.55])}
  // cañerías y mazos de cable
  for(const[d,y,r,c]of[[1.62,4.55,.035,AM],[1.72,4.49,.028,[.12,.25,.5]],[1.8,4.44,.022,[.5,.52,.54]]])for(const sg of[-1,1])for(let i=0;i<8;i++){K.mt=32;K.tubo([X0+i*4.8,y,zc+sg*d],[X0+i*4.8+4.8,y,zc+sg*d],r,r,8,c)}
  for(let i=0;i<8;i++){K.mt=21;K.tubo([X0+i*4.8,4.6,zc],[X0+i*4.8+4.8,4.6,zc],.012,.012,5,[.6,.62,.64]);K.mt=32;K.caja(X0+i*4.8+2.3,X0+i*4.8+2.36,4.58,4.8,zc-.03,zc+.03,OS)}
  // ventanillas, asientos plegados, red y riel de amarre
  for(const sg of[-1,1]){const z=d=>zc+sg*d,di=(x,y,r,d,c,mt)=>{K.mt=mt;for(let k=0;k<16;k++){const a=k/16*6.28319,b=(k+1)/16*6.28319;for(const q of[[x,y,z(d)],[x+Math.cos(a)*r,y+Math.sin(a)*r*1.25,z(d)],[x+Math.cos(b)*r,y+Math.sin(b)*r*1.25,z(d)]])K.V(q,c,[0,0,-sg])}};
    for(let x=X0+1.8;x<X1-1;x+=2.4){if(enP(x-.3,x+.3))continue;di(x,3.8,.2,2.35,CL,32);di(x,3.8,.145,2.335,[1,1,1],34)}
    for(let i=0;i<32;i++){const a=X0+i*1.2+.07,b=a+1.06;if(enP(a-.07,b+.07))continue;caj(32,a-.07,b+.07,F+.6,F+.65,sg,2.3,2.38,OS);
      const t=(i*7+(sg>0?3:0))%9;
      if(t===4){ // red de carga con correas
        for(let k=0;k<=5;k++){const u=a+.05+k*.19;caj(33,u,u+.025,F+.68,F+1.55,sg,2.31,2.325,AM)}for(let k=0;k<=4;k++){const y=F+.7+k*.2;caj(33,a+.05,b-.05,y,y+.025,sg,2.305,2.32,AM)}}
      else if(t===7){ // botiquín y matafuego
        caj(32,a+.12,a+.55,F+.85,F+1.25,sg,2.26,2.375,[.05,.36,.16]);caj(32,a+.3,a+.37,F+.92,F+1.18,sg,2.25,2.27,[.86,.87,.85]);caj(32,a+.205,a+.465,F+1.015,F+1.085,sg,2.25,2.27,[.86,.87,.85]);
        K.mt=14;K.tubo([a+.82,F+.72,z(2.27)],[a+.82,F+1.18,z(2.27)],.07,.07,14,[.6,.04,.04]);K.tubo([a+.82,F+1.18,z(2.27)],[a+.82,F+1.24,z(2.27)],.07,.025,14,[.6,.04,.04]);K.mt=30;K.tubo([a+.82,F+1.24,z(2.27)],[a+.82,F+1.31,z(2.27)],.02,.025,8,OS,true)}
      else for(let k=0;k<2;k++){const u=a+.03+k*.52,v=u+.47; // asiento plegado de lona
        caj(33,u,v,F+.72,F+1.2,sg,2.29,2.35,RO);caj(33,u+.02,v-.02,F+.7,F+.98,sg,2.23,2.29,RO.map(q=>q*.8));K.mt=21;for(const w of[u,v])K.tubo([w,F+.66,z(2.28)],[w,F+1.36,z(2.28)],.012,.012,6,[.55,.57,.58]);K.tubo([u,F+1.36,z(2.28)],[v,F+1.36,z(2.28)],.012,.012,6,[.55,.57,.58]);
        for(const w of[u+.12,v-.15])caj(33,w,w+.03,F+1.2,F+1.36,sg,2.3,2.31,[.6,.55,.42])}}
    // vano de las puertas
    for(const[p,q]of PU){K.mt=32;const zi=2.4,ze=4.8,C=(a,b,c,d,n,col)=>K.cuad([a[0],a[1],z(a[2])],[b[0],b[1],z(b[2])],[c[0],c[1],z(c[2])],[d[0],d[1],z(d[2])],col||ME,n);
      C([p,3.008,zi-.03],[q,3.008,zi-.03],[q,3.008,ze],[p,3.008,ze],[0,1,0],OS.map(w=>w*1.8));C([p+.006,3,zi],[p+.006,3,ze],[p+.006,4.2,ze],[p+.006,4.2,zi],[1,0,0],CL);C([q-.006,3,zi],[q-.006,3,ze],[q-.006,4.2,ze],[q-.006,4.2,zi],[-1,0,0],CL);C([p,4.192,zi-.03],[q,4.192,zi-.03],[q,4.192,ze],[p,4.192,ze],[0,-1,0],CL);
      caj(32,p-.06,p+.03,3,4.24,sg,2.28,2.4,AM);caj(32,q-.03,q+.06,3,4.24,sg,2.28,2.4,AM);caj(32,p-.06,q+.06,2.95,3.03,sg,2.28,2.4,AM);caj(32,p-.06,q+.06,4.17,4.25,sg,2.26,2.4,AM);K.mt=22;K.caja(p+1.0,p+1.12,4.3,4.36,Math.min(z(2.2),z(2.24)),Math.max(z(2.2),z(2.24)),[.05,.6,.12])}
    // línea de seguridad y rieles con rodillos, apoyados en el piso real
    const fl=x=>sueloEn(clamp(x,X0+.01,X1-.01),zc+.01);for(let i=0;i<64;i+=2){const a=X0+i*.6+.05,y=fl(a+.37);caj(32,a,a+.75,y-.01,y+.006,sg,1.78,1.86,AM)}
    for(const d of[.45,1.15]){for(let i=0;i<32;i++)for(const s of[-.08,.08]){const y=fl(X0+i*1.2+.6);caj(32,X0+i*1.2,X0+i*1.2+1.2,y-.02,y+.018,sg,d+s-.012,d+s+.012,OS)}for(let i=0;i<96;i++){const x=X0+.2+i*.4,y=fl(x);caj(21,x-.03,x+.03,y-.02,y+.014,sg,d-.06,d+.06,[.5,.52,.54])}}}
  // marcos de las dos bocas, con franjas de peligro
  for(const[x,s]of[[X0,-1],[X1,1]]){for(const sg of[-1,1]){for(let k=0;k<10;k++)caj(32,x-(s<0?.03:.05),x+(s<0?.05:.03),F+k*.22,F+k*.22+.22,sg,2.2,2.4,k%2?AM:OS)}K.mt=32;K.cuad([x,4.6,zc-2.4],[x,4.6,zc+2.4],[x,5.12,zc+2.4],[x,5.12,zc-2.4],CL,[s,0,0]);K.caja(x-.05,x+.05,4.72,4.82,zc-1.9,zc+1.9,OS)}};
HD.avion=K=>{try{HD.avionInt(K)}catch(e){console.warn('cabina',e)}const xa=14*CELL,xb=30*CELL,zc=17*CELL,BL=[.8,.81,.82],GR=[.46,.48,.51],AZ=[.07,.2,.5],OSC=[.05,.05,.06],MET=[.6,.61,.64];
  const H=[[0,.12],[3,.15],[4.2,.4],[4.83,1.1],[4.83,3],[4.83,4.2],[4.83,4.75],[4.35,5.35],[3,5.72],[1.5,5.86],[0,5.9]],ring=(x,f)=>{const o=[];for(let k=0;k<=20;k++){const h=k<=10?k:20-k,sg=k<=10?1:-1,p=f(H[h][0],H[h][1],h);o.push([x,p[1],zc+sg*p[0]])}return o};
  // fuselaje: el techo sube hacia la cola
  const n=16,sube=i=>[0,0,0,0,0,0,0,0,0,0,0,0,0,.25,.6,.85,1][i],pes=[0,0,0,0,0,0,.15,.55,.9,1,1],S=[];for(let i=0;i<=n;i++)S.push(ring(xa+i*CELL,(z,y,h)=>[z,y+sube(i)*pes[h]]));
  HD.lam(K,S,g=>[0,g[1]-2.9,g[2]-zc],(i,j)=>{const h=j<10?j:19-j;if((i===3||i===11)&&h===4)return null;return[14,h<3?GR:BL]});
  for(const sg of[-1,1]){K.mt=14;for(const[a,b]of[[xa,xa+3*CELL],[xa+4*CELL,xa+11*CELL],[xa+12*CELL,xb]])K.caja(a,b,2.3,2.62,zc+sg*4.83-.03,zc+sg*4.83+.03,AZ);
    // ventanillas de la cabina
    K.mt=29;for(let k=0;k<3;k++){const x0=xa+.7+k*.95,p=(x,t)=>[x,4.75+.6*t+.02,zc+sg*(4.83-.48*t+.03)];K.cuad(p(x0,.12),p(x0+.8,.12),p(x0+.8,.8),p(x0,.8),OSC,[0,.6,sg])}}
  // tapas de los extremos, con el hueco de la bodega
  for(const[i,sg]of[[0,-1],[n,1]]){const R=S[i];K.mt=14;for(let k=0;k<20;k++){const q=p=>[p[0],clamp(p[1],2,5.1),clamp(p[2],zc-2.4,zc+2.4)],a=R[k],b=R[k+1];K.cuad(a,b,q(b),q(a),k<3||k>16?GR:BL,[sg,0,0])}}
  // morro levantado, con bisagra arriba
  {const hx=xa-.12,hy=5.9,th=1.22,co=Math.cos(th),si=Math.sin(th),N=[[0,1],[2.6,.97],[5.2,.85],[7.4,.62],[8.8,.34],[9.6,.07]].map(([d,sc])=>ring(0,(z,y)=>[z*sc,2.4+(y-3)*sc+.6*sc]).map(p=>{const v=p[1]-hy,f=d*co-v*si,u=d*si+v*co;return[hx-f,hy+u,p[2]]}));
    HD.lam(K,N,g=>{const c=[hx-4.6*co-2.9*si,hy+4.6*si-2.9*co,zc];return[g[0]-c[0],g[1]-c[1],g[2]-c[2]]},(i,j)=>[14,i>3?GR:BL]);
    const c0=[0,1,2].map(k=>N[0].reduce((a,p)=>a+p[k],0)/21);K.mt=0;for(let k=0;k<20;k++)for(const q of[c0,N[0][k],N[0][k+1]])K.V(q,[.1,.1,.11],[-si,-co,0]);
    K.mt=21;for(const sg of[-1,1])K.tubo([xa+.4,5.3,zc+sg*3.6],[N[1][sg>0?7:13][0]+.5,N[1][sg>0?7:13][1]-.3,zc+sg*3.2],.09,.06,6,MET)}
  // cola: sube y se afina; deriva y estabilizador en T
  {const T=[[0,1,1,5.15],[3,1.5,.82,5.5],[6,2.1,.6,6.2],[9,2.7,.38,7.1],[11.5,3.1,.16,8]].map(([d,r,w,yb])=>{const o=[[xb+d,yb,zc-4.83*w]];for(let h=6;h<=10;h++)o.push([xb+d,H[h][1]+r*pes[h]+(1-pes[h])*r*.5,zc-H[h][0]*w]);for(let h=9;h>=6;h--)o.push([xb+d,H[h][1]+r*pes[h]+(1-pes[h])*r*.5,zc+H[h][0]*w]);o.push([xb+d,yb,zc+4.83*w]);o.push([xb+d,yb,zc-4.83*w]);return o});
    HD.lam(K,T,g=>[0,g[1]-(6+(g[0]-xb)*.2),g[2]-zc],(i,j)=>[14,j===10?GR:BL]);const E=T[4];K.mt=14;for(let k=1;k<10;k++)for(const q of[E[0],E[k],E[k+1]])K.V(q,BL,[1,0,0]);
    const fin=(a,b,c,d,g,col)=>{K.mt=14;for(const sg of[-1,1]){const o=p=>[p[0],p[1],zc+sg*g];K.cuad(o(a),o(b),o(c),o(d),col,[0,0,sg])}K.cuad([a[0],a[1],zc-g],[a[0],a[1],zc+g],[d[0],d[1],zc+g],[d[0],d[1],zc-g],col,[-1,.3,0]);K.cuad([b[0],b[1],zc-g],[b[0],b[1],zc+g],[c[0],c[1],zc+g],[c[0],c[1],zc-g],col,[1,0,0])};
    fin([xb+4.2,7.3],[xb+11.6,9.1],[xb+12.4,15.3],[xb+9.2,15.3],.22,BL);fin([xb+7.1,11.6],[xb+11.95,11.9],[xb+12.15,13.3],[xb+8,13.1],.24,AZ);
    for(const sg of[-1,1]){const y=15.3,P=(x,z,dy)=>[x,y+dy,zc+sg*z],a=[xb+8.9,0],b=[xb+12.6,0],c=[xb+13.2,6.6],d=[xb+11.3,6.6];K.mt=14;K.cuad(P(a[0],0,.12),P(b[0],0,.12),P(c[0],c[1],.05),P(d[0],d[1],.05),BL,[0,1,0]);K.cuad(P(a[0],0,-.12),P(b[0],0,-.12),P(c[0],c[1],-.05),P(d[0],d[1],-.05),GR,[0,-1,0]);K.cuad(P(a[0],0,.12),P(d[0],d[1],.05),P(d[0],d[1],-.05),P(a[0],0,-.12),BL,[-1,0,0]);K.cuad(P(b[0],0,.12),P(c[0],c[1],.05),P(c[0],c[1],-.05),P(b[0],0,-.12),BL,[1,0,0])}}
  // ala alta con caída hacia las puntas, y cuatro motores colgados
  K.mt=14;K.caja(47.5,56,5.45,6.15,zc-3.3,zc+3.3,BL);
  for(const sg of[-1,1]){const P=(x,y,z)=>[x,y,zc+sg*z],r=[47.5,56,3.2,5.8,.36],t=[53.2,56.6,17,5.05,.12];K.mt=14;
    K.cuad(P(r[0],r[3]+r[4],r[2]),P(r[1],r[3]+r[4],r[2]),P(t[1],t[3]+t[4],t[2]),P(t[0],t[3]+t[4],t[2]),BL,[0,1,0]);K.cuad(P(r[0],r[3]-r[4],r[2]),P(r[1],r[3]-r[4],r[2]),P(t[1],t[3]-t[4],t[2]),P(t[0],t[3]-t[4],t[2]),GR,[0,-1,0]);
    K.cuad(P(r[0],r[3]+r[4],r[2]),P(t[0],t[3]+t[4],t[2]),P(t[0],t[3]-t[4],t[2]),P(r[0],r[3]-r[4],r[2]),MET,[-1,0,0]);K.cuad(P(r[1],r[3]+r[4],r[2]),P(t[1],t[3]+t[4],t[2]),P(t[1],t[3]-t[4],t[2]),P(r[1],r[3]-r[4],r[2]),BL,[1,0,0]);K.cuad(P(t[0],t[3]+t[4],t[2]),P(t[1],t[3]+t[4],t[2]),P(t[1],t[3]-t[4],t[2]),P(t[0],t[3]-t[4],t[2]),BL,[0,0,sg]);
    for(const dz of[6.6,10.2])HD.turbina(K,49.3,2.35,zc+sg*dz,5.8+(5.05-5.8)*(dz-3.2)/13.8-.34,BL,GR,MET,OSC);
    // alerones y carenados debajo del ala, luz de punta
    K.mt=14;const lin=k=>k.map(q=>q*.55);
    const W=(u,v,dy)=>{const f=(v-r[2])/(t[2]-r[2]),a=r[0]+(t[0]-r[0])*f,b=r[1]+(t[1]-r[1])*f,y=r[3]+(t[3]-r[3])*f,h=r[4]+(t[4]-r[4])*f;return P(a+(b-a)*u,y+(dy>0?h+.008:-h-.008),v)};
    for(const d of[1,-1]){const c=d>0?lin(BL):lin(GR),n=[0,d,0];K.cuad(W(.72,3.6,d),W(.728,3.6,d),W(.728,16.4,d),W(.72,16.4,d),c,n);K.cuad(W(.16,3.6,d),W(.166,3.6,d),W(.166,16.6,d),W(.16,16.6,d),c,n);for(const v of[5,8.4,11.8,14.4])K.cuad(W(.72,v,d),W(1,v,d),W(1,v+.045,d),W(.72,v+.045,d),c,n)}
    for(const v of[5,8.4,12.2]){const a=W(.5,v,-1),b=W(1.02,v,-1);K.tubo([a[0],a[1]+.05,a[2]],[(a[0]+b[0])/2,a[1]-.13,a[2]],.05,.17,10,BL,false,1);K.tubo([(a[0]+b[0])/2,a[1]-.13,a[2]],[b[0]+.35,b[1]+.02,b[2]],.17,.02,10,BL,false,1)}
    K.mt=31;const L=W(.35,17,1);K.caja(L[0]-.1,L[0]+.1,L[1]-.14,L[1]-.04,L[2]-.05,L[2]+.05,sg>0?[.1,.9,.25]:[.95,.12,.08])}
  // chapas del fuselaje: juntas finas cada dos casillas y a lo largo
  {const jt=BL.map(q=>q*.62),jg=GR.map(q=>q*.6);K.mt=14;for(let i=1;i<n;i+=2)for(const R of[S[i]])for(let k=1;k<19;k++){const a=R[k],b=R[k+1],o=(p,dx)=>[p[0]+dx,2.9+(p[1]-2.9)*1.003,zc+(p[2]-zc)*1.003],h=k<10?k:19-k;if((i===3||i===11)&&h===4)continue;const nn=[0,(a[1]+b[1])/2-2.9,(a[2]+b[2])/2-zc],l=Math.hypot(...nn);K.cuad(o(a,-.014),o(b,-.014),o(b,.014),o(a,.014),h<3?jg:jt,nn.map(q=>q/l))}
    for(const h of[3,6,8])for(let i=0;i<n;i++)for(const sg of[0,1]){const k=sg?20-h:h,a=S[i][k],b=S[i+1][k],o=(p,dy)=>[p[0],2.9+(p[1]-2.9)*1.003+dy,zc+(p[2]-zc)*1.003];const nn=[0,a[1]-2.9,a[2]-zc],l=Math.hypot(...nn);K.cuad(o(a,-.012),o(b,-.012),o(b,.012),o(a,.012),h<4?jg:jt,nn.map(q=>q/l))}}
  // ventanillas, marcos de las puertas, segunda franja y ruedas
  for(const sg of[-1,1]){const z=zc+sg*4.835,disco=(x,y,r,dz,c,mt)=>{K.mt=mt;for(let k=0;k<14;k++){const a=k/14*6.2832,b=(k+1)/14*6.2832;for(const q of[[x,y,z+sg*dz],[x+Math.cos(a)*r,y+Math.sin(a)*r*1.25,z+sg*dz],[x+Math.cos(b)*r,y+Math.sin(b)*r*1.25,z+sg*dz]])K.V(q,c,[0,0,sg])}};
    for(let x=xa+1.2;x<xb-1.4;x+=1.2){const c=(x-xa)/CELL;if(c>2.7&&c<4.3||c>10.7&&c<12.3)continue;disco(x,3.62,.2,.012,[.34,.36,.39],21);disco(x,3.62,.15,.02,OSC,29)}
    K.mt=14;for(const[a,b]of[[xa,xa+3*CELL],[xa+4*CELL,xa+11*CELL],[xa+12*CELL,xb]])K.caja(a,b,2.14,2.2,zc+sg*4.83-.025,zc+sg*4.83+.025,[.86,.36,.08]);
    for(const u of[3,11]){const x0=xa+u*CELL,x1=x0+CELL,c=[.34,.36,.39];K.mt=21;K.caja(x0-.07,x0+.03,2.93,4.27,z-.05,z+.06,c);K.caja(x1-.03,x1+.07,2.93,4.27,z-.05,z+.06,c);K.caja(x0-.07,x1+.07,4.17,4.28,z-.05,z+.06,c);K.mt=20;K.caja(x0-.07,x1+.07,2.9,3.02,z-.05,z+.07,[.85,.62,.08])}
    for(const x of[50.6,51.7,52.8]){const w=zc+sg*4.42;K.mt=30;K.tubo([x,.47,w-sg*.2],[x,.47,w+sg*.14],.47,.47,22,[.05,.05,.055],false,1);K.tubo([x,.47,w+sg*.14],[x,.47,w+sg*.17],.47,.4,22,[.05,.05,.055],true);K.mt=21;K.tubo([x,.47,w+sg*.165],[x,.47,w+sg*.185],.24,.2,16,MET,true);K.tubo([x,.47,w+sg*.185],[x,.47,w+sg*.22],.07,.06,10,[.3,.3,.32],true)}
    K.mt=14;K.caja(49.9,53.5,.92,1.3,zc+sg*4.35-.35,zc+sg*4.35+.4,GR)}
  // sigla del juego en la deriva
  for(const sg of[-1,1]){const z=zc+sg*.27,X=xb+(sg>0?8.75:11.55),d=sg>0?1:-1,B=(a,b,y0,y1)=>{const u=X+d*a,v=X+d*b;K.mt=14;K.cuad([u,y0,z],[v,y0,z],[v,y1,z],[u,y1,z],[.93,.93,.9],[0,0,sg])};B(0,.26,11.95,12.95);B(.74,1,11.95,12.95);B(.26,.74,12.33,12.57);B(1.3,2.3,12.72,12.95);B(1.3,2.3,11.95,12.18);const q=(a,y)=>[X+d*a,y,z];K.cuad(q(1.3,12.18),q(1.62,12.18),q(2.3,12.72),q(1.98,12.72),[.93,.93,.9],[0,0,sg])}};
// turbina: boca redondeada, aspas, capó liso, salida hueca con cono de escape y pilón; todo torneado con normales suaves
HD.turbina=(K,x,y,z,yw,BL,GR,MET,OSC)=>{const N=36,torno=(pr,mt,col,ad)=>{const S=pr.map(([u,r])=>{const o=[];for(let k=0;k<=N;k++){const a=k/N*Math.PI*2;o.push([x+u,y+Math.cos(a)*r,z+Math.sin(a)*r])}return o});HD.lam(K,S,g=>{const s=ad?-1:1;return[0,(g[1]-y)*s,(g[2]-z)*s]},()=>[mt,col])};
  torno([[.6,1.16],[.3,1.17],[.12,1.21],[.04,1.27]],21,MET,1);torno([[.04,1.27],[0,1.33],[.03,1.4],[.12,1.46],[.32,1.5]],21,MET);
  torno([[.32,1.5],[.8,1.54],[1.5,1.56],[2.6,1.54],[3.5,1.46],[4.3,1.32],[4.95,1.17]],14,BL);torno([[4.95,1.17],[4.9,1.12],[4.3,1.14]],30,[.09,.09,.1],1);
  const aro=(u,r,c)=>torno([[u-.012,r],[u+.012,r]],14,c);for(const[u,r]of[[1.05,1.553],[1.95,1.558],[3.1,1.508]])aro(u,r,BL.map(q=>q*.55));torno([[3.1,1.507],[3.22,1.496]],14,[.86,.36,.08]);
  torno([[4.3,.98],[4.8,.92],[5.4,.78],[5.85,.66]],21,[.36,.35,.35]);torno([[5.85,.66],[5.8,.6],[5.3,.56]],30,[.05,.045,.045],1);torno([[5.2,.42],[5.7,.36],[6.15,.2],[6.45,.05],[6.48,0]],21,[.3,.25,.22]);
  // fondos oscuros que cierran la boca y la salida
  K.mt=30;for(const[u,r,n]of[[1.0,1.17,-1],[4.35,1.16,1],[5.32,.57,1]])for(let k=0;k<N;k++){const a=k/N*6.28319,b=(k+1)/N*6.28319;for(const q of[[x+u,y,z],[x+u,y+Math.cos(a)*r,z+Math.sin(a)*r],[x+u,y+Math.cos(b)*r,z+Math.sin(b)*r]])K.V(q,[.035,.035,.04],[n,0,0])}
  torno([[.6,1.16],[1.0,1.17]],30,[.12,.12,.13],1);
  // aspas torcidas
  K.mt=21;for(let k=0;k<24;k++){const a=k/24*6.28319,p=(rr,da,u)=>[x+u,y+Math.cos(a+da)*rr,z+Math.sin(a+da)*rr],c=[.34,.35,.38],n=[-.75,-Math.sin(a)*.66,Math.cos(a)*.66];K.cuad(p(.3,-.06,.66),p(.3,.2,.86),p(.75,.17,.86),p(.75,-.06,.62),c,n);K.cuad(p(.75,-.06,.62),p(.75,.17,.86),p(1.14,.14,.9),p(1.14,-.08,.6),c,n)}
  // nariz con la marca en espiral
  torno([[.22,0],[.26,.09],[.36,.19],[.52,.28],[.74,.35]],21,[.2,.2,.21]);K.mt=14;for(let k=0;k<10;k++){const f=t=>{const a=t*4.6,q=.1+t*.2,u=.262+Math.pow((q-.09)/.26,1.6)*.42;return w=>[x+u-.012,y+Math.cos(a)*(q+w),z+Math.sin(a)*(q+w)]},A=f(k/10),C=f((k+1)/10);K.cuad(A(0),A(.035),C(.035),C(0),[.92,.92,.9],[-.8,0,.2])}
  // pilón
  K.mt=14;for(const s of[-1,1]){const o=(u,h,w)=>[x+u,h,z+s*w],a=o(.95,y+1.5,.05),b=o(4.9,y+1.12,.14),c=o(5.6,yw+.1,.1),d=o(1.9,yw+.1,.05),e=o(2.3,y+1.48,.17),f=o(3,yw+.1,.17);K.cuad(a,e,f,d,BL,[-.2,0,s]);K.cuad(e,b,c,f,BL,[0,0,s])}
  K.cuad([x+.95,y+1.5,z-.05],[x+.95,y+1.5,z+.05],[x+1.9,yw+.1,z+.05],[x+1.9,yw+.1,z-.05],MET,[-.8,.6,0]);K.cuad([x+4.9,y+1.12,z-.14],[x+4.9,y+1.12,z+.14],[x+5.6,yw+.1,z+.1],[x+5.6,yw+.1,z-.1],BL,[1,-.3,0])};
// ───────── Egipto: pirámide sobre el sitio, y antorchas y vasijas en las galerías
HD.piramide=(K,x0,x1,z0,z1,y0,h,c)=>{const A=[(x0+x1)/2,y0+h,(z0+z1)/2],P=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]];K.mt=4;for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],u=[b[0]-a[0],0,b[2]-a[2]],v=[A[0]-a[0],A[1]-a[1],A[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);n=n.map(q=>q/l);if(n[1]<0)n=n.map(q=>-q);
    // en franjas, para que la textura y la luz tengan con qué variar
    const N=10;for(let s=0;s<N;s++){const t0=s/N,t1=(s+1)/N,L=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t],a0=L(a,A,t0),b0=L(b,A,t0),a1=L(a,A,t1),b1=L(b,A,t1),k=c.map(q=>q*(.92+.1*((s*7+i*3)%5)/5));for(const q of[a0,b0,b1,a0,b1,a1])K.V(q,k,n)}}};
HD.tumba=(K,ch,r)=>{for(let z=2;z<H-2;z++)for(let x=2;x<W-2;x++){if(solid[z*W+x]||!tc[z*W+x])continue;const mx=(x+.5)*CELL,mz=(z+.5)*CELL,y=gh[z*W+x];
    for(const[d,dx,dz]of[['S',0,-1],['N',0,1],['E',-1,0],['W',1,0]]){if(ch(x+dx,z+dz)!=='#')continue;const k=r(),px=mx+dx*1.08,pz=mz+dz*1.08;
      if(k<.2){const yy=y+1.95,qx=mx+dx*.86,qz=mz+dz*.86;K.mt=21;K.tubo([px+dx*.1,yy-.25,pz+dz*.1],[qx,yy,qz],.02,.02,5,[.12,.1,.08]);K.mt=9;K.tubo([qx,yy-.02,qz],[qx,yy+.3,qz],.03,.055,6,[.3,.2,.12]);K.mt=22;K.tubo([qx,yy+.3,qz],[qx,yy+.42,qz],.06,.085,7,[.9,.42,.08]);K.tubo([qx,yy+.42,qz],[qx,yy+.66,qz],.085,.0,7,[.95,.6,.12]);(HD.faros=HD.faros||[]).push([qx,yy+.4,qz,1.15,1]);HD.fSucio=1}
      else if(k<.27){const t=(r()-.5)*1.2,ux=mx+dx*.88+(dz?t:0),uz=mz+dz*.88+(dx?t:0),c=[[.62,.4,.24],[.5,.33,.2],[.7,.52,.3]][r()*3|0];K.mt=0;let p=[ux,y-.02,uz],w=.1;for(const[h,f]of[[.12,.2],[.34,.26],[.5,.19],[.58,.1],[.66,.13]]){const nn=[ux,y+h,uz];K.tubo(p,nn,w,f,9,c,false,1);p=nn;w=f}}}}};
// ───────── Detalles de calle que no estorban el paso: faroles de pared, bolsas, cajas, macetas y tachos contra las fachadas
// mesa con dos sillas o bicicleta apoyada contra la pared; las medidas son las mismas de su caja de choque
HD.mueble=(K,m)=>{const[tp,cx,cz,dx,dz]=m,y=sueloEn(cx,cz)-.01,ax=dz?1:0,az=dx?1:0,P=(a,h,o)=>[cx+ax*a-dx*o,y+h,cz+az*a-dz*o],hs=Math.abs(Math.sin(cx*12.9+cz*78.2)*43758.5)%1,
    caja=(a0,a1,h0,h1,o0,o1,c)=>{const A=P(a0,0,o0),B=P(a1,0,o1);K.caja(Math.min(A[0],B[0]),Math.max(A[0],B[0]),y+h0,y+h1,Math.min(A[2],B[2]),Math.max(A[2],B[2]),c)};
  if(!tp){const me=[.1,.1,.11],md=[[.5,.36,.22],[.36,.25,.16],[.62,.6,.56]][hs*3|0],si=[[.16,.3,.24],[.5,.14,.1],[.14,.2,.34],[.7,.66,.58]][hs*7.3%4|0];
    K.mt=9;caja(-.4,.4,.72,.76,-.31,.31,md);caja(-.36,.36,.66,.72,-.27,.27,md.map(q=>q*.7));K.mt=21;for(const a of[-.34,.34])for(const o of[-.25,.25])K.tubo(P(a,0,o),P(a,.68,o),.02,.02,5,me);
    for(const s of[-1,1]){const c=s*.68;K.mt=12;caja(c-.2,c+.2,.43,.46,-.2,.2,si);const b=c+s*.19;caja(b-.015,b+.015,.62,.86,-.2,.2,si);K.mt=21;for(const o of[-.17,.17]){K.tubo(P(c-s*.17,0,o),P(c-s*.17,.43,o),.014,.014,4,me);K.tubo(P(b,0,o),P(b,.86,o),.014,.014,4,me)}}
    return}
  const L=(a,h,w=0)=>P(a,h,.1-h*.17+w),ng=[.05,.05,.055],ac=[.5,.5,.52],cu=[[.55,.1,.08],[.08,.26,.46],[.7,.66,.56],[.1,.36,.22],[.75,.5,.1]][hs*5|0];
  for(const c of[-.5,.5]){K.mt=21;for(let i=0;i<14;i++){const a=i/14*6.2832,b=(i+1)/14*6.2832;K.tubo(L(c+Math.cos(a)*.33,.34+Math.sin(a)*.33),L(c+Math.cos(b)*.33,.34+Math.sin(b)*.33),.017,.017,4,ng)}
    for(let i=0;i<4;i++){const a=i*.785+hs;K.tubo(L(c+Math.cos(a)*.32,.34+Math.sin(a)*.32),L(c-Math.cos(a)*.32,.34-Math.sin(a)*.32),.004,.004,3,ac)}K.tubo(L(c,.34,-.035),L(c,.34,.035),.022,.022,5,ac)}
  K.mt=12;for(const[a,b,r]of[[[-.08,.3],[-.2,.8],.017],[[-.2,.8],[.33,.78],.017],[[-.08,.3],[.37,.6],.02],[[-.5,.34],[-.08,.3],.012],[[-.5,.34],[-.2,.8],.011],[[.37,.6],[.33,.78],.019],[[.37,.6],[.5,.34],.013]])K.tubo(L(a[0],a[1]),L(b[0],b[1]),r,r,5,cu);
  K.mt=21;K.tubo(L(.33,.78),L(.31,.9),.012,.012,4,ac);K.tubo(L(.31,.9,-.17),L(.31,.9,.17),.012,.012,5,ac);for(const w of[-.17,.17])K.tubo(L(.31,.9,w*.62),L(.31,.9,w),.017,.017,5,ng);
  K.tubo(L(-.2,.8),L(-.21,.87),.011,.011,4,ac);K.tubo(L(-.33,.875),L(-.1,.885),.05,.028,6,ng,true);K.tubo(L(-.08,.3,-.03),L(-.08,.3,.03),.075,.075,8,ac,true);K.tubo(L(-.08,.3,.03),L(.02,.16,.07),.008,.008,3,ng);K.tubo(L(-.08,.3,-.03),L(-.18,.44,-.07),.008,.008,3,ng)};
HD.calleDet=(K,ch,r,hEd)=>{const lib=(x,z)=>x>1&&z>1&&x<W-2&&z<H-2&&!solid[z*W+x]&&!tc[z*W+x]&&!dk[z*W+x];let nf=0;const mu=new Set;if(typeof MUEB!=='undefined')for(const m of MUEB){mu.add(Math.floor(m[1]/CELL)+Math.floor(m[2]/CELL)*W);HD.mueble(K,m)}
  for(let z=2;z<H-2;z++)for(let x=2;x<W-2;x++){if(!lib(x,z)||mu.has(x+z*W)||'mT'.includes(ch(x,z))&&mapaAct===0)continue;const mx=(x+.5)*CELL,mz=(z+.5)*CELL;
    for(const[d,dx,dz]of[['S',0,-1],['N',0,1],['E',-1,0],['W',1,0]]){if(ch(x+dx,z+dz)!=='#')continue;const k=r(),t=(r()-.5)*1.5,px=mx+dx*.93+(dz?t:0),pz=mz+dz*.93+(dx?t:0),y=sueloEn(mx+dx*.5+(dz?t:0),mz+dz*.5+(dx?t:0));
      if(k<.07){const n=2+(r()*2|0),i0=K.nv();HD.rompe.push({p:[px,y+.2,pz],r:.46,i0,g:y,tp:'bolsa'});for(let i=0;i<n;i++){const bx=px+(dz?(i-.5)*.36:(r()-.5)*.1),bz=pz+(dx?(i-.5)*.36:(r()-.5)*.1),q=.17+r()*.07,c=[[.03,.03,.035],[.05,.06,.05],[.2,.2,.21]][r()*3|0];K.mt=30;let p=[bx,y-.02,bz],w=q*.7;for(const[h,f]of[[.5,1],[1.1,.95],[1.55,.5],[1.8,.12],[2.05,.2]]){const nn=[bx,y+q*h,bz];K.tubo(p,nn,w,q*f,7,c,false,1);p=nn;w=q*f}}HD.rompe[HD.rompe.length-1].i1=K.nv()}
      else if(k<.115){const a=.2+r()*.08,c=[.6,.47,.3],i0=K.nv();K.mt=9;K.caja(px-a,px+a,y-.05,y+a*1.7,pz-a,pz+a,c);if(r()<.6){const b=a*.7,ox=dz?a+b+.05:0,oz=dx?a+b+.05:0;K.caja(px+ox-b,px+ox+b,y-.05,y+b*1.5,pz+oz-b,pz+oz+b,[.55,.43,.28])}HD.rompe.push({p:[px,y+.2,pz],r:.5,i0,i1:K.nv(),g:y,tp:'caja'})}
      else if(k<.15){const i0=K.nv();K.mt=0;K.tubo([px,y-.03,pz],[px,y+.34,pz],.15,.2,9,[.5,.24,.15],false,1);K.mt=28;K.cuad([px-.14,y+.3,pz-.14],[px+.14,y+.3,pz-.14],[px+.14,y+.3,pz+.14],[px-.14,y+.3,pz+.14],[.3,.22,.15],[0,1,0]);HD.pasto(K,px,y+.3,pz,r,6,.42,.24);HD.rompe.push({p:[px,y+.22,pz],r:.27,i0,i1:K.nv(),g:y})}
      else if(k<.175){const c=[[.1,.25,.15],[.25,.27,.3],[.12,.2,.35]][r()*3|0];K.mt=19;K.tubo([px,y-.03,pz],[px,y+.78,pz],.2,.23,12,c,false,1);K.tubo([px,y+.78,pz],[px,y+.84,pz],.25,.24,12,c.map(q=>q*.8),true,1);HD.rompe.push({p:[px,y+.25,pz],r:.3,fijo:1},{p:[px,y+.62,pz],r:.3,fijo:1})}
      else if(k<.2){// tarima apoyada contra la pared
        const i0=K.nv(),wx=mx+dx*1.19,wz=mz+dz*1.19,tx=dz?1:0,tz=dx?1:0,P=(s,t)=>[wx-dx*(.42*(1-t))+tx*(s+(dz?t0:0)),y-.02+t*1.05,wz-dz*(.42*(1-t))+tz*(s+(dx?t0:0))],t0=t,c=[.56,.42,.27],nn=[-dx*.9,.4,-dz*.9];K.mt=9;
        for(let i=0;i<5;i++){const s=-.5+i*.235;K.cuad(P(s,0),P(s+.13,0),P(s+.13,1),P(s,1),c.map(q=>q*(.85+.3*r())),nn)}for(const t of[.08,.5,.92])K.cuad(P(-.5,t-.05),P(.57,t-.05),P(.57,t+.05),P(-.5,t+.05),c.map(q=>q*.7),nn);HD.rompe.push({p:[wx-dx*.25+tx*t0,y+.5,wz-dz*.25+tz*t0],r:.52,i0,i1:K.nv(),g:y,tp:'palet'})}
      else if(k<.22){// garrafa de gas
        const c=[[.75,.6,.12],[.2,.35,.6],[.6,.6,.62]][r()*3|0];K.mt=19;K.tubo([px,y-.03,pz],[px,y+.5,pz],.15,.15,10,c,false,1);K.tubo([px,y+.5,pz],[px,y+.62,pz],.15,.06,10,c,false,1);K.mt=21;K.tubo([px,y+.62,pz],[px,y+.7,pz],.035,.035,6,[.2,.2,.2],true);K.tubo([px,y+.6,pz],[px,y+.72,pz],.11,.11,8,c.map(q=>q*.7),false,1);HD.rompe.push({p:[px,y+.32,pz],r:.26,fijo:1})}
      // farol de pared, del lado de la calle
      if(r()<.085&&nf<60){const bx=x+dx,bz=z+dz,b0=gh[z*W+x],h=hEd(bx,bz);if(h>b0+4.4){nf++;const u=.5+r()*1.4,yy=b0+3.15,A=HD.enPunto(bx,bz,d,u,yy,0),E=HD.enPunto(bx,bz,d,u,yy+.1,.55),F=HD.enPunto(bx,bz,d,u,yy-.12,.55);K.mt=21;K.tubo(A,E,.02,.02,5,[.08,.08,.09]);K.tubo(HD.enPunto(bx,bz,d,u,yy-.3,0),HD.enPunto(bx,bz,d,u,yy+.06,.36),.014,.014,4,[.08,.08,.09]);K.tubo(E,F,.03,.03,6,[.08,.08,.09]);K.mt=31;K.tubo(F,[F[0],F[1]-.26,F[2]],.07,.11,6,[1,.8,.48],true);(HD.faros=HD.faros||[]).push([F[0],F[1]-.2,F[2],1]);HD.fSucio=1;K.mt=21;K.tubo(F,[F[0],F[1]+.04,F[2]],.13,.04,6,[.08,.08,.09],true)}}}}};
HD.luzFaros=()=>{const VN=typeof BR!=='undefined'&&BR.ven||null,Hs=HD.Hs;if(!Hs&&!VN)return;const R=4,X0=VN?VN.x0:0,Z0=VN?VN.z0:0,wc=VN?VN.x1-VN.x0+1:W,hc=VN?VN.z1-VN.z0+1:H,w=wc*R,h=hc*R,t=CELL/R,al=VN?(x,z)=>{const c=(z/R|0)*W+(x/R|0);return bl[c]}:(x,z)=>Hs[((z*SHR/R)|0)*W*SHR+((x*SHR/R)|0)];HD.fw=[X0*CELL,Z0*CELL,wc*CELL,hc*CELL]; // en la isla por zonas, solo la zona cercana
  {const L=new Float32Array(w*h),Rr=Math.ceil(8.5/t),e=new Uint8Array(w*h*4);const L2=new Float32Array(w*h),HA=new Float32Array(w*h),HP=new Float32Array(w*h);let hm=0,hn=0;const casa=(i)=>typeof TRG!=='undefined'&&TRG&&TRG[i]||null;for(const[fx0,fy,fz0,fk,fs]of HD.faros||[]){const mia=casa((fz0/CELL|0)*W+(fx0/CELL|0));const LL=fs?L2:L;let sx=0,sz=0;for(let a=0;a<8;a++){const ca=Math.cos(a*Math.PI/4),sa=Math.sin(a*Math.PI/4);const cx=(fx0+ca*.6)/CELL|0,cz=(fz0+sa*.6)/CELL|0;if(cx<0||cz<0||cx>=W||cz>=H||solid[cz*W+cx]){sx-=ca;sz-=sa}}const sl=Math.hypot(sx,sz),fx=fx0+(sl>.1?sx/sl*.5:0),fz=fz0+(sl>.1?sz/sl*.5:0);hm+=fy;hn++;const px=fx/t-X0*R,pz=fz/t-Z0*R;for(let z=Math.max(0,pz-Rr|0);z<Math.min(h,pz+Rr);z++)for(let x=Math.max(0,px-Rr|0);x<Math.min(w,px+Rr);x++){const dx=(x+.5-px)*t,dz=(z+.5-pz)*t,d2=dx*dx+dz*dz;if(d2>72)continue;let ok=1;const n=Math.ceil(Math.sqrt(d2)/t*1.3);for(let k=1;k<n;k++){const X=X0+((px+(x+.5-px)*k/n)/R|0),Z=Z0+((pz+(z+.5-pz)*k/n)/R|0);if(solid[Z*W+X]&&al((X+.5)*R|0,(Z+.5)*R|0)>fy+.3){ok=0;break}}if(ok){let c=fk/(1+d2*(fs||mia?.55:.2))*(1-d2/72);const su=casa((Z0+(z/R|0))*W+X0+(x/R|0));if(su!==mia)c*=su?.06:.3;LL[z*w+x]+=c;HA[z*w+x]+=c*fy;HP[z*w+x]+=c}}}
    for(let i=0;i<w*h;i++){e[i*4]=clamp(L[i]*.8,0,1)*255;e[i*4+1]=clamp(L2[i]*.8,0,1)*255;e[i*4+2]=clamp(((HP[i]>1e-4?HA[i]/HP[i]:hn?hm/hn:2.5)+2)/14,0,1)*255}if(!HD.lm)HD.lm=gl.createTexture();gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,HD.lm);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,e);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v)}
  gl.activeTexture(gl.TEXTURE0)};
HD.fruta=(K,x0,x1,z0,z1,y,c,r)=>{K.mt=9;K.caja(x0-.03,x1+.03,y,y+.1,z0-.03,z1+.03,[.5,.38,.24]);K.mt=21;for(let a=x0+.07;a<x1;a+=.14)for(let b=z0+.07;b<z1;b+=.14){const q=.062+r()*.012,X=a+(r()-.5)*.03,Z=b+(r()-.5)*.03,Y=y+.13+r()*.05,k=c.map(v=>v*(.75+r()*.4));let p=[X,Y-q,Z],w=.02;K.mt=0;for(const[h,f]of[[-.5,.86],[.35,.93],[.85,.5],[1,.05]]){const n=[X,Y+q*h,Z];K.tubo(p,n,w,q*f,7,k,h===1,1);p=n;w=q*f}}};

HD.sinCanto=(x,z)=>{const i=z*W+x;for(const[a,b]of[[0,1],[1,0],[0,-1],[-1,0]]){const j=(z+b)*W+x+a;if(solid[j]||ac[j]!==ac[i]||Math.abs(gb[j]-gb[i])>.01)return false}return true};
HD.calco=(K,tp,cx,cz,w,h,rot,c)=>{const nx=Math.max(1,Math.ceil(w/.5)),nz=Math.max(1,Math.ceil(h/.5)),co=Math.cos(rot),si=Math.sin(rot),P=(i,j)=>{const a=(i/nx-.5)*w,b=(j/nz-.5)*h,x=cx+a*co-b*si,z=cz+a*si+b*co,y=sueloEn(x,z)+.012+(HD.cy||0),n=[sueloEn(x-.1,z)-sueloEn(x+.1,z),.2,sueloEn(x,z-.1)-sueloEn(x,z+.1)],l=Math.hypot(...n);return[[x,y,z],n.map(q=>q/l),tp+.01+.98*i/nx,j/nz]};
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const q=P(i+a,j+b);K.dec.push(...q[0],...c,27,...q[1],q[2],q[3])}};
HD.sueloDet=(K,ch,r,solo)=>{const am=[.8,.62,.12],bl=[.78,.77,.72],lib=(x,z)=>x>0&&z>0&&x<W-1&&z<H-1&&!solid[z*W+x]&&!tc[z*W+x]&&!dk[z*W+x];
  // borde pintado de cada zona y su letra
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const c=ch(x,z);if(c!=='A'&&c!=='B')continue;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const o=ch(x+dx,z+dz);if(o===c||'#P'.includes(o)||solid[(z+dz)*W+x+dx]&&o!=='c'&&o!=='b'&&o!=='p'&&o!=='v')continue;let dentro=false;if('cbpvtf'.includes(o)){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(ch(x+dx+a,z+dz+b)===c&&(a!==-dx||b!==-dz))dentro=true}if(dentro)continue;
      HD.calco(K,0,(x+.5+dx*.455)*CELL,(z+.5+dz*.455)*CELL,dx?.13:CELL*1.0,dx?CELL*1.0:.13,0,c==='A'?am:bl)}}
  // identidad de cada zona: dibujo pintado en el piso según el lugar (cancha, piazza, mercado, muelle de carga...). Solo pintura: no cambia choques ni tiros
  try{HD.cy=-.005;const PZ=[['anillos','rosa'],['lotes','anillos'],['damero','franjas'],['franjas','lotes'],['rosa','anillos'],['bandas','rosa'],['cancha','anillos'],['marcoR','anillos']][mapaAct]||[];
    'AB'.split('').forEach((q,qi)=>{const tp=PZ[qi];if(!tp)return;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,sx=0,sz=0,n=0;for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(ch(x,z)===q){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);sx+=x+.5;sz+=z+.5;n++}if(!n)return;
      const X0=x0*CELL+.35,X1=(x1+1)*CELL-.35,Z0=z0*CELL+.35,Z1=(z1+1)*CELL-.35,CX=sx/n*CELL,CZ=sz/n*CELL,en=(x,z)=>ch(Math.floor(x/CELL),Math.floor(z/CELL))===q;
      const lin=(ax,az,bx,bz,t,c)=>{const L=Math.hypot(bx-ax,bz-az);if(L<.05)return;const m=Math.max(1,Math.ceil(L/.9)),an=Math.atan2(bz-az,bx-ax);for(let i=0;i<m;i++){const u=(i+.5)/m,mx=ax+(bx-ax)*u,mz=az+(bz-az)*u;if(en(mx,mz)&&en(ax+(bx-ax)*(i/m),az+(bz-az)*(i/m))&&en(ax+(bx-ax)*((i+1)/m),az+(bz-az)*((i+1)/m)))HD.calco(K,0,mx,mz,L/m+.03,t,an,c)}};
      const aro=(cx,cz,R,t,c,k)=>{k=k||Math.max(14,Math.round(R*7));for(let i=0;i<k;i++){const a=i/k*6.2832,b=(i+1)/k*6.2832;lin(cx+Math.cos(a)*R,cz+Math.sin(a)*R,cx+Math.cos(b)*R,cz+Math.sin(b)*R,t,c)}};
      const rect=(a,b,c2,d,t,c)=>{lin(a,b,c2,b,t,c);lin(c2,b,c2,d,t,c);lin(c2,d,a,d,t,c);lin(a,d,a,b,t,c)};
      const RM=Math.min(X1-X0,Z1-Z0)/2,bl=[.86,.85,.8],pi=mapaAct===7?[.78,.6,.22]:[.44,.3,.24],os=[.23,.24,.25],am=[.86,.66,.1],oro=[.78,.6,.22];
      if(tp==='cancha'){rect(X0,Z0,X1,Z1,.11,bl);const lx=X1-X0>Z1-Z0;if(lx){lin(CX,Z0,CX,Z1,.11,bl);for(const[e,s]of[[X0,1],[X1,-1]])rect(e,CZ-2.6,e+s*2.2,CZ+2.6,.11,bl)}else{lin(X0,CZ,X1,CZ,.11,bl);for(const[e,s]of[[Z0,1],[Z1,-1]])rect(CX-2.6,e,CX+2.6,e+s*2.2,.11,bl)}aro(CX,CZ,Math.min(1.9,RM*.5),.11,bl);aro(CX,CZ,.14,.14,bl,6)}
      else if(tp==='anillos'){for(const f of[.3,.62,.94])aro(CX,CZ,RM*f,.17,pi);for(let i=0;i<8;i++){const a=i*.7854+.39;lin(CX+Math.cos(a)*RM*.3,CZ+Math.sin(a)*RM*.3,CX+Math.cos(a)*RM*.94,CZ+Math.sin(a)*RM*.94,.13,pi)}}
      else if(tp==='rosa'){const c1=[.62,.3,.2],c2=[.84,.78,.64];aro(CX,CZ,RM*.9,.14,c2);aro(CX,CZ,RM*.8,.07,c1);for(let i=0;i<16;i++){const a=i*.3927,R=(i%4===0?.78:i%2===0?.56:.36)*RM,w=.5*RM*.16,ax=CX+Math.cos(a)*R,az=CZ+Math.sin(a)*R;for(const sg of[-1,1]){const b=a+sg*1.5708;lin(CX+Math.cos(b)*w,CZ+Math.sin(b)*w,ax,az,.09,i%2?c2:c1)}}}
      else if(tp==='damero'){const t=.8;for(let z=Z0;z<Z1-t*.5;z+=t)for(let x=X0;x<X1-t*.5;x+=t){if((Math.round((x-X0)/t)+Math.round((z-Z0)/t))%2)continue;if(en(x+.1,z+.1)&&en(x+t-.1,z+t-.1)&&en(x+t-.1,z+.1)&&en(x+.1,z+t-.1))HD.calco(K,0,x+t/2,z+t/2,t,t,0,os)}}
      else if(tp==='franjas'){const pa=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),m=Math.floor(L/.55),ux=(bx-ax)/L,uz=(bz-az)/L;for(let i=0;i<m;i++){const px=ax+ux*(i+.5)*.55,pz=az+uz*(i+.5)*.55,d=.33;lin(px-(ux+uz)*d*.7,pz-(uz-ux)*d*.7,px+(ux+uz)*d*.7,pz+(uz-ux)*d*.7,.17,i%2?os:am)}};pa(X0+.3,Z0+.3,X1-.3,Z0+.3);pa(X1-.3,Z0+.3,X1-.3,Z1-.3);pa(X1-.3,Z1-.3,X0+.3,Z1-.3);pa(X0+.3,Z1-.3,X0+.3,Z0+.3);rect(X0+.75,Z0+.75,X1-.75,Z1-.75,.1,am)}
      else if(tp==='lotes'){const a=2.4,b=3.2;for(let z=Z0+.3;z+b<Z1;z+=b+1.3)for(let x=X0+.3;x+a<X1;x+=a+.5){for(const[p,q2,r2,s2]of[[x,z,x+a,z],[x+a,z,x+a,z+b],[x+a,z+b,x,z+b],[x,z+b,x,z]]){const L=Math.hypot(r2-p,s2-q2),m=Math.round(L/.5);for(let i=0;i<m;i+=2)lin(p+(r2-p)*i/m,q2+(s2-q2)*i/m,p+(r2-p)*(i+1)/m,q2+(s2-q2)*(i+1)/m,.09,bl)}}}
      else if(tp==='bandas'){const cs=[[.66,.24,.2],[.78,.6,.2],[.2,.52,.54],[.7,.38,.5],[.26,.4,.62]];let k=0;for(let d=.5;d<RM*.42&&k<4;d+=.46,k++)rect(X0+d,Z0+d,X1-d,Z1-d,.2,cs[k%cs.length])}
      else if(tp==='marco'||tp==='marcoR'){rect(X0+.25,Z0+.25,X1-.25,Z1-.25,.16,oro);rect(X0+.6,Z0+.6,X1-.6,Z1-.6,.06,oro);if(tp==='marcoR'){aro(CX,CZ,RM*.45,.12,oro);for(let i=0;i<12;i++){const a=i*.5236;lin(CX+Math.cos(a)*RM*.5,CZ+Math.sin(a)*RM*.5,CX+Math.cos(a)*RM*.78,CZ+Math.sin(a)*RM*.78,.09,oro)}}else{rect(CX-1.5,CZ-.7,CX+1.5,CZ+.7,.1,oro);lin(CX-1.5,CZ,CX+1.5,CZ,.06,oro);for(const s of[-1,1])lin(CX+s*2.2,CZ-1.6,CX+s*2.2,CZ+1.6,.08,oro)}}})}catch(e){}finally{HD.cy=0}
  for(const q of'AB'){const l=[];for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++)if(ch(x,z)===q&&ch(x+1,z)===q&&ch(x,z+1)===q&&ch(x+1,z+1)===q)l.push([x+1,z+1]);if(!l.length)continue;const m=centros[q];l.sort((a,b)=>Math.hypot(a[0]-m[0],a[1]-m[1])-Math.hypot(b[0]-m[0],b[1]-m[1]));HD.calco(K,q==='A'?1:2,l[0][0]*CELL,l[0][1]*CELL,3.6,3.6,mapaAct===1?Math.PI/2:0,q==='A'?am:bl)}
  if(solo)return;
  for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){if(!lib(x,z))continue;const c=ch(x,z),i=z*W+x,mx=(x+.5)*CELL,mz=(z+.5)*CELL,calle=!ve[i]&&c!=='g'&&c!=='m'&&!(c==='T'&&mapaAct===0),of=()=>(r()-.5)*1.3;
    if(calle&&HD.sinCanto(x,z)){const k=r();if(k<.05)HD.calco(K,3,mx+of()*.5,mz+of()*.5,.72,.72,r()*3,bl);else if(k<.12)HD.calco(K,5,mx+of()*.6,mz+of()*.6,.9+r()*.7,.8+r()*.6,r()*3,bl)}
    if(calle&&r()<.12)for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]])if(ve[(z+dz)*W+x+dx]&&!solid[(z+dz)*W+x+dx]){HD.calco(K,4,mx+dx*.96,mz+dz*.96,dx?.34:.7,dx?.7:.34,0,bl);break}
    if(c!=='m'&&HD.sinCanto(x,z)&&r()<.05)HD.calco(K,6,mx+of(),mz+of(),.2,.28,r()*6,bl);
    let t=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]])if(ch(x+a,z+b)==='t')t=1;if(t&&mapaAct!==0&&HD.sinCanto(x,z))for(let k=0;k<4;k++){const q=r();HD.calco(K,7,mx+of()*1.6,mz+of()*1.6,.1+r()*.05,.1+r()*.05,r()*6,[.3+q*.35,.2+q*.12,.05])}}};
HD.cantero=(K,x,y,z)=>{const e=.62,c=[.62,.6,.56];K.mt=8;K.caja(x-e,x+e,y-.3,y+.1,z-e,z-e+.13,c);K.caja(x-e,x+e,y-.3,y+.1,z+e-.13,z+e,c);K.caja(x-e,x-e+.13,y-.3,y+.1,z-e+.13,z+e-.13,c);K.caja(x+e-.13,x+e,y-.3,y+.1,z-e+.13,z+e-.13,c);K.mt=28;K.cuad([x-e,y+.05,z-e],[x+e,y+.05,z-e],[x+e,y+.05,z+e],[x-e,y+.05,z+e],[.3,.22,.15],[0,1,0])};
HD.fuente=(K,x,y,z)=>{const a=1.05,p=[.72,.7,.66],q=[.62,.6,.56];K.mt=8;K.caja(x-a,x+a,y-.4,y+.1,z-a,z+a,q);for(const[x0,x1,z0,z1]of[[-a,a,-a,-a+.2],[-a,a,a-.2,a],[-a,-a+.2,-a+.2,a-.2],[a-.2,a,-a+.2,a-.2]]){K.caja(x+x0,x+x1,y+.1,y+.54,z+z0,z+z1,p)}for(const[x0,x1,z0,z1]of[[-a-.05,a+.05,-a-.05,-a+.25],[-a-.05,a+.05,a-.25,a+.05],[-a-.05,-a+.25,-a+.25,a-.25],[a-.25,a+.05,-a+.25,a-.25]])K.caja(x+x0,x+x1,y+.52,y+.61,z+z0,z+z1,[.8,.78,.73]);
  K.mt=26;K.cuad([x-a+.2,y+.44,z-a+.2],[x+a-.2,y+.44,z-a+.2],[x+a-.2,y+.44,z+a-.2],[x-a+.2,y+.44,z+a-.2],[1,1,1],[0,1,0]);K.mt=8;const t=(y0,y1,r0,r1,tp)=>K.tubo([x,y+y0,z],[x,y+y1,z],r0,r1,14,p,tp);t(.1,.5,.24,.2);t(.5,.95,.13,.1);t(.95,1.08,.12,.5);t(1.08,1.14,.52,.52);K.mt=26;K.tubo([x,y+1.1,z],[x,y+1.12,z],.47,.47,14,[1,1,1],true);K.mt=8;t(1.1,1.45,.09,.06);t(1.45,1.52,.07,.2);t(1.52,1.72,.13,.02,true)};
HD.calcos=()=>{if(!HD.nDec)return;gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1.5,-3);gl.drawArrays(gl.TRIANGLES,nMapa,HD.nDec);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.disable(gl.BLEND)};
// ── Vidriera: cada skin de la tienda se ve viva
HD.vit=[];HD.vk=0;
HD.mini=(o)=>{const W2=o.c.width,H2=o.c.height,c0=[cam.x,cam.y,cam.z];if(cv.width<W2||cv.height<H2)return;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W2,H2);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,W2,H2);gl.clearColor(.085,.1,.15,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);HD.enHdr=false;
  if(o.arma){const k='halcon',a=PJ.arm.a[k],L=-a.boca[2]+a.atras,D=Math.max(L/(W2/H2),(a.alto-a.bajo))*1.12/(2*Math.tan(.1)),q=qMul([Math.sin(.06),0,0,Math.cos(.06)],qYaw(Math.PI/2+Math.sin(tiempoTot*.7+o.i)*.38)),v=qVec(q,[0,(a.alto+a.bajo)/2,(a.boca[2]+a.atras)/2]);HD.solF=HD.LA;HD.pone(3);vpAct=perspectiva(.2,W2/H2,.05,60);pintarArma(k,q,[-v[0],-v[1],-D-v[2]],null,1.6,{cam:[0,0,0],L:[-.35,.7,.62],up:[0,1,0]},false,o.i)}
  else{const Z=SKINS_P[o.i];if(!Z.mod||mxDe(o.i)){if(!o.e){const e=o.e=nuevoEnte('','T');e.at=ATUENDOS.T[0];e.skp=o.i;e.inv[1]=inst('halcon');e.inv[1].sk=0;e.cur=1;e.foto=true;e.an=nuevaAnim();e.x=e.z=e.y=0}o.e.equipo=Math.floor(tiempoTot/4+o.i*.5)%2?'D':'T';o.e.yaw=tiempoTot*.7+o.i;HD.solF=HD.LR;cam.x=0;cam.y=1;cam.z=-4.3;HD.pone(2);vpAct=mult(perspectiva(.44,W2/H2,.1,50),vista(0,1,-4.3,Math.PI,-.01));usar(bufCubo);const d=dtDib;dtDib=Math.min(.2,tiempoTot-(o.t||tiempoTot));o.t=tiempoTot;dibujarPersonaje(o.e);dtDib=d}}
  gl.disable(gl.SCISSOR_TEST);[cam.x,cam.y,cam.z]=c0;HD.pone(0);usar(bufCubo);o.c.getContext('2d').drawImage(cv,0,cv.height-H2,W2,H2,0,0,W2,H2)};
HD.vidriera=()=>{if(!V2||enJuego||!HD.vit.length||!PJ.listo||$('panTienda').classList.contains('oculto')&&$('panPase').classList.contains('oculto'))return;let n=0;for(let k=0;k<HD.vit.length&&n<(HD.cal?3:2);k++){const o=HD.vit[HD.vk=(HD.vk+1)%HD.vit.length];if(!o.c.isConnected)continue;const b=o.c.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight)continue;HD.mini(o);n++}};

// malla de cada arma con la distancia a sus filos y la cara vecina, para redondearlos y gastarlos en el dibujo
HD.filo=(a,R)=>{const v=bytes64(a.v,Uint8Array),dv=new DataView(v.buffer),s8=new Int8Array(v.buffer),ix=bytes64(a.i,Uint16Array),nt=ix.length/3,nv=v.length/12,id=new Int32Array(nv),mp=new Map(),X=new Float32Array(nv*3);
  for(let i=0;i<nv;i++){let k=0;for(let c=0;c<3;c++){const q=dv.getInt16(i*12+c*2,true);X[i*3+c]=q/32767*R;k=k*16384+Math.round((q+32768)/6)}let j=mp.get(k);if(j===undefined){j=mp.size;mp.set(k,j)}id[i]=j}
  const M=mp.size,E=new Map();for(let t=0;t<nt;t++)for(let e=0;e<3;e++){const p=id[ix[t*3+e]],q=id[ix[t*3+(e+1)%3]],k=Math.min(p,q)*M+Math.max(p,q),l=E.get(k);if(l===undefined)E.set(k,t);else E.set(k,[Array.isArray(l)?l[0]:l,t])}
  const b=new ArrayBuffer(nt*120),d=new DataView(b),u8=new Uint8Array(b),i8=new Int8Array(b),P=i=>[X[i*3],X[i*3+1],X[i*3+2]],nr=t=>{const n=[0,0,0];for(let k=0;k<3;k++)for(let c=0;c<3;c++)n[c]+=s8[ix[t*3+k]*12+8+c];const l=Math.hypot(...n)||1;return n.map(q=>q/l)};
  for(let t=0;t<nt;t++){const I=[ix[t*3],ix[t*3+1],ix[t*3+2]],p=I.map(P),N=nr(t),ds=[],ns=[];for(let e=0;e<3;e++){const A=p[e],B=p[(e+1)%3],C=p[(e+2)%3],ab=sum(B,A,-1),ac=sum(C,A,-1),cr=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],h=Math.hypot(...cr)/(Math.hypot(...ab)||1);const q=id[I[e]],w=id[I[(e+1)%3]],l=E.get(Math.min(q,w)*M+Math.max(q,w));let duro=false,O=N,cx=0;
      if(Array.isArray(l)){const o=l[0]===t?l[1]:l[0];O=nr(o);if(N[0]*O[0]+N[1]*O[1]+N[2]*O[2]<.94){duro=true;let g=[0,0,0];for(let k=0;k<3;k++)g=sum(g,P(ix[o*3+k]),1/3);const f=sum(g,A,-1);cx=f[0]*N[0]+f[1]*N[1]+f[2]*N[2]<-1e-6?1:0}}
      ds.push(duro?h:-1);ns.push([...O,cx])}
    for(let k=0;k<3;k++){const o=(t*3+k)*40,q=I[k]*12;for(let c=0;c<6;c++)u8[o+c]=v[q+c];u8[o+8]=v[q+6];u8[o+9]=v[q+7];for(let c=0;c<4;c++)u8[o+12+c]=v[q+8+c];for(let e=0;e<3;e++){d.setFloat32(o+16+e*4,ds[e]<0?1:k===(e+2)%3?ds[e]:0,true);for(let c=0;c<4;c++)i8[o+28+e*4+c]=Math.round(ns[e][c]*127)}}}
  a.vh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a.vh);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);
  {const T=[];let S=0;for(let t=0;t<nt;t++){if(v[ix[t*3]*12+6]>.5)continue;const p=[0,1,2].map(k=>P(ix[t*3+k])),A=sum(p[1],p[0],-1),B=sum(p[2],p[0],-1);S+=Math.hypot(A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]);T.push([S,p,t])}a.mues=[];let j=0;for(let i=0;i<1400&&T.length;i++){const s=(i+.5)/1400*S;while(T[j][0]<s)j++;let u=(i*.618034)%1,w=(i*.754878)%1;if(u+w>1){u=1-u;w=1-w}const p=T[j][1];a.mues.push({p:[0,1,2].map(c=>p[0][c]+(p[1][c]-p[0][c])*u+(p[2][c]-p[0][c])*w),n:nr(T[j][2])})}}};
HD.pintaFilo=(a,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,a.vh);for(let i=1;i<8;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.SHORT,true,40,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,40,8);gl.vertexAttribPointer(2,3,gl.BYTE,true,40,12);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,true,40,15);gl.vertexAttribPointer(4,3,gl.FLOAT,false,40,16);for(let e=0;e<3;e++)gl.vertexAttribPointer(5+e,4,gl.BYTE,true,40,28+e*4);gl.drawArrays(gl.TRIANGLES,0,n);for(let i=4;i<8;i++)gl.disableVertexAttribArray(i)};
// equipo modelado a medida de cada cuerpo: portacargadores, radio, mochila, pistolera y rodilleras
HD.equipo=(m,r,p,ix)=>{const R=m.R,q=PJ.anim.i,re=m.rest,S={chaleco:[],correaje:[],base:[]},pt=[];for(const n of['chaleco','correaje']){const[a,c]=r.parts[n],s=new Set;for(let k=a;k<a+c;k++)s.add(ix[k]);pt[n]=[...s].map(i=>[p[i*3]/32767*R,p[i*3+1]/32767*R,p[i*3+2]/32767*R])}
  const cu=[];if(m.pf)for(let i=0;i<m.pf.length;i+=3)cu.push([m.pf[i]/32767*R,m.pf[i+1]/32767*R,m.pf[i+2]/32767*R]);
  const ext=(L,x,y,e,sg,rx=.07,ry=.06)=>{let v=null;for(const o of L)if(Math.abs(o[e===0?2:0]-x)<rx&&Math.abs(o[1]-y)<ry&&(v===null||o[e]*sg>v*sg))v=o[e];return v};
  const V=(l,o,n,mt,b)=>l.push([o,n,mt,b]);
  const caj=(l,c,h,b,mt,hu,gx=0)=>{b=Math.min(b*2.4,Math.min(h[0],h[1],h[2])*.6);const co=Math.cos(gx),si=Math.sin(gx),T=o=>[c[0]+o[0],c[1]+o[1]*co-o[2]*si,c[2]+o[1]*si+o[2]*co],G=n=>[n[0],n[1]*co-n[2]*si,n[1]*si+n[2]*co],f=(P,n)=>{const g=G(n);for(let k=1;k<P.length-1;k++)for(const o of[P[0],P[k],P[k+1]])V(l,T(o),g,mt,hu)},k=1/Math.SQRT2,t=1/Math.sqrt(3);
    for(let a=0;a<3;a++){const u=(a+1)%3,v=(a+2)%3;for(const s of[-1,1]){const n=[0,0,0];n[a]=s;const Q=(x,y)=>{const o=[0,0,0];o[a]=s*h[a];o[u]=x*(h[u]-b);o[v]=y*(h[v]-b);return o};f([Q(-1,-1),Q(1,-1),Q(1,1),Q(-1,1)],n);
        for(const z of[-1,1]){const N=[0,0,0];N[a]=s*k;N[u]=z*k;const E=(w,j)=>{const o=[0,0,0];o[a]=s*(j?h[a]:h[a]-b);o[u]=z*(j?h[u]-b:h[u]);o[v]=w*(h[v]-b);return o};f([E(-1,1),E(1,1),E(1,0),E(-1,0)],N)}}}
    for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])f([[x*h[0],y*(h[1]-b),z*(h[2]-b)],[x*(h[0]-b),y*h[1],z*(h[2]-b)],[x*(h[0]-b),y*(h[1]-b),z*h[2]]],[x*t,y*t,z*t])};
  // bulto blando (superelipsoide): para bolsas y mochilas, que no son cajas
  const bol=(l,c,h,mt,hu,e=.55,nu=10,nv=7)=>{const sp=(x,q)=>Math.sign(x)*Math.pow(Math.abs(x),q),pt=(u,v)=>{const cu=Math.cos(u),su=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);return[[c[0]+h[0]*sp(cv,e)*sp(cu,e),c[1]+h[1]*sp(sv,e),c[2]+h[2]*sp(cv,e)*sp(su,e)],(()=>{const n=[sp(cv,2-e)*sp(cu,2-e)/h[0],sp(sv,2-e)/h[1],sp(cv,2-e)*sp(su,2-e)/h[2]],k=Math.hypot(...n)||1;return n.map(q=>q/k)})()]};
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u0=i/nu*6.2832,u1=(i+1)/nu*6.2832,v0=-1.5708+j/nv*3.1416,v1=-1.5708+(j+1)/nv*3.1416,A=pt(u0,v0),B=pt(u1,v0),C=pt(u1,v1),D=pt(u0,v1);for(const q of[A,C,B,A,D,C])V(l,q[0],q[1],mt,hu)}};
  const tub=(l,a,b,ra,mt,hu)=>{const K={mt:0},v=[],k=HD.kit(v,null);k.tubo(a,b,ra,ra*.7,6,[1,1,1],true,1);for(let i=0;i<v.length;i+=12)V(l,[v[i],v[i+1],v[i+2]],[v[i+7],v[i+8],v[i+9]],mt,hu)};
  const S1=re[q.Spine1],S2=re[q.Spine2];
  for(const n of['chaleco','correaje']){const L=pt[n],l=S[n],y1=S1[1]-.03,zb=ext(L,0,S2[1]-.03,2,1,.09,.1);
    if(n==='chaleco')for(const x of[-.088,0,.088]){const z=ext(L,x,y1,2,-1)??-.17;caj(l,[x,y1,z-.012],[.037,.072,.021],.007,1,q.Spine1,.05);caj(l,[x,y1+.056,z-.018],[.039,.024,.023],.007,0,q.Spine1,.05);caj(l,[x,y1+.03,z-.041],[.006,.016,.003],.002,5,q.Spine1,.05)}
    {const y=S2[1]+.055,x=-.1,z=ext(L,x,y,2,-1)??-.14;caj(l,[x,y,z-.012],[.025,.052,.018],.006,5,q.Spine2);tub(l,[x-.014,y+.05,z-.012],[x-.018,y+.135,z-.006],.004,5,q.Spine2)}
    if(n==='chaleco'){const x=.07,y=S2[1]+.045,z=ext(L,x,y,2,-1)??-.14;caj(l,[x,y,z-.007],[.05,.032,.012],.006,1,q.Spine2)}
    if(zb!==null){const y=S1[1]-.02,z1=ext(L,0,y,2,1,.09,.08);if(z1!==null){bol(l,[0,y-.005,z1+.018],[.092,.052,.036],1,q.Spine1,.6);bol(l,[0,y+.03,z1+.03],[.094,.022,.03],1,q.Spine1,.7);caj(l,[0,y+.01,z1+.056],[.012,.012,.004],.002,5,q.Spine1)}
      // bolsa de agua en la parte alta de la espalda: rompe la placa lisa del chaleco. Va pegada al cuerpo y no pasa de 6 cm de espesor
      if(n==='chaleco'){const y2=S2[1]+.035,z2=ext(L,0,y2,2,1,.09,.08);if(z2!==null){bol(l,[0,y2,z2+.016],[.06,.1,.036],1,q.Spine2,.62);caj(l,[0,y2-.03,z2+.05],[.04,.007,.004],.003,5,q.Spine2);caj(l,[0,y2+.035,z2+.049],[.036,.007,.004],.003,5,q.Spine2);tub(l,[.035,y2+.09,z2+.03],[.06,y2+.15,z2-.01],.006,5,q.Spine2)}}}}
  {const L=cu,l=S.base;for(const[lado,sg]of[['Right',1],['Left',-1]]){const u=re[q[lado+'UpLeg']],k=re[q[lado+'Leg']],bl=q[lado+'Leg'],bu=q[lado+'UpLeg'];const zk=ext(L,k[0],k[1]+.01,2,-1,.05,.05);if(zk!==null){caj(l,[k[0],k[1]-.03,zk+.006],[.046,.058,.014],.012,5,bl);caj(l,[k[0],k[1]-.03,zk-.006],[.03,.038,.008],.006,2,bl)}
      const y=u[1]-.2,cx=(u[0]+k[0])/2,xe=ext(L,u[2],y,0,sg,.06,.05);if(xe!==null)if(sg>0){caj(l,[xe+.012,y,u[2]],[.017,.085,.04],.009,5,bu);caj(l,[xe+.014,y+.1,u[2]+.018],[.012,.036,.019],.006,5,bu,-.3)}else caj(l,[xe-.014,y+.02,u[2]],[.022,.062,.052],.012,1,bu)}}
  const tot=[];r.eq={};for(const n in S){r.eq[n]=[tot.length,S[n].length];tot.push(...S[n])}const b=new ArrayBuffer(tot.length*28),d=new DataView(b);tot.forEach(([o,n,mt,h],i)=>{const k=i*28;for(let c=0;c<3;c++){d.setInt16(k+c*2,clamp(o[c]/R,-1,1)*32767,true);d.setInt8(k+8+c,n[c]*127)}d.setUint16(k+12,(mt+.5)/8*65535,true);d.setUint16(k+14,32768,true);d.setUint8(k+16,h);d.setUint8(k+20,255)});
  r.eb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,r.eb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);m.pf=null};
HD.pintaEquipo=(r,l)=>{if(!r.eq)return;gl.bindBuffer(gl.ARRAY_BUFFER,r.eb);gl.vertexAttribPointer(0,3,gl.SHORT,true,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,28,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,28,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,20);for(const n of['base',l.includes('chaleco')?'chaleco':l.includes('correaje')?'correaje':null])if(n&&r.eq[n][1])gl.drawArrays(gl.TRIANGLES,r.eq[n][0],r.eq[n][1])};

// esculturas: se bajan cuando alguien las usa
HD.E={};HD.pideEsc=k=>{if(HD.E[k])return;HD.E[k]=1;fetch('esc/'+k+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{const x={R:d.R,ni:d.ni,vb:gl.createBuffer(),ib:gl.createBuffer(),ca:d.ca||1};gl.bindBuffer(gl.ARRAY_BUFFER,x.vb);gl.bufferData(gl.ARRAY_BUFFER,bytes64(d.v,Uint8Array),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bytes64(d.i,Uint16Array),gl.STATIC_DRAW);{const V=bytes64(d.v,Uint8Array),I=bytes64(d.i,Uint16Array),A=PJ.anim&&PJ.anim.i,o=[];if(A)for(let t=0;t+2<I.length;t+=3){let si=1;for(let q=0;q<3&&si;q++){const b=I[t+q]*24;let m=0;for(let c=1;c<4;c++)if(V[b+20+c]>V[b+20+m])m=c;const h=V[b+16+m];if(h!==A.LeftForeArm&&h!==A.RightForeArm)si=0}if(si)o.push(I[t],I[t+1],I[t+2])}
    if(o.length){x.fa=o.length;x.fi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.fi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(o),gl.STATIC_DRAW)}}usar(bufCubo);HD.E[k]=x}).catch(()=>{setTimeout(()=>{HD.E[k]=0},8000)})};
HD.escDe=sk=>{const Z=sk&&SKINS_P[sk];if(!Z||!Z.e)return null;const x=HD.E[Z.e];if(x&&x.vb)return x;HD.pideEsc(Z.e);return null};
HD.atrEsc=x=>{gl.bindBuffer(gl.ARRAY_BUFFER,x.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.ib);gl.vertexAttribPointer(0,3,gl.SHORT,true,24,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,8);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,24,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,24,20)};
HD.pintaEsc=(x,X,Y,Z,yaw,eq,fa)=>{const p=HD.P.esc,U=p.U;gl.useProgram(p);gl.uniformMatrix4fv(U.uVP,false,vpAct);gl.uniform4fv(U.uQ,QB);gl.uniform4fv(U.uB,TB);gl.uniform4f(U.uO,X,Y,Z,yaw);gl.uniform1f(U.uR0,x.R);if(U.uCp)gl.uniform3f(U.uCp,HD.capD?0:clamp(.93-PB[1],0,.55),Math.min(.14,(HD.capV||0)*.017),tiempoTot);HD.capV=0;HD.capD=0;const q=eq==='T'?[.4,.1,.075]:[.085,.17,.33];gl.uniform3f(U.uE,q[0],q[1],q[2]);HD.atrEsc(x);if(fa)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.fi);gl.drawElements(gl.TRIANGLES,fa?x.fa:x.ni,gl.UNSIGNED_SHORT,0)};

// ── skins de arma con forma propia: piezas que crecen de la superficie de cada arma
HD.TEMA={cristal:{c:[[.05,.02,.12],[.36,.2,.62]],m:.1,l:.25,b:1.4},hielo:{c:[[.12,.22,.3],[.62,.78,.86]],m:.1,l:.06,b:1.5},espinas:{c:[[.16,.12,.08],[.55,.48,.36]],m:0,l:0,b:.2},craneos:{c:[[.05,.035,.025],[.55,.49,.38]],m:0,l:0,b:.2},dragon:{c:[[.03,.045,.03],[.17,.21,.12]],m:.35,l:0,b:.5},engranajes:{c:[[.16,.09,.03],[.5,.33,.12]],m:1,l:0,b:.2},alambre:{c:[[.1,.085,.075],[.4,.38,.36]],m:.9,l:0,b:.2},magma:{c:[[.035,.03,.03],[1.,.24,.02]],m:0,l:1.1,b:.1},tentaculos:{c:[[.05,.03,.045],[.3,.17,.22]],m:.1,l:0,b:1.1},aracnido:{c:[[.05,.02,.025],[.3,.12,.1]],m:.4,l:0,b:.8},vanguardia:{c:[[.03,.033,.04],[.95,.6,.17]],m:.7,l:.3,b:.7}};
HD.adorno=(k,te)=>{const a=PJ.arm.a[k],K=a.ador||(a.ador={});if(K[te])return K[te];if(!a.mues)return null;if(te==='craneos'&&!HD.embl){if(HD.embl===undefined){HD.embl=null;fetch('esc/emblema.json').then(r=>r.json()).then(d=>HD.embl=d).catch(()=>{})}return null}
  let sd=7;for(const c of k+te)sd=sd*31+c.charCodeAt(0)>>>0;const az=()=>{sd=sd*1664525+1013904223>>>0;return sd/4294967296},V=[],R=PJ.arm.R,L=Math.max(.12,-a.boca[2]+a.atras),es=clamp(L/.8,.45,1.1);
  const no=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mu=(v,k)=>v.map(q=>q*k),pt=(p,n,o)=>V.push([p,n,o]);
  const tri=(A,B,C,o)=>{const n=no(cr(sum(B,A,-1),sum(C,A,-1)));pt(A,n,o[0]);pt(B,n,o[1]);pt(C,n,o[2])};
  const tubo=(P,r,m=6,o0=.15,o1=1,liso=1)=>{const an=[];for(let i=0;i<P.length;i++){const d=no(sum(P[Math.min(i+1,P.length-1)],P[Math.max(i-1,0)],-1));let u=i?an[i-1][0]:cr(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]);u=no(sum(u,d,-(u[0]*d[0]+u[1]*d[1]+u[2]*d[2])));an.push([u,cr(d,u),P[i],r[i]])}
    const q=(i,j)=>{const[u,w,p,rr]=an[i],t=j/m*6.2832,n=sum(mu(u,Math.cos(t)),w,Math.sin(t));return[sum(p,n,rr),n,o0+(o1-o0)*i/(P.length-1)]};
    for(let i=0;i<P.length-1;i++)for(let j=0;j<m;j++){const A=q(i,j),B=q(i,j+1),C=q(i+1,j+1),D=q(i+1,j);if(liso){pt(...A);pt(...B);pt(...C);pt(...A);pt(...C);pt(...D)}else{tri(A[0],B[0],C[0],[A[2],B[2],C[2]]);tri(A[0],C[0],D[0],[A[2],C[2],D[2]])}}};
  const punta=(p,d,h,r,m=5,cu=0)=>{const g=[0,-1,0],P=[];for(let i=0;i<4;i++){const t=i/3;P.push(sum(sum(p,d,h*t),[0,0,cu*t*t],h))}tubo(P,[r,r*.78,r*.45,r*.03],m,.12,1)};
  const cris=(p,d,h,r)=>tubo([sum(p,d,-r),sum(p,d,h*.7),sum(p,d,h)],[r*.8,r,r*.05],5,.1,1,0);
  // zonas permitidas: nada tapa la mira, la empuñadura ni la mano de apoyo
  const ap=a.apoyo,ok=(q,al)=>{const[x,y,z]=q.p;if(y+al*Math.max(q.n[1],0)>a.mira-.012&&q.n[1]>-.2)return z<a.boca[2]*.0-9;if(z>-.075&&z<.05&&y<.012)return false;if(ap&&Math.hypot(y-ap[1],z-ap[2])<.075&&q.n[1]<.4)return false;return true};
  const M=a.mues,elige=(n,se,al,f)=>{const l=[];for(let t=0;t<4000&&l.length<n;t++){const q=M[az()*M.length|0];if(!ok(q,al)||f&&!f(q)||l.some(o=>Math.hypot(o.p[0]-q.p[0],o.p[1]-q.p[1],o.p[2]-q.p[2])<se))continue;l.push(q)}return l};
  const lado=q=>Math.abs(q.n[0])>.6,ej=q=>no([q.n[0]*1+(az()-.5)*.7,q.n[1]+(az()-.5)*.7,(az()-.5)*.9]);
  const caño=(z0,z1,n)=>{const l=[];for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n,q=M.filter(m=>Math.abs(m.p[2]-z)<.02&&m.p[1]>(L<.4?-.012:-.04));let y0=9,y1=-9,x=0;for(const m of q){y0=Math.min(y0,m.p[1]);y1=Math.max(y1,m.p[1]);x=Math.max(x,Math.abs(m.p[0]))}if(q.length>2)l.push([z,(y0+y1)/2,Math.max(.008,(y1-y0)/2),Math.max(.008,x)])}return l};
  if(te==='cristal'||te==='hielo'){for(const q of elige(te==='cristal'?26:22,.03*es,.0,q=>te==='cristal'||q.n[1]>-.5)){const n=2+az()*3|0;for(let i=0;i<n;i++)cris(sum(q.p,[(az()-.5)*.012,(az()-.5)*.012,(az()-.5)*.02]),ej(q),(.012+.022*az())*es*(i?.7:1.1),(.0032+.0035*az())*es)}
    if(te==='hielo')for(const q of elige(26,.016,0,q=>q.n[1]<-.6))punta(q.p,no([(az()-.5)*.15,-1,(az()-.5)*.15]),(.018+.035*az())*es,.0035*es,5)}
  else if(te==='espinas'){for(const q of elige(70,.016*es,0,q=>lado(q)||q.n[1]<-.5||q.n[1]>.5))punta(sum(q.p,q.n,-.003),no([q.n[0],q.n[1]*.8+.35,.35]),(.02+.03*az())*es,(.0055+.0035*az())*es,6,.35)}
  else if(te==='craneos'){const E=HD.embl,po=(c,s,gi)=>{const co=Math.cos(gi),si=Math.sin(gi),f=(v)=>[v[0]*co-v[2]*si,v[1],v[0]*si+v[2]*co];for(let i=0;i<E.o.length;i++){const p=f([E.p[i*3],E.p[i*3+1],E.p[i*3+2]]),n=f([E.n[i*3],E.n[i*3+1],E.n[i*3+2]]);pt(sum(c,p,s),n,E.o[i]?0:clamp(.45+.4*n[1]+.35*(E.p[i*3+2]<-.4),.2,1))}},q=elige(9,.05*es,0,q=>lado(q));
    let mx=0;for(const m of M)if(Math.abs(m.p[2]+.1*es)<.05)mx=Math.max(mx,Math.abs(m.p[0]));const c=q.filter(o=>o.p[2]<.02).sort((A,B)=>Math.abs(A.p[2]+.11)-Math.abs(B.p[2]+.11))[0];if(c)for(const x of[-1,1])po([x*(mx+.001),Math.min(c.p[1],a.mira-.03),c.p[2]],.033*es,x>0?1.571:-1.571);
    q.filter(o=>o!==c).slice(0,5).forEach(o=>po(sum(o.p,o.n,.001),(.014+.008*az())*es,o.n[0]>0?1.571:-1.571));if(L>.4)for(const[z,y,h,x]of caño(a.boca[2]*.55,a.boca[2]*.92,7))for(const s of[-1,1]){const P=[];for(let i=0;i<6;i++){const t=.5+i/5*2.3;P.push([s*Math.sin(t)*(x+.004),y+Math.cos(t)*(h+.004),z+.006*Math.sin(i)])}tubo(P,[.003,.0045,.005,.005,.0044,.0016].map(q=>q*es*1.1),5,.5,1)}}
  else if(te==='dragon'){for(const q of elige(420,.0092*es,0,q=>lado(q)||Math.abs(q.n[1])>.7)){const u=[0,0,1],w=no(cr(q.n,u)),s=(.0125+.002*az())*es,b=sum(q.p,q.n,.0005),c=sum(sum(b,u,s*1.1),q.n,s*.34),A=sum(b,w,s*.62),B=sum(b,w,-s*.62),D=sum(b,u,-s*.7),me=sum(sum(b,u,s*.1),q.n,s*.4);const f=(X,Y)=>{const n=no(cr(sum(X,me,-1),sum(Y,me,-1))),g=n[0]*q.n[0]+n[1]*q.n[1]+n[2]*q.n[2]<0?-1:1;pt(me,mu(n,g),.75);pt(X,mu(n,g),X===c?1:.12);pt(Y,mu(n,g),Y===c?1:.12)};f(A,c);f(c,B);f(B,D);f(D,A)}
    for(const q of elige(12,.045*es,0,q=>q.n[1]<-.6))punta(q.p,no([0,-1,.5]),.02*es,.005*es,6,.5);const l=caño(a.boca[2]*.9,a.boca[2]*.9,1)[0];if(l)for(const x of[-1,1]){const P=[];for(let i=0;i<7;i++){const t=i/6;P.push([x*(l[3]+.028*Math.sin(t*2)*es),l[1]-.004+.012*t*es,l[0]+.075*t*es])}tubo(P,[.007,.0065,.006,.005,.004,.0025,.0004].map(q=>q*es),7,.2,1)}}
  else if(te==='engranajes'){for(const q of elige(16,.03*es,0,lado)){const n=8+(az()*6|0),r=(.012+.015*az())*es,g=.005*es,s=q.n[0]>0?1:-1,c=[q.p[0]+s*.001,q.p[1],q.p[2]],o=(t,rr,h)=>[c[0]+s*h,c[1]+Math.sin(t)*rr,c[2]+Math.cos(t)*rr],qd=(A,B,C,D,o2)=>{const N=no(cr(sum(B,A,-1),sum(C,A,-1))),m=(N[0]*s<-.3)?-1:1,k=mu(N,m);for(const z of[A,B,C,A,C,D])pt(z,k,o2)};for(let i=0;i<n*2;i++){const t0=i/n*Math.PI,t1=(i+1)/n*Math.PI,rr=i%2?r:r*.8;qd(o(t0,r*.42,g),o(t0,rr,g),o(t1,rr,g),o(t1,r*.42,g),.9);const m=(t0+t1)/2,k=[0,Math.sin(m),Math.cos(m)],A=[o(t0,rr,0),o(t0,rr,g),o(t1,rr,g),o(t1,rr,0)];for(const z of[A[0],A[1],A[2],A[0],A[2],A[3]])pt(z,k,.45)}tubo([o(0,0,0),o(0,0,g*1.7),o(0,0,g*2)],[r*.3,r*.3,r*.02],8,.6,1,0)}
    for(const x of[-1,1]){const l=caño(-.09,a.boca[2]*.8,6);if(l.length>3)tubo(l.map(q=>[x*(q[3]+.003),q[1]+q[2]*.35,q[0]]),l.map(()=>.0036*es),7,.5,.9)}if(L>.4)for(const l of caño(a.boca[2]*.5,a.boca[2]*.95,5))tubo([[0,l[1],l[0]-.004],[0,l[1],l[0]+.004]],[Math.min(l[2],.02)+.003,Math.min(l[2],.02)+.003],12,.7,.8)}
  else if(te==='alambre'){for(const[z0,z1,n]of[[-.1*es,a.boca[2]*.86,Math.round(9*es)],[a.atras*.45,a.atras*.95,4]]){const l=caño(z0,z1,24);if(l.length<6)continue;const P=[];for(let i=0;i<=n*12;i++){const t=i/(n*12),f=Math.min(l.length-1.001,t*(l.length-1)),j=f|0,u=f-j,g=k=>l[j][k]*(1-u)+l[j+1][k]*u,w=i/12*6.2832;P.push([Math.cos(w)*(g(3)+.004),clamp(g(1)+Math.sin(w)*(g(2)+.004),-9,a.mira-.008),g(0)])}tubo(P,P.map(()=>.0021),5,.6,.6);for(let i=4;i<P.length;i+=7){const c=P[i];for(let e=0;e<2;e++){const d=no([az()-.5,az()-.5,az()-.5]);tubo([sum(c,d,-.012),c,sum(c,d,.012)],[.0001,.002,.0001],4,1,1)}}}}
  else if(te==='magma'){for(const q of elige(260,.0125*es,0,q=>1)){const s=(.0085+.004*az())*es,n=5+(az()*3|0),u=no(cr(q.n,Math.abs(q.n[1])<.9?[0,1,0]:[1,0,0])),w=cr(q.n,u),c=sum(q.p,q.n,s*.42),A=[];for(let i=0;i<n;i++){const t=i/n*6.2832+az()*.4,rr=s*(.75+.4*az());A.push([Math.cos(t)*rr,Math.sin(t)*rr])}const g=(a,h,f)=>sum(sum(sum(q.p,u,a[0]*f),w,a[1]*f),q.n,h);for(let i=0;i<n;i++){const B=A[i],C=A[(i+1)%n];tri(c,g(B,s*.36,.7),g(C,s*.36,.7),[0,.1,.1]);tri(g(B,s*.36,.7),g(C,0,1.15),g(C,s*.36,.7),[.1,1,.1]);tri(g(B,s*.36,.7),g(B,0,1.15),g(C,0,1.15),[.1,1,1])}}}
  else if(te==='tentaculos'){for(let j=0;j<5;j++){const l=caño(a.atras*.55,a.boca[2]*(.55+.09*j),26);if(l.length<8)continue;const f0=j*1.26,vu=1.3+.5*az(),s=az()<.5?-1:1,P=l.map((q,i)=>{const t=i/l.length*vu*6.28*s+f0,e=.003+.003*Math.sin(i*.9+j);return[Math.cos(t)*(q[3]+e),Math.min(q[1]+Math.sin(t)*(q[2]+e),a.mira-.01),q[0]]});const lz=P[P.length-1];for(let i=1;i<5;i++)P.push([lz[0]*(1+i*.35),lz[1]-.004*i*i*.6,lz[2]-.008*i+.0016*i*i]);tubo(P,P.map((_,i)=>es*(.0105*(1-i/P.length*.8))*(1+.13*Math.sin(i*2.3))),7,.25,.6);for(let i=2;i<P.length-5;i+=2){const c=P[i],o=no([c[0],c[1]-l[Math.min(i,l.length-1)][1],0]);tubo([sum(c,o,.004*es),sum(c,o,.0072*es),sum(c,o,.0066*es)],[.0032*es,.0026*es,.0005],6,.9,1)}}}
  else if(te==='aracnido'){for(const[z,y,h,x]of caño(-.06*es,a.boca[2]*.75,4))for(const s of[-1,1]){const u=.03*es,P=[[s*x*.5,y-h*.7,z],[s*(x+u*.9),y-h*.2,z-.006],[s*(x+u*1.25),y+h*.45,z-.016],[s*(x+u*.55),y+h*.8,z-.034],[s*(x+.001),y+h*.2,z-.055]].map(q=>[q[0],Math.min(q[1],a.mira-.012),q[2]]);tubo(P,[.0095,.0075,.0085,.005,.0006].map(q=>q*es),7,.3,1);for(const c of P.slice(1,4))tubo([sum(c,[0,-.004,0]),c,sum(c,[0,.004,0])],[.001,.0098*es,.001],7,.8,.8)}for(const q of elige(60,.012*es,0,lado))punta(q.p,no([q.n[0],.2,.8]),.013*es,.0014*es,4)}
  else if(te==='vanguardia'){ // galones de primera línea a los costados, pegados a la superficie real, y una punta de lanza bajo la boca
    const sx=(y,z,s)=>{let x=0,n=0;for(const m of M)if(m.p[0]*s>0&&Math.abs(m.p[1]-y)<.007*es&&Math.abs(m.p[2]-z)<.011*es){x=Math.max(x,m.p[0]*s);n++}return n?x:0};
    const brazo=(P,Q,w,alt,s,o)=>{ // tira con lomo entre dos puntos [x,y,z]; w = ancho en z
      const f=(p,dz,h)=>[p[0]+s*h,p[1],p[2]+dz],a=[f(P,0,-.002),f(P,w*.22,alt),f(P,w*.78,alt),f(P,w,-.002)],b=[f(Q,0,-.002),f(Q,w*.22,alt),f(Q,w*.78,alt),f(Q,w,-.002)];
      for(let i=0;i<3;i++){let n=no(cr(sum(b[i],a[i],-1),sum(a[i+1],a[i],-1)));if(n[0]*s<0)n=mu(n,-1);const q=o[i];for(const v of[a[i],b[i],b[i+1],a[i],b[i+1],a[i+1]])pt(v,n,q)}
      for(const c of[a,b]){const n=c===a?[0,Math.sign(P[1]-Q[1])||1,0]:[0,Math.sign(Q[1]-P[1])||1,0];for(const v of[c[0],c[1],c[2],c[0],c[2],c[3]])pt(v,n,.1)}};
    const galon=(z,y,al,la,s,g)=>{const x0=sx(y,z,s);if(!x0)return false;const w=(g?.0032:.0098)*es,h=(g?.0016:.0034)*es,T=4;
      for(const d of[-1,1]){let A=[s*x0,y,z];for(let i=1;i<=T;i++){const Y=y+d*al*i/T,Z=z+la*i/T;if(Y>a.mira-.014)break;const x=sx(Y,Z,s);if(!x||Math.abs(x-A[0]*s)>.012*es)break;const B=[s*x,Y,Z];brazo(A,B,w,h,s,g?[1,1,1]:[.5,.1,.03]);A=B}}return true};
    const fila=(z0,z1,k)=>{const l=caño(z0,z1,Math.max(3,Math.round(Math.abs(z1-z0)/(.021*es))));for(const[z,y,hh]of l)for(const s of[-1,1]){if(!ok({p:[s*.02,y,z],n:[s,0,0]},0))continue;const al=clamp(hh*.92,.007*es,.03*es);if(galon(z,y,al,al*.8,s,0))galon(z+.0118*es,y,al,al*.8,s,1)}};
    fila(-.05*es,a.boca[2]*.93);if(L>.4)fila(a.atras*.3,a.atras*.95);
    const f=L>.4&&caño(a.boca[2]*.93,a.boca[2]*.93,1)[0];if(f){const z0=f[0],y=a.boca[1]-Math.min(f[2],.012)-.0135*es,la=(L>.4?.13:.07)*es,al=.0125*es,gr=.0032*es,N=8,sec=i=>{const t=i/N,k=t<.2?.55+t*2.2:Math.pow(1-(t-.2)/.8,.75);return[z0+.03*es-la*t,al*k,gr*Math.min(1,k+.1)]};
      for(let i=0;i<N;i++){const[p,ha,ga]=sec(i),[q,hb,gb2]=sec(i+1);for(const s of[-1,1])for(const d of[-1,1]){const I=(z,h,g,u)=>[s*g*(1-u),y+d*h*u,z];for(const[u0,u1,o]of[[0,.68,.12],[.68,1,1]]){const A=I(p,ha,ga,u0),B=I(q,hb,gb2,u0),C=I(q,hb,gb2,u1),D=I(p,ha,ga,u1);let n=no([s*al,d*gr*2.2,0]);for(const v of[A,B,C,A,C,D])pt(v,n,o)}}}
      tubo([[0,y,z0+.03*es],[0,y,z0+.008*es]],[.0062*es,.0062*es],8,.3,.3);tubo([[0,y,z0+.022*es],[0,a.boca[1],z0+.022*es]],[.0048*es,.0048*es],6,.2,.2)}}
  const b=new ArrayBuffer(V.length*40),d=new DataView(b);V.forEach(([p,n,o],i)=>{const e=i*40;for(let c=0;c<3;c++){d.setInt16(e+c*2,clamp(p[c]/R,-1,1)*32767,true);d.setInt8(e+12+c,clamp(n[c],-1,1)*127)}d.setUint8(e+15,clamp(o,0,1)*255);for(let c=0;c<3;c++)d.setFloat32(e+16+c*4,1,true)});
  const q={n:V.length,vh:gl.createBuffer()};gl.bindBuffer(gl.ARRAY_BUFFER,q.vh);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);return K[te]=q};
HD.pintaAdorno=(k,te)=>{const T=HD.TEMA[te],q=HD.adorno(k,te),U=paProg.U;if(!q||!q.n)return;gl.uniform3f(U.uD1,...T.c[0]);gl.uniform3f(U.uD2,...T.c[1]);gl.uniform4f(U.uAd,1,T.m,T.l,T.b);HD.pintaFilo(q,q.n);gl.uniform4f(U.uAd,0,0,0,0)};

HD.subir=async()=>{if(!V2||HD.movil()||HD.subido||(navigator.connection&&navigator.connection.saveData))return;HD.subido=1;try{const an=gl.getExtension('EXT_texture_filter_anisotropic'),T=1024,espera=ms=>new Promise(o=>setTimeout(o,ms));
  for(const[u,pre]of[[6,'c'],[7,'r']]){const ims=[];for(let i=0;i<HD.NC;i++){ims.push(await HD.imagen('tex/'+pre+i+'_'+T+'.webp'));await espera(30)}
    const x=gl.createTexture(),con=f=>{const a=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+u);const v=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);f();const fin=v;gl.bindTexture(gl.TEXTURE_2D_ARRAY,fin);gl.activeTexture(a);return v};
    con(()=>gl.texStorage3D(gl.TEXTURE_2D_ARRAY,11,gl.RGBA8,T,T,HD.NC));
    for(let i=0;i<HD.NC;i++){con(()=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,T,T,1,gl.RGBA,gl.UNSIGNED_BYTE,ims[i]));await espera(50)}
    const vieja=con(()=>{gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,8)});
    const a=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D_ARRAY,x);gl.activeTexture(a);if(vieja)gl.deleteTexture(vieja);await espera(200)}HD.tam=T}catch(e){console.error(e)}};
{const l0=HD.luces;HD.luces=dt=>{if(HD.fSucio){HD.fSucio=0;try{HD.luzFaros()}catch(e){console.error(e)}}if(HD.Hs&&typeof BR!=='undefined'&&BR.ven)HD.Hs=null;return l0(dt)}}
// ───────── Reflejo de los personajes en los charcos: se dibujan espejados en el piso, a media resolución, y el charco los lee
HD.reflejoPJ=()=>{const w=Math.max(2,cv.width>>1),h=Math.max(2,cv.height>>1);let R=HD.rf;
  if(!R||R.w!==w||R.h!==h){if(R){gl.deleteTexture(R.x);gl.deleteFramebuffer(R.f);gl.deleteRenderbuffer(R.d)}R=HD.rf=HD.blanco(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);R.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,R.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,R.d);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,R.x);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const p=HD.P&&HD.P.pjRef,M=HD.MAPA[mapaAct];
  if(p&&HD.cal>0&&PJ.listo&&enJuego&&M&&M.agua>0&&ents.length){const U=p.U,L=[];
    {const y=HD.yo;if(P.vivo&&y&&y.hdS&&HD.nf-y.hdS.f<4&&!(typeof RPL!=='undefined'&&RPL.on)&&cam.pitch<.25)L.push(y)}
    if(HD.cal>1)for(const e of ents)if(e.vivo&&e!==P&&e.hdS&&HD.nf-e.hdS.f<3){const d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d>22)continue;const ey=(e.y||0);if(libre(cam.x,cam.y,cam.z,e.x,ey+1.4,e.z)||libre(cam.x,cam.y,cam.z,e.x,ey+.4,e.z))L.push(e)}
    if(L.length){const cull=gl.isEnabled(gl.CULL_FACE);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);HD.usa0(p);gl.uniformMatrix4fv(U.uVP,false,mult(perspectiva(cam.fov,cv.width/cv.height,.06,220),vista(cam.x,cam.y,cam.z,cam.yaw,cam.pitch)));for(let i=1;i<5;i++)gl.enableVertexAttribArray(i);gl.uniform1i(U.uS,0);
      for(const e of L){const yo=e===HD.yo,s=e.hdS,m=s.m,e0y=yo?P.py||0:e.y||0,ey=e0y+(e.hop||0),lz=.55*(typeof luzEn==='function'?luzEn(e.x,e.z,ey+1.1):1);gl.uniform4fv(U.uQ,s.q);gl.uniform4fv(U.uB,s.t);gl.uniform4f(U.uO,e.x,ey,e.z,e.yaw);gl.uniform1f(U.uPy,e0y);gl.uniform1f(U.uR0,m.R);gl.uniform1f(U.uMx,9);const X=e.hdE;gl.uniform1f(U.uCa,X?X.ca:0);gl.uniform1f(U.uTx,1);gl.uniform1f(U.uLz,lz*2.3);gl.uniform3f(U.uK,0,0,0);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tx);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);
        gl.vertexAttribPointer(0,3,gl.SHORT,true,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,28,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,28,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,20);gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0);
        if(X){const k=e.equipo==='T'?[.34,.1,.08]:[.09,.15,.3];gl.uniform1f(U.uCa,0);gl.uniform1f(U.uTx,0);gl.uniform3f(U.uK,k[0],k[1],k[2]);gl.uniform1f(U.uLz,lz*3.);gl.uniform1f(U.uR0,X.R);HD.atrEsc(X);gl.drawElements(gl.TRIANGLES,X.ni,gl.UNSIGNED_SHORT,0)}}
      if(cull)gl.enable(gl.CULL_FACE)}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
HD.posar=(e,dt)=>{const yo=e===P,o=yo?HD.yo:e;if(!o||!o.at)return null;const m=modVis(yo?P:e),A=poseDe(o,dt),ey=(yo?P.py:e.y||0)+(e.hop||0);armarHuesos(m,A,A.pit);if(typeof piesIK==='function'&&cfg.piesIK!==false)try{piesIK(m,A,o,ey,dt)}catch(x){}const d=armaDe(o).def,f=fases(o,d,A.tiro),g=gesto(m,o,A,d,f),s=HD.guarda(o,m),q=girarY(o,g.o);s.w={k:d.k,q:qMul(qYaw(o.yaw),g.q),o:[o.x+q[0],ey+q[1],o.z+q[2]],f:HD.nf};s.mio=HD.nf;return s};
HD.listaPJ=()=>{if(HD.enT){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,HD.enT);gl.activeTexture(gl.TEXTURE0)}const p=HD.P&&HD.P.mundo;if(!p||!p.U||!p.U.uPj)return;const a=HD.pjA||(HD.pjA=new Float32Array(16));a.fill(0);const I=HD.im||(HD.im={e:[null,null,null,null],n:[0,0,0,0]});
  const pr=HD.P.pjRef,ar=HD.P.armaRef;let L=[];
  if(HD.cal>1&&enJuego&&PJ.listo&&pr&&ar){for(const e of ents){if(!e.vivo||!e.at)continue;const yo=e===P,ey=yo?P.py:(e.y||0),d=Math.hypot(e.x-cam.x,e.z-cam.z);if(d>16)continue;if(!yo&&!(libre(cam.x,cam.y,cam.z,e.x,ey+1.4,e.z)||libre(cam.x,cam.y,cam.z,e.x,ey+.4,e.z)))continue;L.push([d,e])}
    L.sort((x,y)=>x[0]-y[0]);L=L.slice(0,4).map(v=>v[1])}
  for(let i=0;i<4;i++)if(I.e[i]&&!L.includes(I.e[i]))I.e[i]=null;
  for(const e of L)if(!I.e.includes(e)){const i=I.e.indexOf(null);I.e[i]=e;I.n[i]=4}
  if(L.length){const C=256;let T=HD.imT;if(!T){T=HD.imT=HD.blanco(C*4,C*4,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);T.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,T.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,C*4,C*4);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,T.d);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
    gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,T.x);gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);
    const cull=gl.isEnabled(gl.CULL_FACE);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);const DV=[[1,0],[-1,0],[0,1],[0,-1]],U=pr.U,G=ar.U;
    for(let i=0;i<4;i++){const e=I.e[i];if(!e)continue;const yo=e===P;let s=yo?HD.yo&&HD.yo.hdS:e.hdS;
      if(yo||!s||!(s.f===HD.nf-1&&s.mio!==HD.nf-1)){try{s=HD.posar(e,yo?0:(typeof dtDib==='number'&&dtDib>0?dtDib:.016))}catch(x){if(!HD.poErr){HD.poErr=1;console.error(x)}}}
      if(!s)continue;const m=s.m,ey=(yo?P.py:e.y||0)+(e.hop||0),lz=.85*(typeof luzEn==='function'?luzEn(e.x,e.z,ey+1.1):1),X=(yo?HD.yo:e).hdE,vs=I.n[i]>0?[0,1,2,3]:[HD.nf&3];I.n[i]=0;
      for(const k of vs){const dx=DV[k][0],dz=DV[k][1],rx=-dz,rz=dx,M=new Float32Array([rx,0,dx/3,0, 0,1,0,0, rz,0,dz/3,0, -(rx*e.x+rz*e.z),-(ey+1),-(dx*e.x+dz*e.z)/3,1]);
        gl.viewport(k*C,i*C,C,C);gl.scissor(k*C,i*C,C,C);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        HD.usa0(pr);gl.uniformMatrix4fv(U.uVP,false,M);for(let n=1;n<5;n++)gl.enableVertexAttribArray(n);gl.uniform1i(U.uS,0);gl.uniform4fv(U.uQ,s.q);gl.uniform4fv(U.uB,s.t);gl.uniform4f(U.uO,e.x,ey,e.z,e.yaw);gl.uniform1f(U.uPy,-999);gl.uniform1f(U.uR0,m.R);gl.uniform1f(U.uMx,9);gl.uniform1f(U.uCa,X?X.ca:0);gl.uniform1f(U.uTx,1);gl.uniform1f(U.uLz,lz*2.3);gl.uniform3f(U.uK,0,0,0);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tx);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);
        gl.vertexAttribPointer(0,3,gl.SHORT,true,28,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,28,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,28,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,28,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,20);gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0);
        if(X){const c=e.equipo==='T'?[.34,.1,.08]:[.09,.15,.3];gl.uniform1f(U.uCa,0);gl.uniform1f(U.uTx,0);gl.uniform3f(U.uK,c[0],c[1],c[2]);gl.uniform1f(U.uLz,lz*3.);gl.uniform1f(U.uR0,X.R);HD.atrEsc(X);gl.drawElements(gl.TRIANGLES,X.ni,gl.UNSIGNED_SHORT,0)}
        if(s.w&&s.w.f>=HD.nf-1&&PJ.arm.a[s.w.k]){const w=PJ.arm.a[s.w.k];HD.usa0(ar);gl.uniformMatrix4fv(G.uVP,false,M);gl.uniform3f(G.uMg,0,0,0);gl.uniform1f(G.uLz,lz*3.);gl.disableVertexAttribArray(4);gl.uniform4fv(G.uQ,s.w.q);gl.uniform3fv(G.uO,s.w.o);gl.uniform4f(G.uTb,0,0,0,w.tam?w.tam[1]:0);gl.uniform2f(G.uEj,0,w.boca[1]);
          gl.bindBuffer(gl.ARRAY_BUFFER,w.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,w.ib);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,12,6);gl.vertexAttribPointer(2,3,gl.BYTE,true,12,8);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,true,12,11);gl.drawElements(gl.TRIANGLES,w.nc,gl.UNSIGNED_SHORT,0)}}
      a.set([e.x,ey,e.z,i+1],i*4)}
    gl.disable(gl.SCISSOR_TEST);if(cull)gl.enable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  HD.usa0(p);gl.uniform4fv(p.U.uPj,a)};
HD.fotoLugar=()=>{const pm=HD.P&&HD.P.mundo;if(!pm||!pm.U||!pm.U.uCc)return;const pone=(c,ok)=>{HD.usa0(pm);gl.uniform4f(pm.U.uCc,c[0],c[1],c[2],ok)};
  if(HD.cal<2||!enJuego||!HD.hdr||!nMapa){pone([0,0,0],0);return}
  const N=256,mk=()=>{const T=HD.blanco(N*3,N*2,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);T.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,T.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,N*3,N*2);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,T.d);return T};
  const B=HD.cb||(HD.cb={a:mk(),b:mk(),k:0,cn:[0,0,0],cf:[0,0,0],ok:0,m:-1});if(B.m!==mapaAct){B.m=mapaAct;B.ok=0;B.k=0}
  if(B.k===0)B.cn=[cam.x,cam.y,cam.z];const k=B.k,g={x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw,pitch:cam.pitch,fov:cam.fov},hd0=HD.enHdr,mo=HD.modo;
  cam.x=B.cn[0];cam.y=B.cn[1];cam.z=B.cn[2];cam.yaw=k<4?k*Math.PI/2:0;cam.pitch=k===4?Math.PI/2:k===5?-Math.PI/2:0;cam.fov=2*Math.atan(1.035);
  try{HD.enHdr=true;HD.modo=0;HD.ver++;gl.bindFramebuffer(gl.FRAMEBUFFER,B.b.f);const X=(k%3)*N,Y=(k/3|0)*N;gl.viewport(X,Y,N,N);gl.enable(gl.SCISSOR_TEST);gl.scissor(X,Y,N,N);gl.clearColor(0,0,0,1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,B.a.x);gl.activeTexture(gl.TEXTURE0);pone(B.cf,B.ok);
    HD.cielo(1);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.useProgram(prog);gl.enableVertexAttribArray(1);gl.uniform1f(uSf,-1);gl.uniform1f(uTm,tiempoTot);gl.uniform3f(uCam,cam.x,cam.y,cam.z);gl.uniform3f(uFog,CIELO[0],CIELO[1],CIELO[2]);gl.uniformMatrix4fv(uVP,false,mult(perspectiva(cam.fov,1,.06,220),vista(cam.x,cam.y,cam.z,cam.yaw,cam.pitch)));gl.uniformMatrix4fv(uModel,false,IDENT);gl.uniform3f(uTint,1,1,1);
    usarMapa();BR.dibMapa(1);HD.calcos();gl.disableVertexAttribArray(2);gl.vertexAttrib1f(2,0);usar(bufCubo)}
  finally{Object.assign(cam,g);HD.enHdr=hd0;HD.modo=mo;HD.ver++;gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  B.k++;if(B.k>5){B.k=0;const t=B.a;B.a=B.b;B.b=t;B.cf=B.cn;B.ok=1}
  gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,B.a.x);gl.activeTexture(gl.TEXTURE0);pone(B.cf,B.ok)};
{const s0=HD.sombrasDin;HD.sombrasDin=()=>{s0();try{HD.fotoLugar()}catch(e){if(!HD.flErr){HD.flErr=1;console.error(e)}}try{HD.listaPJ()}catch(e){if(!HD.ljErr){HD.ljErr=1;console.error(e)}}if(HD.cal>0||HD.rf)try{HD.reflejoPJ()}catch(e){if(!HD.rfErr){HD.rfErr=1;console.error(e)}}}}
