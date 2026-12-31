// ───────── Estructuras con piezas finas (0.42): casas con interior, gasolinera, quiosco, cancha y vehículos abandonados.
// Cada estructura es una lista de piezas en metros; las mismas piezas dibujan, chocan y frenan balas.
const EST={};
// arma las piezas de una estructura. o: {tp,x,z,w,h,rot,mir,s} con x,z,w,h en casillas (w,h sin girar)
EST.partes=function(o){if(o.P)return o.P;const C=CELL,WL=o.w*C,HL=o.h*C,X0=o.x*C,Z0=o.z*C,P=o.P=[],Q=o.Q=[];let sd=(o.s||1)*7919%2147483647||1;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,liv=BR.liv&&(BR.movil||!(EST.FINO&&EST.FINO.has(o.tp)));
  let sub=[];
  const pl=(x,z)=>{for(let i=sub.length-1;i>=0;i--){const[sx,sz,k]=sub[i],u=x,v=z;if(k===0){x=sx+u;z=sz+v}else if(k===1){x=sx+v;z=sz-u}else if(k===2){x=sx-u;z=sz-v}else{x=sx-v;z=sz+u}}if(o.mir)x=WL-x;const k=o.rot|0;return k===0?[X0+x,Z0+z]:k===1?[X0+HL-z,Z0+x]:k===2?[X0+WL-x,Z0+HL-z]:[X0+z,Z0+WL-x]};
  const dir=(dx,dz)=>{const a=pl(0,0),b=pl(dx,dz);return[Math.round(b[0]-a[0]),Math.round(b[1]-a[1])]};
  const lado=(dx,dz)=>{const d=dir(dx,dz);return d[0]>0?'E':d[0]<0?'W':d[1]>0?'S':'N'};
  const giroDe=()=>{for(let i=sub.length-1;i>=0;i--)if(sub[i][3])return[...sub[i][4],sub[i][3]];return null};
  // pieza dibujada
  const B=(x0,x1,y0,y1,z0,z1,c,mt,op)=>{const a=pl(x0,z0),b=pl(x1,z1),q={x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0,y1,z0:Math.min(a[1],b[1]),z1:Math.max(a[1],b[1]),c,mt:mt||0,g:giroDe()};if(E.fi)q.f=1;if(op){if(op.b)q.b=op.b;if(op.cs){q.cs={};for(const[dx,dz,cc,mm]of op.cs)q.cs[lado(dx,dz)]=[cc,mm]}if(op.ch)Q.push([q.x0,q.x1,q.z0,q.z1,op.h||y1])}P.push(q)};
  // caja de choque sin dibujo
  const Ch=(x0,x1,z0,z1,h)=>{const a=pl(x0,z0),b=pl(x1,z1);Q.push([Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1]),h])};
  const T=(a,b,r0,r1,n,c,mt,tapa)=>{const p=pl(a[0],a[2]),q=pl(b[0],b[2]);P.push({t:1,a:[p[0],a[1],p[1]],b:[q[0],b[1],q[1]],r0,r1,n:liv?Math.min(n,6):n,c,mt:mt||0,tapa:tapa!==false,f:E.fi?1:0})};
  const en=(x,z,k,f,giro)=>{const c=giro?(sub.push([x,z,k]),pl(giro[1],giro[2])):0;if(giro)sub.pop();sub.push(giro?[x,z,k,giro[0],c]:[x,z,k]);f();sub.pop()};
  const Dec=(tp,x,z,w,h,c)=>{const p=pl(x,z),d=dir(1,0);P.push({d:1,tp,x:p[0],z:p[1],w:d[0]?w:h,h:d[0]?h:w,c})};
  const E={o,r,liv,B,Ch,T,en,Dec,P,Q,pl,WL,HL,C,mul:(c,k)=>c.map(v=>Math.min(1,v*k)),de:a=>a[Math.min(a.length-1,r()*a.length|0)]};
  E.farol=(x,y,z,k,ra)=>{const p=pl(x,z);(o.faro=o.faro||[]).push([p[0],y,p[1],k||1,ra||0])};
  if(EST.EXT)EST.EXT(E);EST[o.tp](E);
  // en celular, lo chico de adentro no se dibuja (el choque queda igual)
  if(liv)o.P=P.filter(q=>{if(!q.f)return true;if(q.d||q.q)return true;if(q.t)return Math.max(q.r0,q.r1)>=.06;const a=[q.x1-q.x0,q.y1-q.y0,q.z1-q.z0].sort((u,v)=>v-u);return a[0]>=.4&&a[1]>=.03||a[0]*a[1]>.06});
  return o.P};
// ── muebles: de espaldas a z=0, centrados en x
EST.MAD=[[.5,.36,.22],[.26,.17,.11],[.66,.53,.36],[.36,.24,.15],[.74,.72,.66],[.3,.38,.36],[.44,.4,.34],[.58,.42,.25]]; // roble, nogal, pino, cedro, blanco, verde gastado, gris viejo, miel
EST.cama=(E,m,c)=>{const{B,Ch,r}=E;B(-.5,.5,.06,.3,.05,2,m,61);B(-.52,.52,0,.92,0,.06,E.mul(m,.9),61,{b:.02});B(-.47,.47,.28,.5,.07,1.95,[.86,.84,.78],62,{b:.06});B(-.5,.5,.22,.55,.68,1.98,c,57,{b:.05});B(-.5,.5,.5,.58,.6,.82,E.mul(c,1.35),57,{b:.03});B(-.34,.34,.5,.64,.12,.5,[.92,.9,.85],62,{b:.05});Ch(-.52,.52,0,2,.55)};
EST.mesaLuz=(E,m)=>{const{B,Ch,T}=E;B(-.2,.2,.05,.5,.02,.38,m,61,{b:.015});B(-.17,.17,.28,.44,.38,.395,E.mul(m,1.2),61);B(-.03,.03,.35,.37,.395,.42,[.7,.65,.5],21);T([0,.5,.2],[0,.72,.2],.05,.03,8,[.75,.72,.65],0);T([0,.7,.2],[0,.92,.2],.14,.09,10,[.95,.85,.62],31);Ch(-.2,.2,0,.4,.5)};
EST.ropero=(E,m)=>{const{B,Ch}=E;B(-.6,.6,0,2.05,.02,.56,m,61,{b:.02});for(const s of[-1,1]){B(s*.3-.28,s*.3+.28,.12,1.96,.56,.58,E.mul(m,1.14),61,{b:.01});B(s*.05-.012,s*.05+.012,.95,1.15,.58,.61,[.7,.68,.6],21)}Ch(-.6,.6,0,.6,2.05)};
EST.silla=(E,m)=>{const{B,Ch}=E;B(-.21,.21,.42,.46,.0,.42,m,61,{b:.01});for(const a of[-.19,.16])for(const b of[.01,.38])B(a,a+.035,0,b<.1?.92:.42,b,b+.035,E.mul(m,.85),61);for(const y of[.6,.76])B(-.19,.19,y,y+.08,.012,.034,m,61);Ch(-.2,.2,.02,.4,.46)};
EST.mesa=(E,w,d,m,co)=>{const{B,T,r}=E,a=w/2,b=d/2;B(-a,a,.71,.75,-b,b,m,61,{b:.012});B(-a+.06,a-.06,.63,.71,-b+.06,b-.06,E.mul(m,.8),61);for(const s of[-1,1])for(const t of[-1,1])B(s*(a-.09)-.03,s*(a-.09)+.03,0,.65,t*(b-.09)-.03,t*(b-.09)+.03,E.mul(m,.85),61);if(co!==0)E.Ch(-a,a,-b,b,.75);
  T([a*.3,.75,-.05],[a*.3,.84,-.05],.04,.045,8,[.85,.3,.2],0);T([-a*.35,.752,.08],[-a*.35,.768,.08],.07,.12,12,[.9,.9,.86],0);T([-a*.35,.765,.08],[-a*.35,.81,.08],.05,.02,7,[.75,.5,.2],30);if(r()<.6)T([.02,.75,-.15],[.02,.98,-.15],.035,.03,8,[.12,.3,.16],14)};
EST.sofa=(E,c)=>{const{B,Ch}=E;B(-.95,.95,.08,.36,.05,.88,E.mul(c,.8),62);B(-.95,.95,.3,.84,.02,.26,c,62,{b:.07});for(const s of[-1,1])B(s*.95-(s>0?.2:0),s*.95+(s<0?.2:0),.1,.62,.04,.9,c,62,{b:.05});for(const s of[-1,1])B(s*.37-.36,s*.37+.36,.34,.5,.24,.9,E.mul(c,1.12),62,{b:.05});B(.25,.65,.5,.84,.26,.4,[.72,.5,.2],62,{b:.05});for(const s of[-1,1])for(const z of[.1,.8])B(s*.85-.03,s*.85+.03,0,.09,z,z+.05,[.2,.14,.09],61);Ch(-.95,.95,0,.9,.6)};
EST.rackTV=(E,m)=>{const{B,Ch}=E;B(-.8,.8,.08,.48,.03,.42,m,61,{b:.015});B(-.76,-.05,.14,.42,.42,.43,E.mul(m,1.2),61);B(.05,.76,.14,.42,.42,.43,E.mul(m,1.2),61);B(-.55,.55,.55,1.2,.12,.17,[.03,.03,.035],0,{b:.01});B(-.52,.52,.58,1.17,.17,.175,[.05,.06,.08],29);B(-.15,.15,.48,.56,.08,.24,[.04,.04,.045],0);Ch(-.8,.8,0,.42,.5)};
EST.biblio=(E,m)=>{const{B,Ch,r,liv}=E;for(const s of[-.5,.47])B(s,s+.03,0,1.85,.02,.32,m,61);B(-.5,.5,0,1.85,0,.02,E.mul(m,.7),61);for(let k=0;k<5;k++){const y=.05+k*.44;B(-.48,.48,y,y+.03,.02,.31,m,61);if(k<4)for(let x=-.45;x<.4;){const w=.035+r()*.04,h=.2+r()*.13;if(r()<(liv?.4:.8))B(x,x+w,y+.03,y+.03+h,.05,.24,E.mul(E.de([[.5,.16,.13],[.17,.27,.4],[.22,.36,.25],[.68,.6,.45],[.28,.2,.28],[.66,.44,.18],[.55,.5,.42]]),.8+.4*r()),0);x+=w+(r()<.1?.12:liv?.05:.004)}}Ch(-.5,.5,0,.32,1.85)};
EST.heladera=E=>{const{B,Ch}=E,c=[.84,.85,.84];B(-.33,.33,.04,1.76,.04,.66,c,14,{b:.03});B(-.325,.325,1.2,1.215,.66,.665,[.2,.2,.2],0);for(const[a,b]of[[.55,1.1],[1.3,1.6]])B(.24,.265,a,b,.66,.7,[.65,.66,.68],21);Ch(-.33,.33,0,.7,1.76)};
// mesada de largo L con bacha y cocina a gas, y alacenas arriba
EST.cocina=(E,L,m)=>{const{B,Ch,T}=E,a=L/2,n=Math.round(L/.6),pi=[.82,.8,.76];B(-a,a,.1,.86,.02,.56,m,61);B(-a,a,0,.1,.06,.5,[.1,.1,.1],0);B(-a-.01,a+.01,.86,.9,0,.6,pi,49,{b:.01});for(let i=0;i<n;i++){const x=-a+(i+.5)*L/n;if(i===n-1){B(x-.29,x+.29,.1,.905,.03,.585,[.85,.85,.84],14,{b:.01});B(x-.24,x+.24,.24,.62,.585,.592,[.03,.03,.035],29);B(x-.22,x+.22,.68,.7,.6,.625,[.7,.7,.7],21);for(const s of[-.13,.13])for(const t of[.18,.42])T([x+s,.905,t],[x+s,.925,t],.085,.075,9,[.05,.05,.05],12);T([x-.13,.925,.18],[x-.13,1.06,.18],.1,.11,11,[.55,.12,.1],14)}else{B(x-L/n/2+.015,x+L/n/2-.015,.13,.82,.56,.578,E.mul(m,1.18),61,{b:.008});B(x-.05,x+.05,.74,.755,.578,.6,[.7,.68,.6],21)}}
  const x=-a+1.5*L/n;if(n>2){B(x-.22,x+.22,.895,.904,.13,.47,[.6,.62,.63],21);B(x-.19,x+.19,.9,.907,.16,.44,[.18,.19,.2],12);T([x,.9,.09],[x,1.14,.09],.014,.014,6,[.75,.76,.78],21);T([x,1.14,.09],[x,1.12,.25],.014,.012,6,[.75,.76,.78],21)}
  B(-a,a-.62,1.45,2.08,.01,.34,m,61);for(let i=0;i<n-1;i++){const q=-a+(i+.5)*L/n;B(q-L/n/2+.012,q+L/n/2-.012,1.47,2.06,.34,.355,E.mul(m,1.18),61,{b:.008})}B(a-.58,a-.02,1.6,1.75,.01,.42,[.6,.62,.63],21,{b:.03});B(-a,a,.9,1.45,0,.012,[.86,.87,.83],63);Ch(-a,a,0,.6,.9)};
EST.bano=E=>{};
EST.inodoro=E=>{const{B,Ch,T}=E,c=[.9,.9,.88];B(-.2,.2,.38,.78,.02,.2,c,14,{b:.03});T([0,0,.42],[0,.2,.42],.13,.12,9,c,14);T([0,.18,.44],[0,.38,.44],.13,.2,12,c,14);T([0,.38,.44],[0,.41,.44],.21,.2,12,[.95,.95,.93],14);Ch(-.21,.21,0,.66,.42)};
EST.lavabo=E=>{const{B,Ch,T}=E,c=[.9,.9,.88];T([0,0,.22],[0,.7,.22],.09,.08,9,c,14);B(-.27,.27,.68,.84,.02,.46,c,14,{b:.04});B(-.19,.19,.836,.843,.12,.38,[.6,.62,.63],0);T([0,.84,.07],[0,.98,.07],.015,.015,6,[.75,.76,.78],21);T([0,.98,.07],[0,.96,.2],.015,.013,6,[.75,.76,.78],21);B(-.28,.28,1.15,1.85,.0,.03,[.5,.38,.25],61,{b:.01});B(-.25,.25,1.18,1.82,.03,.034,[.3,.33,.36],29);Ch(-.27,.27,0,.46,.84)};
EST.ducha=E=>{const{B,T}=E;B(-.45,.45,0,.07,.0,.9,[.88,.88,.86],14,{b:.02});B(-.4,.4,.07,.072,.05,.85,[.7,.71,.7],63);T([0,2.05,.03],[0,2.0,.25],.012,.012,6,[.75,.76,.78],21);T([0,2.0,.25],[0,1.96,.25],.05,.09,9,[.75,.76,.78],21);T([-.45,1.95,.9],[.45,1.95,.9],.012,.012,6,[.75,.76,.78],21);for(let i=0;i<4;i++)B(.2+i*.06,.26+i*.06,.15,1.94,.88+(i&1)*.03,.9+(i&1)*.03,[.45,.62,.66],62)};
EST.lampara=(E,y)=>{const{T}=E;E.farol(0,y-.7+(E.dy||0),0,.19);T([0,y,0],[0,y-.45,0],.01,.01,4,[.05,.05,.05],0);T([0,y-.45,0],[0,y-.65,0],.05,.2,12,[.25,.32,.3],20+40);T([0,y-.64,0],[0,y-.7,0],.06,.05,8,[1,.86,.6],31)};
EST.alfombra=(E,w,d,c)=>{const{B}=E;B(-w/2,w/2,0,.016,-d/2,d/2,c,57);B(-w/2+.12,w/2-.12,0,.018,-d/2+.12,d/2-.12,E.mul(c,1.5),57);B(-w/2+.2,w/2-.2,0,.02,-d/2+.2,d/2-.2,E.mul(c,.8),57)};
EST.cuadro=(E,w,h,c)=>{const{B}=E;B(-w/2,w/2,1.5-h/2,1.5+h/2,.0,.03,[.3,.2,.12],61,{b:.01});B(-w/2+.05,w/2-.05,1.55-h/2,1.45+h/2,.03,.034,[.85,.82,.72],62);B(-w/2+.1,w/2-.1,1.6-h/2,1.5,.034,.037,c,30);B(-w/2+.1,w/2-.1,1.5,1.4+h/2,.034,.037,E.mul([.5,.62,.7],1),30)};
EST.maceta=(E,h)=>{const{T,r,liv}=E;T([0,0,0],[0,.32,0],.13,.18,10,[.62,.32,.2],8);T([0,.3,0],[0,.31,0],.16,.16,10,[.12,.09,.06],30);for(let i=0;i<(liv?5:11);i++){const a=i*2.4,l=.25+r()*.25;T([0,.3,0],[Math.cos(a)*l*.6,.3+h*(.5+.5*r()),Math.sin(a)*l*.6],.02,.004,4,[.16,.36,.14],0,false)}};
EST.bolsa=E=>{const{T}=E;T([0,0,0],[0,.22,0],.17,.2,8,[.04,.04,.045],14);T([0,.22,0],[0,.42,0],.2,.04,8,[.04,.04,.045],14)};
// ── pared recta. ops: [desde,hasta,abajo,arriba,'p' puerta | 'v' ventana | 'a' hueco]. ext: hacia dónde está la calle (0 = pared interior)
EST.pared=(E,x0,z0,x1,z1,ops,ext,cF,cD,H,mF)=>{const{B,T,C,r,liv}=E,hz=z0===z1,L=hz?x1-x0:z1-z0,g=ext?.2:.12,e0=ext?(ext>0?-g:0):-g/2,mF_=mF||4;H=H||2.98;
  const bx=(u0,u1,y0,y1,a,b,c,mt,op)=>hz?B(x0+u0,x0+u1,y0,y1,z0+a,z0+b,c,mt,op):B(x0+a,x0+b,y0,y1,z0+u0,z0+u1,c,mt,op);
  const n=ext?(hz?[0,ext]:[ext,0]):null,cs=ext?[[-n[0],-n[1],cD,43]]:null,c=ext?cF:cD,mt=ext?mF_:43,op=ch=>({ch,cs});
  const s=(u0,u1,y0,y1,ch)=>{if(u1-u0>.01&&y1-y0>.01)bx(u0,u1,y0,y1,e0,e0+g,c,mt,op(ch))};let u=0;
  for(const q of ops.slice().sort((a,b)=>a[0]-b[0])){s(u,q[0],ext?-.5:0,H,1);if(q[2]>0)s(q[0],q[1],ext?-.5:0,q[2],1);s(q[0],q[1],q[3],H,0);u=q[1];const ma=q[4]==='v'?[.86,.84,.78]:[.4,.28,.18],m2=q[4]==='v'?60:61,f=.035,w=.075;
    if(q[4]!=='a'){bx(q[0]-w,q[0]+.02,q[2],q[3]+w,e0-f,e0+g+f,ma,m2);bx(q[1]-.02,q[1]+w,q[2],q[3]+w,e0-f,e0+g+f,ma,m2);bx(q[0]-w,q[1]+w,q[3]-.02,q[3]+w,e0-f,e0+g+f,ma,m2)}
    if(q[4]==='v'){bx(q[0]-.12,q[1]+.12,q[2]-.05,q[2]+.01,e0-(ext<0?.1:f),e0+g+(ext>0?.1:f),[.7,.68,.63],49,{b:.01});const m=(q[0]+q[1])/2;bx(m-.02,m+.02,q[2],q[3],e0+g/2-.02,e0+g/2+.02,ma,m2);
      if(ext&&!E.sinP){const o=ext>0?[e0+g+.005,e0+g+.045]:[e0-.045,e0-.005],an=(q[1]-q[0])/2;const cp=E.pos||(E.pos=E.de([[.18,.34,.36],[.42,.2,.14],[.2,.32,.22],[.3,.34,.42]]));for(const[a,b]of[[q[0]-w-an,q[0]-w-.01],[q[1]+w+.01,q[1]+w+an]])if(a>.05&&b<L-.05&&r()<.85)bx(a,b,q[2]-.03,q[3]+.04,o[0],o[1],cp,52,{b:.01});
        if(!liv&&r()<.7){const i=ext>0?[e0-.07,e0-.05]:[e0+g+.05,e0+g+.07],cc=E.cor||(E.cor=E.de([[.75,.62,.42],[.6,.3,.25],[.4,.5,.55],[.8,.78,.7]]));for(const s2 of[0,1])for(let k=0;k<3;k++){const a=s2?q[1]+.05-k*.1:q[0]-.05+k*.1-.0;bx(s2?a-.09:a,s2?a:a+.09,q[2]-.25,q[3]+.12,i[0]-(k&1)*.025,i[1]-(k&1)*.025,cc,62)}bx(q[0]-.2,q[1]+.2,q[3]+.12,q[3]+.145,i[0]-.01,i[1]+.01,[.3,.22,.14],61)}}}
    if(q[4]==='p'){const hoja=q[1]-q[0]-.04,cp=ext?E.pu||(E.pu=E.de([[.3,.19,.12],[.2,.3,.26],[.34,.15,.1],[.24,.28,.34],[.46,.44,.4]])):[.8,.73,.6];const mp=ext?61:43,d=ext?-ext:(E.o.s&1?1:-1),z=d>0?e0+g:e0; // hoja abierta contra el marco, hacia adentro
      if(hz){const a=q[0]+.02,zz=z0+z;B(a,a+.045,.02,q[3]-.03,Math.min(zz,zz+d*hoja),Math.max(zz,zz+d*hoja),cp,mp,{b:.006});B(a+.045,a+.09,.98,1.02,zz+d*(hoja-.12)-.015,zz+d*(hoja-.12)+.015,[.75,.7,.5],21)}else{const a=z0+q[0]+.02,xx=x0+z;B(Math.min(xx,xx+d*hoja),Math.max(xx,xx+d*hoja),.02,q[3]-.03,a,a+.045,cp,mp,{b:.006});B(xx+d*(hoja-.12)-.015,xx+d*(hoja-.12)+.015,.98,1.02,a+.045,a+.09,[.75,.7,.5],21)}
      bx(q[0],q[1],-.1,.012,e0-.03,e0+g+.03,[.55,.53,.5],49)}}
  s(u,L,ext?-.5:0,H,1);
  // zócalo de piedra afuera y de madera adentro, cortados en las puertas
  let v=0;if(!E.sinZ)for(const q of ops.filter(q=>q[2]<=0).sort((a,b)=>a[0]-b[0]).concat([[L,L]])){const a=v,b2=q[0]-(q[0]<L?.08:0);if(b2-a>.1){if(ext){const o=ext>0?[e0+g-.01,e0+g+.05]:[e0-.05,e0+.01];bx(a,b2,-.5,.55,o[0],o[1],[.6,.56,.5],5,{b:.02});const i=ext>0?[e0-.015,e0]:[e0+g,e0+g+.015];bx(a+.05,b2-.05,0,.09,i[0],i[1],[.85,.83,.78],60)}else if(!liv)for(const i of[[e0-.015,e0],[e0+g,e0+g+.015]])bx(a,b2,0,.09,i[0],i[1],[.85,.83,.78],60)}v=q[1]+.08}};
EST.estilo=o=>{if(o.est)return o.est;const h=k=>{const v=Math.sin((o.s||1)*.00137+k*12.9898)*43758.5453;return v-Math.floor(v)},q=h(1),C=o.tp==='casaC',nv=o.bio===3;const te=C?1:q<(nv?.1:.3)?0:q<.76?1:2,p2=!C&&h(2)<.3,m=h(3);return o.est={te,p2,ga:!C&&!p2&&te>0&&h(4)<.7,mF:C?43:m<.34?4:m<.6?43:m<.84?45:50}};
// de un punto del mundo a las medidas de la casa
EST.loc=(o,X,Z)=>{const C=CELL,WL=o.w*C,HL=o.h*C,x=X-o.x*C,z=Z-o.z*C,k=o.rot|0;let a,b;if(k===0){a=x;b=z}else if(k===1){a=z;b=HL-x}else if(k===2){a=WL-x;b=HL-z}else{a=WL-z;b=x}return[o.mir?WL-a:a,b]};
EST.mundo=(o,a,b)=>{const C=CELL,WL=o.w*C,HL=o.h*C,x=o.mir?WL-a:a,k=o.rot|0,X=o.x*C,Z=o.z*C;return k===0?[X+x,Z+b]:k===1?[X+HL-b,Z+x]:k===2?[X+WL-x,Z+HL-b]:[X+b,Z+WL-x]};
EST.F2=3.16;
// qué altura se pisa en una casa de dos pisos: escalera de atrás, piso de arriba, balcón o techo; undefined = la planta baja de siempre
EST.alto=(o,X,Z,py)=>{const[a,b]=EST.loc(o,X,Z),C=CELL,w=o.w*C,h=o.h*C,Y=o.Y,F=Y+EST.F2,lim=py+STEP;if(a>=0&&b>=0&&a<w&&b<h){if(py>Y+5.85)return techoEn(idxAt(X,Z),X,Z);return lim>=F?F:undefined}
  {const e=a-(o.ex||0);if(b<0&&b>-1.14&&e>1&&e<6.75){const y=Y+Math.min(1,(e-1)/4)*EST.F2;return y<=lim?y:NO_PASA}}
  if(o.tp!=='local'&&b>=h&&b<h+1.05&&a>C+.1&&a<C+2.3&&lim>=F)return F;return undefined};
EST.tapaAlto=(o,i,B,x,y,z)=>{const[a,b]=EST.loc(o,x,z),C=CELL,w=o.w*C,h=o.h*C,Y=o.Y;if(a>=0&&b>=0&&a<w&&b<h){if(y>Y+2.96&&y<Y+EST.F2)return true;if(y>Y+5.94&&y<tpE[i])return true}else if(b<0&&b>-1.14&&a-(o.ex||0)>1&&a-(o.ex||0)<6.75){const t=Y+Math.min(1,(a-(o.ex||0)-1)/4)*EST.F2;if(y<t&&y>t-.4)return true}else if(o.tp!=='local'&&b>=h&&b<h+1.05&&a>C+.1&&a<C+2.3&&y>Y+2.94&&y<Y+EST.F2)return true;
  if(B)for(const q of B)if(q.k==='a'&&x>=q[0]&&x<=q[1]&&z>=q[2]&&z<=q[3]&&y>=gh[i]+q.lo-.2&&y<gh[i]+q[4])return true;return false};
EST.hayAlto=o=>{const v=Math.sin((o.s||1)*.00137+2*12.9898)*43758.5453;return o.tp!=='casaC'&&v-Math.floor(v)<.3};
EST.sube=(S,o)=>o.h*CELL*(S.te===2?.13:o.tp==='casaC'?.27:.24);
EST.PINT=[[.86,.78,.62],[.78,.55,.42],[.66,.74,.7],[.88,.86,.8],[.8,.66,.4],[.6,.66,.74],[.72,.46,.4],[.7,.74,.58]];
EST.INT=[[.86,.83,.74],[.74,.8,.78],[.86,.76,.64],[.8,.78,.82]];
// techo: losa con alero de tejas, cielorraso, cumbrera de borde y tanque
EST.techo=(E,w,h,H,al)=>{const{B,T,r,liv}=E,a=.4;B(.02,w-.02,H-.02,H+.1,.02,h-.02,[.9,.88,.84],43);B(-a,w+a,H+.1,H+.17,-a,h+a,[.5,.36,.25],61);B(-a-.02,w+a+.02,H+.17,H+.37,-a-.02,h+a+.02,E.te||(E.te=E.de([[.55,.4,.33],[.5,.37,.31],[.5,.42,.36]])),6);
  if(EST.nieveT)EST.nieveT(E,w,h,H+.36,a);
  if(!liv)for(let x=.3;x<w;x+=.8)for(const z of[-a+.02,h+a-.1])B(x,x+.09,H+.0,H+.1,Math.min(z,z<0?0:h),z<0?0:z+.08,[.42,.3,.2],61);
  if(al!==0){const x=w*.72,z=h*.3;for(const s of[-.35,.35])for(const t of[-.35,.35])B(x+s-.05,x+s+.05,H+.37,H+.8,z+t-.05,z+t+.05,[.55,.55,.55],52);T([x,H+.8,z],[x,H+1.75,z],.5,.47,14,E.de([[.12,.2,.34],[.08,.08,.09],[.75,.74,.7]]),60);T([x,H+1.75,z],[x,H+1.88,z],.47,.15,14,[.1,.12,.16],60);T([w*.2,H+.3,h*.5],[w*.2,H+1.9,h*.5],.02,.015,5,[.5,.5,.52],21);for(let k=0;k<4;k++)T([w*.2-.4+k*.05,H+1.5+k*.1,h*.5],[w*.2+.4-k*.05,H+1.5+k*.1,h*.5],.008,.008,4,[.6,.6,.62],21)}};
// techo a dos aguas: tejas con sus hileras y cumbrera, o chapa de zinc; hastial, tapa de alero y cabios
EST.dosAguas=(E,w,h,H,S,cF)=>{const{B,T,Qd,r,liv,C}=E,al=EST.sube(S,E.o),a=S.te===2?.45:.62,y0=H+.12,ey=y0-a*al/(h/2),zc=h/2,mt=S.te===2?(r()<.5?47:56):46,ct=S.te===2?E.de([[.6,.6,.58],[.5,.42,.36],[.42,.5,.44]]):E.de([[.6,.44,.35],[.53,.4,.34],[.58,.48,.4]]),N=liv?2:5;
  B(.02,w-.02,H-.02,H+.1,.02,h-.02,[.9,.88,.84],43);
  for(const s of[-1,1]){const ze=s<0?-a:h+a;for(let k=0;k<N;k++){const x0=-a+(w+2*a)*k/N,x1=-a+(w+2*a)*(k+1)/N,cc=E.mul(ct,.92+.14*r());Qd([x0,ey,ze],[x1,ey,ze],[x1,y0+al,zc],[x0,y0+al,zc],cc,mt,[(x0+x1)/2,0,zc])}
    Qd([-a,ey-.07,ze],[w+a,ey-.07,ze],[w+a,y0+al-.07,zc],[-a,y0+al-.07,zc],[.42,.3,.2],61,[w/2,99,zc]);B(-a,w+a,ey-.12,ey+.03,ze-.03,ze+.03,[.45,.32,.22],61);
    if(!liv){for(let x=-a+.15;x<w+a;x+=.95)Qd([x,ey-.17,ze],[x+.08,ey-.17,ze],[x+.08,y0+(1-0)*0-.12,s<0?0:h],[x,y0-.12,s<0?0:h],[.4,.28,.18],61,[x,99,ze]);
      if(S.te===1){E.fi=1;const L=.27;for(let x=-a+.13;x<w+a;x+=L)T([x,ey+.012,ze-s*.02],[x,y0+al+.012,zc],.062,.055,5,E.mul(ct,.82+.36*r()),46,true);E.fi=0}else for(let x=-a+.3;x<w+a;x+=.9)T([x,ey+.015,ze],[x,y0+al+.015,zc],.022,.022,4,E.mul(ct,.9),47,false)}
    T([-a,ey-.0,ze],[-a,y0+al,zc],.05,.05,5,[.42,.3,.2],61);T([w+a,ey,ze],[w+a,y0+al,zc],.05,.05,5,[.42,.3,.2],61)}
  if(S.te===1)for(let x=-a,k=0;x<w+a-.1;x+=.5,k++)T([x,y0+al+.05,zc],[Math.min(w+a,x+.52),y0+al+.035,zc],.13,.115,7,E.mul(ct,.85+.3*r()),46);else B(-a,w+a,y0+al-.03,y0+al+.04,zc-.16,zc+.16,E.mul(ct,.85),52);
  const mu=S.p2&&S.mF!==50?43:S.mF;for(const[x,k]of[[0,-1],[w,1]]){Qd([x,H-.02,0],[x,H-.02,h],[x,y0+al-.05,zc],[x,y0+al-.05,zc],cF,mu,[x-k,H,zc]);B(x-.04,x+.04,H+al*.42,H+al*.42+.42,zc-.3,zc+.3,[.2,.17,.14],61)}
  if(E.o.bio===3)for(const s of[-1,1]){const ze=s<0?-a:h+a;Qd([-a+.04,ey+.1,ze+s*.02],[w+a-.04,ey+.1,ze+s*.02],[w+a-.04,y0+al+.13,zc],[-a+.04,y0+al+.13,zc],[.93,.96,1],43,[w/2,0,zc]);B(-a+.04,w+a-.04,ey-.02,ey+.1,ze-.01,ze+.04,[.93,.96,1],43)}
  if(r()<.55){const x=w*(.2+.55*r()),z=zc+(r()<.5?-1:1)*h*.17;B(x-.28,x+.28,y0+al*.4,y0+al+.75,z-.28,z+.28,[.55,.45,.4],45);B(x-.34,x+.34,y0+al+.75,y0+al+.85,z-.34,z+.34,[.6,.58,.54],49)}
  else if(!liv){T([w*.85,y0+al*.3,h*.3],[w*.85,y0+al+1.3,h*.3],.018,.014,5,[.5,.5,.52],21);for(let k=0;k<4;k++)T([w*.85-.4+k*.05,y0+al+.9+k*.1,h*.3],[w*.85+.4-k*.05,y0+al+.9+k*.1,h*.3],.008,.008,4,[.6,.6,.62],21)}};
// lo que va arriba de la planta baja: segundo piso cerrado con balcón, techo según el estilo y galería al frente
EST.arriba=(E,w,h,cF0,cF,S)=>{const{B,T,Ch,Qd,r,liv,C}=E;let H=2.98;
  if(S.p2){const dy=EST.F2,c2=r()<.5?cF:cF0,m2=S.mF===45&&r()<.6?43:S.mF,cI=E.de(EST.INT),E2=Object.assign({},E,{sinZ:1,dy,B:(a,b,c,d,e,f,g,mt,op)=>{B(a,b,c+dy,d+dy,e,f,g,mt,op?Object.assign({},op,{ch:0}):op);if(op&&op.ch)E2.Ch(a,b,e,f,op.h||d,Math.max(0,c))},T:(a,b,...q)=>T([a[0],a[1]+dy,a[2]],[b[0],b[1]+dy,b[2]],...q),Ch:(a,b,c,d,h2,lo)=>{Ch(a,b,c,d,h2+dy);const q=E.Q[E.Q.length-1];q.k='a';q.lo=dy+Math.max(.15,lo||0)}}),V=(a,b)=>[a,b,.9,2.05,'v'],pa=(...a)=>EST.pared(E2,...a,c2,cI,2.8,m2),en=E.en,anc=w>10,mu=E.de(EST.MAD);
    B(-.12,w+.12,H-.02,dy-.03,-.12,h+.12,E.mul(cF0,1.1),43,{b:.02});B(.1,w-.1,dy-.04,dy,.1,h-.1,[.6,.44,.3],61);
    pa(0,h,w,h,[V(.7,1.9),[C+.65,C+1.75,0,2.1,'p'],V(2*C+.6,2*C+1.8),V(w-1.95,w-.65)],1);pa(0,0,w,0,[V(1.2,2.4),[5.35,6.45,0,2.1,'p'],V(w-1.85,w-.75)],-1);pa(0,0,0,h,[V(C+.5,C+1.6),V(2*C+1.4,2*C+2.6)],-1);pa(w,0,w,h,[V(C-.1,C+1.1),V(2*C+1.2,2*C+2.4)],1);
    // por dentro: pasillo al medio, un dormitorio a cada lado
    pa(2*C,.2,2*C,h-.2,[[C+.5,C+1.6,0,2.08,'p']],0);pa(3*C,.2,3*C,h-.2,[[2*C+.3,2*C+1.4,0,2.08,'p']],0);
    E.fi=1;en(1.0,3*C+.6,1,()=>0);en(.2,2*C+.2,1,()=>EST.cama(E2,mu,E.de([[.2,.3,.42],[.45,.16,.14],[.5,.42,.24]])));en(.2,2*C+1.15,1,()=>EST.mesaLuz(E2,mu));en(3.4,.2,0,()=>EST.ropero(E2,mu));en(2.5,2*C+.7,0,()=>EST.alfombra(E2,1.7,1.3,E.de([[.42,.18,.14],[.2,.28,.36]])));en(2.4,h*.5,0,()=>EST.lampara(E2,2.76));en(.2,1.6,1,()=>EST.cuadro(E2,.6,.5,[.5,.35,.2]));
    if(anc){en(w-.2,C*.5+.2,3,()=>EST.cama(E2,mu,E.de([[.3,.4,.26],[.4,.24,.36]])));en(w-.2,h-1.0,3,()=>EST.biblio(E2,mu));en(3*C+1.1,h-1.2,0,()=>{EST.mesa(E2,1.1,.65,mu);en(0,-.68,0,()=>EST.silla(E2,mu),[.25,0,.2])});en(4*C+.1,h*.5,0,()=>EST.lampara(E2,2.76))}
    else{en(w-.7,.2,0,()=>EST.cama(E2,mu,E.de([[.3,.4,.26],[.4,.24,.36]])));en(w-.2,h-1,3,()=>EST.biblio(E2,mu));en(3.5*C,h*.5,0,()=>EST.lampara(E2,2.76))}
    en(2*C+.65,h-.55,0,()=>EST.maceta(E2,.7));en(2.5*C,h*.42,0,()=>EST.lampara(E2,2.76));en(2.5*C,h*.55,0,()=>EST.alfombra(E2,1.1,3.4,[.34,.2,.16]));E.fi=0;
    // balcón: se sale por la puerta del dormitorio
    const bx=C+.1,bz=C+2.3,fz=h+1.05,ba=E.de([[.12,.13,.14],[.85,.84,.8],[.3,.2,.14]]);B(bx,bz,H-.04,dy,h-.05,fz,E.mul(cF0,1.12),49,{b:.02});for(const x of[bx+.15,bz-.25])Qd([x,H-.04,h],[x+.1,H-.04,h],[x+.1,H-.04,fz-.15],[x,H-.4,h],E.mul(cF0,.9),49,[x,9,h]);
    const bar=(p,q,n)=>{for(const y of[.45,.95])T([p[0],p[1]+y,p[2]],[q[0],q[1]+y,q[2]],.022,.022,5,ba,60);for(let i=0;i<=n;i++){const t=i/n,P=[0,1,2].map(k=>p[k]+(q[k]-p[k])*t);T(P,[P[0],P[1]+.95,P[2]],.011,.011,4,ba,60,false)}},ra=(a,b,c,d,y0,y1)=>{Ch(a,b,c,d,y1);const q=E.Q[E.Q.length-1];q.k='a';q.lo=y0},nb=liv?3:6;
    bar([bx+.04,dy,h],[bx+.04,dy,fz-.05],nb);bar([bz-.04,dy,h],[bz-.04,dy,fz-.05],nb);bar([bx+.04,dy,fz-.05],[bz-.04,dy,fz-.05],nb*2);ra(bx-.02,bx+.06,h,fz,dy+.15,dy+.95);ra(bz-.06,bz+.02,h,fz,dy+.15,dy+.95);ra(bx,bz,fz-.08,fz,dy+.15,dy+.95);
    // escalera de cemento por atrás, con baranda y descanso frente a la puerta de arriba
    {const x0=1,x1=5,x2=6.75,z0=-1.14,z1=-.02,N=17,ce=[.6,.58,.54],yy=x=>Math.min(1,(x-x0)/(x1-x0))*dy;for(let i=0;i<N;i++){const a=x0+(x1-x0)*i/N,b2=x0+(x1-x0)*(i+1)/N,y=dy*(i+1)/N;B(a,b2+.03,Math.max(-.3,y-.42),y,z0,z1,E.mul(ce,.92+.12*r()),49,{b:.012})}
      Qd([x0,-.32,z0+.02],[x0,-.32,z1],[x1,dy-.4,z1],[x1,dy-.4,z0+.02],E.mul(ce,.8),49,[3,9,-.5]);B(x1,x2,dy-.18,dy,z0,z1,ce,49,{b:.015});for(const x of[x1+.1,x2-.25])B(x,x+.16,-.4,dy-.18,z0+.03,z0+.19,E.mul(ce,.95),49);
      bar([x0+.1,dy/N,z0+.05],[x1,dy,z0+.05],liv?5:12);bar([x1,dy,z0+.05],[x2-.04,dy,z0+.05],nb);bar([x2-.04,dy,z0+.05],[x2-.04,dy,z1],3);
      ra(x1,x2,z0-.02,z0+.06,dy+.15,dy+.95);ra(x2-.08,x2,z0,z1,dy+.15,dy+.95);for(let i=0;i<4;i++){const a=x0+i,y=yy(a+.2);ra(a+.2,a+1.05,z0-.02,z0+.05,y+.15,y+1.5)}
      Ch(x0+.25,x2,z0,z1,1.2);E.Q[E.Q.length-1].k='b'}
    E.farol(5.05,dy+2.25,-.25,.6);B(4.98,5.12,dy+2.2,dy+2.42,-.14,-.02,[.1,.1,.1],52);B(5,5.1,dy+2.14,dy+2.2,-.13,-.03,[1,.82,.52],31);H=5.98}
  if(S.te)EST.dosAguas(E,w,h,H,S,S.p2?cF0:cF);else EST.techo(E,w,h,H);
  if(S.ga){const L=1.95,yv=2.66,yo=2.3,pc=S.te===2?E.de([[.5,.36,.24],[.7,.68,.62]]):[.5,.36,.24],ct=S.te===2?[.55,.52,.48]:[.56,.42,.34];B(-.1,w+.1,-.4,.05,h+.02,h+L,E.de([[.62,.42,.34],[.6,.58,.54]]),49,{b:.02});
    Qd([-.3,yo,h+L+.35],[w+.3,yo,h+L+.35],[w+.3,yv,h],[-.3,yv,h],ct,S.te===2?47:46,[w/2,0,h]);Qd([-.3,yo-.05,h+L+.35],[w+.3,yo-.05,h+L+.35],[w+.3,yv-.05,h],[-.3,yv-.05,h],[.42,.3,.2],61,[w/2,99,h]);B(-.3,w+.3,yo-.14,yo+.02,h+L+.3,h+L+.36,[.42,.3,.2],61);B(-.1,w+.1,yo+.0,yo+.14,h+L-.2,h+L-.06,[.45,.32,.22],61);
    for(const x of[.1,C+.3,2*C+.1,w-C+.1,w-.1]){if(r()<.5||liv)B(x-.06,x+.06,.05,yo+.02,h+L-.19,h+L-.07,pc,61,{b:.01});else{T([x,.05,h+L-.13],[x,yo+.02,h+L-.13],.075,.065,9,[.86,.84,.78],43);B(x-.12,x+.12,.05,.35,h+L-.25,h+L-.01,[.6,.56,.5],5,{b:.02})}Ch(x-.08,x+.08,h+L-.21,h+L-.05,2.4)}
    if(!liv){E.fi=1;E.en(w-1.3,h+.1,0,()=>{B(-.7,.7,.4,.45,0,.42,[.5,.36,.24],61,{b:.01});for(const q of[-.6,.55]){B(q,q+.06,.05,.4,.02,.4,[.4,.28,.18],61)}for(const y of[.62,.8])B(-.7,.7,y,y+.1,.0,.04,[.5,.36,.24],61)});Ch(w-2,w-.6,h+.08,h+.55,.5);E.fi=0}
    if(E.o.bio===3)Qd([-.28,yo+.09,h+L+.36],[w+.28,yo+.09,h+L+.36],[w+.28,yv+.09,h],[-.28,yv+.09,h],[.93,.96,1],43,[w/2,0,h])}};
// ── culata jovái: dos piezas separadas por un paso techado, galería al frente y techo de tejas que cubre todo
EST.casaC=E=>{const{en,B,T,Ch,Qd,C,r,WL:w,HL:h,liv}=E,S=EST.estilo(E.o),cF=E.de([[.9,.88,.82],[.88,.8,.62],[.72,.78,.72],[.84,.6,.46]]),cD=E.de(EST.INT),m=E.de(EST.MAD),m2=E.de(EST.MAD),d=3*C,ma=[.42,.3,.2],pa=(...a)=>EST.pared(E,...a,cF,cD,2.98,43);
  pa(0,d,2*C,d,[[1.5,2.9,.9,2.05,'v']],1);pa(0,0,2*C,0,[[1.4,2.6,.95,2.05,'v']],-1);pa(0,0,0,d,[[C+.4,C+1.6,.95,2.05,'v']],-1);pa(2*C,0,2*C,d,[[C+.5,C+1.6,0,2.08,'p']],1);
  pa(3*C,d,w,d,[[1.5,2.9,.9,2.05,'v']],1);pa(3*C,0,w,0,[[1.9,3.1,.95,2.05,'v']],-1);pa(w,0,w,d,[[C+.4,C+1.6,.95,2.05,'v']],1);pa(3*C,0,3*C,d,[[C+.9,C+2,0,2.08,'p']],-1);
  EST.dosAguas(E,w,h,2.98,S,cF);
  // galería: horcones, viga y piso de ladrillo
  B(-.05,w+.05,-.4,.02,d,h+.15,[.52,.42,.37],45);B(2*C,3*C,-.3,.018,-.1,d,[.52,.42,.37],45);B(-.1,w+.1,2.72,2.98,h-.3,h-.1,ma,61);for(const x of[.2,C+.3,2*C+.1,3*C-.1,4*C-.3,w-.2]){T([x,-.2,h-.2],[x,2.74,h-.2],.1,.085,8,[.44,.33,.24],18);B(x-.3,x+.3,2.6,2.74,h-.27,h-.13,ma,61);Ch(x-.1,x+.1,h-.3,h-.1,2.8)}
  B(2*C,3*C,2.7,2.98,-.02,.16,ma,61);for(const x of[1.1,3*C+.7]){B(x-.05,x+.05,2.05,2.2,d+.02,d+.12,[1,.8,.5],31);E.farol(x,2,d+.4,.8)}
  // hamaca en el paso
  {const x0=2*C+.08,x1=3*C-.08,z=1.5,N=liv?4:8,P=(i,o)=>{const t=i/N;return[x0+(x1-x0)*t,1.75-Math.sin(t*3.1416)*1.1+Math.abs(o)*.12*Math.sin(t*3.1416),z+o*.42*Math.sin(t*3.1416)]},ch=E.de([[.75,.3,.22],[.85,.78,.6],[.25,.42,.5]]);for(let i=0;i<N;i++)for(const o of[-1,0])for(const k of[-1,1])Qd(P(i,o),P(i+1,o),P(i+1,o+1),P(i,o+1),E.mul(ch,i&1?1:.8),57,[(x0+x1)/2,k*50,z])}
  E.fi=1;en(.95,.2,0,()=>EST.cama(E,m,E.de([[.2,.3,.42],[.45,.16,.14],[.28,.36,.26]])));en(1.75,.2,0,()=>EST.mesaLuz(E,m));en(3.2,.2,0,()=>EST.cama(E,m,E.de([[.5,.4,.2],[.3,.24,.4]])));en(.2,d-1.2,1,()=>EST.ropero(E,m));en(2.4,d-1.7,0,()=>EST.alfombra(E,1.6,1.2,[.42,.18,.14]));en(C,d*.5,0,()=>EST.lampara(E,2.96));
  en(3*C+1.3,.2,0,()=>EST.cocina(E,2.4,m2));en(w-.55,.2,0,()=>EST.heladera(E));en(4*C+.3,d-2,0,()=>{EST.mesa(E,1.5,.85,m2);for(const x of[-.4,.4]){en(x,-.78,0,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2]);en(x,.78,2,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2])}});en(4*C+.3,d-2,0,()=>EST.lampara(E,2.96));if(!liv)en(w-.2,d-1.2,3,()=>EST.biblio(E,m2));
  en(1.6,d+.12,0,()=>{B(-.8,.8,.42,.47,0,.4,m,61,{b:.01});for(const q of[-.7,.62])B(q,q+.08,0,.42,.04,.36,E.mul(m,.8),61);Ch(-.8,.8,0,.42,.5)});en(4*C+.9,d+1,0,()=>{EST.mesa(E,.8,.6,m2);en(-.75,0,1,()=>EST.silla(E,m2),[.2,0,.2])});en(.45,h-.65,0,()=>EST.maceta(E,.7));en(w-.5,d+.4,0,()=>EST.maceta(E,.55));E.fi=0};
// ── poste de luz de hormigón con cruceta, aisladores y cables hasta el siguiente; algunos con farol o transformador
EST.poste=E=>{const{T,B,Ch,r,C,P,liv,o}=E,m=C/2,gr=[.62,.6,.56],al=8.1;B(m-.13,m+.13,-.6,al,m-.13,m+.13,gr,49,{b:.03});for(const y of[al-.45,al-1.15]){B(m-.85,m+.85,y,y+.1,m-.05,m+.05,[.4,.33,.26],61);for(const x of[-.75,0,.75])if(y>al-1||x)T([m+x,y+.1,m],[m+x,y+.26,m],.045,.035,6,[.78,.8,.78],14)}Ch(m-.15,m+.15,m-.15,m+.15,8);
  if(o.far){T([m,al-1.7,m],[m+0,al-1.35,m+1.5],.035,.03,6,[.5,.52,.54],21);B(m-.12,m+.12,al-1.42,al-1.3,m+1.35,m+1.85,[.3,.32,.34],60,{b:.02});B(m-.09,m+.09,al-1.44,al-1.42,m+1.42,m+1.8,[1,.86,.6],31);E.farol(m,al-1.5,m+1.6,1.35,5.9)}else if(r()<.2){T([m+.4,al-2.4,m],[m+.4,al-1.5,m],.27,.27,12,[.45,.48,.46],60);T([m+.4,al-1.5,m],[m+.4,al-1.3,m],.05,.04,6,[.8,.8,.78],14);B(m+.1,m+.25,al-2.1,al-1.9,m-.05,m+.05,[.3,.3,.3],52)}
  if(o.sig){const[X,Z,rot]=o.sig,dy=gb[Z*W+X]-o.Y,A=E.pl(m,m),cx=(X+.5)*CELL,cz=(Z+.5)*CELL,N=liv?4:9;let ax=o.rot&1?[0,1]:[1,0];for(const[u,y]of[[-.75,al-.19],[0,al-.19],[.75,al-.19],[-.75,al-.89],[.75,al-.89]]){const p=t=>[A[0]+ax[0]*u+(cx-A[0])*t,y+dy*t-Math.sin(t*3.1416)*(.55+.2*Math.abs(u)),A[1]+ax[1]*u+(cz-A[1])*t];for(let i=0;i<N;i++)P.push({t:1,a:p(i/N),b:p((i+1)/N),r0:.016,r1:.016,n:3,c:[.05,.05,.055],mt:0,tapa:false,f:0})}}};
// ── casa de 5 x 4 casillas (12 x 9,6 m): living con comedor y cocina, dos dormitorios, baño y pasillo. El frente mira a +z
EST.casaB=E=>{const{en,B,C,r,WL:w,HL:h,liv}=E,S=EST.estilo(E.o),cF0=E.de(EST.PINT),cF=S.mF===45?E.de([[.6,.47,.4],[.53,.42,.37],[.62,.53,.46]]):S.mF===50?E.de([[.62,.5,.38],[.4,.5,.52],[.66,.62,.54]]):cF0,cD=E.de(EST.INT),cT=E.de(EST.INT),m=E.de(EST.MAD),m2=E.de(EST.MAD),pa=(...a)=>EST.pared(E,...a,2.98,S.mF);
  pa(0,h,w,h,[[.6,1.9,.95,2.1,'v'],[C+.65,C+1.75,0,2.1,'p'],[2*C+.7,2*C+2.1,.95,2.1,'v'],[4*C-.1,4*C+1.3,.95,2.1,'v']],1,cF,cD);
  pa(0,0,w,0,[[.7,1.9,.95,2.1,'v'],[2*C+1.55,2*C+2.15,1.5,2.1,'v'],[4*C-.2,4*C+1.1,.95,2.1,'v']],-1,cF,cD);
  pa(0,0,0,h,[[C+.5,C+1.6,.95,2.1,'v'],[2*C+1.6,2*C+2.9,.95,2.1,'v']],-1,cF,cD);
  pa(w,0,w,h,[[C-.1,C+1.1,.95,2.1,'v'],[2*C+.65,2*C+1.75,0,2.1,'p']],1,cF,cD);
  pa(.2,2*C,2*C,2*C,[],0,cF,cD);pa(3*C,2*C,w-.2,2*C,[],0,cF,cD);pa(2*C,.2,2*C,2*C,[[C+.45,C+1.55,0,2.08,'p']],0,cF,cT);pa(3*C,.2,3*C,2*C,[[C+.45,C+1.55,0,2.08,'p']],0,cF,cT);pa(2*C,C,3*C,C,[[.65,1.75,0,2.08,'p']],0,cF,cD);
  EST.arriba(E,w,h,cF0,cF,S);
  E.fi=1;// dormitorio 1
  en(.95,.2,0,()=>EST.cama(E,m,E.de([[.2,.3,.42],[.45,.16,.14],[.28,.36,.26]])));en(1.75,.2,0,()=>EST.mesaLuz(E,m));en(3.55,.2,0,()=>EST.ropero(E,m));en(1.4,3.4,0,()=>EST.alfombra(E,1.5,1,[.32,.2,.18]));en(.2,1.75,1,()=>EST.cuadro(E,.6,.5,[.5,.3,.2]));en(2.4,2.4,0,()=>EST.lampara(E,2.96));
  // dormitorio 2
  en(3*C+.72,.2,0,()=>EST.cama(E,m2,E.de([[.55,.42,.2],[.2,.36,.36],[.4,.24,.36]])));en(w-.2,.75,3,()=>EST.ropero(E,m2));en(3*C+1.55,.2,0,()=>EST.mesaLuz(E,m2));if(!liv)en(4*C,2*C-.06,2,()=>EST.biblio(E,m2));en(4*C,2.4,0,()=>EST.lampara(E,2.96));
  // baño
  B(2*C+.06,3*C-.06,.0,1.5,.2,.215,[.72,.8,.8],63);B(2*C+.06,2*C+.075,0,1.5,.2,C-.06,[.72,.8,.8],63);B(3*C-.075,3*C-.06,0,1.5,.2,C-.06,[.72,.8,.8],63);en(2*C+.38,.215,0,()=>EST.inodoro(E));en(2*C+1.12,.215,0,()=>EST.lavabo(E));en(3*C-.55,.215,0,()=>EST.ducha(E));en(2.5*C,C*.55,0,()=>EST.lampara(E,2.96));
  // living
  en(.2,3.1*C,1,()=>EST.sofa(E,E.de([[.3,.36,.34],[.5,.24,.16],[.42,.38,.3]])));en(1.5,2*C+.06,0,()=>EST.rackTV(E,m));en(1.95,3.1*C,0,()=>EST.alfombra(E,1.5,1.9,E.de([[.42,.16,.12],[.18,.26,.32],[.34,.3,.16]])));en(4.35,2*C+.06,0,()=>EST.biblio(E,m));en(.5,h-.5,0,()=>EST.maceta(E,.8));en(2.6,3*C,0,()=>EST.lampara(E,2.96));en(3.9,h-.2,2,()=>EST.cuadro(E,.7,.5,[.25,.4,.3]));
  // cocina y comedor
  en(3*C+1.35,2*C+.06,0,()=>EST.cocina(E,2.4,m2));en(w-.55,2*C+.06,0,()=>EST.heladera(E));en(4*C+.45,3*C+1.15,0,()=>{EST.mesa(E,1.3,.8,m2);for(const[x,k]of[[-.32,0],[.32,0]])en(x,-.72,k,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2]);for(const x of[-.32,.32])en(x,.72,2,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2])});en(4*C+.4,3*C+1.1,0,()=>EST.lampara(E,2.96));
  E.fi=0;EST.afuera(E,w,h)};
// ── casa de 4 x 4 casillas (9,6 x 9,6 m)
EST.casaA=E=>{const{en,B,C,r,WL:w,HL:h,liv}=E,S=EST.estilo(E.o),cF0=E.de(EST.PINT),cF=S.mF===45?E.de([[.6,.47,.4],[.53,.42,.37],[.62,.53,.46]]):S.mF===50?E.de([[.62,.5,.38],[.4,.5,.52],[.66,.62,.54]]):cF0,cD=E.de(EST.INT),cT=E.de(EST.INT),m=E.de(EST.MAD),m2=E.de(EST.MAD),pa=(...a)=>EST.pared(E,...a,2.98,S.mF);
  pa(0,h,w,h,[[.7,2,.95,2.1,'v'],[C+.65,C+1.75,0,2.1,'p'],[3*C-.7,3*C+.7,.95,2.1,'v']],1,cF,cD);pa(0,0,w,0,[[1.7,3,.95,2.1,'v'],[2*C+1.55,2*C+2.15,1.5,2.1,'v'],[3*C+.6,3*C+1.7,.95,2.1,'v']],-1,cF,cD);
  pa(0,0,0,h,[[C+.5,C+1.6,.95,2.1,'v'],[2*C+.65,2*C+1.75,0,2.1,'p']],-1,cF,cD);pa(w,0,w,h,[[C+.2,C+1.3,.95,2.1,'v'],[3*C-.2,3*C+1.1,.95,2.1,'v']],1,cF,cD);
  pa(.2,2*C,2*C,2*C,[],0,cF,cD);pa(3*C,2*C,w-.2,2*C,[],0,cF,cD);pa(2*C,.2,2*C,2*C,[[C+.45,C+1.55,0,2.08,'p']],0,cF,cT);pa(3*C,.2,3*C,2*C,[[C+.45,C+1.55,0,2.08,'p']],0,cF,cT);pa(2*C,C,3*C,C,[[.65,1.75,0,2.08,'p']],0,cF,cD);
  EST.arriba(E,w,h,cF0,cF,S);
  E.fi=1;en(.75,.2,0,()=>EST.cama(E,m,E.de([[.2,.3,.42],[.45,.16,.14],[.28,.36,.26]])));en(3.7,.2,0,()=>EST.ropero(E,m));en(1.5,2*C-.06,2,()=>EST.biblio(E,m));en(2.4,2.5,0,()=>EST.alfombra(E,1.4,1.4,[.2,.26,.34]));en(2.4,2.4,0,()=>EST.lampara(E,2.96));
  en(w-.55,.2,0,()=>EST.mesaLuz(E,m2));en(3*C+.8,.2,0,()=>EST.cuadro(E,.5,.6,[.4,.45,.3]));en(w-.2,1.5,3,()=>EST.rackTV(E,m2));en(3.5*C,2.4,0,()=>EST.lampara(E,2.96));
  B(2*C+.06,3*C-.06,0,1.5,.2,.215,[.82,.76,.66],63);B(2*C+.06,2*C+.075,0,1.5,.2,C-.06,[.82,.76,.66],63);B(3*C-.075,3*C-.06,0,1.5,.2,C-.06,[.82,.76,.66],63);en(2*C+.38,.215,0,()=>EST.inodoro(E));en(2*C+1.12,.215,0,()=>EST.lavabo(E));en(3*C-.55,.215,0,()=>EST.ducha(E));en(2.5*C,C*.55,0,()=>EST.lampara(E,2.96));
  en(1.15,h-.2,2,()=>EST.sofa(E,E.de([[.3,.36,.34],[.5,.24,.16],[.42,.38,.3]])));en(3.4,2*C+.06,0,()=>EST.rackTV(E,m));en(1.6,3.1*C,0,()=>EST.alfombra(E,2,1.4,E.de([[.42,.16,.12],[.18,.26,.32]])));en(1.6,3*C,0,()=>EST.lampara(E,2.96));
  en(3*C+1.15,2*C+.06,0,()=>EST.cocina(E,1.8,m2));en(3*C-.3,2*C+.06,0,()=>EST.heladera(E));en(3*C+.55,3*C+1.25,0,()=>{EST.mesa(E,1.1,.75,m2);for(const x of[-.28,.28])en(x,-.7,0,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2]);en(.8,0,3,()=>EST.silla(E,m2),[(r()-.5)*.5,0,.2])});en(3*C+.5,3*C+1.2,0,()=>EST.lampara(E,2.96));
  E.fi=0;EST.afuera(E,w,h)};
// cosas pegadas a la casa por afuera: farol, aire acondicionado, macetas y basura
EST.afuera=(E,w,h)=>{const{B,T,C,en,r}=E;B(C+.35,C+.47,1.95,2.2,h,h+.14,[.1,.1,.1],52);B(C+.36,C+.46,1.98,2.12,h+.02,h+.12,[1,.8,.5],31);E.farol(C+.41,1.95,h+.35,.75);B(w,w+.3,2.2,2.75,.5,1.3,[.82,.82,.8],60,{b:.02});T([w+.3,2.47,.9],[w+.31,2.47,.9],.2,.2,14,[.12,.12,.13],52);en(C+.25,h+.3,0,()=>EST.maceta(E,.5));if(r()<.6)en(2*C+.2,h+.3,0,()=>EST.maceta(E,.6));if(r()<.6){en(w+.35,h-1.1,0,()=>EST.bolsa(E));en(w+.6,h-.8,0,()=>EST.bolsa(E))}};
// ── tienda de la gasolinera, 4 x 3 casillas; el frente mira a +z
EST.tienda=E=>{const{en,B,Ch,T,C,r,WL:w,HL:h,liv}=E,cF=[.86,.85,.8],cD=[.84,.84,.8],pa=(...a)=>EST.pared(E,...a),pr=()=>E.de([[.8,.2,.12],[.9,.7,.15],[.15,.4,.6],[.2,.5,.25],[.85,.45,.1],[.8,.8,.76],[.4,.2,.45]]);
  pa(0,h,w,h,[[.5,2.9,.5,2.3,'v'],[C*1.5+.05,C*1.5+1.25,0,2.2,'a'],[C*2+1.6,w-.5,.5,2.3,'v']],1,cF,cD);pa(0,0,w,0,[[3*C+.6,3*C+1.7,0,2.1,'p']],-1,cF,cD);pa(0,0,0,h,[],-1,cF,cD);pa(w,0,w,h,[[C+.4,C+2.2,.95,2.1,'v']],1,cF,cD);
  EST.techo(E,w,h,2.98,0);B(-.42,w+.42,3.0,3.55,h+.36,h+.46,[.72,.2,.08],60,{b:.02});B(-.42,w+.42,3.2,3.3,h+.46,h+.47,[.9,.88,.8],60);
  E.fi=1;// heladeras de bebidas en la pared del fondo
  for(let k=0;k<3;k++)en(1.1+k*1.05,.2,0,()=>{B(-.5,.5,0,2.05,0,.6,[.14,.15,.16],60,{b:.02});B(-.44,.44,.2,1.9,.6,.61,[.1,.13,.15],29);B(-.42,.42,1.92,2.0,.6,.62,[.7,.9,1],31);for(let f=0;f<4;f++){B(-.42,.42,.24+f*.42,.255+f*.42,.61,.622,[.6,.62,.65],0);for(let j=0;j<(liv?4:8);j++)if(r()<.85)B(-.4+j*(liv?.2:.1),-.32+j*(liv?.2:.1),.26+f*.42,.48+f*.42+r()*.06,.611,.62,E.mul(pr(),.6+.3*r()),0)}Ch(-.5,.5,0,.62,2.05)});
  // góndola en el medio con productos de los dos lados
  en(1.75,h*.52,0,()=>{B(-1.1,1.1,0,1.4,-.03,.03,[.55,.56,.58],60);for(const y of[.1,.5,.9])B(-1.1,1.1,y,y+.03,-.36,.36,[.7,.7,.7],60);for(const y of[.13,.53,.93])for(const s of[-1,1])for(let x=-1.05;x<1;){const a=.09+r()*.1,q=.14+r()*.18;if(r()<(liv?.5:.88)){const c=E.mul(pr(),.75+.4*r()),z=s>0?.2:-.2;if(!liv&&r()<.4)for(let k=0;k<2;k++){const X=x+a/2,Z=z+(k?.07:-.06);T([X,y,Z],[X,y+q*.7,Z],a*.4,a*.4,7,c,0);T([X,y+q*.7,Z],[X,y+q,Z],a*.3,a*.16,7,E.mul(c,1.3),0)}else B(x,x+a-.012,y,y+q,s>0?.08:-.32,s>0?.32:-.08,c,0)}x+=a}Ch(-1.1,1.1,-.36,.36,1.4)});
  // mostrador con caja
  en(w-1.35,h-1.55,0,()=>{B(-1.1,1.1,0,.96,-.3,.3,[.45,.32,.22],61);B(-1.15,1.15,.96,1.01,-.35,.35,[.8,.79,.76],49,{b:.01});B(-.2,.15,1.01,1.3,-.15,.18,[.12,.12,.13],0,{b:.03});B(-.16,.11,1.18,1.38,.02,.06,[.06,.1,.08],29);for(let k=0;k<4;k++)B(.4+k*.15,.52+k*.15,1.01,1.18,-.1,.15,pr(),0);Ch(-1.1,1.1,-.35,.35,1.01)});
  en(w-.2,1.2,3,()=>EST.biblio(E,[.6,.6,.62]));for(const x of[w*.3,w*.7])B(x-.6,x+.6,2.9,2.96,h/2-.08,h/2+.08,[.9,.95,1],31);E.fi=0;en(w+.4,h-.6,0,()=>EST.bolsa(E))};
// ── techo de surtidores, 4 x 3 casillas
EST.surtidores=E=>{const{en,B,Ch,T,C,r,WL:w,HL:h}=E,rj=[.72,.2,.08],bl=[.88,.86,.8];
  B(-.3,w+.3,4.35,4.45,-.3,h+.3,[.8,.8,.78],52);B(-.35,w+.35,4.45,4.85,-.35,h+.35,bl,60);for(const[a,b,c,d]of[[-.37,w+.37,-.37,-.34],[-.37,w+.37,h+.34,h+.37],[-.37,-.34,-.37,h+.37],[w+.34,w+.37,-.37,h+.37]])B(a,b,4.5,4.8,c,d,rj,60);
  for(const x of[w*.25,w*.75])for(const z of[h*.25,h*.75])B(x-.5,x+.5,4.31,4.35,z-.25,z+.25,[1,.96,.86],31);
  for(const x of[C,w-C]){B(x-.45,x+.45,-.3,.14,h/2-2.1,h/2+2.1,[.68,.67,.63],49,{b:.04});B(x-.46,x+.46,.02,.1,h/2-2.12,h/2+2.12,[.8,.62,.1],60);Ch(x-.45,x+.45,h/2-2.1,h/2+2.1,.14);
    for(const z of[h/2-1.75,h/2+1.75]){B(x-.14,x+.14,.1,4.4,z-.14,z+.14,bl,60,{});Ch(x-.14,x+.14,z-.14,z+.14,4.4);T([x-.22,.14,z],[x-.22,.95,z],.06,.06,8,[.8,.62,.1],60);T([x+.22,.14,z],[x+.22,.95,z],.06,.06,8,[.8,.62,.1],60)}
    for(const z of[h/2-.65,h/2+.65]){B(x-.24,x+.24,.14,1.62,z-.34,z+.34,rj,60,{b:.03});B(x-.25,x+.25,.75,1.2,z-.3,z+.3,bl,60);for(const s of[-1,1]){B(s>0?x+.25:x-.262,s>0?x+.262:x-.25,1.24,1.52,z-.26,z+.26,[.05,.07,.06],29);B(s>0?x+.25:x-.32,s>0?x+.32:x-.25,.85,1.08,z+.16,z+.24,[.05,.05,.05],0,{b:.01});let a=[x+s*.28,.9,z+.2];for(const q of[[x+s*.36,.45,z+.12],[x+s*.36,.3,z-.05],[x+s*.33,.6,z-.24],[x+s*.26,1.45,z-.26]]){T(a,q,.018,.018,5,[.03,.03,.03],0,false);a=q}}Ch(x-.25,x+.25,z-.34,z+.34,1.62)}}
  for(let k=0;k<6;k++)E.Dec(5,r()*w,r()*h,.8+r(),.7+r()*.9,[.02,.02,.02])};
// cartel alto de precios, 1 casilla
EST.cartelG=E=>{const{B,Ch,C}=E,m=C/2,rj=[.72,.2,.08];for(const s of[-.7,.7])B(m+s-.07,m+s+.07,-.3,5.4,m-.07,m+.07,[.6,.6,.6],60);B(m-.95,m+.95,3.1,5.6,m-.12,m+.12,[.88,.86,.8],60,{b:.03});B(m-.9,m+.9,4.85,5.5,m-.14,m+.14,rj,60);B(m-.12,m+.12,4.95,5.4,m-.16,m+.16,[.95,.92,.85],31);B(m-.28,m+.28,5.1,5.24,m-.155,m+.155,[.95,.92,.85],31);for(let k=0;k<3;k++){const y=4.45-k*.48;B(m-.8,m+.8,y-.17,y+.17,m-.135,m+.135,[.06,.07,.08],0);for(let j=0;j<4;j++)B(m-.1+j*.21,m+.04+j*.21,y-.1,y+.1,m-.145,m+.145,[1,.55,.15],31);B(m-.72,m-.3,y-.05,y+.05,m-.14,m+.14,[.85,.85,.8],60)}Ch(m-.77,m+.77,m-.08,m+.08,3)};
// pila de cubiertas y bidones, 1 casilla
EST.gomas=E=>{const{T,B,Ch,C,r}=E;for(const[x,z,n]of[[.7,.7,4],[1.4,.9,2],[.9,1.45,3]]){for(let k=0;k<n;k++){const a=x+(r()-.5)*.08,b=z+(r()-.5)*.08,y=k*.21;T([a,y,b],[a,y+.1,b],.3,.34,14,[.05,.05,.055],30,false);T([a,y+.1,b],[a,y+.2,b],.34,.3,14,[.05,.05,.055],30);T([a,y+.201,b],[a,y+.203,b],.17,.17,12,[.01,.01,.01],0)}Ch(x-.32,x+.32,z-.32,z+.32,n*.21)}B(1.65,1.95,0,.42,1.4,1.62,[.75,.2,.1],60,{b:.04});B(1.72,1.88,.42,.5,1.46,1.56,[.6,.15,.08],60)};
// ── quiosco de 2 x 1 casillas; atiende hacia +z, puerta al costado
EST.quiosco=E=>{const{B,Ch,T,en,C,r,WL:w,HL:h,liv}=E,c=E.de([[.16,.34,.3],[.6,.24,.14],[.2,.3,.44]]),cD=[.74,.68,.56],H=2.6,pr=()=>E.de([[.8,.2,.12],[.9,.7,.15],[.15,.4,.6],[.2,.5,.25],[.85,.45,.1],[.8,.8,.76]]);
  EST.pared(E,0,h,w,h,[[.7,w-.7,1.0,2.15,'a']],1,c,cD,H,52);EST.pared(E,0,0,w,0,[],-1,c,cD,H,52);EST.pared(E,0,0,0,h,[],-1,c,cD,H,52);EST.pared(E,w,0,w,h,[[.65,1.75,0,2.05,'p']],1,c,cD,H,52);
  B(.5,w-.5,.98,1.03,h-.45,h+.3,[.7,.52,.34],61,{b:.015});Ch(.7,w-.7,h-.45,h,1.03);B(-.2,w+.2,H,H+.1,-.2,h+.2,[.85,.83,.78],43);B(-.25,w+.25,H+.1,H+.35,-.25,h+.25,E.mul(c,.8),52);
  // toldo a rayas
  const n=liv?6:12;for(let i=0;i<n;i++){const a=.3+i*(w-.6)/n,b=a+(w-.6)/n;for(let k=0;k<3;k++)B(a,b,2.5-k*.13-.02,2.5-k*.13+.012,h+k*.33,h+.35+k*.33,i&1?[.9,.88,.8]:[.75,.18,.12],62);B(a,b,2.02,2.24,h+.98,h+1.0,i&1?[.9,.88,.8]:[.75,.18,.12],62)}for(const x of[.35,w-.35])T([x,1.9,h],[x,2.24,h+.95],.015,.015,5,[.4,.4,.4],21);
  for(const y of[.5,.95,1.4,1.85]){B(.25,w-.9,y,y+.03,.2,.48,[.6,.46,.3],61);for(let x=.3;x<w-1;){const a=.08+r()*.1,q=.12+r()*.2;if(r()<(liv?.45:.85))B(x,x+a-.012,y+.03,y+.03+q,.24,.44,E.mul(pr(),.75+.4*r()),0);x+=a}}Ch(.25,w-.9,.2,.48,1.9);
  for(let k=0;k<5;k++)B(1+k*.22,1.17+k*.22,1.03,1.2,h-.25,h-.05,E.mul(pr(),.75+.4*r()),0);B(w-1.5,w-1.2,1.03,1.3,h-.4,h-.15,[.1,.1,.11],0,{b:.03});en(w*.4,h*.5,0,()=>EST.lampara(E,H));
  // afuera: revistero, freezer y tacho
  B(.15,.55,0,1.5,h+.02,h+.1,[.3,.3,.32],60);for(let k=0;k<4;k++)B(.18,.52,.25+k*.3,.5+k*.3,h+.1,h+.14,E.mul(pr(),.8),0);T([w-.35,0,h+.4],[w-.35,.75,h+.4],.2,.24,12,[.25,.32,.28],60,false)};
EST.banco=E=>{const{B,Ch,C}=E,z=C/2;for(const x of[.4,1.9]){B(x-.04,x+.04,0,.42,z-.2,z+.2,[.1,.1,.11],52);B(x-.04,x+.04,.42,.9,z-.24,z-.18,[.1,.1,.11],52)}for(let k=0;k<4;k++)B(.2,2.2,.42,.46,z-.18+k*.1,z-.1+k*.1,[.5,.34,.2],61);for(let k=0;k<3;k++)B(.2,2.2,.55+k*.13,.64+k*.13,z-.18,z-.15,[.5,.34,.2],61);Ch(.2,2.2,z-.22,z+.22,.46)};
// ── cancha de 20 x 13 casillas: arcos con red, líneas gastadas, tribuna, bancos y torres de luz
EST.cancha=E=>{const{B,Ch,T,en,Dec,r,WL:w,HL:h,liv}=E,bl=[.8,.8,.76],m=3.2,x0=m,x1=w-m,z0=m,z1=h-m-1.4,cz=(z0+z1)/2,cx=w/2;
  const li=(a,b,c,d)=>{const L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/3));for(let i=0;i<n;i++){if(r()<.04)continue;const u=(i+.5)/n;Dec(0,a+(c-a)*u,b+(d-b)*u,Math.abs(c-a)>.1?L/n+.02:.11,Math.abs(d-b)>.1?L/n+.02:.11,E.mul(bl,.75+.3*r()))}},rec=(a,b,c,d)=>{li(a,b,c,b);li(a,d,c,d);li(a,b,a,d);li(c,b,c,d)};
  rec(x0,z0,x1,z1);li(cx,z0,cx,z1);rec(x0,cz-5.5,x0+6,cz+5.5);rec(x1-6,cz-5.5,x1,cz+5.5);rec(x0,cz-3,x0+2.6,cz+3);rec(x1-2.6,cz-3,x1,cz+3);const nC=liv?18:30;for(let i=0;i<nC;i++){const a=(i+.5)/nC*6.283;P2(cx+Math.cos(a)*3.6,cz+Math.sin(a)*3.6,a)}function P2(x,z,a){const p=E.pl(x,z),q=E.pl(x-Math.sin(a),z+Math.cos(a));E.P.push({d:1,tp:0,x:p[0],z:p[1],w:3.6*6.283/nC+.04,h:.11,rot:Math.atan2(q[1]-p[1],q[0]-p[0]),c:bl})}
  for(const s of[0,1]){const x=s?x1:x0,d=s?1:-1,wh=[.92,.92,.9],g=2.5;for(const z of[cz-g,cz+g]){T([x,-.1,z],[x,2.05,z],.06,.06,10,wh,60);T([x,2.0,z],[x+d*.9,1.9,z],.03,.03,6,wh,60);T([x+d*.9,1.9,z],[x+d*1.5,0,z],.03,.03,6,wh,60);Ch(x-.07,x+.07,z-.07,z+.07,2)}T([x,2.03,cz-g],[x,2.03,cz+g],.06,.06,10,wh,60);T([x+d*1.5,.03,cz-g],[x+d*1.5,.03,cz+g],.03,.03,6,wh,60);
    const hilo=(a,b)=>T(a,b,.007,.007,3,[.85,.85,.82],0,false),N=liv?8:20;for(let i=0;i<=N;i++){const z=cz-g+i*2*g/N;hilo([x,2.0,z],[x+d*.9,1.9,z]);hilo([x+d*.9,1.9,z],[x+d*1.5,.03,z])}for(let i=1;i<(liv?4:9);i++){const t=i/(liv?4:9);hilo([x+d*(.9+.6*t),1.9*(1-t),cz-g],[x+d*(.9+.6*t),1.9*(1-t),cz+g])}for(const z of[cz-g,cz+g])for(let i=1;i<(liv?3:8);i++){const t=i/(liv?3:8);hilo([x,2*(1-t),z],[x+d*(.9+.6*t),1.9*(1-t),z])}
    Dec(5,x-d*2,cz,2.4,3.4,[.3,.22,.14])}
  // tribuna de tres escalones a lo largo
  const a0=w*.28,a1=w*.72,zt=h-2.3;for(let k=0;k<3;k++){B(a0,a1,-.3,.42*(k+1),zt+k*.68,zt+(k+1)*.68,[.62,.61,.58],49,{b:.03});B(a0+.1,a1-.1,.42*(k+1),.42*(k+1)+.045,zt+k*.68+.12,zt+k*.68+.45,E.de([[.2,.32,.46],[.5,.2,.14]]),61);Ch(a0,a1,zt+k*.68,zt+(k+1)*.68,.42*(k+1))}
  for(const[x,z]of[[1.2,1.2],[w-1.2,1.2],[1.2,h-1.2],[w-1.2,h-1.2]]){T([x,-.3,z],[x,7.5,z],.12,.07,9,[.55,.56,.57],60);B(x-.7,x+.7,7.3,7.7,z-.12,z+.12,[.3,.3,.32],60);const d=z<h/2?1:-1;for(const s of[-.42,0,.42])B(x+s-.17,x+s+.17,7.34,7.66,d>0?z+.12:z-.15,d>0?z+.15:z-.12,[1,.95,.85],31);Ch(x-.13,x+.13,z-.13,z+.13,3);B(x-.25,x+.25,-.3,.12,z-.25,z+.25,[.6,.59,.56],49,{b:.03})}
  for(const x of[w*.12,w*.8])en(x,h-2.2,0,()=>EST.banco(E));
  // dos pelotas olvidadas
  for(const[x,z]of[[x0+1.5,cz+1],[cx+4,z1+1.2]])for(let k=0;k<4;k++){const a=-1.57+k*.785,b=a+.785;T([x,.11+Math.sin(a)*.11,z],[x,.11+Math.sin(b)*.11,z],Math.cos(a)*.11+.001,Math.cos(b)*.11+.001,10,k&1?[.85,.85,.82]:[.5,.5,.48],14,false)}};
// ── colectivo abandonado, 4 x 1 casillas (9,4 m)
EST.bus=E=>{const{B,Ch,T,r,liv}=E,L=9.2,a=.2,z0=.08,z1=2.32,c=E.de([[.62,.5,.2],[.3,.42,.44],[.55,.26,.18]]),ox=[.5,.38,.3],vi=[.05,.06,.06];
  B(a,a+L,.38,1.15,z0,z1,c,56,{b:0});B(a+.02,a+L-.02,1.1,1.17,z0-.02,z1+.02,ox,56);B(a+.01,a+L-.01,.72,.9,z0-.008,z1+.008,[.78,.74,.64],56);B(a+.3,a+L-.3,2.55,2.62,z0+.5,z1-.5,E.mul(c,.8),56);B(a,a+L,1.95,2.55,z0,z1,c,56,{b:.12});B(a+.05,a+L-.05,1.15,1.95,z0+.1,z1-.1,[.035,.035,.035],0);B(a,a+.12,.38,2.4,z0,z1,c,56);
  const n=8;for(let i=0;i<=n;i++){const x=a+.05+i*(L-.1)/n;B(x-.06,x+.06,1.1,2,z0,z0+.1,c,56);B(x-.06,x+.06,1.1,2,z1-.1,z1,c,56);if(i<n)for(const z of[z0+.06,z1-.08])if(r()<.45)B(x+.06,x+(L-.1)/n-.06,1.18,1.18+.75*(.3+.7*r()),z,z+.02,vi,29)}
  B(a+L-.02,a+L+.03,1.2,2.05,z0+.15,z1-.15,vi,29);B(a+L-.02,a+L+.1,.4,.62,z0+.02,z1-.02,[.2,.2,.21],56,{b:.03});for(const z of[z0+.35,z1-.35])T([a+L,.85,z],[a+L+.04,.85,z],.12,.11,10,[.6,.6,.56],21);B(a+L-1.5,a+L-.6,.42,1.95,z1-.01,z1+.03,[.04,.04,.04],0);B(a+L-1.5,a+L-1.42,.42,1.95,z1,z1+.42,c,56);
  for(const x of[a+1.7,a+L-1.9])for(const z of[z0+.02,z1-.3]){const b=r()<.3?-.1:0;T([x,.36+b,z],[x,.36+b,z+.28],.42,.42,14,[.045,.045,.05],30);T([x,.36+b,z-.01],[x,.36+b,z+.29],.2,.2,10,ox,56);B(x-.52,x+.52,.34,.86,z<1?z0-.02:z1-.02,z<1?z0+.02:z1+.02,[.03,.03,.03],0)}
  for(let k=0;k<4;k++)E.Dec(5,r()*9.6,r()*2.4,1.2,1.1,[.05,.04,.03]);Ch(a,a+L,z0,z1,2.55)};
// ── camión abandonado, 3 x 1 casillas (6,9 m) con caja de madera
EST.camion=E=>{const{B,Ch,T,r}=E,z0=.12,z1=2.28,c=E.de([[.26,.36,.3],[.5,.2,.14],[.3,.34,.42]]),md=[.5,.38,.26],ox=[.42,.3,.24];
  B(.2,6.7,.55,.72,z0+.4,z1-.4,ox,56);B(4.75,6.75,.5,1.35,z0,z1,c,56,{b:.05});B(4.75,6.1,1.3,2.2,z0+.05,z1-.05,c,56,{b:.1});B(6.1,6.13,1.4,2.02,z0+.18,z1-.18,[.05,.06,.06],29);for(const z of[z0+.03,z1-.05])B(5,5.95,1.4,1.98,z,z+.02,[.05,.06,.06],29);B(6.72,6.82,.45,.66,z0,z1,[.25,.25,.26],56,{b:.03});for(const z of[z0+.3,z1-.3])T([6.74,.95,z],[6.79,.95,z],.12,.11,10,[.6,.6,.56],21);B(6.74,6.77,.75,1.2,z0+.55,z1-.55,[.08,.08,.08],52);
  B(.2,4.6,.72,.84,z0,z1,md,50);for(let k=0;k<3;k++){for(const z of[z0,z1-.05])if(r()<.88)B(.2,4.6-(r()<.3?1.4:0),.9+k*.27,1.1+k*.27,z,z+.05,E.mul(md,.8+.4*r()),50);if(r()<.8)B(4.55,4.6,.9+k*.27,1.1+k*.27,z0,z1,md,50)}for(let x=.3;x<4.6;x+=1.05)for(const z of[z0-.04,z1])B(x,x+.08,.7,1.7,z,z+.04,ox,56);
  for(const x of[1.3,5.6])for(const z of[z0,z1-.28]){T([x,.4,z],[x,.4,z+.28],.42,.42,14,[.045,.045,.05],30);T([x,.4,z-.01],[x,.4,z+.29],.2,.2,10,ox,56)}
  B(1,1.7,.84,1.4,.6,1.3,[.55,.42,.28],50,{b:.02});for(let k=0;k<3;k++)E.Dec(5,r()*7,r()*2.4,1.1,1,[.05,.04,.03]);Ch(.2,4.65,z0,z1,1.7);Ch(4.65,6.8,z0,z1,2.2)};
// cerco de madera de un lote: posts y tablas en tres lados, con hueco al frente
EST.cerco=E=>{const{B,Ch,r,WL:w,HL:h,liv,C}=E,c=[.62,.52,.4];const tr=(x0,z0,x1,z1)=>{const hz=z0===z1,L=hz?x1-x0:z1-z0,f=(u0,u1,y0,y1,o0,o1,k,ch)=>hz?B(x0+u0,x0+u1,y0,y1,z0+o0,z0+o1,E.mul(c,k),50,ch):B(x0+o0,x0+o1,y0,y1,z0+u0,z0+u1,E.mul(c,k),50,ch);for(const y of[.3,.8])f(0,L,y,y+.08,-.02,.02,.8);for(let u=0;u<=L;u+=C)f(Math.min(u,L-.09),Math.min(u,L-.09)+.09,-.3,1.12,-.045,.045,.75);const p=liv?.6:.2;for(let u=.08;u<L-.08;u+=p){if(r()<.07)continue;f(u,u+.115+r()*.02,.06+r()*.05,.92+r()*.12,.02,.04,.75+.45*r())}if(hz)Ch(x0,x1,z0-.05,z0+.05,1);else Ch(x0-.05,x0+.05,z0,z1,1)};
  tr(.1,.1,w-.1,.1);tr(.1,.1,.1,h-.1);tr(w-.1,.1,w-.1,h-.1)};

// ── dibujo de una pieza: caja con canto biselado, tubo o calcomanía
EST.fino=[];
EST.dib=function(K,o){const P0=EST.partes(o),P=P0.filter(q=>!q.f).concat(P0.filter(q=>q.f)),Y=o.Y;let fi=-1;const G={N:[0,0,-1],S:[0,0,1],W:[-1,0,0],E:[1,0,0]};
  for(const q of P){if(q.f&&fi<0)fi=K.nv();K.mt=q.mt;if(q.d){HD.calco(K,q.tp,q.x,q.z,q.w,q.h,q.rot||0,q.c);continue}
    if(q.q){const p=q.p.map(v=>[v[0],v[1]+Y,v[2]]);if(q.ra){const h=[q.h[0],q.h[1]+Y,q.h[2]],N=p.map(v=>{const n=v.map((w,i)=>(w-h[i])/(q.ra[i]*q.ra[i])),l=Math.hypot(...n)||1;return n.map(w=>w/l)});for(const i of[0,1,2,0,2,3])K.V(p[i],q.c,N[i])}else{const m=[0,1,2].map(i=>(p[0][i]+p[1][i]+p[2][i]+p[3][i])/4);K.cuad(p[0],p[1],p[2],p[3],q.c,q.h?[m[0]-q.h[0],m[1]-q.h[1]-Y,m[2]-q.h[2]]:[.013,1,.021])}continue}
    if(q.t){K.tubo([q.a[0],q.a[1]+Y,q.a[2]],[q.b[0],q.b[1]+Y,q.b[2]],q.r0,q.r1,q.n,q.c,q.tapa);continue}
    const g=q.g,co=g?Math.cos(g[2]):1,si=g?Math.sin(g[2]):0,p=(x,y,z)=>{if(g){const a=x-g[0],b=z-g[1];x=g[0]+a*co-b*si;z=g[1]+a*si+b*co}return[x,y+Y,z]},nn=v=>g?[v[0]*co-v[2]*si,v[1],v[0]*si+v[2]*co]:v;
    const b=BR.liv&&(BR.movil||!(EST.FINO&&EST.FINO.has(o.tp)))?0:Math.min(q.b||0,(q.y1-q.y0)*.45),x0=q.x0,x1=q.x1,z0=q.z0,z1=q.z1,y0=q.y0,yt=q.y1-b,F=(A,B2,C,D,d)=>{if(Math.hypot(B2[0]-A[0],B2[2]-A[2])*(D[1]-A[1])<.013&&!q.b)return;const c=q.cs&&q.cs[d];if(c)K.mt=c[1];K.cuad(p(...A),p(...B2),p(...C),p(...D),c?c[0]:q.c,nn(G[d]));if(c)K.mt=q.mt};
    F([x0,y0,z0],[x1,y0,z0],[x1,yt,z0],[x0,yt,z0],'N');F([x0,y0,z1],[x1,y0,z1],[x1,yt,z1],[x0,yt,z1],'S');F([x0,y0,z0],[x0,y0,z1],[x0,yt,z1],[x0,yt,z0],'W');F([x1,y0,z0],[x1,y0,z1],[x1,yt,z1],[x1,yt,z0],'E');
    const a0=x0+b,a1=x1-b,c0=z0+b,c1=z1-b,y1=q.y1;K.cuad(p(a0,y1,c0),p(a1,y1,c0),p(a1,y1,c1),p(a0,y1,c1),q.c,[0,1,0]);
    if(b){const cb=q.c.map(v=>Math.min(1,v*1.08));K.cuad(p(x0,yt,z0),p(x1,yt,z0),p(a1,y1,c0),p(a0,y1,c0),cb,nn([0,.7,-.7]));K.cuad(p(x0,yt,z1),p(x1,yt,z1),p(a1,y1,c1),p(a0,y1,c1),cb,nn([0,.7,.7]));K.cuad(p(x0,yt,z0),p(x0,yt,z1),p(a0,y1,c1),p(a0,y1,c0),cb,nn([-.7,.7,0]));K.cuad(p(x1,yt,z0),p(x1,yt,z1),p(a1,y1,c1),p(a1,y1,c0),cb,nn([.7,.7,0]))}
    if((y0>1.6||y0>.4&&(x1-x0)*(z1-z0)>.15)&&(x1-x0)*(z1-z0)>.012)K.cuad(p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1),p(x0,y0,z1),q.c,[0,-1,0])}
  if(fi>=0)EST.fino.push([fi,K.nv()]);if(o.faro){for(const f of o.faro)(HD.faros=HD.faros||[]).push([f[0],Y+f[1]-f[4],f[2],f[3]]);HD.fSucio=1}
  if(!BR.liv&&(o.tp==='bus'||o.tp==='camion')){const c=EST.caja(o);let k=o.s;const r=()=>(k=(k*16807)%2147483647)/2147483647;for(let i=0;i<16;i++){const a=r(),l=r()<.5;HD.pasto(K,(c[0]+(l?a*c[2]:(r()<.5?.05:c[2]-.05)))*CELL,Y-.02,(c[1]+(l?(r()<.5?.05:c[3]-.05):a*c[3]))*CELL,r,6,.3+.25*r(),.3)}}};
// lugar que ocupa en casillas del mapa, ya girada
EST.caja=o=>o.rot&1?[o.x,o.z,o.h,o.w]:[o.x,o.z,o.w,o.h];
// choques y caminos: se llama al cargar el mapa, antes de armar la malla
EST.hunde={bus:-.12,camion:-.08};
EST.chocar=function(m){const L=m.est;EST.mask=null;if(!L)return;const n=W*H,M=EST.mask=new Uint8Array(n);
  for(const o of L){const[x,z,w,h]=EST.caja(o);o.Y=gb[(z+(h>>1))*W+x+(w>>1)]+(EST.hunde[o.tp]||0);EST.partes(o);
    for(const q of o.Q){const a=Math.floor(q[0]/CELL),b=Math.floor((q[1]-1e-4)/CELL),c=Math.floor(q[2]/CELL),d=Math.floor((q[3]-1e-4)/CELL);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){if(i<0||j<0||i>=W||j>=H)continue;const k=j*W+i;if(MAP[j][i]==='#')continue;const nq=[q[0],q[1],q[2],q[3],q[4]+o.Y-gh[k]];if(q.k){nq.k=q.k;nq.lo=(q.lo||0)+o.Y-gh[k]}(OB[k]=OB[k]||[]).push(nq);if(q.k!=='a'&&q.k!=='t')M[k]=1}}}};
EST.caminos=function(){const M=EST.mask;EST.tapa=null;if(!M)return;const n=W*H,cabe=(x,z)=>!chocaB(x,z),tramo=(a,b)=>{const xa=nodX[a],za=nodZ[a],xb=nodX[b],zb=nodZ[b];for(let k=0;k<=12;k++)if(!cabe(xa+(xb-xa)*k/12,za+(zb-za)*k/12))return false;return true},quita=(A,v)=>{const i=A.indexOf(v);if(i>=0)A.splice(i,1)};
  const cel=[];for(let c=0;c<n;c++)if(M[c]&&!solid[c])cel.push(c);
  // dónde pisa el bot en cada casilla: el punto libre que se comunica con más vecinas
  const tapa=EST.tapa=new Uint8Array(n);
  for(let v=0;v<2;v++)for(const c of cel){hueco[c]=1;let me=null;for(let R=3;R<5&&!me;R++)for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const x=cxOf(c)+a*.26,z=czOf(c)+b*.26;if(!cabe(x,z))continue;nodX[c]=x;nodZ[c]=z;let k=0;for(const d of[1,-1,W,-W]){const j=c+d;if(j>=0&&j<n&&!solid[j]&&cabe(nodX[j],nodZ[j])&&tramo(c,j))k++}const s=k-(Math.abs(a)+Math.abs(b))*.06;if(!me||s>me[2])me=[x,z,s]}
    tapa[c]=me?0:1;if(me){nodX[c]=me[0];nodZ[c]=me[1]}else{nodX[c]=cxOf(c);nodZ[c]=czOf(c)}}
  for(const c of cel){for(const t of ady[c*2].slice())if(!(t&1)&&!tramo(c,t>>1)){quita(ady[c*2],t);quita(rev[t],c*2)}for(const t of rev[c*2].slice())if(!(t&1)&&!tramo(t>>1,c)){quita(rev[c*2],t);quita(ady[t],c*2)}}if(BR.celdas)BR.celdas=BR.celdas.filter(c=>!tapa[c])};
// auto común convertido en abandonado: óxido, vidrios opacos, gomas bajas y torcido
EST.autoViejo=function(K,v,f,cx,cz,y,s){const t=[],k2=HD.kit(t,null);f(k2);HD.K=K;const r=a=>{const q=Math.sin(s*12.9898+a*78.233)*43758.5453;return q-Math.floor(q)},an=(r(1)-.5)*.3,in_=(r(2)-.5)*.09,co=Math.cos(an),si=Math.sin(an),ox=[[.55,.4,.3],[.5,.42,.36],[.42,.36,.3]][r(3)*3|0];
  for(let i=0;i<t.length;i+=12){let x=t[i]-cx,Y=t[i+1]-y,z=t[i+2]-cz;Y+=x*in_-.09;const X=cx+x*co-z*si,Z=cz+x*si+z*co;let mt=t[i+6],c=[t[i+3],t[i+4],t[i+5]];if(mt===14){mt=56;c=c.map((q,j)=>q*.45+ox[j]*.75)}else if(mt===29||mt===10){mt=0;c=[.03,.032,.03]}else if(mt===21){mt=56;c=ox}
    const nx=t[i+7],nz=t[i+9];v.push(X,Y+y,Z,c[0],c[1],c[2],mt,nx*co-nz*si,t[i+8],nx*si+nz*co,t[i+10],t[i+11])}};
