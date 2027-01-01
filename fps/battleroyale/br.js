'use strict';
// ───────── Hostile Zone Battle Royale: todo lo propio de esta versión vive acá. El juego base (index.html y hd.js) solo tiene los enganches.
const BR={K:8,N:288,JUG:20,
  // ciudad de cada barrio, en el orden de MAPAS: 0 Nápoles 1 Asunción 2 Buenos Aires 3 Ciudad de México 4 La Habana 5 Valparaíso 6 Río 7 Egipto
  BARRIOS:[
    {k:7,n:'Egipto',a:-90,w:17,h:15,L:2,calle:2,bmin:4,bmax:5,vereda:true,galpon:.5,autos:0,arena:true},
    {k:5,n:'Valparaíso',a:-45,w:15,h:15,L:6,calle:1,bmin:3,bmax:4,vereda:false,galpon:.15,autos:0},
    {k:6,n:'Río de Janeiro',a:0,w:15,h:17,L:4,calle:1,bmin:2,bmax:3,vereda:false,galpon:.1,autos:0},
    {k:4,n:'La Habana',a:45,w:15,h:15,L:1,calle:2,bmin:4,bmax:5,vereda:true,galpon:.2,autos:.9},
    {k:0,n:'Nápoles',a:90,w:17,h:15,L:1,calle:1,bmin:3,bmax:5,vereda:true,galpon:.15,autos:.2,muelle:true},
    {k:1,n:'Asunción',a:135,w:15,h:15,L:2,calle:2,bmin:4,bmax:5,vereda:true,galpon:.25,autos:.5,feria:true},
    {k:2,n:'Buenos Aires',a:180,w:15,h:17,L:1,calle:2,bmin:4,bmax:6,vereda:true,galpon:.45,autos:.8},
    {k:3,n:'Ciudad de México',a:225,w:15,h:15,L:2,calle:2,bmin:5,bmax:6,vereda:true,galpon:.8,autos:.7}]};

// Genera la isla: devuelve un mapa con el mismo formato que los demás (f, h, c) más alt (altura de cada edificio) y bar (barrio de cada casilla)
BR.isla=function(MAPAS,semilla,nn){
  const N=nn||BR.N,W=N,H=N,GR=N>BR.N,ECO=BR.liv||GR;let s=semilla||7919;const r=()=>(s=(s*16807)%2147483647)/2147483647,ri=(a,b)=>a+Math.floor(r()*(b-a+1));
  const g=[],cap=[],pis=new Uint8Array(W*H),bar=new Uint8Array(W*H),alt=new Float32Array(W*H),des=new Float32Array(W*H),fijo=new Uint8Array(W*H),alto=new Float32Array(W*H);
  for(let z=0;z<H;z++){g.push(new Array(W).fill('~'));cap.push(new Array(W).fill('.'))}
  const cx=W/2,cz=H/2,ph=[r()*6.28,r()*6.28,r()*6.28],I=(x,z)=>z*W+x,en=(x,z)=>x>=0&&z>=0&&x<W&&z<H;
  const bw=GR?[r()*6.28,r()*6.28]:[0,0],BIO=(x,z)=>{if(!GR)return 0;const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d<N*.15)return 0;const a=Math.atan2(dz,dx)+.22*Math.sin(d*.05+bw[0])+.12*Math.sin(dx*.07+bw[1]);return Math.floor(((a/6.2832)%1+1)%1*5)%5}, // 0 campo, 1 desierto, 2 bosque, 3 nieve, 4 pantano
    nv=[cx+Math.cos(4.398)*N*.23,cz+Math.sin(4.398)*N*.23],BH=(x,z)=>{const q=BIO(x,z);return q===3?15*Math.max(0,1-Math.hypot(x-nv[0],z-nv[1])/(N*.1)):q===4?-2.2:q===1?1.6*Math.sin(x*.21)*Math.sin(z*.17):0};
  const radio=a=>(W/2-4)*Math.min(.995,.885+.05*Math.sin(3*a+ph[0])+.035*Math.sin(5*a+ph[1])+.024*Math.sin(8*a+ph[2])+.018*Math.sin(14*a+ph[0]*3)+.011*Math.sin(23*a+ph[1]*5)+.006*Math.sin(41*a+ph[2]*7));
  const costa=new Float32Array((W+1)*(H+1)).fill(99);for(let z=0;z<=H;z++)for(let x=0;x<=W;x++){const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d<W*.36)continue;const a=Math.atan2(dz,dx),R0=radio(a),q=(radio(a+.004)-radio(a-.004))/.008/R0,v=(R0-d)/Math.sqrt(1+q*q);if(v<12)costa[z*(W+1)+x]=v}
  // ancho de la playa: de casi nada (barranca con piedras) a siete casillas
  const PLA=(x,z)=>{const a=Math.atan2(z+.5-cz,x+.5-cx);return Math.max(0,Math.min(7,Math.round(2.4+3.6*Math.sin(a*4+ph[1])+2.2*Math.sin(a*11+ph[2]))))},ARB=(x,z)=>.5+.42*Math.sin(x*.071+ph[0])*Math.sin(z*.063+ph[1])+.2*Math.sin(x*.17-z*.13+ph[2])+.1*Math.sin(x*.41+z*.37);
  for(let z=3;z<H-3;z++)for(let x=3;x<W-3;x++)if(Math.hypot(x+.5-cx,z+.5-cz)<radio(Math.atan2(z+.5-cz,x+.5-cx)))g[z][x]='g';
  const libre=c=>'.,gs4m'.includes(c),L=(x,z)=>en(x,z)&&libre(g[z][x]);
  // poner algo sólido sin cortar el paso: las casillas libres de alrededor tienen que quedar unidas
  const A8=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
  const sinCortar=(x,z)=>{if(!L(x,z))return false;let t=0,n=0;for(let i=0;i<8;i++){const a=L(x+A8[i][0],z+A8[i][1]),b=L(x+A8[(i+1)%8][0],z+A8[(i+1)%8][1]);if(a)n++;if(!a&&b)t++}return n>0&&t<=1&&[0,2,4,6].filter(i=>L(x+A8[i][0],z+A8[i][1])).length>=2};
  const pone=(x,z,c)=>{if(sinCortar(x,z)){pis[I(x,z)]=g[z][x]==='g'?1:g[z][x]==='s'?2:0;g[z][x]=c;return true}return false};
  const ESC=[]; // escalones: [x,z,cuánto sube en medios metros]
  // ocupa x0..x0+w-1, z0..z0+h-1 (mínimo 5x5): la escalera sube por el borde oeste y dobla por el norte
  const terraza=(x0,z0,w,h,base)=>{for(let z=z0;z<z0+h;z++)for(let x=x0;x<x0+w;x++){const ed=x>x0&&z>z0;if(!ed){g[z][x]=',';cap[z][x]='.';continue}const bor=x===x0+1||z===z0+1||x===x0+w-1||z===z0+h-1;if(bor){g[z][x]='#';alt[I(x,z)]=base<0?-3.95:base+3.95}else{g[z][x]=',';cap[z][x]='='}}
    [[x0,z0+3,1],[x0,z0+2,2],[x0,z0+1,3],[x0,z0,4],[x0+1,z0,5],[x0+2,z0,6]].forEach(q=>{ESC.push(q);fijo[I(q[0],q[1])]=3});
    g[z0+1][x0+2]=',';cap[z0+1][x0+2]='=';alt[I(x0+2,z0+1)]=0; // por acá se entra a la terraza
    const px=x0+w-1,pz=z0+2+((h-4)>>1);g[pz][px]=',';cap[pz][px]='=';alt[I(px,pz)]=0;if(h>=6){g[z0+h-1][x0+3]='n'} // puerta de la planta baja y una ventana
    for(let x=x0+3;x<x0+w;x++)if(g[z0][x]===',')g[z0][x]=',';};
  const LOC=[],FRE=new Set(),CER=new Set(),ESCL=new Set(); // edificios con planta baja por dentro y lo que tiene que quedar libre delante de sus puertas
  const R=[]; // barrios ya ubicados
  for(const o of BR.BARRIOS){const a=o.a*Math.PI/180,bx=Math.round(cx+Math.cos(a)*N*.31-o.w/2),bz=Math.round(cz+Math.sin(a)*N*.31-o.h/2),b=Object.assign({x0:bx,z0:bz,x1:bx+o.w,z1:bz+o.h},o);R.push(b);
    for(let z=bz-2;z<bz+o.h+2;z++)for(let x=bx-2;x<bx+o.w+2;x++)if(en(x,z)&&g[z][x]==='~'&&x>2&&z>2&&x<W-3&&z<H-3)g[z][x]='g';
    for(let z=bz;z<bz+o.h;z++)for(let x=bx;x<bx+o.w;x++){g[z][x]='.';bar[I(x,z)]=o.k+1;fijo[I(x,z)]=1;des[I(x,z)]=o.L}
    if(o.k===7){ // Egipto: pirámide escalonada en el medio, con un pasillo y una cámara; columnas a los costados
      const px=bx+(o.w>>1),pz=bz+(o.h>>1)-1,q=4;b.plaza=[px,pz+q+2];b.pir=[px,pz];
      for(let z=pz-q;z<=pz+q;z++)for(let x=px-q;x<=px+q;x++){const d=Math.max(Math.abs(x-px),Math.abs(z-pz));g[z][x]='#';alt[I(x,z)]=o.L*.5+3.6+(q-d)*2.5}
      for(let z=pz-1;z<=pz+1;z++)for(let x=px-1;x<=px+1;x++){g[z][x]=',';cap[z][x]='^';alt[I(x,z)]=0}
      for(let z=pz+2;z<=pz+q;z++){g[z][px]=',';cap[z][px]='^';alt[I(px,z)]=0}
      for(const dx of[-2,2]){g[pz+q+2][px+dx]='#';alt[I(px+dx,pz+q+2)]=o.L*.5+6.5}
      for(const dx of[2,o.w-5]){const O={tp:'local',x:bx+dx,z:bz+12,w:3,h:2,rot:0,mir:dx>5,s:7919+dx*331,k:7,al:3.75,v:5};LOC.push(O);for(let z=O.z;z<O.z+2;z++)for(let x=O.x;x<O.x+3;x++){g[z][x]=',';cap[z][x]='^'}for(const[u,v]of[[1.5*CELL,2*CELL+1],[1.2,-1]]){const p=EST.mundo(O,u,v);FRE.add(I(Math.floor(p[0]/CELL),Math.floor(p[1]/CELL)))}} // dos casas de adobe frente a la pirámide
      for(const x of[bx+1,bx+o.w-2])for(let z=bz+1;z<bz+o.h-1;z+=2){g[z][x]='#';alt[I(x,z)]=o.L*.5+4.2}}
    else{
    const corta=(p,q)=>{const l=[];while(p<q){let n=ri(o.bmin,o.bmax);if(q-p-n<o.bmin+o.calle)n=q-p;l.push([p,p+n]);p+=n+o.calle}return l},xs=corta(bx+1,bx+o.w-1),zs=corta(bz+1,bz+o.h-1);
    // la manzana más cercana al medio del barrio es la plaza
    let pl=null,pd=1e9;for(const X of xs)for(const Z of zs){const d=Math.hypot((X[0]+X[1])/2-bx-o.w/2,(Z[0]+Z[1])/2-bz-o.h/2);if(d<pd){pd=d;pl=[X,Z]}}
    b.plaza=[(pl[0][0]+pl[0][1])/2,(pl[1][0]+pl[1][1])/2];
    for(const X of xs)for(const Z of zs){const w=X[1]-X[0],h=Z[1]-Z[0],base=o.L*.5,pared=(x,z,al)=>{g[z][x]='#';alt[I(x,z)]=base+al};
      if(X===pl[0]&&Z===pl[1]){ // plaza
        for(let z=Z[0];z<Z[1];z++)for(let x=X[0];x<X[1];x++)g[z][x]=',';
        const mx=(X[0]+X[1])>>1,mz=(Z[0]+Z[1])>>1;if(w>=3&&h>=3)g[mz][mx]=o.feria?'t':'f';
        if(o.feria){for(let z=Z[0];z<Z[1];z+=2)for(let x=X[0];x<X[1];x+=2)if(g[z][x]===','&&r()<(BR.liv?.4:.75))g[z][x]='p'}
        else for(const[x,z]of[[X[0],Z[0]],[X[1]-1,Z[0]],[X[0],Z[1]-1],[X[1]-1,Z[1]-1]])if(w>=4&&h>=4&&r()<.7)g[z][x]='t';
        continue}
      const al0=o.k===6?3.1+r()*1.6:o.k===5?3.4+r()*2.6:o.k===7?3.6:3.8+r()*4.6;
      if(w>=5&&h>=5&&r()<(o.k===6?0:.6)){terraza(X[0],Z[0],w,h,base);continue}
      if(w>=4&&h>=4&&r()<o.galpon){ // galpón: se entra por las puertas, adentro hay techo
        for(let z=Z[0];z<Z[1];z++)for(let x=X[0];x<X[1];x++){if(x===X[0]||z===Z[0]||x===X[1]-1||z===Z[1]-1)pared(x,z,4.3);else{g[z][x]=',';cap[z][x]='^'}}
        const pu=[[ri(X[0]+1,X[1]-2),Z[0]],[ri(X[0]+1,X[1]-2),Z[1]-1],[X[0],ri(Z[0]+1,Z[1]-2)],[X[1]-1,ri(Z[0]+1,Z[1]-2)]].sort(()=>r()-.5);
        pu.slice(0,2).forEach(([x,z])=>{g[z][x]=',';cap[z][x]='^';alt[I(x,z)]=0});pu.slice(2,3).forEach(([x,z])=>{g[z][x]='n'});
        if(w>=5&&h>=5){const x=ri(X[0]+2,X[1]-3),z=ri(Z[0]+2,Z[1]-3);g[z][x]='c'}
        continue}
      {const ve=o.vereda&&w>=3&&h>=3?1:0,a=w-2*ve,b=h-2*ve;if(a>=1&&b>=1){ // edificio con interior
        const q=((X[0]*73856093)^(Z[0]*19349663)^(o.k*83492791))>>>0,gi=a===b?q%4:a>b?(q&1)*2:1+(q&1)*2;for(let z=Z[0];z<Z[1];z++)for(let x=X[0];x<X[1];x++)g[z][x]=',';
        const s=gi&1,O={tp:'local',x:X[0]+ve,z:Z[0]+ve,w:s?b:a,h:s?a:b,rot:gi,mir:!!(q>>>5&1),s:1+q%999983,k:o.k,al:Math.max(3.9,al0),v:o.k===7?5:Math.min(a,b)<2?4:[0,1,2,2,0,3,1,2][(q>>>7)%8]};O.ex=O.w<3?-2.4:0;O.cp=O.w>=2&&O.h>=2&&O.v<4&&(al0>(ve?5.2:4.6)||q%5<2)?6.35+al0%.5:0;LOC.push(O);for(let z=O.z-1;z<=O.z+b;z++)for(let x=O.x-1;x<=O.x+a;x++)CER.add(I(x,z));
        for(let z=O.z;z<O.z+b;z++)for(let x=O.x;x<O.x+a;x++)cap[z][x]='^';continue}}
      for(let z=Z[0];z<Z[1];z++)for(let x=X[0];x<X[1];x++){const borde=x===X[0]||z===Z[0]||x===X[1]-1||z===Z[1]-1;
        if(o.vereda&&borde&&w>=3&&h>=3)g[z][x]=',';else pared(x,z,al0+(((x/3|0)*7+(z/3|0)*13)%5)*.35)}}
    }
    if(o.arena)for(let z=bz;z<bz+o.h;z++)for(let x=bx;x<bx+o.w;x++)if(g[z][x]==='.'||g[z][x]===','&&cap[z][x]!=='^')g[z][x]='s';
    { // segundo piso solo donde la escalera entra sin quedar frente a la puerta de nadie
      const Bk=LOC.filter(O=>O.k===o.k&&O.v!==5),cel=(O,u,v)=>{const p=EST.mundo(O,u,v);return I(Math.floor(p[0]/CELL),Math.floor(p[1]/CELL))},fr=O=>cel(O,((O.w>>1)+.5)*CELL,O.h*CELL+1),at=O=>O.p2?cel(O,-1,1.2):cel(O,1.2,-1),pu=new Map();for(const O of Bk){pu.set(fr(O),O);pu.set(at(O),O)}
      for(const O of Bk){if(!O.cp)continue;const S=[];for(let u=.5;u<(O.ex?7:8.2);u+=1.2)S.push(cel(O,u+O.ex,-1));const la=cel(O,-1,1.2);if(ESCL.has(la)||!S.every(i=>!ESCL.has(i)&&(!pu.has(i)||pu.get(i)===O&&i!==fr(O))&&bar[i]===o.k+1&&'.,'.includes(g[i/W|0][i%W])&&cap[i/W|0][i%W]!=='^'))continue;pu.delete(at(O));O.p2=1;O.al=O.cp;pu.set(la,O);S.forEach(i=>{ESCL.add(i);FRE.add(i)})}
      for(const O of Bk){FRE.add(fr(O));FRE.add(at(O))}}
    // cosas en la calle
    for(let z=bz;z<bz+o.h;z++)for(let x=bx;x<bx+o.w;x++){if(g[z][x]!=='.'&&g[z][x]!==','&&g[z][x]!=='s')continue;if(cap[z][x]==='^')continue;const q=r();if(FRE.has(I(x,z)))continue;
      if(g[z][x]==='.'&&q<o.autos*(BR.liv?.018:.06)&&x+1<bx+o.w&&g[z][x+1]==='.'){if(pone(x,z,'v')&&!pone(x+1,z,'v'))g[z][x]='.'}
      else if(g[z][x]==='.'&&q<o.autos*(BR.liv?.036:.12)&&z+1<bz+o.h&&g[z+1][x]==='.'&&g[z][x-1]!=='v'){if(pone(x,z,'v')&&!pone(x,z+1,'v'))g[z][x]='.'}
      else if(q>(BR.liv?.975:.955))pone(x,z,'c');else if(!BR.liv&&q>.93)pone(x,z,'b');else if(q>(BR.liv?.925:.9)&&g[z][x]===','&&o.k!==7){if(!CER.has(I(x,z)))pone(x,z,'t')}else if(q>.87&&o.k===7)pone(x,z,r()<.3?'t':'w')}
    if(o.muelle){const mx=bx+(o.w>>1);for(let z=bz+o.h;z<H-2;z++){let agua=false;for(const x of[mx,mx+1]){if(g[z][x]==='~')agua=true;g[z][x]='m';bar[I(x,z)]=o.k+1;fijo[I(x,z)]=1;des[I(x,z)]=1}if(agua&&z>bz+o.h+5)break}}}
  // puestos: un galpón con patio, a mitad de camino entre los barrios y el cerro, y otros cerca de la costa
  const poi=new Uint8Array(W*H),PU=[];
  // barrios de casas con interior, gasolineras, canchas, quioscos y casas sueltas (0.42)
  let NB=[];const ZN=[],est=[],pE=new Uint8Array(W*H),llano=new Uint8Array(W*H),tcx=new Float32Array(W*H),bioZ=new Uint8Array(W*H);let s2=semilla||4241;const r2=()=>(s2=(s2*16807)%2147483647)/2147483647,r2i=(a,b)=>a+Math.floor(r2()*(b-a+1));
  {const pon=(tp,x,z,w,h,rot,mir)=>{const o={tp,x,z,w,h,rot:rot||0,mir:!!mir,s:1+(r2()*1e6|0)};est.push(o);return EST.caja(o)},pisar=(c,k,al)=>{for(let z=c[1];z<c[1]+c[3];z++)for(let x=c[0];x<c[0]+c[2];x++){g[z][x]=',';cap[z][x]='^';pE[I(x,z)]=k;tcx[I(x,z)]=al||0}},
     lls=ESCL.forEach(i=>{llano[i]=1}),lcs=LOC.forEach(o=>{est.push(o);const c=EST.caja(o);pisar(c,o.v===2?1:o.v===3||o.v===5?3:2,2.98);for(let z=c[1];z<c[1]+c[3];z++)for(let x=c[0];x<c[0]+c[2];x++)llano[I(x,z)]=1}),
     casa=(x,z,rot)=>{const q=r2(),tp=q<.36?'casaB':q<.68?'casaA':'casaC',w=tp==='casaA'?4:5,mir=r2()<.5,c=pon(tp,x+(w===5?0:r2i(0,1)),z,w,4,rot,mir);pisar(c,1);if(EST.hayAlto(est[est.length-1])){const z2=rot===2?c[1]+c[3]:c[1]-1;for(let a=0;a<c[2];a++)if(en(c[0]+a,z2))pE[I(c[0]+a,z2)]=9}const lx=tp==='casaC'?c[0]+2:(rot===2)!==mir?c[0]+w-2:c[0]+1;return[lx,c]},
     libreZ=(x0,z0,w,h,mg)=>{for(let z=z0-mg;z<z0+h+mg;z++)for(let x=x0-mg;x<x0+w+mg;x++)if(!en(x,z)||g[z][x]!=='g'||bar[I(x,z)]||poi[I(x,z)])return false;return true},
     sitio=(w,h,mg,lejos,bio)=>{let me=null;for(let t=0;t<(bio?2500:500);t++){const a=r2()*6.283,d=N*(.1+.33*Math.sqrt(r2())),x=Math.round(cx+Math.cos(a)*d-w/2),z=Math.round(cz+Math.sin(a)*d-h/2);if(bio&&[[0,0],[w,0],[0,h],[w,h],[w>>1,h>>1]].some(([a,b])=>BIO(x+a,z+b)!==bio))continue;if(!libreZ(x,z,w,h,mg)||!libreZ(x-7,z-7,w+14,h+14,0)&&mg>2&&!en(x-9,z-9))continue;let dm=1e9,db=1e9;for(const q of ZN)dm=Math.min(dm,Math.hypot(q[0]+q[2]/2-x-w/2,q[1]+q[3]/2-z-h/2));for(const o of R)db=Math.min(db,Math.hypot((o.x0+o.x1)/2-x-w/2,(o.z0+o.z1)/2-z-h/2));const v=-db*.7+Math.min(dm,lejos)*1.3-(Math.hypot(x+w/2-cx,z+h/2-cz)<N*.13?40:0)+r2()*8;if(!me||v>me[2])me=[x,z,v]}return me},
     zona=(w,h,mg,lj,bk,nom,bio)=>{const q=sitio(w,h,mg,lj,bio);if(!q)return null;const[x0,z0]=q;ZN.push([x0,z0,w,h,nom]);for(let z=z0;z<z0+h;z++)for(let x=x0;x<x0+w;x++){const i=I(x,z);bar[i]=bk;fijo[i]=1;des[i]=3;llano[i]=1;poi[i]=1}PU.push([x0+(w>>1),z0+(h>>1)]);return q},
     arb=(x,z)=>{if(g[z][x]==='g'&&!pE[I(x,z)])pone(x,z,'t')};
   NB=['Villa Esperanza','Las Acacias','El Mirador','Costa Azul','Barrio Sur','La Loma','Nueva Estación'];
   for(let k=0;k<(GR?7:3);k++){const q=zona(30,22,3,90,17,NB[k]);if(!q)continue;const[x0,z0]=q;
     for(let x=0;x<30;x++){g[z0+9][x0+x]=g[z0+12][x0+x]=',';g[z0+10][x0+x]=g[z0+11][x0+x]='.'}for(let z=0;z<22;z++)for(const x of[14,15])g[z0+z][x0+x]='.';
     const kq=r2i(0,7);[0,7,16,23].forEach((lx,j)=>{for(const n of[0,1]){const id=j*2+n,X=x0+lx,Z=n?z0+13:z0;
       if(id===kq){for(let z=0;z<9;z++)for(let x=0;x<7;x++)g[Z+z][X+x]=z>(n?5:-1)&&n||!n&&z<3?'g':',';const zq=n?Z+1:Z+7;pisar(pon('quiosco',X+2,zq,2,1,n?2:0),3,2.7);pon('banco',X+5,n?Z+1:Z+7,1,1,n?2:0);arb(X+1,n?Z+7:Z+1);arb(X+5,n?Z+7:Z+1);for(const a of[0,3])if(r2()<.8&&g[n?Z+4:Z+4][X+a*1.5|0]===',')g[Z+4][X+(a*1.5|0)]='t';continue}
       const[dx,c]=casa(X+1,n?Z+2:Z+3,n?2:0);for(const z of n?[Z,Z+1]:[Z+7,Z+8])g[z][dx]=',';pon('cerco',X,n?Z+4:Z,7,5,n?2:0);arb(X+r2i(1,2),n?Z+7:Z+1);if(r2()<.6)arb(X+r2i(4,5),n?Z+7:Z+1);if(r2()<.5)arb(X+(dx>X+3?1:5),n?Z:Z+8)}});
     for(let n=0;n<6;n++){const x=x0+r2i(1,27),z=z0+(r2()<.5?10:11);if(Math.abs(x-x0-14)<3)continue;if([-1,0,1,2].every(a=>g[z][x+a]==='.')&&r2()<.75){g[z][x]='v';g[z][x+1]='v'}}}
   for(let k=0;k<(GR?4:2);k++){const q=zona(14,12,3,80,18,'Estación de servicio');if(!q)continue;const[x0,z0]=q;for(let z=0;z<12;z++)for(let x=0;x<14;x++)g[z0+z][x0+x]='.';
     pisar(pon('tienda',x0+5,z0+1,4,3,0),2);{const c=pon('surtidores',x0+5,z0+6,4,3,0);for(let z=c[1];z<c[1]+3;z++)for(let x=c[0];x<c[0]+4;x++){cap[z][x]='^';pE[I(x,z)]=4;tcx[I(x,z)]=4.5}}pon('cartelG',x0+12,z0+10,1,1);pon('gomas',x0+10,z0+1,1,1);g[z0+2][x0+12]='b';g[z0+1][x0+2]='b';pon('camion',x0+1,z0+10,3,1);g[z0+4][x0+1]='v';g[z0+4][x0+2]='v'}
   for(let k=0;k<(GR?3:2);k++){const q=zona(22,15,3,80,19,'La cancha');if(q)pon('cancha',q[0]+1,q[1]+1,20,13,0)}
   for(let k=0;k<(GR?14:6);k++){const n=r2()<.5,q=zona(9,10,2,45,20,'Casa de campo');if(!q)continue;const X=q[0]+1,Z=q[1]+(n?1:0);const[dx]=casa(X+1,n?Z+2:Z+3,n?2:0);for(const z of n?[Z,Z+1,Z-1]:[Z+7,Z+8,Z+9])if(en(dx,z))g[z][dx]=',';pon('cerco',X,n?Z+4:Z,7,5,n?2:0);arb(X+1,n?Z+7:Z+1);arb(X+5,n?Z+7:Z+1)}
   for(let k=0;k<(GR?8:4);k++){const q=zona(5,4,2,60,21,'Quiosco');if(!q)continue;const[x0,z0]=q;for(let z=1;z<4;z++)for(let x=0;x<5;x++)g[z0+z][x0+x]=',';pisar(pon('quiosco',x0+1,z0+1,2,1,0),3,2.7);pon('banco',x0+4,z0+3,1,1,0)}
   // lugares propios de cada bioma (0.43)
   const nada=(o,k)=>{for(let z=o[1];z<o[1]+o[3];z++)for(let x=o[0];x<o[0]+o[2];x++)pE[I(x,z)]=k||9;return o},
     camping=(bio,nom)=>{const q=zona(12,11,2,50,20,nom||'Camping',bio);if(!q)return;const[x,z]=q;nada(pon('fogon',x+5,z+5,1,1,r2i(0,3)));nada(pon('carpa',x+1,z+2,2,2,3));nada(pon('carpa',x+9,z+3,2,2,1));nada(pon('carpa',x+2,z+8,2,2,2));{const c=pon('carpaG',x+4,z+1,3,2,0);pisar(c,5,2.6)}nada(pon('cosasC',x+7,z+5,1,1,r2i(0,3)));nada(pon('cosasC',x+3,z+5,1,1,r2i(0,3)));nada(pon('lena',x+8,z+8,1,1,r2i(0,3)));for(const[a,b]of[[0,0],[11,1],[0,7],[11,9],[6,10],[10,0],[1,10]])if(r2()<.85)arb(x+a,z+b)},
     cabana=(bio)=>{const q=zona(10,9,2,50,20,'Cabaña',bio);if(!q)return;const[x,z]=q,mir=r2()<.5,c=pon('cabana',x+3,z+2,4,3,0,mir);pisar(c,1,2.7);nada(pon('lena',x+8,z+3,1,1,1));nada(pon('fogon',x+7,z+6,1,1));nada(pon('cosasC',x+2,z+6,1,1));for(const[a,b]of[[0,0],[9,0],[1,3],[9,7],[0,8],[5,0]])if(r2()<.8)arb(x+a,z+b)},
     lab=(bio,nom)=>{const q=zona(24,17,3,120,20,nom,bio);if(!q)return;const[x,z]=q;for(let b=6;b<9;b++)for(let a=3;a<20;a++)g[z+b][x+a]=',';pisar(pon('labo',x+2,z+2,6,4,0),2);{const c=pon('domo',x+11,z+2,3,3,0);nada(c);for(let b=0;b<3;b++)for(let a=0;a<3;a++)if(a===1||b===1){const X=c[0]+a,Z=c[1]+b;cap[Z][X]='^';pE[I(X,Z)]=5;tcx[I(X,Z)]=3.6}}nada(pon('antena',x+17,z+2,1,1));nada(pon('parab',x+19,z+4,2,2,r2i(0,3)));nada(pon('genera',x+9,z+3,2,1,1));{const c=pon('heli',x+3,z+10,5,5,0);for(let b=0;b<5;b++)for(let a=0;a<5;a++){pE[I(c[0]+a,c[1]+b)]=9}}pisar(pon('carpaG',x+11,z+10,3,2,0),5,2.6);nada(pon('camion',x+16,z+9,3,1,0));for(const[a,b]of[[0,0],[23,0],[0,16],[23,16],[10,8],[10,16]])nada(pon('baliza',x+a,z+b,1,1));for(const[a,b]of[[16,12],[18,12],[17,14]])g[z+b][x+a]='c';g[z+11][x+20]='b';nada(pon('cosasC',x+15,z+11,1,1))};
   if(!GR){camping(0);camping(0);cabana(0)}else{
    for(let k=0;k<3;k++)camping(2);for(let k=0;k<2;k++)camping(3,'Refugio de nieve');camping(1,'Camping del desierto');for(let k=0;k<3;k++)cabana(2);for(let k=0;k<3;k++)cabana(3);
    lab(3,'Estación polar Cero');lab(1,'Laboratorio del desierto');
    for(let k=0;k<3;k++){const q=zona(15,15,2,70,20,'Círculo de los tótems',1);if(!q)continue;const[x,z]=q;nada(pon('altar',x+6,z+6,3,3,0));for(let i=0;i<8;i++){if(k&&r2()<.15)continue;const a=i*.7854+.2,X=x+7+Math.round(Math.cos(a)*5.4),Z=z+7+Math.round(Math.sin(a)*5.4);nada(pon('totem',X,Z,1,1,r2i(0,3)))}nada(pon('penas',x,z+1,1,1));nada(pon('penas',x+13,z+13,1,1))}
    for(let k=0;k<6;k++){const q=zona(3,3,2,55,20,'Tótem perdido',1);if(q)nada(pon('totem',q[0]+1,q[1]+1,1,1,r2i(0,3)))}
    for(let k=0;k<2;k++){const q=zona(13,6,2,60,20,'Los huesos',1);if(q)nada(pon('huesos',q[0]+1,q[1]+1,11,4,0))}
    for(let k=0;k<2;k++){const q=zona(17,13,2,60,20,'La excavación',1);if(!q)continue;const[x,z]=q;nada(pon('excava',x+2,z+5,6,5,0));pisar(pon('carpaG',x+11,z+2,3,2,0),5,2.6);nada(pon('carpa',x+11,z+8,2,2,1));nada(pon('fogon',x+9,z+3,1,1));nada(pon('cosasC',x+15,z+4,1,1));g[z+2][x+4]='c';g[z+3][x+2]='c';g[z+10][x+10]='b'}
    for(let k=0;k<4;k++){const q=zona(10,9,2,50,20,'Choza del pantano',4);if(!q)continue;const[x,z]=q;pisar(pon('choza',x+3,z+2,4,3,0,r2()<.5),1,2.7);nada(pon('bote',x+6,z+7,2,1,0));for(const[a,b]of[[1,2],[8,1],[1,7],[8,5]])if(r2()<.8)nada(pon('hongos',x+a,z+b,1,1,r2i(0,3)));for(const[a,b]of[[0,0],[9,3],[0,5],[5,0]])arb(x+a,z+b)}
    for(let k=0;k<5;k++){const q=zona(3,3,1,30,20,'Hongos luminosos',k<3?4:2);if(q)for(const[a,b]of[[0,0],[1,1],[2,0]])nada(pon('hongos',q[0]+a,q[1]+b,1,1,r2i(0,3)))}
    for(let k=0;k<16;k++){const q=zona(3,2,1,30,20,'',k&1?1:3);if(q)nada(pon('penas',q[0]+1,q[1],1,1,r2i(0,3)))}}
  }
  const AN=[[5,.1,0],[9,.2,20],[8,.31,22.5],[14,.41,8]].concat(GR?[[10,.15,36],[14,.27,9],[20,.36,4],[12,.45,20]]:[]),LP=[];for(const[n,rf,d0]of AN)for(let i=0;i<n;i++)LP.push([(i*360/n+d0)*Math.PI/180,N*rf]);
  for(const[a,rr]of LP){const px=Math.round(cx+Math.cos(a)*rr)-3,pz=Math.round(cz+Math.sin(a)*rr)-3;let ok=true;
    for(let z=pz-1;z<pz+8&&ok;z++)for(let x=px-1;x<px+8;x++)if(!en(x,z)||g[z][x]!=='g'||bar[I(x,z)]){ok=false;break}if(!ok)continue;PU.push([px+3,pz+3]);
    for(let z=pz;z<pz+7;z++)for(let x=px;x<px+7;x++){g[z][x]=',';poi[I(x,z)]=1;bar[I(x,z)]=10}
    if(r()<.5){terraza(px+1,pz+1,6,6,-1);for(let n=0;n<3;n++){const x=ri(px,px+6),z=ri(pz,pz+6);if(g[z][x]===','&&cap[z][x]==='.'&&!fijo[I(x,z)])pone(x,z,'c')}continue}
    const gx=px+1+ri(0,1),gz=pz+1+ri(0,1),gw=ri(4,5),gh2=4;
    for(let z=gz;z<gz+gh2;z++)for(let x=gx;x<gx+gw;x++){if(x===gx||z===gz||x===gx+gw-1||z===gz+gh2-1){g[z][x]='#';alt[I(x,z)]=-4.2}else{g[z][x]=',';cap[z][x]='^'}}
    const pu=[[ri(gx+1,gx+gw-2),gz],[ri(gx+1,gx+gw-2),gz+gh2-1],[gx,gz+1+ri(0,1)],[gx+gw-1,gz+1+ri(0,1)]].sort(()=>r()-.5);pu.slice(0,2).forEach(([x,z])=>{g[z][x]=',';cap[z][x]='^';alt[I(x,z)]=0});g[pu[2][1]][pu[2][0]]='n';
    for(let n=0;n<5;n++){const x=ri(px,px+6),z=ri(pz,pz+6);if(g[z][x]===','&&cap[z][x]!=='^')pone(x,z,r()<.6?'c':'w')}}
  // isla grande: base militar, puerto con contenedores, pueblo en ruinas y granjas con silos
  if(GR){const libreR=(x0,z0,w,h)=>{for(let z=z0-2;z<z0+h+2;z++)for(let x=x0-2;x<x0+w+2;x++)if(!en(x,z)||g[z][x]!=='g'||bar[I(x,z)]||poi[I(x,z)])return false;return true},
      base_=(x0,z0,w,h,t,ch,lv)=>{for(let z=z0;z<z0+h;z++)for(let x=x0;x<x0+w;x++){const i=I(x,z);g[z][x]=ch;if(ch===',')pis[i]=0;bar[i]=t;poi[i]=1;fijo[i]=1;des[i]=lv}PU.push([x0+(w>>1),z0+(h>>1)])},
      muro=(x,z,a)=>{g[z][x]='#';alt[I(x,z)]=-a},pisoC=(x,z)=>{g[z][x]=',';cap[z][x]='.'},
      nave=(x0,z0,w,h,a)=>{for(let z=z0;z<z0+h;z++)for(let x=x0;x<x0+w;x++){if(x===x0||z===z0||x===x0+w-1||z===z0+h-1)muro(x,z,a);else{g[z][x]=',';cap[z][x]='^'}}for(const[x,z]of[[x0+(w>>1),z0],[x0+(w>>1),z0+h-1]]){g[z][x]=',';cap[z][x]='^';alt[I(x,z)]=0}},
      sitio=(a0,rf,w,h)=>{for(let k=0;k<18;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.05,x0=Math.round(cx+Math.cos(a)*N*rf-w/2),z0=Math.round(cz+Math.sin(a)*N*rf-h/2);if(libreR(x0,z0,w,h))return[x0,z0]}return null},
      cosas=(x0,z0,w,h,n,ch)=>{for(let k=0;k<n*4&&n>0;k++){const x=ri(x0+1,x0+w-2),z=ri(z0+1,z0+h-2);if((g[z][x]===','||g[z][x]==='g')&&cap[z][x]==='.'&&fijo[I(x,z)]!==3&&[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>g[z+b][x+a]===','||g[z+b][x+a]==='g')){pis[I(x,z)]=g[z][x]==='g'?1:0;g[z][x]=ch;n--}}};
    for(const a0 of[.9,4.1]){const q=sitio(a0,.2,26,20);if(!q)continue;const[x0,z0]=q,w=26,h=20;base_(x0,z0,w,h,16,',',3); // base militar: muro, tres galpones y torre con escalera
      for(let x=x0;x<x0+w;x++)for(const z of[z0,z0+h-1])if(Math.abs(x-x0-13)>1)muro(x,z,2.8);for(let z=z0;z<z0+h;z++)for(const x of[x0,x0+w-1])muro(x,z,2.8);
      nave(x0+3,z0+3,7,5,4.4);nave(x0+15,z0+3,7,5,4.4);nave(x0+3,z0+12,7,5,4.4);terraza(x0+15,z0+11,6,6,-1);cosas(x0,z0,w,h,9,'c');cosas(x0,z0,w,h,3,'b')}
    for(const a0 of[1.6,3.4,5.6]){const q=sitio(a0,.39,22,22);if(!q)continue;const[x0,z0]=q;base_(x0,z0,22,22,10,',',3); // pueblo en ruinas: casas sin techo, paredes a distinta altura y huecos
      for(const[hx,hz]of[[1,1],[9,2],[16,1],[2,9],[10,10],[16,9],[2,16],[10,16]]){if(r()<.15)continue;const w=ri(4,5),h=ri(4,5);for(let z=z0+hz;z<z0+hz+h;z++)for(let x=x0+hx;x<x0+hx+w;x++){if(x>=x0+21||z>=z0+21)continue;const bo=x===x0+hx||z===z0+hz||x===x0+hx+w-1||z===z0+hz+h-1;if(!bo)continue;const q2=r();if(q2<.24)continue;if(q2<.36){g[z][x]='w';continue}muro(x,z,.9+2.7*r())}}
      cosas(x0,z0,22,22,5,'c');cosas(x0,z0,22,22,4,'b')}
    for(const a0 of[2.4,5.2,.2]){const q=sitio(a0,.25,22,16);if(!q)continue;const[x0,z0]=q;base_(x0,z0,22,16,10,'g',3); // granja: granero, casa con terraza, dos silos y corral
      for(let z=z0+1;z<z0+7;z++)for(let x=x0+9;x<x0+16;x++)pisoC(x,z);nave(x0+1,z0+1,7,5,4.8);terraza(x0+9,z0+1,6,6,-1);for(const sz of[2,6])for(let a=0;a<2;a++)for(let b=0;b<2;b++)muro(x0+18+a,z0+sz+b,9);
      for(let x=x0+2;x<x0+10;x++)for(const z of[z0+9,z0+14])if(x!==x0+5)g[z][x]='w';for(let z=z0+9;z<z0+15;z++)for(const x of[x0+2,x0+9])g[z][x]='w';for(let z=z0+9;z<z0+15;z++)for(let x=x0+2;x<x0+10;x++)pis[I(x,z)]=1;cosas(x0+10,z0+8,11,7,5,'c')}
    {let np=0;for(const a0 of[.45,3.65,2.05,5.05,1.2,4.5]){if(np>=2)break;let re=0;for(let d=N*.3;d<N*.5;d++){const x=Math.round(cx+Math.cos(a0)*d),z=Math.round(cz+Math.sin(a0)*d);if(!en(x,z)||g[z][x]==='~'){re=d;break}}if(!re)continue; // puerto: explanada con contenedores, grúas y muelle
      const w=22,h=14,pcx=Math.round(cx+Math.cos(a0)*(re-21)),pcz=Math.round(cz+Math.sin(a0)*(re-21)),x0=pcx-11,z0=pcz-7;if(!libreR(x0,z0,w,h))continue;np++;base_(x0,z0,w,h,15,',',1);
      for(const rz of[2,5,8,11])for(let x=x0+2;x<x0+w-4;x+=4){if(r()<.22)continue;const al=r()<.3?5.2:2.6;for(let a=0;a<3;a++)muro(x+a,z0+rz,al)}muro(x0+1,z0+1,12);muro(x0+w-2,z0+h-2,12);
      for(let d=0;d<46;d++){const x=Math.round(pcx+Math.cos(a0)*d),z=Math.round(pcz+Math.sin(a0)*d);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const X=x+a,Z=z+b;if(!en(X,Z)||Z>=z0&&Z<z0+h&&X>=x0&&X<x0+w)continue;const i=I(X,Z);if(g[Z][X]==='~'||g[Z][X]==='g'&&!bar[i]){g[Z][X]=g[Z][X]==='~'?'m':',';bar[i]=15;fijo[i]=1;des[i]=1;poi[i]=1}}}}}}
  // caminos: de cada barrio al siguiente y al cerro del medio
  const camino=(x0,z0,x1,z1)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)*2);for(let i=0;i<=n;i++){const x=Math.round(x0+(x1-x0)*i/n),z=Math.round(z0+(z1-z0)*i/n);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])if(en(x+a,z+b)&&g[z+b][x+a]==='g'&&!bar[I(x+a,z+b)])g[z+b][x+a]='.'}};
  const TRO=[];R.forEach((b,i)=>{const c=R[(i+1)%R.length];TRO.push([(b.x0+b.x1)/2,(b.z0+b.z1)/2,(c.x0+c.x1)/2,(c.z0+c.z1)/2],[(b.x0+b.x1)/2,(b.z0+b.z1)/2,cx,cz]);camino((b.x0+b.x1)>>1,(b.z0+b.z1)>>1,(c.x0+c.x1)>>1,(c.z0+c.z1)>>1);camino((b.x0+b.x1)>>1,(b.z0+b.z1)>>1,cx|0,cz|0)});
  for(const q of PU){let m=null,md=1e9;for(const b of R){const d=Math.hypot((b.x0+b.x1)/2-q[0],(b.z0+b.z1)/2-q[1]);if(d<md){md=d;m=b}}camino(q[0],q[1],(m.x0+m.x1)>>1,(m.z0+m.z1)>>1)}
  // terreno: un cerro en el medio y lomas suaves; cada barrio queda a su altura
  const mar=new Int16Array(W*H).fill(99);{const q=[];for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(g[z][x]==='~'){mar[I(x,z)]=0;q.push(I(x,z))}for(let k=0;k<q.length;k++){const i=q[k],x=i%W,z=i/W|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(en(x+a,z+b)&&mar[I(x+a,z+b)]>mar[i]+1){mar[I(x+a,z+b)]=mar[i]+1;q.push(I(x+a,z+b))}}}
  const p2=[r()*6.28,r()*6.28];
  const LOM=[];{const n=GR?18:8,nb=GR?5:2,libreEn=(x,z)=>{let d=mar[I(x|0,z|0)]-3;for(const q of PU)d=Math.min(d,Math.max(Math.abs(q[0]-x),Math.abs(q[1]-z))-7);for(const o of R)d=Math.min(d,Math.max(o.x0-x,x-o.x1,o.z0-z,z-o.z1)-(o.L||0)-4);for(const o of ZN)d=Math.min(d,Math.max(o[0]-x,x-o[0]-o[2],o[1]-z,z-o[1]-o[3])-5);for(const q of LOM)if(q[4])d=Math.min(d,Math.hypot(q[0]-x,q[1]-z)-q[3]-6);return d};
    for(let k=0;k<n;k++){const big=k<nb;if(big){let m=null;for(let t=0;t<90;t++){const an=r()*6.283,dd=(.12+.7*r())*N*.5,x=cx+Math.cos(an)*dd,z=cz+Math.sin(an)*dd;if(!en(x|0,z|0))continue;const d=libreEn(x,z);if(!m||d>m[2])m=[x,z,d]}const rr=Math.max(30,Math.min(44,m?m[2]:12));LOM.push([m?m[0]:cx,m?m[1]:cz,rr*2.5,rr,1])}
      else{const an=r()*6.283,dd=(.24+.56*r())*N*.5;LOM.push([cx+Math.cos(an)*dd,cz+Math.sin(an)*dd,10+r()*12,11+r()*11,0])}}}
  const EMP=new Uint8Array(W*H);for(let k=0;k<(GR?5:2);k++){const q=LOM[k],rr=q[3]*.97;for(let z=Math.max(0,q[1]-rr|0);z<Math.min(H,q[1]+rr+1|0);z++)for(let x=Math.max(0,q[0]-rr|0);x<Math.min(W,q[0]+rr+1|0);x++)if(Math.hypot(x-q[0],z-q[1])<rr)EMP[I(x,z)]=1}
  const lom=(x,z)=>{let s=0;for(const q of LOM){const t=1-Math.hypot(x-q[0],z-q[1])/q[3];if(t>0)s+=q[2]*t*t*(3-2*t)}return s};
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=I(x,z);if(fijo[i]||g[z][x]==='~')continue;const d=Math.hypot(x-cx,z-cz);
    des[i]=Math.max(0,Math.round(Math.min(mar[i]-1-(mar[i]<30?PLA(x,z):0),2.4+lom(x,z)+BH(x,z)+13*Math.max(0,1-d/(N*.13))+1.8*Math.sin(x*.13+p2[0])*Math.sin(z*.11+p2[1])+1.1*Math.sin(x*.31+p2[1])*Math.sin(z*.27+p2[0]))))}
  for(const q of PU){let m=99;for(let z=q[1]-3;z<=q[1]+3;z++)for(let x=q[0]-3;x<=q[0]+3;x++)m=Math.min(m,des[I(x,z)]);for(let z=q[1]-3-m;z<=q[1]+3+m;z++)for(let x=q[0]-3-m;x<=q[0]+3+m;x++){if(!en(x,z)||fijo[I(x,z)]||g[z][x]==='~')continue;const d=Math.max(q[0]-3-x,x-q[0]-3,q[1]-3-z,z-q[1]-3,0);des[I(x,z)]=d?Math.max(des[I(x,z)],m-d):m}}
  for(const b of R)for(let z=b.z0-b.L;z<b.z1+b.L;z++)for(let x=b.x0-b.L;x<b.x1+b.L;x++){if(!en(x,z)||fijo[I(x,z)]||g[z][x]==='~')continue;const d=Math.max(b.x0-x,x-b.x1+1,b.z0-z,z-b.z1+1,0);des[I(x,z)]=Math.max(des[I(x,z)],b.L-d)}
  const relaja=()=>{for(let cambia=true;cambia;){cambia=false;for(const dir of[1,-1])for(let k=dir>0?0:W*H-1;k>=0&&k<W*H;k+=dir){const x=k%W,z=k/W|0;if(g[z][x]==='~'||fijo[k]===3)continue;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b;if(!en(X,Z)||g[Z][X]==='~'||fijo[I(X,Z)]===3)continue;{const lm=EMP[k]&&EMP[I(X,Z)]?3:1;if(des[k]>des[I(X,Z)]+lm){des[k]=des[I(X,Z)]+lm;cambia=true}}}}}};relaja();
  for(let v=0;v<4;v++){let ig=true;for(const q of ZN){let m=99;for(let z=q[1];z<q[1]+q[3];z++)for(let x=q[0];x<q[0]+q[2];x++)m=Math.min(m,des[I(x,z)]);for(let z=q[1];z<q[1]+q[3];z++)for(let x=q[0];x<q[0]+q[2];x++)if(des[I(x,z)]!==m){des[I(x,z)]=m;ig=false}}if(ig)break;relaja()}
  // los escalones suben desde el piso que tienen al lado
  {const hecho=new Set();for(let i=0;i<ESC.length;i+=6){const q=ESC[i];let b0=99;for(const[a,b]of[[-1,0],[0,1],[1,0],[0,-1]]){const X=q[0]+a,Z=q[1]+b;if(en(X,Z)&&fijo[I(X,Z)]!==3&&g[Z][X]!=='#'&&g[Z][X]!=='~')b0=Math.min(b0,des[I(X,Z)])}if(b0===99)b0=0;for(let j=0;j<6;j++){const e=ESC[i+j];des[I(e[0],e[1])]=b0+e[2]}}}
  // campo: árboles, cercos de piedra, playa y un puesto en la cima
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=I(x,z);if(g[z][x]!=='g'||bar[i])continue;const bi=BIO(x,z);if(mar[i]<=2+PLA(x,z)&&mar[i]<30&&des[i]===0&&costa[z*(W+1)+x]<13){g[z][x]='s';if(mar[i]>2&&bi!==3&&r()<.03)pone(x,z,'t');else if(mar[i]>1&&r()<.004)pone(x,z,'c');continue}if(bi===4&&mar[i]>6&&Math.sin(x*.23+1)*Math.sin(z*.19+2)>.74){g[z][x]='~';continue}if(bi===1||bi===3)g[z][x]='s';const q=r();const ab=ARB(x,z),ar=(ECO?.0024:.0095)*[1,.5,7,1.6,1.8][bi]*(bi===2?.6+.9*ab:ab>.82?6.5:ab>.68?2.2:.22);if(q<ar){let pe=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(en(x+a,z+b))pe=Math.max(pe,Math.abs(des[I(x+a,z+b)]-des[i]));if(des[i]<21&&pe<2)pone(x,z,'t')}else if(q<ar+(ECO?.0012:.003))pone(x,z,'c')}
  for(let n=0;n<190;n++){const x=ri(8,W-9),z=ri(8,H-9),hz=r()<.5,l=ri(3,5);for(let k=0;k<l;k++){const X=x+(hz?k:0),Z=z+(hz?0:k);if(g[Z][X]==='g'&&!bar[I(X,Z)])pone(X,Z,'w')}}
  {const x=cx|0,z=cz|0;for(const[a,b]of[[-2,-2],[2,-2],[-2,2],[2,2]]){if(L(x+a,z+b)){g[z+b][x+a]='#';alt[I(x+a,z+b)]=des[I(x+a,z+b)]*.5+3.2}}for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){g[z+b][x+a]=',';cap[z+b][x+a]='^'}g[z][x]='4';for(const[a,b]of[[-2,0],[2,0]])if(L(x+a,z+b))g[z+b][x+a]='w'}
  // las paredes y los objetos toman la altura del piso que tienen al lado
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=I(x,z);if(g[z][x]==='#'&&!bar[i])continue;if(!libre(g[z][x])&&g[z][x]!=='~'&&!fijo[i]){let m=99;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(L(x+a,z+b))m=Math.min(m,des[I(x+a,z+b)]);if(m<99)des[i]=m}}
  for(let i=0;i<W*H;i++)if(alt[i]<0)alt[i]=des[i]*.5-alt[i];
  for(let k=W+1;k<W*H-W-1;k++)if(cap[k/W|0][k%W]==='^')for(const d of[1,-1,W,-W])if(g[(k+d)/W|0][(k+d)%W]==='#')alt[k+d]=Math.max(alt[k+d],des[k]*.5+3.45); // ninguna pared queda más baja que el techo que sostiene
  for(let a=0;a<ESC.length;a++){const q=ESC[a];g[q[1]][q[0]]=',';if(a%6===0&&'cvptbwf'.includes(g[q[1]+1][q[0]]))g[q[1]+1][q[0]]=','} // nada estorba en la escalera ni al pie
  // vehículos abandonados al costado de los caminos: colectivos y camiones en lugares llanos, autos sueltos
  {const cam=(x,z)=>{for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++)if(en(x+a,z+b)&&g[z+b][x+a]==='.')return true;return false},ok=(x,z,w,h)=>{const d0=des[I(x,z)];for(let b=-1;b<=h;b++)for(let a=-1;a<=w;a++){const X=x+a,Z=z+b;if(!en(X,Z)||!'g.s'.includes(g[Z][X])||bar[I(X,Z)]&&!(bar[I(X,Z)]>10&&bar[I(X,Z)]<15)||poi[I(X,Z)]||Math.abs(des[I(X,Z)]-d0)>(a>=0&&b>=0&&a<w&&b<h?0:1)||cap[Z][X]!=='.')return false}return true},
     mete=(tp,L)=>{for(let t=0;t<900;t++){const x=r2i(12,W-13),z=r2i(12,H-13),hz=r2()<.5,w=hz?L:1,h=hz?1:L;if(!cam(x,z)||!ok(x,z,w,h))continue;est.push({tp,x,z,w:L,h:1,rot:hz?(r2()<.5?0:2):(r2()<.5?1:3),mir:false,s:1+(r2()*1e6|0)});for(let b=0;b<h;b++)for(let a=0;a<w;a++){const i=I(x+a,z+b);llano[i]=1;pE[i]=9;poi[i]=1;g[z+b][x+a]=g[z+b][x+a]==='s'?'s':'g'}return}};
   const poste=(x,z,rot,pr,far)=>{const o={tp:'poste',x,z,w:1,h:1,rot,mir:false,s:1+(r2()*1e6|0),far:far||0};if(pr&&Math.hypot(pr.x-x,pr.z-z)<19)pr.sig=[x,z,rot];est.push(o);const i=I(x,z);pE[i]=9;poi[i]=1;return o};
   for(const[x0,z0,x1,z1]of TRO){const L_=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L_,uz=(z1-z0)/L_,hz=Math.abs(ux)>Math.abs(uz);let pr=null;for(let t=6;t<L_-4;t+=13){let ok=0;for(const[dt,o]of[[0,3],[1,3],[-1,3],[0,4],[2,4]]){const x=Math.round(x0+ux*(t+dt)-uz*o),z=Math.round(z0+uz*(t+dt)+ux*o);if(!en(x,z)||x<3||z<3||x>W-4||z>H-4)continue;const i=I(x,z);if(!'gs'.includes(g[z][x])||fijo[i]||poi[i]||mar[i]<4||cap[z][x]!=='.'||des[i]>18)continue;pr=poste(x,z,hz?1:0,pr,0);ok=1;break}if(!ok)pr=null}}
   for(const q of ZN){if(!NB.includes(q[4]))continue;let pr=null;for(const x of[3,10,19,26]){const X=q[0]+x,Z=q[1]+9;if(g[Z][X]!==','){pr=null;continue}pr=poste(X,Z,1,pr,1)}}
   // piedras grandes en la orilla y en el campo
   for(let k=0,t=0;k<(GR?46:26)&&t<9000;t++){const x=r2i(4,W-5),z=r2i(4,H-5),i=I(x,z),orl=mar[i]>=1&&mar[i]<=3;if(!'gs'.includes(g[z][x])||fijo[i]||poi[i]||cap[z][x]!=='.'||bar[i]&&!(bar[i]>10&&bar[i]<15))continue;if(!orl&&r2()<.985)continue;if(orl&&PLA(x,z)>3&&r2()<.8)continue;est.push({tp:'penas',x,z,w:1,h:1,rot:r2i(0,3),mir:false,s:1+(r2()*1e6|0)});pE[i]=9;poi[i]=1;k++}
   for(let k=0;k<(GR?8:4);k++)mete('bus',4);for(let k=0;k<(GR?8:4);k++)mete('camion',3);
   for(let k=0,t=0;k<(GR?34:14)&&t<6000;t++){const x=r2i(12,W-14),z=r2i(12,H-14);if(!cam(x,z)||!ok(x,z,2,1))continue;const p0=g[z][x]==='g'?1:g[z][x]==='s'?2:0;g[z][x]=g[z][x+1]='v';pis[I(x,z)]=pis[I(x+1,z)]=p0;k++}}
  const T0=MAPAS[0].tema,base={isla:true,mar:false,sinMonte:true,cielo:[.62,.8,.95],lejos:[.74,.8,.84],suelo:{'.':[.52,.47,.4],',':[.74,.7,.62],g:[.4,.45,.29]},techo:T0.techo,vidrio:T0.vidrio,fachadas:[[.78,.74,.66],[.7,.66,.6],[.84,.8,.7]],puertas:T0.puertas,copas:[[.24,.44,.2],[.3,.5,.22],[.2,.4,.24]],toldos:T0.toldos,palma:.35,mp:8};
  const temas=[base];temas[10]=Object.assign({},base,{piedra:true,suelo:{'.':[.52,.47,.4],',':[.6,.57,.5],g:[.4,.45,.29]},techo:[.5,.46,.4],fachadas:[[.62,.58,.5]]});for(let k=0;k<8;k++)temas[k+1]=(Object.assign({},MAPAS[k].tema,{mar:false,palma:k===0||k===7?1:k===3?.6:k===4?.5:0,mp:k,barcas:null,suelo:Object.assign({},MAPAS[k].tema.suelo,{g:[.4,.45,.29]})}));
  if(GR){for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=I(x,z);if(!bar[i]&&!poi[i]&&g[z][x]!=='~'){const q=BIO(x,z);if(q)bar[i]=10+q}else if(bar[i]===10||bar[i]>=15){const q=bioZ[i]=BIO(x,z);if(q===1||q===3){if(g[z][x]==='g')g[z][x]='s';if(pis[i]===1)pis[i]=2}}}
    const su=o=>Object.assign({},base.suelo,o);temas[11]=Object.assign({},base,{palma:1,copas:[[.3,.42,.16]]});temas[12]=Object.assign({},base,{palma:0,suelo:su({g:[.32,.37,.24]}),copas:[[.16,.36,.16],[.2,.4,.18],[.14,.3,.2]]});
    temas[13]=Object.assign({},base,{palma:0,suelo:su({s:[.82,.88,1.02]}),copas:[[.1,.24,.2],[.13,.28,.22]]});temas[14]=Object.assign({},base,{palma:0,suelo:su({g:[.26,.29,.2]}),copas:[[.24,.3,.14],[.2,.26,.16]]});
    temas[15]=Object.assign({},temas[10],{piedra:false,cont:true,fachadas:[[.66,.2,.14],[.14,.34,.6],[.8,.58,.14],[.2,.48,.3],[.55,.55,.58]]});temas[16]=Object.assign({},temas[10],{fachadas:[[.3,.36,.26],[.36,.38,.3]]})}
  temas[17]=temas[18]=Object.assign({},base,{palma:.12,suelo:{'.':[.43,.39,.33],',':[.62,.59,.52],g:[.4,.45,.29]},mp:1});temas[19]=temas[20]=temas[21]=temas[17];
  const TB={};for(const o of est){const c=EST.caja(o);o.bio=BIO(c[0]+(c[2]>>1),c[1]+(c[3]>>1))}
  const pA=R[5].plaza; // la foto del menú: la feria de Asunción
  return{costa,arbd:ARB,esc:ESC,n:'Isla Hostil',sub:GR?'Ocho barrios y cuatro biomas':'Ocho barrios',d:'Veinte caen en paracaídas sobre una isla con ocho barrios. Buscá armas, mantenete dentro de la zona segura y quedá último en pie.',rot:[0,.8],anclas:2,aguante:.7,cob:.3,juntos:false,reparto:['A','B','M','M','M'],rutas:{A:[['4']],B:[['4']]},
    foto:[pA[0]-5.5,pA[1]+6.5,7,.75,-.3],pose:[[pA[0]-2.4,pA[1]+3.2,.8,'T'],[pA[0]-1,pA[1]+4.4,2.4,'D'],[pA[0]+.6,pA[1]+2.2,-1,'T']],tema:base,temas,est,pE,llano,tcx,lug:ZN.map(q=>[q[0],q[1],q[0]+q[2],q[1]+q[3],q[4]]),f:g.map(l=>l.join('')),h:Array.from({length:H},(_,z)=>Array.from({length:W},(_,x)=>des[I(x,z)])),c:cap.map(l=>l.join('')),alt,bar,poi,piso:pis,barrios:R,
    bioZ,temaEn:(x,z)=>{const i=z*W+x,k=bar[i],q=bioZ[i];if(!q||!temas[k])return temas[k];const c=k*8+q;return TB[c]||(TB[c]=Object.assign({},temas[k],{suelo:Object.assign({},temas[k].suelo,{g:temas[10+q].suelo.g,s:temas[10+q].suelo.s}),palma:temas[10+q].palma,copas:temas[10+q].copas}))}}};

// ───────── Partida
BR.NOMBRES=['Lince','Zorro','Niebla','Cobra','Tigre','Rayo','Fénix','Sombra'];
// fases de la zona: e = espera, c = lo que tarda en cerrarse, r = radio final (parte del medio ancho de la isla), d = daño por segundo afuera
BR.F0=[{e:95,c:65,r:.6,d:1},{e:50,c:50,r:.36,d:2},{e:40,c:40,r:.18,d:4},{e:28,c:30,r:.07,d:7},{e:18,c:24,r:.03,d:10}];BR.FASES=BR.F0; // el último círculo no se cierra del todo: la partida termina peleando, no por el humo
BR.PESO=[['Pistolas',24],['Subfusiles',22],['Escopetas',14],['Fusiles',26],['Precisión',8],['Ametralladoras',6]];
BR.Y=125;BR.VEL=44;BR.RV=190;BR.it=[];BR.cura=0;
// casillas a las que se llega caminando y, para cualquier otra, la más cercana de esas
BR.prepara=function(){if(BR.alcDe===gh)return;BR.alcDe=gh;const n=W*H,a=new Uint8Array(n),q=[pasos['4'][0]*2];a[q[0]>>1]=1;
  for(let k=0;k<q.length;k++)for(const j of ady[q[k]])if(!(j&1)&&!a[j>>1]){a[j>>1]=1;q.push(j)}
  BR.alc=a;BR.celdas=[];for(let c=0;c<n;c++)if(a[c]&&!solid[c]&&!mar[c]&&!(typeof EST!=='undefined'&&EST.tapa&&EST.tapa[c]))BR.celdas.push(c);
  const d=new Int32Array(n).fill(-1),qq=BR.celdas.slice();for(const c of qq)d[c]=c;
  for(let k=0;k<qq.length;k++){const c=qq[k],x=c%W,z=c/W|0;for(const[dx,dz]of N8){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=W||Z>=H)continue;const j=Z*W+X;if(d[j]<0){d[j]=d[c];qq.push(j)}}}
  BR.cerca=d;BR.rb=null;const m=MAPAS[mapaAct];BR.pois=BR.celdas.filter(c=>BR.esB(m.bar[c])||tc[c])};
BR.ok=c=>c>=0&&c<W*H&&BR.alc[c]&&!solid[c]&&!mar[c];
BR.celda=(x,z)=>clamp(z/CELL|0,0,H-1)*W+clamp(x/CELL|0,0,W-1);
BR.avPos=()=>{const A=BR.av,u=A.t*BR.VEL;return[A.x0+A.dx*u,A.z0+A.dz*u]};
BR.espec=()=>{const l=ents.filter(e=>e.vivo&&e!==P),k=P.mato;if(k&&k.vivo){l.splice(l.indexOf(k),1);l.unshift(k)}return l};
BR.vivos=()=>{let n=0;for(const e of ents)if(e.vivo)n++;return n};
BR.esB=k=>k>0&&(k<=10||k>=15);
BR.islaPone=function(){const gr=BR.islaGrande();if(!!BR.grande===gr)return false;BR.grande=gr;const lv=BR.liv;if(gr)BR.liv=true;BR.ven=null;if(gr&&BR.movil&&!/[?&]zonas=0/.test(location.search)){const n=Math.ceil(BR.VR*2/4)*4,x0=Math.round((498-n)/8)*4;BR.ven={x0,z0:x0,x1:x0+n-1,z1:x0+n-1,cx:(x0+n/2)*CELL,cz:(x0+n/2)*CELL}}try{MAPAS[BR.K]=BR.isla(MAPAS,undefined,gr?498:BR.N);BR.vn=0;if(BR.pg&&BR.pg.tex){gl.deleteTexture(BR.pg.tex);BR.pg.tex=null}BR.alcDe=null;cargarMapa(BR.K)}finally{BR.liv=lv}if(BR.movil)try{HD.cambiar();if(gr){SND.musica=null;pedirSonP.musica=0}}catch(e){}return true}; // 50 y 100 jugadores: isla de 1.200 m con biomas
BR.barrioEn=(x,z)=>{const m=MAPAS[mapaAct],lg=m.lug&&m.lug.find(q=>x>=q[0]*CELL&&x<q[2]*CELL&&z>=q[1]*CELL&&z<q[3]*CELL);if(lg)return lg[4];const k=m.bar?m.bar[BR.celda(x,z)]:0;if(!k)return'';if(k>10)return['','Desierto','Bosque','Nieve','Pantano','Puerto','Base militar'][k-10]||'';const b=m.barrios.find(q=>q.k===k-1);return b?b.n:''};
BR.empezar=function(){BR.pasoF=undefined;BR.suelta();if(!BR.ctxL){BR.ctxL=1;document.addEventListener('webglcontextlost',()=>BR.paso('SE PERDIÓ la placa de video (contexto WebGL)'),true)}BR.Y=BR.JUG>50?225:BR.JUG>20?175:125;window.ALC=BR.JUG>50?28:BR.JUG>20?40:55;{const k=BR.JUG>50?1.5:BR.JUG>20?1.25:1,g2=W>300?1.4:1;BR.FASES=BR.F0.map(f=>Object.assign({},f,{e:Math.round(f.e*k*g2),c:Math.round(f.c*g2)}))}BR.podFin();BR.mochTog(false);BR.tirados=[];BR.prepara();BR.mapaG=false;$('radar').classList.remove('gr');BR.RV=W*CELL*.485;G.fase='vivo';G.t=0;C.porta=C.suelta=C.puesta=null;BR.fin=0;BR.cura=0;BR.gano=null;campos.clear();
  const a=Math.random()*6.283,cx=W*CELL/2,cz=H*CELL/2,dx=Math.cos(a),dz=Math.sin(a);BR.av={t:0,T:2*BR.RV/BR.VEL,x0:cx-dx*BR.RV,z0:cz-dz*BR.RV,dx,dz,yaw:Math.atan2(dx,-dz)};
  const m=MAPAS[mapaAct],enBarrio=BR.celdas.filter(c=>BR.esB(m.bar[c])||m.poi[c]);
  for(const e of ents){e.vivo=true;e.arr=e.subir=null;e.subeT=0;e.hp=100;e.chaleco=0;e.casco=false;e.inv={1:null,2:null,3:inst('filo')};e.cur=3;e.gr={petardo:0,destello:0,humo:0};e.bot=0;e.puesto=0;e.mato=null;e.nivel=0;e.rec=0;e.cd=0;e.obj=null;e.ruta=[];e.meta=-1;e.brT=0;e.zd=0;e.x=BR.av.x0;e.z=BR.av.z0;e.y=e.py=BR.Y-1.2;e.vy=0;e.yaw=BR.av.yaw;e.pitch=0;e.vuelo={f:'avion',vx:0,vz:0,vy:0};
    if(e.jugador){e.pitch=-.28;continue}
    let c=0,ts=0,ok=false;for(let n=0;n<60&&!ok;n++){c=Math.random()<(BR.JUG>50?.35:BR.JUG>20?.5:.7)?azar(enBarrio):azar(BR.celdas);const px=cxOf(c)-BR.av.x0,pz=czOf(c)-BR.av.z0,u=px*dx+pz*dz,lat=Math.abs(px*dz-pz*dx);ts=clamp(u/BR.VEL,.8,BR.av.T-.6);ok=lat<(BR.JUG>50?235:BR.JUG>20?190:140)&&u>10&&u<2*BR.RV-10}
    let gy=gh[c];if(Math.random()<.3&&BR.techos&&BR.techos.length){let j=-1,dj=70;for(let n=0;n<40;n++){const q=azar(BR.techos),d=Math.hypot(cxOf(q)-cxOf(c),czOf(q)-czOf(c));if(d<dj){dj=d;j=q}}if(j>=0){c=j;gy=BR.TJ[j]}} // algunos caen en un techo
    Object.assign(e.vuelo,{x:cxOf(c),z:czOf(c),gy,ts:ts+rnd(-.4,.4)})}
  BR.st={dano:0,tf0:PR.tf|0,ti0:PR.ti|0,xp0:PR.xp,t0:tiempoTot,tFin:0};BR.tMuerte=0;BR.abre=0;BR.panel(false);BR.zonaIni();BR.cajas=[];BR.cajaN=0;BR.marca=null;BR.oidos=[];BR.pisoT=undefined;BR.botin();cartel('Tocá LANZARSE para saltar del avión',5)};
// ── zona
BR.zonaIni=function(){const R=W*CELL/2;BR.z={i:0,f:'espera',t:BR.FASES[0].e,x:R,z:H*CELL/2,r:R*1.75};BR.zSig()};
BR.zSig=function(){const Z=BR.z,F=BR.FASES[Z.i];if(!F){Z.x1=Z.x;Z.z1=Z.z;Z.r1=0;return}const r1=F.r*W*CELL/2,lib=Math.max(0,Math.min(Z.r,W*CELL*.42)-r1);let p=null;
  for(let n=0;n<60&&!p;n++){const c=azar(BR.celdas),x=cxOf(c),z=czOf(c);if(Math.hypot(x-Z.x,z-Z.z)<=lib*.85)p=[x,z]}
  if(!p)p=[Z.x,Z.z];Z.x1=p[0];Z.z1=p[1];Z.r1=r1};
BR.zTick=function(dt){const Z=BR.z,F=BR.FASES[Z.i];if(!F)return;Z.t-=dt;
  if(Z.f==='espera'){if(Z.t<=0){Z.f='cierra';Z.t=F.c;Z.x0=Z.x;Z.z0=Z.z;Z.r0=Z.r;if(P.vivo)cartel('El humo tóxico avanza',2.6);tocar('br_alarma',1,1,undefined,undefined,0,.6)}}
  else{const u=1-clamp(Z.t/F.c,0,1);Z.x=Z.x0+(Z.x1-Z.x0)*u;Z.z=Z.z0+(Z.z1-Z.z0)*u;Z.r=Z.r0+(Z.r1-Z.r0)*u;
    if(Z.t<=0){Z.i++;if(BR.FASES[Z.i]){Z.f='espera';Z.t=BR.FASES[Z.i].e;BR.zSig()}else{Z.f='fin';Z.t=0}}}};
BR.afuera=e=>Math.hypot(e.x-BR.z.x,e.z-BR.z.z)>BR.z.r;
// ── botín
BR.NIV=[null,{n:'Común',m:1,c:[.8,.8,.76]},{n:'Raro',m:1.15,c:[.25,.55,1]},{n:'Épico',m:1.3,c:[.72,.35,1]},{n:'Legendario',m:1.5,c:[1,.62,.1]}];
BR.arma=function(k,x,z,y,niv){const d=ARMAS[k],w=inst(k);w.niv=niv||1;w.res=Math.round((d.res||0)*.5);sueltas.push({id:'b'+(BR.nid=(BR.nid|0)+1),w,x,z,y:y+.04,suelo:y,vy:0,yaw:Math.random()*6.28,giro:0,cae:1,t:1e9})};
BR.botin=function(){BR.it=[];const m=MAPAS[mapaAct],cat={};for(const d of Object.values(ARMAS))if(!d.melee&&d.cat)(cat[d.cat]=cat[d.cat]||[]).push(d.k);
  const pes=(l,f)=>{let t=0;for(const q of l)t+=q[1]*(f?f(q[0]):1);let r=Math.random()*t;for(const q of l){r-=q[1]*(f?f(q[0]):1);if(r<=0)return q[0]}return l[0][0]};
  const OBJ=[['mun',30],['bot',28],['cha',16],['cas',8],['gr',18]];
  for(const c of BR.celdas){const dentro=tc[c]>0,p=dentro?(m.bar[c]>=17||m.pE&&m.pE[c]?.24:.55):BR.esB(m.bar[c])?.085:.004;if(Math.random()>=p)continue;const x=nodX&&hueco[c]?nodX[c]:cxOf(c),z=nodX&&hueco[c]?nodZ[c]:czOf(c),y=sueloEn(x,z);
    if(Math.random()<(dentro?.6:.5)){const ct=pes(BR.PESO,dentro?q=>q==='Pistolas'?.5:q==='Subfusiles'?1:1.7:null);if(cat[ct]){const q=Math.random()*(dentro?.7:1);BR.arma(azar(cat[ct]),x,z,y,q<.03?4:q<.14?3:q<.4?2:1)}}
    else{const tp=pes(OBJ);BR.it.push({tp,x,z,y,k:tp==='gr'?azar(TIPOS_GR):'',g:Math.random()*6})}}
  for(const o of m.est||[]){if(!EST.dos(o))continue;const w=o.w*CELL;for(const[a,c2]of o.p2?o.w<3?[[1.5,1.4],[3.3,2.7],[3.4,1.3]]:[[1.7,1.4],[4.4,o.h*CELL-1.2],[w-1.5,1.5],[1.7,o.h*CELL-1.2]]:[[2.6,6.2],[2.6,3.2],[6,4.6],[w-1.3,5.4]]){if(Math.random()<.35)continue;const q=EST.mundo(o,a,c2),y=o.Y+EST.F2;if(Math.random()<.5){const ct=pes(BR.PESO,q=>q==='Pistolas'?.4:q==='Subfusiles'?1:1.8);if(cat[ct]){const v=Math.random();BR.arma(azar(cat[ct]),q[0],q[1],y,v<.06?4:v<.25?3:v<.6?2:1);sueltas[sueltas.length-1].alto=1}}else{const tp=pes(OBJ);BR.it.push({tp,x:q[0],z:q[1],y,alto:1,k:tp==='gr'?azar(TIPOS_GR):'',g:Math.random()*6})}}}};
BR.toma=function(e,o){ // devuelve true si lo agarró
  if(o.noP&&e===P)return false;
  if(o.tp==='bot'){if((e.bot|0)>=3)return false;e.bot=(e.bot|0)+1;if(e===P)radio('Botiquín ('+e.bot+' de 3)')}
  else if(o.tp==='cha'){if(e.chaleco>=100)return false;e.chaleco=100;if(e===P)radio('Chaleco puesto')}
  else if(o.tp==='cas'){if(e.casco)return false;e.casco=true;if(e===P)radio('Casco puesto')}
  else if(o.tp==='gr'){if(e.gr[o.k]>=2)return false;e.gr[o.k]++;if(e===P)radio('Agarraste '+EQUIPO[o.k].n)}
  else{let n=0;for(const s of[1,2]){const w=e.inv[s];if(w&&w.res<w.def.res){w.res=Math.min(w.def.res,w.res+Math.ceil(w.def.res*.5));n++}}if(!n)return false;if(e===P)radio('Munición')}
  if(e===P)tocar('seco',.9,1.2);return true};
BR.puedeCurar=()=>!!(P&&P.vivo&&!P.vuelo&&G.modo==='br'&&P.bot>0&&P.hp<100);
// ── cada cuadro
BR.tick=function(dt){if(G.fin)return;if(BR.tirados.length)BR.tirados=BR.tirados.filter(o=>{if(Math.hypot(o.x-P.x,o.z-P.z)>2.4){o.noP=0;return false}return true});if(BR.mochOn)BR.mochPinta();if(BR.tMuerte&&tiempoTot>=BR.tMuerte){BR.tMuerte=0;BR.trasMorir()}const A=BR.av;A.t+=dt;if(A.t<A.T+1){const q=BR.avPos();for(const e of ents)if(e.vuelo&&e.vuelo.f==='avion'){e.x=q[0];e.z=q[1]}}BR.sonTick(dt);BR.botVivo(dt);BR.cajaTick(dt);if(BR.cajaN<3&&tiempoTot>[55,170,290][BR.cajaN]&&BR.FASES[BR.z.i]){BR.cajaN++;BR.suelta()}BR.zTick(dt);const Z=BR.z,F=BR.FASES[Math.min(Z.i,BR.FASES.length-1)];G.t=Z.t;
  for(const e of ents){if(!e.vivo||e.vuelo)continue;
    if(BR.afuera(e)){if(!e.jugador){e.obj=null;e.espera=0;if(!e.brZ){e.meta=-1;e.brT=0}}e.zd=(e.zd||0)+F.d*dt;if(e.zd>=1){const n=Math.floor(e.zd);e.zd-=n;e.hp-=n;if(e===P){$('dano').style.opacity=.35;setTimeout(()=>$('dano').style.opacity=0,160)}if(e.hp<=0){matar(e,e,false,{n:'Humo tóxico'});continue}}}
    for(let i=BR.it.length-1;i>=0;i--){const o=BR.it[i];if(Math.abs(o.x-e.x)<1.3&&Math.abs(o.z-e.z)<1.3&&Math.abs(pies(e)-o.y)<1.6&&BR.toma(e,o))BR.it.splice(i,1)}
    if(!e.jugador){ // los bots agarran pistola si no tienen nada, y se curan cuando pueden
      if(!e.inv[1]&&!e.inv[2])for(const s of sueltas)if(s.w.def.slot===2&&s.y<=s.suelo+.05&&cercaArma(e,s)){tomarArma(e,s);break}
      if(e.cur===3&&(e.inv[1]||e.inv[2])){e.cur=e.inv[1]?1:2}
      if(e.bot>0&&e.hp<50&&!e.obj){e.curaT=(e.curaT||0)+dt;if(e.curaT>2.5){e.curaT=0;e.bot--;e.hp=Math.min(100,e.hp+60)}}else e.curaT=0}}
  const kc=BR.cajaCerca();if(kc&&(usando||pad.usar)){if(!BR.abre)tocar('br_pestillo',1,1);BR.abre=(BR.abre||0)+dt/3;BR.cura=0;if(BR.abre>=1){BR.abre=0;usando=false;BR.cajaAbre(kc);BR.suma('cj')}}else{BR.abre=0;if(BR.puedeCurar()&&!kc&&(usando||pad.usar)){if(!BR.cura)tocar('br_cura',1,1);BR.cura+=dt/2.5;if(BR.cura>=1){BR.cura=0;P.bot--;P.hp=Math.min(100,P.hp+60);usando=false;radio('Te curaste')}}else BR.cura=0}
  {const tope=CTOPE=W>300?(BR.movil?8:BR.JUG+24):BR.JUG>20?60:36;CRUT=W>300&&BR.movil?1:0;while(campos.size>tope){const k=campos.keys().next().value,f=campos.get(k);campos.delete(k);f.q=null;CPOOL.push(f)}while(CPOOL.length&&campos.size+CPOOL.length>tope)CPOOL.pop()} // rutas de los bots: cantidad fija de mapas, sin pedir ni tirar memoria durante la partida
  if(BR.fin&&tiempoTot>=BR.fin){const g=BR.gano;BR.panel(false);if(BR.st&&!BR.st.tFin)BR.st.tFin=tiempoTot;BR.xpDar();finPartida(g===P?P.equipo:P.equipo==='T'?'D':'T',g===P?'¡Rey de la zona!':'Quedaste #'+(P.puesto||2)+' de '+ents.length+(g?' · Ganó '+g.nombre:''))}};
BR.baja=function(t,de){const v=BR.vivos();if(de===P&&t!==P&&(armaDe(P).niv|0)===4)BR.suma('leg');if(t===P)BR.mochTog(false);t.puesto=v+1;t.revive=1e9;if(t===P&&BR.st){const S=BR.st;S.tFin=tiempoTot;S.matoE=de&&de!==t?de:null;S.mato=S.matoE?{n:de.nombre,a:(armaDe(de).def||{}).n||'',d:Math.hypot(de.x-t.x,de.z-t.z)}:null;if(v>1)BR.tMuerte=tiempoTot+1.3}if(t===P||!P.vivo&&J===t)P.mato=de!==t&&de&&de.vivo?de:null;
  if(t.inv[1]&&t.inv[2]){const w=t.inv[2];sueltas.push({id:'b'+(BR.nid=(BR.nid|0)+1),w:clonArma(w),x:t.x+rnd(-.5,.5),z:t.z+rnd(-.5,.5),y:pies(t)+1,suelo:t===P?supPiso(t.x,t.z,pies(t)):t.y||0,vy:1,yaw:Math.random()*6,giro:rnd(-4,4),cae:0,t:1e9})}
  if(t.bot>0&&!t.vuelo)BR.it.push({tp:'bot',x:t.x+.6,z:t.z+.3,y:t.arr?t.y:sueloEn(t.x+.6,t.z+.3),k:'',g:0});
  if(BR.fin)return;
  if(v<=1){BR.gano=ents.find(e=>e.vivo)||t;BR.gano.puesto=1;BR.fin=tiempoTot+(t===P?2.8:1.6);if(BR.gano===P)cartel('¡Último en pie!',3)}
  else if(P.vivo&&v<=5)cartel('Quedan '+v,1.6)};
// si un bot casi no se movió en 5 segundos y no está peleando, se le da otro destino
BR.botVivo=function(dt){BR.bvT=(BR.bvT||0)+dt;if(BR.bvT<1)return;BR.bvT=0;for(const b of ents){if(!b.vivo||b.jugador||b.vuelo||b.arr)continue;
  // trabado contra una esquina: a los 3 segundos vuelve al punto libre de su casilla y a los 5 pasa al siguiente del camino
  {const u=b.brU||(b.brU={x:b.x,z:b.z,n:0});if(Math.hypot(b.x-u.x,b.z-u.z)>.6||b.ref>=0||b.obj&&tiempoTot-(b.tiroT||-9)<3){u.x=b.x;u.z=b.z;u.n=0}else if(++u.n>=3){const n=nodoDe(b),c=n>>1;if(!ady[n].length){BR.saca(b);u.n=0;continue}if(!(n&1)&&(hueco[c]||!solid[c])){let j=c;if(u.n>=5&&b.meta>=0){const f=campo(b.meta,n);let bd=f[n];for(const t of ady[n])if(!(t&1)&&f[t]<bd){bd=f[t];j=t>>1}u.n=0}b.x=nodX[j];b.z=nodZ[j];b.salT=0;b.fren=0}}}
  const q=b.brQ||(b.brQ={x:b.x,z:b.z,n:0});if(Math.hypot(b.x-q.x,b.z-q.z)>3||b.obj){q.x=b.x;q.z=b.z;q.n=0;continue}if(++q.n>=5){q.n=0;{const c=idxAt(b.x,b.z);if(typeof EST!=='undefined'&&EST.mask&&EST.mask[c]&&hueco[c]&&!b.obj){if(EST.tapa&&EST.tapa[c])BR.saca(b);else{b.x=nodX[c];b.z=nodZ[c]}}}b.meta=-1;b.espera=0;b.brT=0;b.brIgn=tiempoTot+10}}};
// ── adónde va cada bot
BR.meta=function(b){if(tiempoTot<b.brT&&(b.meta>=0||b.arr))return;b.brT=tiempoTot+rnd(.8,1.4);const Z=BR.z,F0=BR.FASES[Math.min(Z.i,BR.FASES.length-1)],cer=Z.f==='cierra'||Z.f==='espera'&&Z.t<F0.e*.6, // apenas pasa un rato del círculo marcado, todos van hacia él
    zx=cer?Z.x1:Z.x,zz=cer?Z.z1:Z.z,zr=cer?Math.max(Z.r1,4):Z.r,dz=Math.hypot(b.x-zx,b.z-zz);
  const dentro=(x,z)=>Math.hypot(x-zx,z-zz)<zr-2;
  if(EST.arrMeta(b,dentro,dz>zr-3||BR.afuera(b)))return;
  if(dz>zr-3||BR.afuera(b)){if(b.brZ&&b.meta>=0&&dentro(cxOf(b.meta),czOf(b.meta)))return;let m=-1;for(let n=0;n<30&&m<0;n++){const c=azar(BR.celdas);if(Math.hypot(cxOf(c)-zx,czOf(c)-zz)<Math.max(zr*.6,6))m=c}if(m<0)m=BR.cerca[BR.celda(zx,zz)];b.meta=m;b.brZ=1;return}
  b.brZ=0;
  const sinArma=!b.inv[1],nada=sinArma&&!b.inv[2];let m=null,md=sinArma?55:0;
  if(sinArma)for(const s of sueltas){if(s.alto||s.w.def.slot!==1&&!(nada&&s.w.def.slot===2))continue;const d=Math.hypot(s.x-b.x,s.z-b.z)*(s.w.def.slot===2?1.4:1);if(d<md&&dentro(s.x,s.z)&&BR.ok(BR.celda(s.x,s.z))){md=d;m=s}}
  if(!m){md=22;for(const o of BR.it){if(o.alto||o.tp==='bot'&&b.bot>=2||o.tp==='cha'&&b.chaleco>=100||o.tp==='cas'&&b.casco||o.tp==='gr'&&b.gr[o.k]>=1||o.no===b||o.tp==='mun'&&![1,2].some(q=>b.inv[q]&&b.inv[q].res<b.inv[q].def.res))continue;const d=Math.hypot(o.x-b.x,o.z-b.z);if(d<md&&dentro(o.x,o.z)){md=d;m=o}}}
  if(m&&tiempoTot>(b.brIgn||0)){if(Math.hypot(m.x-b.x,m.z-b.z)<1.6){b.brPeg=(b.brPeg||0)+1;if(b.brPeg>2){m.no=b;b.brPeg=0;b.meta=-1}}else b.brPeg=0;if(m.no!==b){b.meta=BR.celda(m.x,m.z);return}}
  if(b.meta>=0)return;
  if(!sinArma&&BR.altos&&BR.altos.length&&tiempoTot>(b.brAlto||0)&&Math.random()<.35){b.brAlto=tiempoTot+40;let m2=-1,d2=110;for(const c of BR.altos){const d=Math.hypot(cxOf(c)-b.x,czOf(c)-b.z);if(d<d2&&d>4&&dentro(cxOf(c),czOf(c))){d2=d;m2=c}}if(m2>=0){b.meta=m2;return}} // con arma larga: subir a una terraza cercana
  for(const k of BR.cajas)if(b.brCaja!==k.id&&!k.ab&&Math.hypot(k.x-b.x,k.z-b.z)<170&&dentro(k.x,k.z)){b.brCaja=k.id;if(Math.random()<.6){b.meta=BR.celda(k.x,k.z);return}}
  if(b.inv[1]&&b.hp>45&&Math.random()<(BR.JUG>50?.1:BR.JUG>20?.18:.3)){let o=null,od=BR.JUG>50?60:BR.JUG>20?90:130;for(const e of ents){if(!e.vivo||e===b||e.vuelo)continue;const d=Math.hypot(e.x-b.x,e.z-b.z);if(d<od&&dentro(e.x,e.z)){od=d;o=e}}if(o){EST.arrCaza(b,o);if(b.subir)return;b.meta=BR.cerca[BR.celda(o.x,o.z)];return}}
  {let mc=-1,md=1e9;for(let n=0;n<10;n++){const c=azar(BR.pois),x=cxOf(c),z=czOf(c),d=Math.hypot(x-b.x,z-b.z);if(d>30&&d<md&&dentro(x,z)){md=d;mc=c}}if(mc>=0){b.meta=mc;return}}
  for(let n=0;n<24;n++){const c=azar(BR.celdas),x=cxOf(c),z=czOf(c),d=Math.hypot(x-b.x,z-b.z);if(d>8&&d<60&&dentro(x,z)){b.meta=c;return}}
  b.meta=BR.cerca[BR.celda(zx,zz)]};
// ── salto: avión, caída libre y paracaídas
BR.escCor=function(m){BR.arb=[];BR.escI=new Map();const E=m.esc||[];for(let a=0;a+5<E.length;a+=6){const B=gb[E[a][1]*W+E[a][0]]-.5;for(let j=0;j<6;j++){const x=E[a+j][0],z=E[a+j][1],k=E[a+j][2],i=z*W+x,l=B+(k-1)*.5,h=B+k*.5,o=i*4,nor=k<=4;ac[i]=0;if(nor){cor[o]=h;cor[o+1]=h;cor[o+2]=l;cor[o+3]=l}else{cor[o]=l;cor[o+3]=l;cor[o+1]=h;cor[o+2]=h}BR.escI.set(i,[nor,l])}}};
// techos para los bots: cada casilla de edificio tiene un nodo arriba; se pasa entre techos parejos, se baja a cualquier lado y se sube de una terraza con un salto
BR.TJ=null;
BR.grafoTechos=function(){const n=W*H,T=BR.TJ=new Float32Array(n);for(let c=0;c<n;c++)if(edif[c]&&bl[c]<90&&bl[c]-gb[c]>2.2)T[c]=bl[c];const une=(a,b)=>{ady[a].push(b);rev[b].push(a)};BR.altos=(MAPAS[mapaAct].esc||[]).filter(q=>q[2]===6).map(q=>q[1]*W+q[0]);BR.techos=[];for(let j=W+1;j<n-W-1;j++){const y=T[j];if(y&&y-gb[j]<16&&[1,-1,W,-W].filter(d=>T[j+d]&&Math.abs(T[j+d]-y)<.6).length>=2)BR.techos.push(j)}
  for(let c=0;c<n;c++){const y=T[c];if(!y)continue;const cx=c%W,cz=c/W|0;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=cx+dx,Z=cz+dz;if(X<0||Z<0||X>=W||Z>=H)continue;const j=Z*W+X;
    if(T[j]){if(T[j]<=y+.6)une(c*2+1,j*2+1);continue}if(mar[j]||solid[j]&&!ph[j]||tc[j])continue; // nunca bajar a una casilla techada: sería atravesar el techo
    if(dk[j]&&dk[j]<=y+.6&&dk[j]>=y-3.6){une(c*2+1,j*2+1);if(y<=dk[j]+1.5)une(j*2+1,c*2+1)}else une(c*2+1,j*2)}}};
BR.techoCerca=function(c){const T=BR.TJ;if(!T)return-1;const cx=c%W,cz=c/W|0;for(let n=0;n<90;n++){const X=cx+(Math.random()*19|0)-9,Z=cz+(Math.random()*19|0)-9;if(X<1||Z<1||X>=W-1||Z>=H-1)continue;const j=Z*W+X,y=T[j];if(y&&y-gb[j]<16&&[1,-1,W,-W].filter(d=>T[j+d]&&Math.abs(T[j+d]-y)<.6).length>=2)return j}return-1};
BR.tope=c=>solid[c]?(mar[c]?-.5:bl[c]):-99;
BR.saltar=function(){const v=P.vuelo;if(!v)return;if(v.f==='avion'){if(BR.av.t<.6)return;v.f='caida';P.vy=0;P.pitch=-.6;P.x-=BR.av.dx*9;P.z-=BR.av.dz*9;P.py-=1.2;cartel('Tocá PARACAÍDAS para abrirlo antes',2.5)}else if(v.f==='caida'){v.f='paraca';tocar('br_paraca',1.2,1)}};
BR.vueloJug=function(dt){const p=P,v=p.vuelo,A=BR.av;p.mov=false;p.corre=false;p.hopT=.25;p.hop=0;
  if(v.f==='avion'){const q=BR.avPos();p.x=q[0];p.z=q[1];p.py=BR.Y-1.2;p.vy=0;if(A.t>=A.T-.3)BR.saltar();return}
  let mx=joy.x+pad.mx+(teclas.d?1:0)-(teclas.a?1:0),mz=joy.y+pad.mz+(teclas.s?1:0)-(teclas.w?1:0);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  const par=v.f==='paraca',vh=par?11:24,s=Math.sin(p.yaw),c=Math.cos(p.yaw);let vx=(c*mx-s*mz)*vh,vz=(s*mx+c*mz)*vh;
  const ce=BR.celda(p.x,p.z),tp=BR.tope(ce),techo=!!(edif[ce]&&tp>0&&tp<90),bien=BR.ok(ce)||techo;
  if(!bien&&p.py<Math.max(tp,0)+16){const q=BR.cerca[ce],ax=cxOf(q)-p.x,az=czOf(q)-p.z,d=Math.hypot(ax,az)||1;vx+=ax/d*8;vz+=az/d*8} // sobre un techo o el mar: lo lleva al lugar libre más cercano
  v.vx+=(vx-v.vx)*Math.min(1,dt*3);v.vz+=(vz-v.vz)*Math.min(1,dt*3);p.x=clamp(p.x+v.vx*dt,1,W*CELL-1);p.z=clamp(p.z+v.vz*dt,1,H*CELL-1);
  p.vy+=((par?-7:-30)-p.vy)*Math.min(1,dt*(par?4:1.2));p.py+=p.vy*dt;const su=techo?tp:Math.max(sueloEn(p.x,p.z),dk[ce]||0,tc[ce]?techoEn(ce,p.x,p.z):0);
  if(!par&&p.py-Math.max(su,tp)<46){v.f='paraca';tocar('br_paraca',1.2,1)}
  if(!bien){if(p.py<Math.max(tp,su)+1.2)p.py=Math.max(tp,su)+1.2;return}
  if(p.py<=su+.05){p.py=su;p.vy=0;p.vuelo=null;p.hopT=0;p.pitch=0;if(techo)p.pega=true;else if(bloqueadoJ(p.x,p.z)){p.x=hueco[ce]?nodX[ce]:cxOf(ce);p.z=hueco[ce]?nodZ[ce]:czOf(ce);p.py=sueloEn(p.x,p.z)}tocar('br_aterriza',1.3,1);cartel('Buscá un arma',2.5)}};
BR.camVuelo=function(){const p=P,v=p.vuelo,av=v.f==='avion',d=av?26:v.f==='paraca'?8.5:6.6,D=dirDe(p.yaw,p.pitch),ty=p.py+(av?2.5:1.9);J=P;esp.libre=false;
  cam.x=p.x-D[0]*d;cam.y=Math.max(ty-D[1]*d,sueloEn(clamp(p.x-D[0]*d,0,W*CELL-.1),clamp(p.z-D[2]*d,0,H*CELL-.1))+.4);cam.z=p.z-D[2]*d;cam.yaw=p.yaw;cam.pitch=p.pitch};
BR.vueloBot=function(e,dt){const v=e.vuelo,A=BR.av;e.mov=false;e.hopT=.25;e.hop=0;
  if(v.f==='avion'){const q=BR.avPos();e.x=q[0];e.z=q[1];e.y=BR.Y-1.2;if(A.t>=v.ts){v.f='caida';v.vy=0;e.x-=A.dx*9;e.z-=A.dz*9;e.y-=1.2}return}
  const dx=v.x-e.x,dz=v.z-e.z,d=Math.hypot(dx,dz),par=v.f==='paraca',vh=Math.min(par?11:24,d*1.5);
  if(d>.05){e.x+=dx/d*vh*dt;e.z+=dz/d*vh*dt;if(d>1)e.yaw=Math.atan2(dx,-dz)}
  v.vy+=((par?-7:-30)-v.vy)*Math.min(1,dt*(par?4:1.2));e.y+=v.vy*dt;if(!par&&e.y-v.gy<44)v.f='paraca';
  if(e.y<v.gy+2.5&&d>1)e.y=v.gy+2.5;
  if(e.y<=v.gy+.05){e.x=v.x;e.z=v.z;e.y=e.py=v.gy;e.vuelo=null;{const c=idxAt(e.x,e.z);if(hueco[c]&&!(BR.TJ&&BR.TJ[c]&&e.y>gh[c]+2)&&!(tc[c]&&e.y>tc[c]-.5)){e.x=nodX[c];e.z=nodZ[c]}if(EST.tapa&&EST.tapa[c]&&e.y<gh[c]+2.5)BR.saca(e)}e.hopT=0;e.yObj=undefined;e.celY=-1;e.meta=-1;e.cd=.6;e.brT=0}};

// ───────── Dibujo: avión, paracaídas, objetos del piso y pared de la zona
// mallas propias (avión y paracaídas): triángulos con su normal, agrupados por color
BR.mk=function(){const d=[],rg=[];let col=null,ini=0;const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  nor=(a,b,c)=>{const u=sub(b,a),v=sub(c,a),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(n[0],n[1],n[2])||1;return[n[0]/l,n[1]/l,n[2]/l]},
  V=(p,n)=>{if(V2)d.push(p[0],p[1],p[2],n[0],n[1],n[2]);else{const q=.5+.5*Math.max(0,n[1]*.7+.3);d.push(p[0],p[1],p[2],q,q,q)}};
  const o={color(c){if(col&&d.length/6>ini)rg.push({p:ini,n:d.length/6-ini,c:col});col=c;ini=d.length/6},
    tri(a,b,c,na,nb,nc){const n=na||nor(a,b,c);V(a,n);V(b,nb||n);V(c,nc||n)},
    cara(a,b,c,e,ref){let n=nor(a,b,c);const q=sub(a,ref);if(n[0]*q[0]+n[1]*q[1]+n[2]*q[2]<0)n=[-n[0],-n[1],-n[2]];o.tri(a,b,c,n);o.tri(a,c,e,n)},
    caja8(P){const C=[0,1,2].map(k=>P.reduce((t,p)=>t+p[k],0)/8);o.cara(P[0],P[1],P[2],P[3],C);o.cara(P[4],P[5],P[6],P[7],C);for(let i=0;i<4;i++){const j=(i+1)%4;o.cara(P[i],P[4+i],P[4+j],P[j],C)}},
    // cuerpo de revolución a lo largo de X: cada tramo es [x, radioY, radioZ, centroY, centroZ]
    loft(st,seg,a0,a1){if(a0===undefined){a0=0;a1=6.2832}const R=st.map(q=>{const r=[];for(let i=0;i<=seg;i++){const a=a0+i/seg*(a1-a0),ca=Math.cos(a),sa=Math.sin(a),l=Math.hypot(ca/(q[1]||1),sa/(q[2]||1))||1;r.push([[q[0],q[3]+ca*q[1],(q[4]||0)+sa*q[2]],[0,ca/(q[1]||1)/l,sa/(q[2]||1)/l]])}return r});
      for(let k=0;k<R.length-1;k++)for(let i=0;i<seg;i++){const a=R[k][i],b=R[k+1][i],c=R[k+1][i+1],e=R[k][i+1];o.tri(a[0],b[0],c[0],a[1],b[1],c[1]);o.tri(a[0],c[0],e[0],a[1],c[1],e[1])}},
    fin(){o.color(null);const m={b:gl.createBuffer(),r:rg};gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);return m}};return o};
BR.pinta=function(m,X,Y,Z,p){const cu=gl.isEnabled(gl.CULL_FACE);if(cu)gl.disable(gl.CULL_FACE);usar(m.b);M[0]=X[0];M[1]=X[1];M[2]=X[2];M[3]=0;M[4]=Y[0];M[5]=Y[1];M[6]=Y[2];M[7]=0;M[8]=Z[0];M[9]=Z[1];M[10]=Z[2];M[11]=0;M[12]=p[0];M[13]=p[1];M[14]=p[2];M[15]=1;gl.uniformMatrix4fv(uModel,false,M);
  for(const r of m.r){gl.uniform3f(uTint,r.c[0],r.c[1],r.c[2]);gl.drawArrays(gl.TRIANGLES,r.p,r.n)}usar(bufCubo);if(cu)gl.enable(gl.CULL_FACE)};
// avión de carga de cuatro hélices: morro hacia +X, arriba +Y
BR.avionGL=function(){if(BR.mAv)return BR.mAv;const k=BR.mk(),ver=[.31,.35,.28],osc=[.2,.23,.19],gris=[.5,.52,.48],vid=[.06,.08,.11],nar=[.95,.42,.1];
  k.color(ver);k.loft([[10.6,.05,.05,-.3],[10,.72,.78,-.18],[8.9,1.32,1.38,0],[7,1.62,1.62,0],[-3,1.62,1.62,0],[-6.6,1.15,1.22,.48],[-9.6,.5,.56,1.02],[-10.8,.12,.16,1.18]],18);
  // ala de una sola pieza que atraviesa el techo, con carenado que la une al cuerpo
  k.loft([[5.2,.04,.9,1.5],[4,.42,1.75,1.56],[.2,.46,1.8,1.58],[-1.6,.05,1.1,1.56]],14);
  k.caja8([[.1,1.42,-2],[3.7,1.42,-2],[3.7,1.42,2],[.1,1.42,2],[.2,1.9,-2],[3.6,1.9,-2],[3.6,1.9,2],[.2,1.9,2]]);
  for(const q of[-1,1]){k.caja8([[.1,1.44,q*1.7],[3.7,1.44,q*1.7],[3.05,1.56,q*13.8],[1.35,1.56,q*13.8],[.2,1.88,q*1.7],[3.6,1.88,q*1.7],[3,1.72,q*13.8],[1.4,1.72,q*13.8]]);
    k.caja8([[1.35,1.56,q*13.8],[3.05,1.56,q*13.8],[2.7,1.6,q*14.3],[1.8,1.6,q*14.3],[1.4,1.72,q*13.8],[3,1.72,q*13.8],[2.7,1.68,q*14.3],[1.8,1.68,q*14.3]]);
    // timón de profundidad: nace del centro de la cola
    k.caja8([[-10.5,1.28,0],[-7.1,1.28,0],[-8.8,1.4,q*5.3],[-10.5,1.4,q*5.3],[-10.5,1.52,0],[-7.1,1.52,0],[-8.8,1.5,q*5.3],[-10.5,1.5,q*5.3]]);
    // carenado del tren, pegado a la panza
    k.loft([[4.6,.05,.05,-1.25,q*1.25],[3.4,.52,.62,-1.2,q*1.3],[-1.4,.52,.62,-1.2,q*1.3],[-2.8,.05,.05,-1.25,q*1.25]],10)}
  // deriva con su raíz ancha, unida al lomo
  k.caja8([[-10.7,1.05,-.2],[-5.6,1.4,-.2],[-5.6,1.4,.2],[-10.7,1.05,.2],[-10.95,4.6,-.07],[-8.8,4.6,-.07],[-8.8,4.6,.07],[-10.95,4.6,.07]]);
  k.color(gris);k.loft([[8.2,.95,1.58,-.68],[-3.6,.95,1.58,-.68]],16);
  // motores colgados del ala: el ala pasa por dentro
  k.color(osc);for(const z of[-8.9,-4.9,4.9,8.9])k.loft([[5.35,.05,.05,1.34,z],[5.05,.26,.26,1.34,z],[4.4,.54,.54,1.32,z],[1.2,.54,.54,1.36,z],[-.4,.3,.34,1.52,z],[-1.3,.05,.1,1.6,z]],12);
  // cabina: vidrios por fuera del morro
  k.color(vid);k.loft([[9.72,.9,.96,-.13],[8.95,1.33,1.39,-.005]],18,-1.25,1.25);
  k.color(nar);k.loft([[-3.3,1.64,1.64,0],[-4.1,1.57,1.59,.07]],18);k.caja8([[-10.95,4.6,-.08],[-8.8,4.6,-.08],[-8.8,4.6,.08],[-10.95,4.6,.08],[-11.05,5.8,-.06],[-9.1,5.8,-.06],[-9.1,5.8,.06],[-11.05,5.8,.06]]);
  return BR.mAv=k.fin()};
// paracaídas redondo de doce gajos, de radio 1 y alto 1 (se estira al dibujarlo)
BR.paracaGL=function(){if(BR.mPa)return BR.mPa;const k=BR.mk(),G=12,A=5,p=(g,a)=>{const an=g/G*6.2832,f=a/A*1.32,r=Math.sin(f)/Math.sin(1.32),inf=1+.05*Math.cos(an*G)*(a/A);return[Math.cos(an)*r*inf,Math.cos(f)-Math.cos(1.32),Math.sin(an)*r*inf]},nn=q=>{const l=Math.hypot(q[0],q[1]*1.6+.2,q[2])||1;return[q[0]/l,(q[1]*1.6+.2)/l,q[2]/l]};
  for(const par of[0,1]){k.color(par?[.12,.13,.16]:[.95,.42,.1]);for(let g=par;g<G;g+=2)for(let a=0;a<A;a++){const q=[p(g,a),p(g,a+1),p(g+1,a+1),p(g+1,a)];k.tri(q[0],q[1],q[2],nn(q[0]),nn(q[1]),nn(q[2]));k.tri(q[0],q[2],q[3],nn(q[0]),nn(q[2]),nn(q[3]))}}
  return BR.mPa=k.fin()};
BR.dibuja=function(){const A=BR.av,t=tiempoTot;
  if(A&&A.t<A.T+9){const q=BR.avPos(),fx=A.dx,fz=A.dz,y=BR.Y;BR.pinta(BR.avionGL(),[fx,0,fz],[0,1,0],[-fz,0,fx],[q[0],y,q[1]]);
    const g=t*31,cg=Math.cos(g),sg=Math.sin(g);for(const s of[-8.9,-4.9,4.9,8.9]){const cx=q[0]+fx*5.3-fz*s,cz=q[1]+fz*5.3+fx*s;for(const[c1,s1]of[[cg,sg],[-sg,cg]])cajaEjes(cx,y+1.34,cz,[fx*.03,0,fz*.03],[-fz*s1*1.25,c1*1.25,fx*s1*1.25],[-fz*c1*.11,-s1*.11,fx*c1*.11],[.1,.1,.11])}
    if(PJ.listo&&(t*1.4%1)<.12)for(const[s,c]of[[-14.2,[1,.15,.1]],[14.2,[.2,1,.3]]])mancha(0,[q[0]+fx*2.2-fz*s,y+1.6,q[1]+fz*2.2+fx*s],[.7,0,0],[0,0,.7],c,.95)}
  for(const e of ents){if(!e.vivo||!e.vuelo||e.vuelo.f!=='paraca'||e.vuelo.pod)continue;if(e!==P&&!BR.vueloVis(e))continue;const k=suave(0,1,e.vuelo.pk||0),by=e===P?P.py:e.y,c=Math.cos(e.yaw),s=Math.sin(e.yaw),R=(a,b)=>[a*c-b*s,a*s+b*c],bal=Math.sin(t*1.7+e.carril)*.05,top=by+2.6+3.4*k,rad=.5+2.4*k;
    BR.pinta(BR.paracaGL(),[rad*c,0,rad*s],[bal*1.2,1.5*(.45+.55*k),0],[-rad*s,0,rad*c],[e.x,top,e.z]);
    if(e===P||Math.hypot(e.x-cam.x,e.z-cam.z)<(BR.movil?35:70)){const mn=e.vuelo.mn,H=mn?mn.map(q=>[e.x+q[0],by+q[1]+.05,e.z+q[2]]):[R(.3,.1),R(-.3,.1)].map(q=>[e.x+q[0],by+2.02,e.z+q[1]]),bl=[.82,.82,.78],ci=[.2,.21,.2],
      lin=(A,B,g,cl)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(d[0],d[2])||1;cajaEjes((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,[d[2]/l*g,0,-d[0]/l*g],d,[d[0]/l*g,0,d[2]/l*g],cl)},
      J=H.map(h=>[h[0]+(h[0]-e.x)*.5*k,h[1]+.25+.75*k,h[2]+(h[2]-e.z)*.5*k]);H.forEach((h,i)=>lin(h,J[i],.03,ci));
      for(let i=0;i<8;i++){const a=i/8*6.2832+.39,o=R(Math.cos(a)*rad,Math.sin(a)*rad),T=[e.x+o[0],top+.02,e.z+o[1]],j=Math.hypot(T[0]-H[0][0],T[2]-H[0][2])<Math.hypot(T[0]-H[1][0],T[2]-H[1][2])?0:1;lin(J[j],T,.014,bl)}}}
  BR.pastoDib();BR.arbolDib();BR.msTick();
  BR.dibExtra(t);
  const gb=BR.botinGL();for(const o of BR.it){const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>3600||!delante(o.x,o.z))continue;const y=o.y+.16+Math.sin(t*2+o.g)*.03,a=t*.8+o.g;
    if(gb&&o.tp==='gr'){pintarArma(o.k,qMul(qYaw(a),[.6,0,0,.8]),[o.x,y,o.z],null,luzEn(o.x,o.z,y));continue}if(gb&&BR.MODB[o.tp]){BR.pintaB(BR.MODB[o.tp],qYaw(a),[o.x,y-.13,o.z],luzEn(o.x,o.z,y));continue}
    if(o.tp==='bot'){caja(o.x,y,o.z,a,0,0,0,.36,.24,.26,[.86,.86,.82]);caja(o.x,y+.125,o.z,a,0,0,0,.2,.012,.06,[.8,.1,.08]);caja(o.x,y+.125,o.z,a,0,0,0,.06,.012,.2,[.8,.1,.08])}
    else if(o.tp==='cha'){caja(o.x,y+.1,o.z,a,0,0,0,.42,.5,.2,[.16,.22,.3]);caja(o.x,y+.2,o.z,a,0,0,.105,.3,.12,.02,[.5,.52,.5])}
    else if(o.tp==='cas'){caja(o.x,y,o.z,a,0,0,0,.28,.2,.3,[.24,.29,.2]);caja(o.x,y-.08,o.z,a,0,0,0,.31,.04,.33,[.16,.19,.14])}
    else if(o.tp==='gr'){caja(o.x,y-.04,o.z,a,0,0,0,.13,.17,.13,o.k==='humo'?[.5,.5,.5]:o.k==='destello'?[.82,.82,.7]:[.2,.27,.18]);caja(o.x,y+.07,o.z,a,0,0,0,.06,.05,.06,[.6,.6,.55])}
    else{caja(o.x,y-.02,o.z,a,0,0,0,.38,.2,.22,[.3,.33,.16]);caja(o.x,y-.02,o.z,a,0,0,0,.39,.06,.23,[.75,.6,.12])}}};
BR.zonaGL=function(){if(BR.zp!==undefined)return BR.zp;try{const sh=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},p=gl.createProgram();
    gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec2 aP;uniform mat4 uVP;uniform vec4 uC;uniform float uTv;varying vec2 v;varying vec3 w;void main(){float a=aP.x*6.2831853,r=uC.z+aP.y*uC.w*.1*sin(a*9.+uTv*.3);w=vec3(uC.x+cos(a)*r,-3.+aP.y*uC.w,uC.y+sin(a)*r);v=vec2(aP.x*6.2831853*uC.z,aP.y*uC.w);gl_Position=uVP*vec4(w,1.);}`));
    gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;varying vec3 w;uniform float uT,uK;uniform vec3 uCam;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      float fb(vec2 p){return .5*n(p)+.27*n(p*2.1+3.7)+.15*n(p*4.3+9.1)+.08*n(p*8.7);}
      void main(){float d=distance(w,uCam);vec2 q=vec2(v.x*.045+uT*.02,v.y*.06-uT*.05);float f=fb(q+fb(q*.6+uT*.015)*1.4),alt=1.-smoothstep(8.,62.,v.y+f*26.);
      float lj=smoothstep(60.,240.,d);float a=clamp((.35+.6*f)*alt,0.,.93)*smoothstep(.5,6.,d)*mix(1.,.22,lj);vec3 c=mix(vec3(.2,.27,.1),vec3(.62,.74,.24),f)*(.75+.25*smoothstep(0.,30.,v.y));c=mix(c,vec3(.5,.55,.5),lj*.7);if(uK>0.)c=pow(c,vec3(2.2))*uK;gl_FragColor=vec4(c*a,a);}`));
    gl.bindAttribLocation(p,0,'aP');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('zona');p.u={};for(const k of['uVP','uC','uT','uTv','uK','uCam'])p.u[k]=gl.getUniformLocation(p,k);
    const N=220,M=6,d=[];for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i/N,b=(i+1)/N,c=j/M,e=(j+1)/M;d.push(a,c,b,c,b,e,a,c,b,e,a,e)}p.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);p.n=N*M*6;BR.zp=p}catch(e){console.error(e);BR.zp=null}
  gl.useProgram(prog);usar(bufCubo);return BR.zp};
// luces: se dibujan al final, encima de todo lo sólido (haz de la caja, columna de la marca y brillo del botín)
BR.luces=function(){if(!PJ.listo)return;const t=tiempoTot,rx=Math.cos(cam.yaw),rz=Math.sin(cam.yaw);
  for(const o of sueltas){const n=o.w.niv|0;if(n<2)continue;const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>1600||!delante(o.x,o.z))continue;mancha(0,[o.x,o.suelo+.04,o.z],[.8,0,0],[0,0,.8],BR.NIV[n].c,.5+.12*Math.sin(t*3+o.x));if(n>2)mancha(0,[o.x,o.suelo+1.1,o.z],[rx*.16,0,rz*.16],[0,1.1,0],BR.NIV[n].c,.55)}
  for(const o of BR.it){const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>900||!delante(o.x,o.z))continue;mancha(0,[o.x,o.y+.04,o.z],[.62,0,0],[0,0,.62],o.tp==='bot'?[.25,.9,.4]:o.tp==='mun'?[.95,.75,.2]:o.tp==='gr'?[.95,.35,.2]:[.35,.65,1],.36+.1*Math.sin(t*3+o.g))}
  for(const k of BR.cajas){if(k.cae||k.ab&&k.t>45)continue;const f=k.ab?Math.max(0,1-k.t/45):1,p=.85+.15*Math.sin(t*2.4);mancha(0,[k.x,k.y+.4,k.z],[rx*2.8,0,rz*2.8],[0,150,0],[1,.42,.08],.6*f*p);mancha(0,[k.x,k.y+.4,k.z],[rx*1.5,0,rz*1.5],[0,150,0],[1,.8,.45],1*f*p);mancha(0,[k.x,k.y+.4,k.z],[rx*.5,0,rz*.5],[0,150,0],[1,.97,.85],1*f);mancha(0,[k.x,k.y+1,k.z],[rx*3,0,rz*3],[0,2.4,0],[1,.6,.2],.8*f)}
  const m=BR.marca;if(m){mancha(0,[m.x,m.y,m.z],[rx*1.3,0,rz*1.3],[0,100,0],[1,.78,.12],.9);mancha(0,[m.x,m.y,m.z],[rx*.4,0,rz*.4],[0,100,0],[1,.95,.6],1)}};
BR.dibujaZona=function(){BR.marcaDom();try{EST.luces()}catch(e){}try{BR.brujula()}catch(e){if(!BR.bruE){BR.bruE=1;console.error(e)}}BR.luces();const p=BR.zonaGL(),Z=BR.z;if(!p||!Z||Z.r<.3)return;const cu=gl.isEnabled(gl.CULL_FACE);gl.useProgram(p);gl.uniformMatrix4fv(p.u.uVP,false,vpAct);gl.uniform1f(p.u.uT,tiempoTot);gl.uniform1f(p.u.uTv,tiempoTot);gl.uniform1f(p.u.uK,V2&&HD.enHdr?2.2:0);gl.uniform3f(p.u.uCam,cam.x,cam.y,cam.z);
  gl.bindBuffer(gl.ARRAY_BUFFER,p.b);gl.disableVertexAttribArray(1);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  // tres cortinas de humo, una detrás de otra, para que tenga espesor
  for(const[dr,al]of[[14,90],[6,78],[0,66]]){gl.uniform4f(p.u.uC,Z.x,Z.z,Z.r+dr,al);gl.drawArrays(gl.TRIANGLES,0,p.n)}
  gl.depthMask(true);gl.disable(gl.BLEND);if(cu)gl.enable(gl.CULL_FACE);gl.enableVertexAttribArray(1);gl.useProgram(prog);usar(bufCubo);
  // adentro del humo la pantalla se tiñe de verde
  const o=P.vivo?P:J||P,el=$('brGas');if(el){const dz=o.vuelo?-99:Math.hypot(o.x-Z.x,o.z-Z.z)-Z.r,q=clamp((dz+2)/10,0,1)*.62;if(Math.abs(q-(BR.gasOp||0))>.01){BR.gasOp=q;el.style.opacity=q}}};

// ───────── Marca: se pone donde mirás (botón o tecla Z) o tocando el mapa grande
BR.marcar=function(x,z){if(!P||G.modo!=='br'||!enJuego)return;if(x===undefined){const D=dirDe(cam.yaw,cam.pitch);let px=cam.x,py=cam.y,pz=cam.z,ok=false;for(let i=0;i<340&&!ok;i++){px+=D[0]*1.5;py+=D[1]*1.5;pz+=D[2]*1.5;if(px<1||pz<1||px>W*CELL-1||pz>H*CELL-1)break;const c=BR.celda(px,pz);ok=py<=sueloEn(px,pz)||solid[c]&&!mar[c]&&py<=bl[c]}
    if(!ok){const l=Math.hypot(D[0],D[2])||1;px=cam.x+D[0]/l*120;pz=cam.z+D[2]/l*120}x=px;z=pz}
  x=clamp(x,1,W*CELL-1);z=clamp(z,1,H*CELL-1);const m=BR.marca;if(m&&Math.hypot(m.x-x,m.z-z)<7){BR.marca=null;radio('Marca quitada');return}
  BR.marca={x,z,y:Math.max(0,sueloEn(x,z))};tocar('br_marca',1,1);radio('Marca a '+Math.round(Math.hypot(x-P.x,z-P.z))+' m')};
BR.pant=function(x,y,z){const m=vpAct,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.01)return null;return[(m[0]*x+m[4]*y+m[8]*z+m[12])/w,(m[1]*x+m[5]*y+m[9]*z+m[13])/w]};
// ───────── Cajas de suministros: caen en paracaídas dentro de la próxima zona, con las mejores armas
BR.suelta=function(){const Z=BR.z;let c=-1;for(let n=0;n<60&&c<0;n++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*Math.max(Z.r1*.8,10),q=BR.cerca[BR.celda(clamp(Z.x1+Math.cos(a)*r,1,W*CELL-1),clamp(Z.z1+Math.sin(a)*r,1,H*CELL-1))];if(q>=0&&!tc[q])c=q}if(c<0)return;
  BR.cajas.push({x:cxOf(c),z:czOf(c),gy:sueloEn(cxOf(c),czOf(c)),y:sueloEn(cxOf(c),czOf(c))+120,cae:true,t:0,id:BR.cajas.length+1});if(P.vivo)cartel('Caja de suministros en camino',3);tocar('br_radio',1.2,1)};
BR.cajaCerca=()=>{if(!P||!P.vivo||P.vuelo)return null;for(const k of BR.cajas)if(!k.cae&&!k.ab&&Math.hypot(k.x-P.x,k.z-P.z)<2.7)return k;return null};
BR.usoTxt=()=>{const pc=document.body.classList.contains('raton');return BR.cajaCerca()?(pc?'Mantené E para abrir la caja':'Mantené: abrir la caja'):BR.puedeCurar()?(pc?'Mantené E para curarte':'Mantené: curarte'):''};
BR.usoProg=()=>BR.abre||BR.cura||0;
BR.cajaAbre=function(k){if(k.ab)return;k.ab=1;k.t=0;tocar('br_cajaabre',1.4,1,k.x,k.z,0,.3);const cat={};for(const d of Object.values(ARMAS))if(!d.melee&&d.cat)(cat[d.cat]=cat[d.cat]||[]).push(d.k);const p=(a,r)=>[k.x+Math.cos(a)*r,k.z+Math.sin(a)*r];
  (()=>{const C=Object.keys(cat),a=azar(cat[azar(C)]);let b=a;for(let n=0;n<9&&b===a;n++)b=azar(cat[azar(C)]);return[a,b]})().forEach((a,i)=>{const q=p(i*3.14+.6,1.25);BR.arma(a,q[0],q[1],k.gy,4);const u=sueltas[sueltas.length-1];u.w.res=ARMAS[a].res;u.y=k.gy+.9;u.vy=2.2;u.cae=0;u.giro=3});
  ['cha','cas','bot','bot','mun'].forEach((tp,i)=>{const q=p(i*1.256+2,1.25);BR.it.push({tp,x:q[0],z:q[1],y:k.gy,k:'',g:i})})};
BR.cajaTick=function(dt){for(const k of BR.cajas){k.t+=dt;if(k.cae){k.y-=7.5*dt;if(k.y>k.gy)continue;k.y=k.gy;k.cae=false;k.t=0;tocar('br_cajacae',2.2,1,k.x,k.z,0,.5);if(P.vivo&&Math.hypot(P.x-k.x,P.z-k.z)<300)cartel('Cayó la caja de suministros',2.5)}
    else if(!k.ab){let b=null;for(const e of ents)if(e.vivo&&!e.jugador&&!e.vuelo&&Math.hypot(e.x-k.x,e.z-k.z)<2.4){b=e;break}k.bt=b?(k.bt||0)+dt:0;if(k.bt>3)BR.cajaAbre(k)}}};
BR.dibExtra=function(t){const cl=[.3,.33,.2],na=[.95,.42,.1],rx=Math.cos(cam.yaw),rz=Math.sin(cam.yaw);
  for(const k of BR.cajas){if(k.ab&&k.t>120)continue;const dx=k.x-cam.x,dz=k.z-cam.z;if(dx*dx+dz*dz>640000)continue;const y=k.y+.5,a=k.ab?Math.min(1,k.t/.5)*1.9:0;
    if(BR.botinGL()){const qy=qYaw(.4),lz=luzEn(k.x,k.z,y),h=qVec(qy,[0,.87,.5]),ql=qMul(qy,[Math.sin(a/2),0,0,Math.cos(a/2)]),o=qVec(ql,[0,0,-.5]);BR.pintaB('br_caja',qy,[k.x,k.y,k.z],lz);BR.pintaB('br_tapa',ql,[k.x+h[0]+o[0],k.y+h[1]+o[1],k.z+h[2]+o[2]],lz)}
    else{caja(k.x,y,k.z,.4,0,0,0,1.5,1,1.1,cl);caja(k.x,y,k.z,.4,0,0,0,1.52,.16,1.12,na);const c=Math.cos(.4),s=Math.sin(.4),ca=Math.cos(a),sa=Math.sin(a),hz=-.55+.55*ca,hy=.5+.55*sa+.03;cajaEjes(k.x-hz*s,y+hy,k.z+hz*c,[c*.78,0,s*.78],[sa*s*.03,ca*.03,-sa*c*.03],[-s*ca*.58,sa*.58,c*ca*.58],[.2,.22,.15])}
    if(k.cae){BR.pinta(BR.paracaGL(),[3.4,0,0],[0,2.4,0],[0,0,3.4],[k.x,y+5.5,k.z]);for(let i=0;i<4;i++){const q=i*1.5708+.78,tx=k.x+Math.cos(q)*3.4,tz=k.z+Math.sin(q)*3.4;cajaEjes((k.x+tx)/2,y+3,(k.z+tz)/2,[.03,0,0],[tx-k.x,5,tz-k.z],[0,0,.03],[.82,.82,.78])}}
    // haz de luz: nace en el centro de la caja y sube al cielo
}
  const m=BR.marca;if(m){if(P.vivo&&!P.vuelo&&Math.hypot(P.x-m.x,P.z-m.z)<5){BR.marca=null;return}const g=t*1.5;cajaEjes(m.x,m.y+1.5,m.z,[Math.cos(g)*.3,0,Math.sin(g)*.3],[0,.45,0],[-Math.sin(g)*.3,0,Math.cos(g)*.3],[1,.8,.16])}};
BR.marcaDom=function(){const el=$('brMarcaD'),m=BR.marca;if(!el)return;if(!m||!enJuego||G.modo!=='br'){if(el.style.display!=='none')el.style.display='none';return}const q=BR.pant(m.x,m.y+3,m.z);
  if(!q||Math.abs(q[0])>1||Math.abs(q[1])>1){el.style.display='none';return}el.style.display='block';el.style.left=((q[0]*.5+.5)*100).toFixed(2)+'%';el.style.top=((.5-q[1]*.5)*100).toFixed(2)+'%';const d=Math.round(Math.hypot(m.x-cam.x,m.z-cam.z))+' m';if(el.dataset.d!==d){el.dataset.d=d;el.textContent='◆ '+d}};

// ───────── Poses del salto: picada (cabeza abajo, brazos atrás) y colgado del paracaídas (brazos arriba agarrando las cintas)
BR.qDe=function(a,b,lat){const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];if(d<-.9999)return[lat[0],lat[1],lat[2],0];const q=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0],1+d],l=Math.hypot(q[0],q[1],q[2],q[3]);return[q[0]/l,q[1]/l,q[2]/l,q[3]/l]};
BR.poseArma=function(){const an=PJ.anim,I=an.i,r=PJ.base.rest,n3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},dif=(a,b)=>n3([r[a][0]-r[b][0],r[a][1]-r[b][1],r[a][2]-r[b][2]]);
  const t=dif(I.LeftToeBase,I.LeftFoot),F=n3([t[0],0,t[2]]),sx=Math.sign(r[I.LeftArm][0]-r[I.RightArm][0])||1,La=[sx,0,0],U=[0,1,0],mz=(u,f,l)=>n3([U[0]*u+F[0]*f+La[0]*l,U[1]*u+F[1]*f+La[1]*l,U[2]*u+F[2]*f+La[2]*l]);
  const cad={Left:[],Right:[]};for(const n of Object.keys(I))for(const L of['Left','Right'])if(n.startsWith(L))cad[L].push(n);
  const arma=(R,brazo,ante,muslo,pierna)=>{const S=new Float32Array(NB*4);for(let b=0;b<NB;b++)S.set(R,b*4);
    for(const L of['Left','Right']){const sg=L==='Left'?1:-1,pon=(desde,hijo,d,lista)=>{const q=qMul(BR.qDe(qVec(R,dif(I[hijo],I[desde])),qVec(R,d(sg)),qVec(R,F)),R);for(const n of lista)S.set(q,I[n]*4)};
      const manos=cad[L].filter(n=>/Hand/.test(n));pon(L+'Arm',L+'ForeArm',brazo,[L+'Arm']);pon(L+'ForeArm',L+'Hand',ante,[L+'ForeArm',...manos]);pon(L+'UpLeg',L+'Leg',muslo,[L+'UpLeg']);pon(L+'Leg',L+'Foot',pierna,[L+'Leg',L+'Foot',L+'ToeBase'])}return S};
  const Rp=BR.qDe(U,mz(-.8,.6,0),La),Rc=BR.qDe(U,mz(1,-.1,0),La);
  BR.ps={pic:arma(Rp,g=>mz(-1,-.16,g*.3),g=>mz(-1,-.05,g*.2),g=>mz(-1,-.05,g*.13),g=>mz(-.9,-.42,g*.1)),par:arma(Rc,g=>mz(.84,.14,g*.5),g=>mz(1,.12,-g*.1),g=>mz(-.93,.36,g*.09),g=>mz(-.97,-.2,g*.05))}};
BR.pose=function(e,A,dt){if(e.vuelo.f==='pod')return;if(!BR.ps)BR.poseArma();const v=e.vuelo,k=suave(0,1,v.pk=v.f==='paraca'?Math.min(1,(v.pk||0)+dt/.5):0),a=BR.ps.pic,b=BR.ps.par,S=A.S;
  for(let i=0;i<NB;i++){const o=i*4,sg=a[o]*b[o]+a[o+1]*b[o+1]+a[o+2]*b[o+2]+a[o+3]*b[o+3]<0?-1:1;let l=0;for(let c=0;c<4;c++){S[o+c]=a[o+c]*(1-k)+b[o+c]*sg*k;l+=S[o+c]*S[o+c]}l=Math.sqrt(l)||1;for(let c=0;c<4;c++)S[o+c]/=l}
  A.H=[0,0,0];A.pit=0;const bz=Math.sin(tiempoTot*1.7+(e.carril||0))*.035*k;A.inc=bz?[0,0,Math.sin(bz),Math.cos(bz)]:null};

// ───────── Sonido: todo son grabaciones reales (snd/br_*.mp3, de freesound.org con licencia CC0; la lista está en snd-creditos.json)
BR.GAN={"br_alarma": 0.08, "br_aterriza": 0.044, "br_avion": 0.064, "br_baja": 0.072, "br_cajaabre": 0.119, "br_cajacae": 0.12, "br_cura": 0.05, "br_gas": 0.276, "br_fuego": 0.34, "br_genera": 0.05, "br_humo": 0.12, "br_marca": 0.333, "br_paraca": 0.226, "br_pestillo": 0.196, "br_racha": 0.349, "br_radio": 0.07, "br_swing": 1.288, "br_tos": 0.094, "br_viento": 0.063};
// bucle con filtro, eco y reverberación, como los disparos: el avión se oye apagado de lejos y con cola
BR.lazo=function(n,eco){const buf=SND[n];if(!buf||!AC)return null;try{const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=buf;s.loop=true;f.type='lowpass';f.frequency.value=16000;g.gain.value=0;s.connect(f);f.connect(g);let p=null;if((n==='br_fuego'||n==='br_genera')&&AC.createStereoPanner){p=AC.createStereoPanner();g.connect(p);p.connect(MASTER)}else g.connect(MASTER);
    if(REVB){const w=AC.createGain();w.gain.value=eco?.55:.2;g.connect(w);w.connect(REVB)}
    if(eco){const d=AC.createDelay(1),r=AC.createGain(),o=AC.createGain(),fl=AC.createBiquadFilter();d.delayTime.value=.41;r.gain.value=.34;o.gain.value=.5;fl.type='lowpass';fl.frequency.value=1500;g.connect(d);d.connect(fl);fl.connect(r);r.connect(d);fl.connect(o);o.connect(MASTER)}
    s.start();return{s,f,g,p,k:BR.GAN[n]||.1}}catch(e){return null}};
BR.sonIni=function(){if(!AC)return;const n=BR.sn||(BR.sn={});for(const[k,a,e]of[['av','br_avion',1],['vi','br_viento',0],['ga','br_gas',0],['fu','br_fuego',0],['ge','br_genera',0]])if(!n[k])n[k]=BR.lazo(a,e);
  if(!BR.snI)BR.snI=setInterval(()=>{if(BR.snT===tiempoTot||!enJuego||G.modo!=='br')BR.sonPone(0,0,0);BR.snT=tiempoTot},350)};
BR.sonPone=function(av,vi,ga,fAv,rAv,rVi){const n=BR.sn;if(!n||!AC)return;const t=AC.currentTime,q=cfg.vol/8,pon=(o,v)=>{if(o)o.g.gain.setTargetAtTime(v*q*o.k,t,.15)};pon(n.av,av);pon(n.vi,vi);pon(n.ga,ga);if(!av&&!vi&&!ga&&!fAv)BR.cer=null;const C=BR.cer||{};for(const k of['fu','ge']){const c=C[k];pon(n[k],c?c.v:0);if(c&&n[k]){n[k].f.frequency.setTargetAtTime(c.f,t,.2);if(n[k].p)n[k].p.pan.setTargetAtTime(c.p,t,.1)}}
  if(n.av&&fAv){n.av.f.frequency.setTargetAtTime(fAv,t,.2);n.av.s.playbackRate.setTargetAtTime(rAv||1,t,.25)}if(n.vi&&rVi)n.vi.s.playbackRate.setTargetAtTime(rVi,t,.3)};
// fogata y generador más cercanos: suben al acercarse, salen del lado donde están y se apagan detrás de una pared o un techo
BR.sonCerca=function(){const m=MAPAS[mapaAct],C=BR.cer={};if(!m.est)return;for(const o of m.est){const L=o.tp==='genera'?[[(EST.caja(o)[0]+EST.caja(o)[2]/2)*CELL,1,(EST.caja(o)[1]+EST.caja(o)[3]/2)*CELL]]:o.fue;if(!L)continue;const k=o.tp==='genera'?'ge':'fu',R=k==='ge'?34:20;for(const q of L){const dx=q[0]-cam.x,dz=q[2]-cam.z,d=Math.hypot(dx,dz,(o.Y||0)+q[1]-cam.y);if(d>R)continue;let v=Math.pow(1-d/R,2),i=idxAt(q[0],q[2]),j=idxAt(cam.x,cam.z);const tapa=(tc[i]>0)!==(tc[j]>0);if(tapa)v*=.55;if(!C[k]||v>C[k].v)C[k]={v,f:tapa?1400:Math.max(3000,15000-d*500),p:d<.6?0:clamp((dx*Math.cos(cam.yaw)+dz*Math.sin(cam.yaw))/d,-1,1)*.75}}}};
BR.sonTick=function(dt){BR.sonIni();if(tiempoTot-(BR.cerT??-9)>.15||tiempoTot<BR.cerT){BR.cerT=tiempoTot;BR.sonCerca()}const A=BR.av,q=BR.avPos(),o=P.vivo?P:J||P,v=o.vuelo,d=Math.hypot(q[0]-cam.x,BR.Y-cam.y,q[1]-cam.z),cae=v&&v.f==='caida',par=v&&v.f==='paraca',dentroAv=v&&v.f==='avion';
  // acercándose suena más agudo y alejándose más grave
  const vr=d>1?((q[0]-cam.x)*A.dx+(q[1]-cam.z)*A.dz)/d*BR.VEL:0,Z=BR.z,dz=Z?Math.hypot(o.x-Z.x,o.z-Z.z)-Z.r:-99,gas=v?0:dz>0?1:clamp(1+dz/22,0,1)*.6;
  BR.sonPone(A.t<A.T+12?(dentroAv?1:1.5*Math.pow(clamp(1-d/520,0,1),1.6)):0,cae?1.1:par?.32:0,gas,dentroAv?900:clamp(9000-d*17,500,9000),dentroAv?1:clamp(343/(343+vr),.84,1.18),cae?1.12:.8);
  if(o===P&&P.vivo&&dz>0&&!v){BR.tosT=(BR.tosT||0)-dt;if(BR.tosT<=0){BR.tosT=rnd(2.6,4.4);tocar('br_tos',.9,rnd(.92,1.05))}}};

// ───────── Resumen al morir o ganar
BR.xpDar=function(){const S=BR.st;if(!S||S.dado||!progOn())return 0;S.dado=1;try{BR.progFin()}catch(e){}const n=Math.round((ents.length+1-(P.puesto||1))*8+Math.min(80,(tiempoTot-S.t0)/5)+(P.puesto===1?150:0));PR.xp+=n;try{guardarPR()}catch(e){}return n};
BR.resumen=function(){const S=BR.st,el=$('brFin');if(!S||!el)return;const mas=BR.xpDar(),xp1=PR.xp,xp0=S.xp0,nv=nivJug(),a=xpDe(nv),z=xpDe(nv+1),pc=x=>clamp((x-a)/(z-a)*100,0,100),tf=(PR.tf|0)-S.tf0,ti=(PR.ti|0)-S.ti0,k=S.mato,gano=P.puesto===1;
  el.innerHTML='<div class="brP"><i></i><div class="brT">'+(gano?'Rey de la zona':'Eliminado')+'</div><div class="brN">#'+(P.puesto||'')+'<small> de '+ents.length+'</small></div><div class="brQ">'+(gano?'Último en pie':k?'Te eliminó <b>'+k.n+'</b> con '+k.a:'Te alcanzó el humo tóxico')+'</div>'+
    '<div class="brS"><div><b>'+(P.bajas|0)+'</b><span>Bajas</span></div><div><b>'+Math.round(S.dano)+'</b><span>Daño</span></div><div><b>'+(tf?Math.round(ti/tf*100)+'%':'—')+'</b><span>Puntería</span></div><div><b>'+mmss(S.tFin-S.t0)+'</b><span>Tiempo</span></div></div>'+
    '<div class="brX"><span>Nivel '+nv+'</span><em><u style="width:'+pc(Math.max(xp0,a))+'%"></u></em><span>+'+(xp1-xp0)+' XP</span></div>'+
    ((S.mis||[]).length?'<div class="brPm">'+S.mis.map(q=>'<span>'+(q[1]?'Misión cumplida':'Título nuevo')+': <b>'+String(q[0]).replace(/[&<>]/g,'')+'</b>'+(q[1]?' +'+q[1]+' XP':'')+'</span>').join('')+'</div>':'')+'<div class="brB"><button id="brOtra">Jugar otra partida</button>'+(gano?'':'<button id="brMirar">Mirar la partida</button>'+(S.clip?'<button id="brRep">Repetición</button>':''))+'<button id="brMenu">Volver al menú</button></div></div>';
  el.classList.remove('oculto');soltarRaton();setTimeout(()=>{const u=el.querySelector('u');if(u)u.style.width=pc(xp1)+'%'},60);
  $('brOtra').onclick=BR.otra;$('brMenu').onclick=()=>{BR.panel(false);alMenu()};if($('brMirar'))$('brMirar').onclick=()=>{BR.panel(false);tomarRaton()};if($('brRep'))$('brRep').onclick=()=>{BR.panel(false);BR.repMuerte()};if(typeof tTodo==='function'&&idiomaL>=0)tTodo(el)};
BR.panel=v=>{const el=$('brFin');if(el)el.classList.toggle('oculto',!v)};
BR.otra=function(){try{RPL.alFin=null;if(RPL.on||RPL.banner>0)repFin()}catch(e){}BR.panel(false);$('fin').classList.add('oculto');empezar();tomarRaton()};
BR.repMuerte=function(){const S=BR.st;try{if(!S.clip||RPL.on)throw 0;RPL.alFin=()=>{if(enJuego&&!G.fin&&!P.vivo)BR.resumen()};repInicia({tit:'Así te eliminaron',e:S.clip.de,det:S.mato?S.mato.a+' · '+Math.round(S.mato.d)+' m':'',clips:[S.clip],max:6.5,final:false})}catch(e){BR.resumen()}};
// se llama un rato después de morir: cierra la grabación del que te mató y la muestra
BR.trasMorir=function(){const S=BR.st,k=S.matoE;S.tFin=S.tFin||tiempoTot;if(G.fin||!enJuego)return;try{if(k){repCierra(k);S.clip=RPL.clips.filter(c=>c.de===k&&c.kills.some(q=>q.v===P)).pop()||null}}catch(e){S.clip=null}if(S.clip)BR.repMuerte();else BR.resumen()};


// ───────── Botín modelado con Sculta (mod/botin.json): mismo formato y mismo acabado que las armas
BR.botinGL=function(){if(BR.bm)return 1;if(BR.bm===undefined&&PJ.listo&&PJ.arm&&typeof paProg!=='undefined'&&paProg){BR.bm=0;
  fetch('mod/botin.json?v=1').then(r=>r.json()).then(d=>{for(const k in d.a){const a=d.a[k];if(V2)try{HD.filo(a,PJ.arm.R)}catch(e){}
    a.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);gl.bufferData(gl.ARRAY_BUFFER,bytes64(a.v,Uint8Array),gl.STATIC_DRAW);a.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bytes64(a.i,Uint16Array),gl.STATIC_DRAW);a.v=a.i=null;a.pal=new Float32Array(d.pal[k]);PJ.arm.a[k]=a}BR.bm=1}).catch(()=>{})}
  return 0};
BR.pintaB=function(k,q,o,luz){const Z=SKINS_A[0],p=Z.pal,a=PJ.arm.a[k];if(!a)return;Z.pal=a.pal;try{pintarArma(k,q,o,null,luz,null,false,0)}finally{Z.pal=p}};
BR.MODB={bot:'br_bot',cha:'br_cha',cas:'br_cas',mun:'br_mun'};

// ───────── Mochila: ver lo que llevás y soltarlo (la partida sigue corriendo)
BR.tirados=[];
BR.suelo=function(d){const s=Math.sin(P.yaw),c=Math.cos(P.yaw);let x=P.x+s*d,z=P.z-c*d;if(solid[idxAt(x,z)]){x=P.x;z=P.z}return[x,z]};
BR.tirar=function(a){if(!P||!P.vivo||P.vuelo||G.fin)return;const it=(tp,k)=>{const q=BR.suelo(1.6),o={tp,x:q[0],z:q[1],y:supPiso(q[0],q[1],pies(P)),k:k||'',g:0,noP:1};BR.it.push(o);BR.tirados.push(o)};
  if(a==='a1'||a==='a2'){const s=+a[1],w=P.inv[s];if(!w)return;const q=BR.suelo(.9);sueltas.push({id:'b'+(BR.nid=(BR.nid|0)+1),w,x:q[0],z:q[1],y:pies(P)+1,suelo:supPiso(q[0],q[1],pies(P)),vy:1.2,yaw:P.yaw+1,giro:3,cae:0,t:1e9,no:P});P.inv[s]=null;if(P.cur===s){P.cur=P.inv[1]?1:P.inv[2]?2:3;P.rec=0;zoom(false)}}
  else if(a==='bot'){if(!(P.bot>0))return;P.bot--;it('bot')}
  else if(a==='cha'){if(P.chaleco<100)return;P.chaleco=0;it('cha')}
  else if(a==='cas'){if(!P.casco)return;P.casco=false;it('cas')}
  else if(a.slice(0,2)==='g.'){const k=a.slice(2);if(!(P.gr[k]>0))return;P.gr[k]--;it('gr',k)}
  tocar('seco',.9,.9);BR.mochF='';BR.mochPinta()};
BR.mochPinta=function(){const el=$('brMoch');if(!el||!BR.mochOn)return;if(!P.vivo||P.vuelo||G.fin||!enJuego)return BR.mochTog(false);const X=t=>String(t).replace(/[&<>"]/g,''),f=[];
  for(const s of[1,2]){const w=P.inv[s],n=s===1?'Arma principal':'Pistola';f.push(w?['a'+s,n,X(w.def.n),BR.NIV[w.niv||1].n+' · '+w.mag+' / '+w.res+' balas',1,BR.NIV[w.niv||1].c]:['',n,'Vacío','',0])}
  f.push(['bot','Botiquines',(P.bot|0)+' de 3','Curan 60 de vida',P.bot>0]);f.push(['cha','Chaleco',P.chaleco>0?Math.round(P.chaleco)+' %':'No tenés',P.chaleco>0&&P.chaleco<100?'Dañado: no se puede soltar':'',P.chaleco>=100]);f.push(['cas','Casco',P.casco?'Puesto':'No tenés','',!!P.casco]);
  for(const k of TIPOS_GR)f.push(['g.'+k,'Granada',X(EQUIPO[k].n)+' × '+(P.gr[k]|0),'',P.gr[k]>0]);
  const firma=JSON.stringify(f);if(firma===BR.mochF)return;BR.mochF=firma;
  el.innerHTML='<div class="brMT"><b>Mochila</b><button data-a="x" aria-label="Cerrar">✕</button></div>'+f.map(r=>'<div class="brMF'+(r[4]?'':' no')+'"><small>'+r[1]+'</small><span'+(r[5]?' style="color:rgb('+r[5].map(v=>Math.round(v*255)).join(',')+')"':'')+'>'+r[2]+'</span><em>'+r[3]+'</em>'+(r[4]?'<button data-a="'+r[0]+'">Soltar</button>':'')+'</div>').join('')+'<p>Las balas se reparten solas entre tus armas.</p>';
  if(typeof tTodo==='function'&&idiomaL>=0)tTodo(el)};
BR.mochTog=function(v){const el=$('brMoch');if(!el)return;BR.mochOn=v===undefined?!BR.mochOn:!!v;if(!P||!P.vivo||P.vuelo||G.modo!=='br'||!enJuego||G.fin)BR.mochOn=false;el.classList.toggle('oculto',!BR.mochOn);BR.mochF='';
  if(BR.mochOn){BR.mochPinta();soltarRaton()}else if(enJuego&&!G.fin&&!pausado&&P&&P.vivo&&document.body.classList.contains('raton'))tomarRaton()};

// ───────── Misiones y títulos del modo (se guardan con el resto del progreso)
BR.MIS=[['pj','Jugá 5 partidas de Battle Royale',5,100],['top5','Terminá 3 veces entre los 5 mejores',3,200],['pg','Ganá una partida de Battle Royale',1,300],['bj','Conseguí 20 bajas en la isla',20,200],['cj','Abrí 3 cajas de suministros',3,150],['seg','Sobreviví 30 minutos en total',1800,200],['mb','Conseguí 5 bajas en una sola partida',5,250],['leg','Conseguí una baja con un arma legendaria',1,250],['pg','Ganá 5 partidas de Battle Royale',5,600],['bj','Conseguí 100 bajas en la isla',100,500]];
BR.TIT=[['pj',1,'Paracaidista','Jugá una partida'],['top5',5,'Superviviente','Terminá 5 veces entre los 5 mejores'],['bj',25,'Cazador de la isla','Conseguí 25 bajas'],['cj',10,'Saqueador','Abrí 10 cajas de suministros'],['pg',1,'Último en pie','Ganá una partida'],['pg',5,'Dueño de la isla','Ganá 5 partidas'],['pg',20,'Leyenda hostil','Ganá 20 partidas']];
BR.pr=function(){const b=PR.br&&typeof PR.br==='object'?PR.br:(PR.br={});for(const k of['pj','pg','top5','bj','cj','seg','mb','leg'])b[k]=b[k]|0;if(!b.m||typeof b.m!=='object')b.m={};return b};
BR.misTick=function(){const b=BR.pr(),n=[];BR.MIS.forEach(([k,txt,meta,xp],i)=>{if(!b.m['m'+i]&&b[k]>=meta){b.m['m'+i]=1;PR.xp+=xp;n.push([txt,xp]);try{avisoProg('Misión cumplida',txt,['+'+xp,'XP'])}catch(e){}}});
  BR.TIT.forEach(([k,meta,t],i)=>{if(!b.m['t'+i]&&b[k]>=meta){b.m['t'+i]=1;n.push([t,0]);try{avisoProg('Título nuevo',t,['BR',''])}catch(e){}}});if(n.length)try{guardarPR()}catch(e){}return n};
BR.suma=function(k,n){if(!progOn())return;const b=BR.pr();b[k]+=n===undefined?1:n;const r=BR.misTick();if(BR.st)BR.st.mis=(BR.st.mis||[]).concat(r)};
BR.progFin=function(){const S=BR.st,b=BR.pr(),p=P.puesto||1;b.pj++;if(p===1)b.pg++;if(p<=5)b.top5++;b.bj+=P.bajas|0;b.seg+=Math.round(Math.max(0,(S.tFin||tiempoTot)-S.t0));b.mb=Math.max(b.mb,P.bajas|0);S.mis=(S.mis||[]).concat(BR.misTick())};
BR.titOk=c=>{const m=/^br\.(\d+)$/.exec(String(c||''));return!!(m&&BR.TIT[+m[1]]&&BR.pr().m['t'+m[1]])};
BR.titChip=(c,g)=>{const m=/^br\.(\d+)$/.exec(String(c||'')),t=m&&BR.TIT[+m[1]];return t?'<i class="rg tp n'+Math.min(5,+m[1])+(g?' g':'')+'"><u>BR</u><span>'+String(typeof trad==='function'?trad(t[2]):t[2]).replace(/[&<>]/g,'')+'</span></i>':''};
BR.titBots=function(bot,mio,pone){BR.TIT.forEach((t,i)=>{const c='br.'+i;if(BR.titOk(c))bot(BR.titChip(c,true),mio===c,()=>pone(c),'Battle Royale')})};
BR.pintaProg=function(){try{const r=$('prRacha');if(!r)return;let d=$('prBR');if(!d){d=document.createElement('div');d.id='prBR';r.after(d)}const b=BR.pr(),X=t=>String(t).replace(/[&<>"]/g,'');
  d.innerHTML='<h3>Battle Royale</h3><div class="brPS">'+[[b.pj,'Partidas'],[b.pg,'Victorias'],[b.top5,'Top 5'],[b.bj,'Bajas'],[b.cj,'Cajas abiertas'],[b.mb,'Mejor partida']].map(q=>'<span><b>'+q[0]+'</b><i>'+q[1]+'</i></span>').join('')+'</div>'+
    BR.MIS.map(([k,txt,meta,xp],i)=>{const ok=b.m['m'+i],v=Math.min(meta,b[k]);return'<div class="brMi'+(ok?' ok':'')+'"><span>'+X(txt)+'</span><em><u style="width:'+Math.round(v/meta*100)+'%"></u></em><b>'+(ok?'Hecha':(k==='seg'?Math.floor(v/60)+' / '+meta/60+' min':v+' / '+meta))+' · +'+xp+' XP</b></div>'}).join('')+
    '<p class="prNota">Títulos del modo: '+BR.TIT.map((t,i)=>(b.m['t'+i]?'✔ ':'')+X(t[2])+' ('+X(t[3])+')').join(' · ')+'.</p>';if(typeof tTodo==='function'&&idiomaL>=0)tTodo(d)}catch(e){}};

// ───────── Podio del final: los tres mejores con sus personajes, sobre una plataforma en el cielo de la isla
BR.podio=function(){try{const L=ents.slice().sort((a,b)=>(a.puesto||1)-(b.puesto||1)).slice(0,3);if(L.length<3||!PJ.listo)return false;
  const alt=[1,.7,.45],dx=[0,-1.55,1.55],claro=c=>{const x=c%W,z=c/W|0;if(x<5||z<5||x>W-6||z>H-8)return false;const g0=gh[c];for(let q=-2;q<=4;q++)for(let a=-3;a<=3;a++){const j=(z+q)*W+x+a;if(solid[j]||tc[j]||dk[j]||mar[j]||Math.abs(gh[j]-g0)>.4)return false}return true};
  let lug=-1;{const c0=BR.celda(L[0].x,L[0].z),x0=c0%W,z0=c0/W|0;for(let r=0;r<70&&lug<0;r++)for(let a=-r;a<=r&&lug<0;a++)for(const[X,Z]of[[x0+a,z0-r],[x0+a,z0+r],[x0-r,z0+a],[x0+r,z0+a]]){if(X<0||Z<0||X>=W||Z>=H)continue;if(claro(Z*W+X)){lug=Z*W+X;break}}}
  if(lug<0)return false;const cx=cxOf(lug),cz=czOf(lug),tp=Math.max(sueloEn(cx,cz),sueloEn(cx-1.6,cz),sueloEn(cx+1.6,cz));
  const y0=tp,
    arma=e=>{let w=e.inv[1]||e.inv[2];if(!w){let q=null,n=0;if(e.jugador)for(const a in PR.b||{})if(ARMAS[a]&&ARMAS[a].slot===1&&PR.b[a]>n){n=PR.b[a];q=a}if(!q){const F=Object.keys(ARMAS).filter(a=>ARMAS[a].cat==='Fusiles');q=F[String(e.nombre||'').length%F.length]}w=inst(q)}const sl=w.def.slot===2?2:1;e.inv[sl]=w;e.cur=sl};BR.pod={t:0,cx,cz,y0,L,alt,dx};
  L.forEach((e,i)=>{e.vivo=true;e.hp=100;e.x=cx+dx[i];e.z=cz;e.y=e.py=y0+alt[i]+.042;e.yaw=Math.PI+(i?(i===1?.3:-.3):0);e.pitch=0;e.mov=0;e.vx=e.vz=0;e.agach=false;e.hop=0;e.rec=0;e.obj=null;e.prot=0;e.vuelo={f:'pod'};e.cd=9;e.heridoT=0;try{arma(e)}catch(x){}});
  for(const e of ents)if(!L.includes(e))e.vivo=false;J=L[0];try{zoom(false)}catch(e){}
  const el=$('brPod'),X=t=>String(t).replace(/[&<>"]/g,''),nom=e=>X(e.jugador?nombreJug():e.nombre),S=BR.st||{},mis=(S.mis||[]);
  el.innerHTML='<div class="brPb a"></div><div class="brPb b"></div><div class="mvpT"><small>Hostile Zone · Battle Royale</small><b>Rey de la zona</b><span>'+(P.puesto===1?'¡Sos el rey de la zona!':nom(L[0])+' se quedó con la isla · Quedaste #'+(P.puesto||'')+' de '+ents.length)+(S.dado&&PR.xp>S.xp0?' · +'+(PR.xp-S.xp0)+' XP':'')+'</span></div>'+
    L.map((e,i)=>'<div class="brPn n'+i+'" id="brPn'+i+'"><u>'+(i+1)+'</u><b>'+nom(e)+'</b><span>'+(e.bajas|0)+((e.bajas|0)===1?' baja':' bajas')+'</span></div>').join('')+
    (mis.length?'<div class="brPm">'+mis.map(q=>'<span>'+(q[1]?'Misión cumplida':'Título nuevo')+': <b>'+X(q[0])+'</b>'+(q[1]?' +'+q[1]+' XP':'')+'</span>').join('')+'</div>':'')+
    '<div class="brB"><button id="brPOtra">Jugar otra partida</button><button id="brPTabla">Ver la tabla</button><button id="brPMenu">Volver al menú</button></div>';
  el.classList.remove('oculto');$('hud').classList.add('oculto');soltarRaton();try{tocar('br_racha',1,1)}catch(e){}
  $('brPOtra').onclick=()=>{BR.podFin();BR.otra()};$('brPTabla').onclick=()=>{BR.podFin();$('fin').classList.remove('oculto');finAbre()};$('brPMenu').onclick=()=>{BR.podFin();alMenu()};if(typeof tTodo==='function'&&idiomaL>=0)tTodo(el);return true}catch(e){BR.pod=null;return false}};
BR.podFin=function(){BR.pod=null;const el=$('brPod');if(el)el.classList.add('oculto');$('hud').classList.remove('oculto')};
BR.podCam=function(dt){const p=BR.pod;p.t+=dt;const a=Math.sin(p.t*.2)*.4,D=7.6-Math.min(1,p.t/4)*1.4;cam.x=p.cx+Math.sin(a)*D;cam.z=p.cz+Math.cos(a)*D;cam.y=Math.max(p.y0+1.75,sueloEn(cam.x,cam.z)+1.2);cam.yaw=-a;cam.pitch=-.07};
BR.podDib=function(){const p=BR.pod,os=[.1,.11,.14],na=[.95,.42,.1],cl=[.78,.76,.7],bl=[.42,.44,.48];try{BR.pastoDib();BR.arbolDib()}catch(e){}caja(p.cx,p.y0-.1,p.cz,0,0,0,0,5.2,.3,2,os);caja(p.cx,p.y0+.03,p.cz,0,0,0,.95,5.2,.05,.12,na);
  p.L.forEach((e,i)=>{const h=p.alt[i],x=p.cx+p.dx[i];caja(x,p.y0+h/2-.15,p.cz,0,0,0,0,1.45,h+.3,1.3,bl);caja(x,p.y0+h+.012,p.cz,0,0,0,0,1.47,.06,1.32,i?cl:na);caja(x,p.y0+h*.5,p.cz,0,0,0,.655,.5,Math.min(.5,h*.6),.02,i?cl:na)});
  for(let i=0;i<3;i++){const el=$('brPn'+i),e=p.L[i],q=BR.pant(e.x,e.y+2.12,e.z);if(!el)continue;if(!q){el.style.display='none';continue}el.style.display='';el.style.left=((q[0]*.5+.5)*100).toFixed(2)+'%';el.style.top=((.5-q[1]*.5)*100).toFixed(2)+'%'}};


// ───────── Pasto hoja por hoja (instancias): cada hoja se calcula en la placa, con matas y ráfagas de viento que caminan
BR.PASTO_VS=`#version 300 es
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
BR.PASTO_FS=`in vec3 vN,vP;in float vA,vC;out vec4 oC;uniform vec3 uBase,uPunta;
void main(){gSol=.1;gEsp=.4;vec3 V=normalize(uCam-vP),N=normalize(vN);float D=distance(uCam,vP);
 N=normalize(mix(N,vec3(0.,1.,0.),.4+smoothstep(15.,60.,D)*.45));
 vec3 alb=mix(uBase,uPunta*(.7+.6*vC),vA);alb=mix(alb,alb*vec3(1.55,1.2,.8),smoothstep(.4,.66,fb(vP.xz*.03+7.))*.85);alb=mix(alb,alb*vec3(.72,.92,.75),smoothstep(.45,.68,fb(vP.xz*.07+19.))*.7);{float fz=smoothstep(.56,.7,fb(vP.xz*.08+53.));vec2 fc=floor(vP.xz*6.);float fh=fract(sin(dot(fc,vec2(12.9898,78.233)))*43758.5453);if(vA>.74&&fz>.5&&fh>.78){float t=fract(fh*37.);alb=t<.4?vec3(.85,.68,.08):t<.75?vec3(.85,.85,.8):vec3(.5,.26,.7);}}float oc=mix(.4,1.,vA),sh=sombra(vP,vec3(0.,1.,0.));
 vec3 c=iluminar(vP,N,V,alb,.85,0.,oc,sh);
 c+=alb*uSolC*pow(max(dot(-V,uSl),0.),3.)*vA*.32*sh;
 oC=sale(niebla(c,vP,V,D));}`;
BR.pastoIni=function(){if(BR.pg!==undefined)return!!BR.pg;BR.pg=null;try{if(!V2||typeof HD==='undefined'||!HD.prog)return false;const p=HD.prog([BR.PASTO_VS,HD.glsl()+BR.PASTO_FS],'brPasto');HD.revisar(p);p.hd=true;BR.pg={p,vao:gl.createVertexArray(),tex:null};gl.useProgram(prog)}catch(e){console.warn('pasto',e);BR.pg=null}return!!BR.pg};
// mapa del suelo: R = altura, G = alto del pasto (0 = no crece). Se arma una vez por isla
BR.pastoMapa=function(){const G=BR.pg;if(!G||G.tex)return;const S=W*2,L=W*CELL,d=new Float32Array(S*S*2),m=MAPAS[mapaAct],FK=BR.fusIni().K,FP=BR.fusIni().PU,es=(x,z)=>{const cx=x/CELL|0,cz=z/CELL|0;return cx>=0&&cz>=0&&cx<W&&cz<H&&FK[cz*W+cx]>0&&!(m.pE&&m.pE[cz*W+cx])&&'gs.,'.includes(MAP[cz][cx])},
    rd=(x,z)=>{const s=Math.sin(x*.045+1.3)*Math.sin(z*.052+.4)+.6*Math.sin(x*.013-z*.017+2.)+.35*Math.sin(x*.21+z*.19);return clamp(.5+.33*s,0,1)};
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=(i+.5)*L/S,z=(j+.5)*L/S,o=(j*S+i)*2;d[o]=sueloEn(clamp(x,.01,L-.01),clamp(z,.01,L-.01));
    let a=0;if(es(x,z)&&es(x-.5,z)&&es(x+.5,z)&&es(x,z-.5)&&es(x,z+.5)){const r=rd(x,z);a=r<.2?0:.08+.24*r;const fi=(z/CELL|0)*W+(x/CELL|0),wg=FP[fi]?(FK[fi]===2?1:0):(BR.fusP(x,z)||[0,0])[1],al=d[o];a*=clamp((wg-.36)/.34,0,1)*(m.bar[fi]===19?.3:1)*clamp((14-al)/4,0,1);if(a>0){const q=BR.fusN(x,z,al);if(q)a*=clamp((.075-1+1/Math.hypot(q[0],1,q[1]))/.03,0,1)}if(!(es(x-1.1,z)&&es(x+1.1,z)&&es(x,z-1.1)&&es(x,z+1.1)))a*=.45}d[o+1]=a}
  G.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE17);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,S,S,0,gl.RG,gl.FLOAT,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)};
BR.pastoDib=function(){const G=BR.pg;if(BR.dx&&BR.dx.ho)return 0;if(!G||!MAPAS[mapaAct].tema.isla)return 0;if(cam.y-sueloEn(clamp(cam.x,1,W*CELL-1),clamp(cam.z,1,H*CELL-1))>45)return 0;BR.pastoMapa();
  const q=BR.liv?{paso:.2,ancho:.046,cerca:14,lejos:42}:HD.cal<2?{paso:.16,ancho:.036,cerca:18,lejos:60}:{paso:.11,ancho:.026,cerca:22,lejos:80},p=G.p,U=p.U,Lp=8,rk_=BR.rk||1,cu=gl.isEnabled(gl.CULL_FACE);
  gl.useProgram(p);gl.uniformMatrix4fv(U.uVP,false,vpAct);gl.activeTexture(gl.TEXTURE17);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.uniform1i(U.uMapa,17);gl.activeTexture(gl.TEXTURE0);
  gl.uniform4f(U.uMun,0,0,W*CELL,H*CELL);gl.uniform2f(U.uDir,.8,.6);gl.uniform1f(U.uViento,.65);gl.uniform3f(U.uBase,.05,.06,.022);gl.uniform3f(U.uPunta,.225,.25,.085);
  if(rk_<1){q.lejos=Math.max(18,q.lejos*rk_);q.cerca=Math.max(8,q.cerca*rk_);q.paso/=Math.sqrt(Math.max(.5,rk_));q.ancho/=Math.sqrt(Math.max(.5,rk_))}gl.bindVertexArray(G.vao);if(cu)gl.disable(gl.CULL_FACE);let tot=0;const fx=Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),cx=Math.floor(cam.x/Lp),cz=Math.floor(cam.z/Lp),R=Math.ceil(q.lejos/Lp),ab=Math.abs(cam.pitch)>1;
  for(let z=cz-R;z<=cz+R;z++)for(let x=cx-R;x<=cx+R;x++){const mx=(x+.5)*Lp,mz=(z+.5)*Lp,dx=mx-cam.x,dz=mz-cam.z,d=Math.hypot(dx,dz);if(d>q.lejos||mx<0||mz<0||mx>W*CELL||mz>H*CELL)continue;
    if(!ab&&d>Lp*1.5&&(dx*fx+dz*fz)/d<.42)continue;const lj=d>q.cerca,n=Math.round(Lp/(lj?q.paso*2:q.paso)),sg=lj?3:7;
    gl.uniform2f(U.uOri,x*Lp,z*Lp);gl.uniform1f(U.uPaso,Lp/n);gl.uniform1i(U.uLado,n);gl.uniform1i(U.uSeg,sg);gl.uniform1f(U.uAncho,lj?q.ancho*2:q.ancho);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,sg*2+1,n*n);tot+=n*n}
  gl.bindVertexArray(null);if(cu)gl.enable(gl.CULL_FACE);gl.useProgram(prog);usar(bufCubo);BR.pastoN=tot;return tot};


// ───────── Copas hoja por hoja (mismo principio que el pasto): cada hoja se calcula en la placa, alrededor de la copa de la malla, y se mueve con las mismas ráfagas
BR.HOJA_VS=`#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec3 uCam,uCol;uniform vec4 uTr;uniform float uTm,uTam;out vec3 vN,vP,vC;out float vA;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){int id=gl_InstanceID;float fi=float(id)+uTr.w*17.;float a=h(vec2(fi,1.)),b=h(vec2(fi,2.)),c=h(vec2(fi,3.)),e=h(vec2(fi,4.));
 int gj=id&3;vec3 of=gj==0?vec3(0.,.3,0.):gj==1?vec3(.42,-.12,.2):gj==2?vec3(-.38,-.05,.22):vec3(.05,.1,-.5);
 float u=a*2.-1.,an=b*6.283,s=sqrt(1.-u*u);vec3 d=vec3(cos(an)*s,u,sin(an)*s);float R=.82+.52*sqrt(c);
 vec3 w=uTr.xyz+of+d*vec3(.92,.8,.92)*R;
 vec3 t=normalize(d+vec3(0.,-.55,0.)+(vec3(h(vec2(fi,5.)),h(vec2(fi,6.)),h(vec2(fi,7.)))-.5)*.9);
 vec3 sd=normalize(cross(t,d+vec3(.011,.023,.031))),nn=normalize(cross(sd,t));
 float k=.05;vec2 q=w.xz-vec2(.8,.6)*uTm*6.8;float rf=(.5+.5*sin(dot(q,vec2(.09,.07))))*(.5+.5*sin(dot(q,vec2(-.05,.11))+1.7));k*=.5+2.2*rf;
 vec3 w0=w;w.xz+=vec2(.8,.6)*rf*k*1.6;w.x+=sin(uTm*1.7+w0.x*.8+w0.z*.6)*k;w.z+=cos(uTm*1.3+w0.z*.9+w0.y)*k*.8;
 float al=sin(uTm*(3.+e*4.)+e*40.)*(.12+.5*rf);t=normalize(t+nn*al);
 int v=gl_VertexID;vec2 o=v==0?vec2(0.,0.):v==1?vec2(-.5,.45):v==2?vec2(.5,.45):vec2(0.,1.);
 float L=uTam*(.75+.6*e);vec3 P=w+sd*o.x*L*.62+t*o.y*L;
 vN=normalize(mix(nn*sign(dot(nn,d)+.001),d,.6));vP=P;vA=clamp((R-.82)/.52,0.,1.)*.6+.4*(d.y*.5+.5);vC=uCol*(.62+.7*c*e+.3*d.y);
 gl_Position=uVP*vec4(P,1.);}`;
BR.HOJA_FS=`in vec3 vN,vP,vC;in float vA;out vec4 oC;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN);float D=distance(uCam,vP),sh=mix(sombra(vP,N),1.,.35*vA);
 vec3 c=iluminar(vP,N,V,vC,.7,0.,mix(.3,1.,vA),sh);c+=vC*uSolC*pow(max(dot(-V,uSl),0.),2.)*.5*sh*vA;oC=sale(niebla(c,vP,V,D));}`;
BR.arbolDib=function(){if(BR.dx&&BR.dx.ho)return;if(HD.hojasDib&&HD.arbs&&HD.arbs.length){if(BR.pod&&!enJuego)HD.hojasDib();return}if(!BR.pg||!BR.arb||!BR.arb.length||!MAPAS[mapaAct].tema.isla)return;if(BR.hj===undefined){BR.hj=null;try{const p=HD.prog([BR.HOJA_VS,HD.glsl()+BR.HOJA_FS],'brHojas');HD.revisar(p);p.hd=true;BR.hj=p}catch(e){console.warn('hojas',e)}}
  const p=BR.hj;if(!p)return;const U=p.U,A=BR.arb,lej=BR.liv?45:HD.cal<2?60:80,fx=Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),cu=gl.isEnabled(gl.CULL_FACE),ab=Math.abs(cam.pitch)>1,m=BR.liv?.5:HD.cal<2?.7:1;let on=false;
  for(let i=0;i<A.length;i+=6){const dx=A[i]-cam.x,dz=A[i+2]-cam.z,d=Math.hypot(dx,dz);if(d>lej||!ab&&d>6&&(dx*fx+dz*fz)/d<.3)continue;
    if(!on){on=true;gl.useProgram(p);gl.uniformMatrix4fv(U.uVP,false,vpAct);gl.bindVertexArray(BR.pg.vao);if(cu)gl.disable(gl.CULL_FACE)}
    const c=[A[i+3],A[i+4],A[i+5]],n=Math.round((d<20?2600:d<42?1300:650)*m);gl.uniform4f(U.uTr,A[i],A[i+1]+3.45,A[i+2],i/6);gl.uniform3f(U.uCol,c[0]*c[0]*1.7,c[1]*c[1]*1.7,c[2]*c[2]*1.7);gl.uniform1f(U.uTam,d<20?.2:d<42?.28:.4);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  if(on){gl.bindVertexArray(null);if(cu)gl.enable(gl.CULL_FACE);gl.useProgram(prog);usar(bufCubo)}};


// ───────── Progreso sin techo: cada meta, al cumplirse, pasa a la siguiente (más grande, con más XP) y da un título de rango más alto
BR.TRK=[
 {k:'pj',s:[5,20,50,100],x:100,t:n=>'Jugá '+n+' partidas de Battle Royale',n:['Paracaidista','Veterano del salto','Curtido','Incansable']},
 {k:'pg',s:[1,5,10,20,50,100,500,1000],x:300,t:n=>n===1?'Ganá una partida de Battle Royale':'Ganá '+n+' partidas de Battle Royale',n:['Último en pie','Dueño de la isla','Rey de la zona','Señor de la isla','Leyenda hostil']},
 {k:'bj',s:[20,100,500,1000],x:200,t:n=>'Conseguí '+n+' bajas en la isla',n:['Cazador','Cazador de la isla','Depredador','Exterminador','Azote de la zona']},
 {k:'top5',s:[3,10,25,50,100],x:200,t:n=>'Terminá '+n+' veces entre los 5 mejores',n:['Superviviente','Duro de matar','Intocable']},
 {k:'cj',s:[3,10,25,50,100],x:150,t:n=>'Abrí '+n+' cajas de suministros',n:['Saqueador','Contrabandista','Dueño del botín']},
 {k:'seg',s:[1800,7200,18000,36000],x:200,t:n=>'Sobreviví '+(n<3600?n/60+' minutos':n/3600+' horas')+' en total',n:['Residente','Isleño','Nativo de la zona']},
 {k:'mb',s:[5,7,10,12,15,20],x:250,m:5,t:n=>'Conseguí '+n+' bajas en una sola partida',n:['Racha brava','Tormenta','Masacre']},
 {k:'leg',s:[1,5,10,25,50,100],x:250,t:n=>n===1?'Conseguí una baja con un arma legendaria':'Conseguí '+n+' bajas con armas legendarias',n:['Mano dorada','Armero de oro','Leyenda dorada']}];
BR.meta_=function(T,i){const S=T.s;if(i<S.length)return S[i];let v=S[S.length-1];for(let j=S.length;j<=i;j++)v=T.m?v+T.m:Math.round(v*[2,2.5,2][(j-S.length)%3]);return v};
BR.xpDe_=(T,i)=>Math.round(T.x*(1+i*.75)/50)*50;
BR.titN=(T,i)=>T.n[Math.min(i,T.n.length-1)]+(i>=T.n.length?' '+romano(i-T.n.length+2):'');
BR.pr=function(){const b=PR.br&&typeof PR.br==='object'?PR.br:(PR.br={});for(const T of BR.TRK)b[T.k]=b[T.k]|0;if(!b.n||typeof b.n!=='object')b.n={};for(const T of BR.TRK)b.n[T.k]=b.n[T.k]|0;return b};
BR.misTick=function(){const b=BR.pr(),n=[];for(const T of BR.TRK)for(let g=0;g<60&&b[T.k]>=BR.meta_(T,b.n[T.k]);g++){const i=b.n[T.k]++,xp=BR.xpDe_(T,i),txt=T.t(BR.meta_(T,i));PR.xp+=xp;n.push([txt,xp],[BR.titN(T,i),0]);if(n.length<9)try{avisoProg('Misión cumplida',txt,['+'+xp,'XP'])}catch(e){}}
  if(n.length)try{guardarPR()}catch(e){}return n};
BR.titOk=c=>{const m=/^br\.(\d+)\.(\d+)$/.exec(String(c||'')),T=m&&BR.TRK[+m[1]];return!!(T&&+m[2]<BR.pr().n[T.k])};
BR.titChip=(c,g)=>{const m=/^br\.(\d+)\.(\d+)$/.exec(String(c||'')),T=m&&BR.TRK[+m[1]];return T?'<i class="rg tp n'+Math.min(5,+m[2])+(g?' g':'')+'"><u>BR</u><span>'+String(BR.titN(T,+m[2])).replace(/[&<>]/g,'')+'</span></i>':''};
BR.titBots=function(bot,mio,pone){const b=BR.pr();BR.TRK.forEach((T,t)=>{const i=b.n[T.k]-1;if(i<0)return;const c='br.'+t+'.'+i;bot(BR.titChip(c,true),mio===c,()=>pone(c),'Battle Royale · rango '+(i+1))})};
BR.pintaProg=function(){try{const r=$('prRacha');if(!r)return;let d=$('prBR');if(!d){d=document.createElement('div');d.id='prBR';r.after(d)}const b=BR.pr(),X=t=>String(t).replace(/[&<>"]/g,''),nf=v=>v>=3600&&v%3600===0?v/3600+' h':v;
  d.innerHTML='<h3>Battle Royale</h3><div class="brPS">'+[[b.pj,'Partidas'],[b.pg,'Victorias'],[b.top5,'Top 5'],[b.bj,'Bajas'],[b.cj,'Cajas abiertas'],[b.mb,'Mejor partida']].map(q=>'<span><b>'+q[0]+'</b><i>'+q[1]+'</i></span>').join('')+'</div>'+
    BR.TRK.map(T=>{const i=b.n[T.k],meta=BR.meta_(T,i),ant=i?BR.meta_(T,i-1):0,v=Math.min(meta,b[T.k]),seg=T.k==='seg';return'<div class="brMi"><span>'+X(T.t(meta))+'</span><em><u style="width:'+Math.round(clamp((v-(T.k==='mb'?0:ant))/(meta-(T.k==='mb'?0:ant)),0,1)*100)+'%"></u></em><b>'+(seg?Math.floor(v/60)+' / '+meta/60+' min':v+' / '+meta)+' · +'+BR.xpDe_(T,i)+' XP · rango '+(i+1)+'</b></div>'}).join('')+
    '<p class="prNota">Cada meta cumplida abre la siguiente, con más experiencia, y un título de rango más alto: '+BR.TRK.map(T=>X(BR.titN(T,b.n[T.k]))).join(' · ')+'.</p>';if(typeof tTodo==='function'&&idiomaL>=0)tTodo(d)}catch(e){}};
BR.nombres=function(l){const n=l.length;for(let i=n;i<BR.JUG+4;i++)l.push(l[i%n]+' '+(2+Math.floor((i-n)/n)));return l};
BR.jugPone=function(n){try{BR.dxUI();BR.islaUI()}catch(e){}BR.JUG=[20,50,100].includes(+n)?+n:20;try{localStorage.setItem('br.hz.jug',BR.JUG)}catch(e){}const d=$('brJug');if(d)for(const b of d.querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.n===BR.JUG?'true':'false');const r=$('resumen');if(r)r.textContent=r.textContent.replace(/· \d+ /,'· '+BR.JUG+' ')};

// contador de velocidad: cuadro típico (mediana) y el 1% más lento de los últimos 240 cuadros
BR.gpuTick=function(){const X=BR.gx===undefined?(BR.gx=BR.movil?null:gl.getExtension('EXT_disjoint_timer_query_webgl2')||null):BR.gx;if(!X)return;try{if(BR.gq){gl.endQuery(X.TIME_ELAPSED_EXT);(BR.gp=BR.gp||[]).push(BR.gq);BR.gq=null}
  while(BR.gp&&BR.gp.length&&gl.getQueryParameter(BR.gp[0],gl.QUERY_RESULT_AVAILABLE)){const q=BR.gp.shift();if(!gl.getParameter(X.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;BR.gms=BR.gms?BR.gms*.92+ms*.08:ms}gl.deleteQuery(q)}
  if(!BR.gp||BR.gp.length<4){BR.gq=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,BR.gq)}}catch(e){BR.gx=null}};
BR.msTick=function(){BR.gpuTick();try{BR.negraTick()}catch(e){}try{BR.venTick()}catch(e){console.warn('zonas',e)}const t=performance.now(),A=BR.msA||(BR.msA=new Float32Array(240));if(BR.msT){A[BR.msI=((BR.msI|0)+1)%240]=Math.min(250,t-BR.msT);BR.msN=Math.min(240,(BR.msN|0)+1)}BR.msT=t;
  if(BR.msI%40===0&&BR.msN>60){let d=$('brMs');if(!d){d=document.createElement('div');d.id='brMs';d.style.cssText='position:absolute;right:calc(8px + var(--sd,0px));top:50px;font:600 9px/1.2 monospace;opacity:.75;color:#F1E9D8;background:rgba(10,14,20,.55);padding:2px 6px;pointer-events:none;z-index:5';$('hud').append(d)}
    const s=Array.from(A.subarray(0,BR.msN)).sort((a,b)=>a-b),md=s[s.length>>1],p99=s[Math.min(s.length-1,Math.floor(s.length*.99))];if(HD.cal<2&&!HD.soft&&enJuego&&!(P&&P.vuelo)){const piso=HD.cal?.75:.8,r0=BR.rk||1;if(md>21&&HD.esc<=piso+.01)BR.rk=Math.max(.35,r0-.1);else if(md<17.3&&r0<1)BR.rk=Math.min(1,r0+.03)}d.textContent=md.toFixed(1)+' ms · lento '+p99.toFixed(1)+' ms · '+Math.round(1000/md)+' c/s · '+['baja','media','alta'][HD.cal]+(BR.gms?' · placa '+BR.gms.toFixed(1)+' ms':'')+' '+Math.round((HD.esc||1)*100)+'%'+(BR.pastoN&&!BR.movil?' · '+Math.round(BR.pastoN/1000)+'k hojas':'')+((BR.rk||1)<1?' · campo '+Math.round(BR.rk*100)+'%':'')}};

// ───────── Lo que se ve en pantalla
BR.hudArriba=function(){const Z=BR.z,v=P.vuelo;poner('pT',BR.vivos());poner('vT','en pie');poner('pD',P.bajas|0);poner('vD',(P.bajas|0)===1?'baja':'bajas');poner('tiempo',Z.f==='fin'?'0:00':mmss(Z.t));$('tiempo').style.color=Z.f==='cierra'?'var(--rojo)':Z.t<10?'var(--ocre)':'';
  ver('bMarca',P.vivo);ver('bMoch',P.vivo&&!v);poner('bSalto',v?(v.f==='avion'?'Lanzarse':v.f==='caida'?'Paracaídas':'Salto'):'Salto');const n=P.vivo&&!v?BR.barrioEn(P.x,P.z):'';ver('zona',!!n);if(n)poner('zona',n)};
BR.cartelVivo=function(){const v=P.vuelo;if(v)return v.f==='avion'?'Tocá LANZARSE para saltar del avión':v.f==='caida'?'Tocá PARACAÍDAS para abrirlo antes':'';if(BR.afuera(P))return'Humo tóxico: volvé a la zona segura';return''};
BR.cartelMuerto=()=>'Quedaste #'+(P.puesto||'')+' de '+ents.length+(J&&J!==P&&J.vivo&&!esp.libre?' · Mirando a '+J.nombre:'');
BR.mapaTog=function(){BR.mapaG=!BR.mapaG;$('radar').classList.toggle('gr',!!BR.mapaG)};
// minimapa: de cerca mientras caminás (unos 95 metros a la redonda); la isla entera en el salto o al tocarlo
BR.radar=function(e){const cv2=$('radar'),rc=cv2.getContext('2d'),AN=cv2.width,AL=cv2.height,Z=BR.z,todo=BR.mapaG||!!(P.vivo&&P.vuelo),k=todo?Math.min(AN/(W*CELL),AL/(H*CELL)):AN/190,ox=todo?(AN-W*CELL*k)/2:AN/2-e.x*k,oy=todo?(AL-H*CELL*k)/2:AL/2-e.z*k,pm=1/k;
  if(!BR.rb||BR.rbDe!==gh){BR.rbDe=gh;const b=BR.rb=document.createElement('canvas'),q=3;b.width=W*q;b.height=H*q;const c=b.getContext('2d');
    for(let z=0;z<H;z++)for(let x=0;x<W;x++){const ch=MAP[z][x],i=z*W+x;c.fillStyle=ch==='~'?'#27475c':ch==='#'||ch==='n'?'#20252f':tc[i]?'#59606e':ch==='s'||ch==='m'?'#b9a67c':ch==='g'||ch==='t'?'#51683f':'#8a8c88';c.fillRect(x*q,z*q,q,q)}}
  rc.setTransform(1,0,0,1,0,0);rc.fillStyle='#27475c';rc.fillRect(0,0,AN,AL);rc.setTransform(k,0,0,k,ox,oy);rc.imageSmoothingEnabled=todo;rc.drawImage(BR.rb,0,0,W*CELL,H*CELL);
  rc.beginPath();rc.rect(-500,-500,W*CELL+1000,H*CELL+1000);rc.arc(Z.x,Z.z,Math.max(Z.r,.1),0,6.2832,true);rc.fillStyle='rgba(150,190,50,.42)';rc.fill('evenodd');
  rc.lineWidth=2.4*pm;rc.strokeStyle='#B6D94A';rc.beginPath();rc.arc(Z.x,Z.z,Math.max(Z.r,.1),0,6.2832);rc.stroke();
  if(BR.FASES[Z.i]&&Z.r1>0){rc.strokeStyle='#F1E9D8';rc.setLineDash([5*pm,4*pm]);rc.beginPath();rc.arc(Z.x1,Z.z1,Z.r1,0,6.2832);rc.stroke();rc.setLineDash([]);
    const dx=Z.x1-e.x,dz=Z.z1-e.z,d=Math.hypot(dx,dz);if(!todo&&d>Z.r1){rc.lineWidth=1.6*pm;rc.beginPath();rc.moveTo(e.x,e.z);rc.lineTo(e.x+dx/d*Math.min(d-Z.r1,88),e.z+dz/d*Math.min(d-Z.r1,88));rc.stroke()}}
  const A=BR.av;if(A.t<A.T){const q=BR.avPos();rc.lineWidth=2*pm;rc.strokeStyle='rgba(241,233,216,.6)';rc.beginPath();rc.moveTo(A.x0,A.z0);rc.lineTo(A.x0+A.dx*2*BR.RV,A.z0+A.dz*2*BR.RV);rc.stroke();rc.fillStyle='#F1E9D8';rc.fillRect(q[0]-4*pm,q[1]-4*pm,8*pm,8*pm)}
  for(const o of ents){if(!o.vivo||o===e||o.vuelo&&o.vuelo.f==='avion')continue;const d=Math.hypot(o.x-e.x,o.z-e.z);if(d>45||!(d<3||Math.abs(envolver(Math.atan2(o.x-e.x,-(o.z-e.z))-e.yaw))<1.25)||!seVen(e,o))continue;rc.fillStyle='#D4574A';rc.fillRect(o.x-3*pm,o.z-3*pm,6*pm,6*pm)}
  for(const q of BR.cajas)if(!q.ab||q.t<60){rc.fillStyle='#F26A1B';rc.strokeStyle='#F1E9D8';rc.lineWidth=1.5*pm;rc.fillRect(q.x-5*pm,q.z-5*pm,10*pm,10*pm);rc.strokeRect(q.x-5*pm,q.z-5*pm,10*pm,10*pm)}
  if(BR.marca){const q=BR.marca,a=7*pm;rc.fillStyle='#F2C230';rc.strokeStyle='#0F141D';rc.lineWidth=1.2*pm;rc.beginPath();rc.moveTo(q.x,q.z-a);rc.lineTo(q.x+a,q.z);rc.lineTo(q.x,q.z+a);rc.lineTo(q.x-a,q.z);rc.closePath();rc.fill();rc.stroke()}
  rc.translate(e.x,e.z);rc.rotate(e.yaw);rc.scale(pm,pm);rc.fillStyle='#F1E9D8';rc.strokeStyle='#0F141D';rc.lineWidth=1.6;rc.beginPath();rc.moveTo(0,-11);rc.lineTo(7.5,8);rc.lineTo(-7.5,8);rc.closePath();rc.fill();rc.stroke();rc.setTransform(1,0,0,1,0,0)};

// ───────── Malla grande: los vértices van a un bloque de memoria compacto y se dibuja solo lo que queda a la vista
BR.vbuf=function(){let a=BR.ven&&BR.vbG||new Float32Array(BR.ven?(BR.vnM?Math.ceil(BR.vnM*1.15):7.5e6):BR.vn?Math.ceil(BR.vn*1.01):BR.liv?(BR.grande?30e6:14e6):28e6),n=0;return{get length(){return n},lib(){BR.vbG=BR.ven?a:null;a=null},push(){if(!a)return;const m=arguments.length;if(n+m>a.length){const b=new Float32Array(Math.ceil(a.length*1.25));b.set(a);a=b}for(let i=0;i<m;i++)a[n++]=arguments[i]},fin(){BR.vn=n;if(BR.ven&&BR.venN)BR.vnM=Math.max(BR.vnM||0,n);return a.subarray(0,n)}}};
// en celulares la isla se arma más liviana (menos pasto y piso menos partido) para que entre en la memoria
BR.liv=typeof matchMedia!=='undefined'&&(matchMedia('(pointer:coarse)').matches||/[?&]liv=1/.test(location.search));BR.movil=BR.liv;
// reordena los triángulos del mapa por sector (se llama desde HD.sube, antes de subir la malla)
BR.SEC=16;
BR.sectores=function(v,nv){BR.sec=null;const FI=typeof EST!=='undefined'?EST.fino:[];let fq=0;if(!MAPAS[mapaAct].tema.isla)return null;const S=BR.SEC,nx=Math.ceil(W/S),nz=Math.ceil(H/S),n0=nx*nz+1,ns=n0*2,nt=nv/3,id=new Uint16Array(nt),cu=new Uint32Array(ns+1),L=S*CELL;
  for(let t=0;t<nt;t++){const o=t*36,x0=Math.min(v[o],v[o+12],v[o+24]),x1=Math.max(v[o],v[o+12],v[o+24]),z0=Math.min(v[o+2],v[o+14],v[o+26]),z1=Math.max(v[o+2],v[o+14],v[o+26]);let s=n0-1;
    if(x1-x0<L&&z1-z0<L){const cx=(x0+x1)/2,cz=(z0+z1)/2;if(cx>=0&&cz>=0&&cx<W*CELL&&cz<H*CELL)s=(cz/L|0)*nx+(cx/L|0)}while(fq<FI.length&&t*3>=FI[fq][1])fq++;if(fq<FI.length&&t*3>=FI[fq][0])s+=n0;id[t]=s;cu[s+1]++}
  for(let s=0;s<ns;s++)cu[s+1]+=cu[s];const pos=cu.slice(0,ns),ord=new Uint32Array(nt);for(let t=0;t<nt;t++)ord[pos[id[t]]++]=t;
  const sec=[];for(let s=0;s<ns;s++)if(cu[s+1]>cu[s]){const q=s%n0;sec.push({p:cu[s]*3,n:(cu[s+1]-cu[s])*3,x:q<n0-1?(q%nx+.5)*L:-1,z:q<n0-1?((q/nx|0)+.5)*L:-1,f:s>=n0?1:0})};BR.sec=sec;BR.secR=L*.75;
  // sin reordenar los puntos (las roturas del juego guardan posiciones): el orden por sector va en una lista de índices
  const ix=new Uint32Array(nt*3);for(let k=0;k<nt;k++){const t=ord[k]*3;ix[k*3]=t;ix[k*3+1]=t+1;ix[k*3+2]=t+2}BR.eb=BR.eb||gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,BR.eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);return null};
// modo 0: lo que ve la cámara · modo 1: solo lo cercano (reflejos)
BR.dibMapa=function(modo){const S=BR.sec;if(!S||!MAPAS[mapaAct].tema.isla){gl.drawArrays(gl.TRIANGLES,0,nMapa);return}const fx=Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),R=BR.secR,todo=cam.y>24||Math.abs(cam.pitch)>1.05,lim=V2&&HD.cal<2?(HD.cal?170:130):1e9;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,BR.eb);let p0=-1,n=0;const sale=()=>{if(n)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,p0*4);n=0;p0=-1};
  for(const s of S){let v=true;if(s.f&&s.x>=0&&Math.hypot(s.x-cam.x,s.z-cam.z)>(modo?30:BR.movil?55:95)){sale();continue}if(s.x>=0){const dx=s.x-cam.x,dz=s.z-cam.z,d=Math.hypot(dx,dz);if(modo)v=d<62+R;else if(todo&&BR.movil&&W>300&&!BR.ven)v=d<340+R&&(Math.abs(cam.pitch)>1.05||d<R*1.5||Math.acos(clamp((dx*fx+dz*fz)/d,-1,1))<1.12+Math.asin(Math.min(1,R/d)));else if(!todo&&d>R*1.5)v=d<lim+R&&Math.acos(clamp((dx*fx+dz*fz)/d,-1,1))<1.12+Math.asin(Math.min(1,R/d))}
    if(!v){sale();continue}if(p0>=0&&p0+n===s.p)n+=s.n;else{sale();p0=s.p;n=s.n}}sale()};

// ───────── Arranque: reglas, estilos del menú y nada de cuentas por ahora
BR.instalar=function(){try{Object.assign(HD.HORAS[0],{e:.56,az:.9,fs:[1.12,.98,.8],fa:[.86,.94,1.1],nb:null,kn:.15,fx:1})}catch(e){} // la hora «tarde» de la isla: sol a unos 32 grados y de costado, cálido contra sombra fría
  try{sessionStorage.setItem('br.hz.invitado','1')}catch(e){}
  Object.assign(I18N,BR.TX);I18R.push(...BR.TXR);
  Object.assign(GAN,BR.GAN);for(const n of Object.keys(BR.GAN))if(!LISTA_SND.includes(n))LISTA_SND.push(n);sTono=function(){};sRuido=function(){};
  {const s1=sDisparo;sDisparo=function(def,dist,x,z){if(x!==undefined&&def&&!def.melee)BR.oye(x,z,dist);return s1(def,dist,x,z)}}
  {const h0=herir;herir=function(t,dmg,de,cab,def){const hp=t.hp,v=t.vivo;if(G.modo==='br'&&BR.JUG>20&&de&&de!==t&&!t.jugador&&!de.jugador)dmg*=(BR.JUG>50?.4:.65)*(BR.st&&tiempoTot-BR.st.t0<80?.6:1); // partidas grandes: entre bots se lastiman menos, para que no se vacíe la isla al minuto
    h0(t,dmg,de,cab,def);if(G.modo==='br'&&t.vivo&&!t.jugador&&de&&de!==t&&de.vivo&&!BR.afuera(t)){t.heridoPor=de;t.heridoT=Math.max(t.heridoT||0,5);t.alerta=Math.max(t.alerta||0,4);t.donde={x:de.x,z:de.z};if(!t.obj)t.quiereYaw=Math.atan2(de.x-t.x,-(de.z-t.z))}if(de===P&&t!==P&&v&&BR.st&&G.modo==='br')BR.st.dano+=Math.max(0,hp-Math.max(0,t.hp))}}
  {const d=document.createElement('div');d.id='brGas';document.body.append(d);const p=document.createElement('div');p.id='brFin';p.className='oculto';document.body.append(p);const o=document.createElement('button');o.id='eOtra';o.textContent='Jugar otra partida';$('espec').append(o);o.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();BR.otra()})}
  REGLAS.br=['Battle Royale','Veinte caen en paracaídas sobre la isla. Se empieza solo con el cuchillo: las armas, el chaleco y los botiquines están en el piso. La zona segura se achica y afuera se pierde vida. Gana el último en pie.'];
  const st=document.createElement('style');st.textContent='#brBruC{position:absolute;top:4px;left:50%;transform:translateX(-50%);width:min(34vw,290px);margin-top:var(--sa);pointer-events:none}#brBru{display:block;width:100%;height:27px;background:linear-gradient(90deg,rgba(15,20,29,0),rgba(15,20,29,.34) 30%,rgba(15,20,29,.34) 70%,rgba(15,20,29,0))}body.raton #brBruC{width:min(30vw,400px)}#brBru.oculto,#brBru.oculto+#brRum{display:none}#brRum{position:absolute;top:27px;left:50%;transform:translateX(-50%);font:700 11px/12px "Saira Condensed",sans-serif;color:#F1E9D8;opacity:.8;text-shadow:0 1px 2px #000,0 0 4px #000}body.marBr #hud .arriba{top:calc(var(--rt,8px) + var(--rh,112px) + 3px);left:var(--rl,8px);transform:none;margin:0;width:var(--rw,112px);height:20px;box-sizing:border-box;padding:0 6px;gap:0;justify-content:space-between;align-items:center;clip-path:none;background:rgba(15,20,29,.62);box-shadow:none}body.marBr #hud .arriba>div{display:flex;align-items:baseline;gap:3px;text-align:left!important}body.marBr #hud .arriba .num{font-size:14px;line-height:20px;font-weight:800;min-width:0}body.marBr #hud .arriba .vivos{font-size:8px;letter-spacing:.04em;margin:0;line-height:1;white-space:nowrap;opacity:.75}body.marBr #hud .arriba .eqT,body.marBr #hud .arriba .eqD{color:#F1E9D8}body.raton.marBr #hud .arriba{height:26px;padding:0 9px}body.raton.marBr #hud .arriba .num{font-size:18px;line-height:26px}body.raton.marBr #hud .arriba .vivos{font-size:11px}body.marBr #hud #zona{top:calc(var(--rt,8px) + var(--rh,112px) + 26px);left:var(--rl,8px);margin:0;font-size:10px}body.raton.marBr #hud #zona{top:calc(var(--rt,8px) + var(--rh,112px) + 33px);font-size:12px}#brJug{display:flex;gap:6px;align-items:center;justify-content:center;margin:0 0 8px;font:700 14px Rajdhani,sans-serif;color:#F1E9D8;text-transform:uppercase;letter-spacing:.08em}#brJug span{opacity:.7;margin-right:4px}#brJug button{background:rgba(15,20,29,.7);border:1px solid rgba(241,233,216,.35);color:#F1E9D8;font:700 15px Rajdhani,sans-serif;padding:6px 14px;min-width:52px}#brJug button[aria-pressed=true]{background:#F26A1B;border-color:#F26A1B;color:#10141c}'+'#mira{pointer-events:none}body.raton #bUsar:not(.oculto){display:block!important;pointer-events:none;line-height:44px}'+'#bMoch{position:absolute;left:calc(var(--rl,8px) + var(--rw,112px) + 8px);top:calc(var(--rt,8px) + 48px);width:42px;height:42px;border-radius:50%;border:1px solid rgba(241,233,216,.55);background:rgba(15,20,29,.55);color:#F1E9D8;font-size:19px;line-height:1;padding:0}#bMoch.oculto,#brMoch.oculto,#brPod.oculto{display:none}'+'#brMoch{position:fixed;right:calc(12px + env(safe-area-inset-right));top:50%;transform:translateY(-50%);z-index:55;width:min(86vw,300px);max-height:92vh;overflow:auto;background:rgba(14,19,28,.94);border-top:3px solid #F26A1B;padding:8px 12px 10px;font-family:Rajdhani,sans-serif;color:#F1E9D8;box-shadow:0 14px 40px rgba(0,0,0,.55)}.brMT{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.brMT b{font-size:19px;letter-spacing:.14em;text-transform:uppercase}.brMT button{background:none;border:0;color:#F1E9D8;font-size:18px;padding:4px 8px}'+'.brMF{display:grid;grid-template-columns:1fr auto;gap:0 8px;padding:5px 0;border-top:1px solid rgba(241,233,216,.14);align-items:center}.brMF small{grid-column:1;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.6}.brMF span{grid-column:1;font-weight:700;font-size:16px;line-height:1.1}.brMF em{grid-column:1;font-style:normal;font-size:12px;opacity:.7}.brMF em:empty{display:none}.brMF button{grid-column:2;grid-row:1/span 3;background:#F26A1B;border:0;color:#10141c;font:700 13px Rajdhani,sans-serif;text-transform:uppercase;padding:8px 10px}.brMF.no span{opacity:.45}#brMoch p{margin:6px 0 0;font-size:12px;opacity:.6}'+'.brPS{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.brPS span{flex:1;min-width:84px;background:rgba(255,255,255,.05);padding:6px 8px;text-align:center}.brPS b{display:block;font-size:22px}.brPS i{font-style:normal;font-size:12px;opacity:.7}.brMi{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08);font-size:14px}.brMi em{grid-column:1/3;height:5px;background:rgba(255,255,255,.1)}.brMi u{display:block;height:100%;background:#F26A1B}.brMi b{grid-row:1;grid-column:2;font-size:13px;opacity:.85}.brMi.ok span{opacity:.6}.brMi.ok u{background:#7BC96F}'+'.brPm{margin:6px 0 2px;display:flex;flex-direction:column;gap:2px;font-size:13px;color:#F2C230}'+'#brPod{position:fixed;inset:0;z-index:58;font-family:"Saira Condensed",Rajdhani,sans-serif;color:#F1E9D8;pointer-events:none}#brPod .brPb{position:absolute;left:0;right:0;height:9vh;background:#06080c}#brPod .brPb.a{top:0}#brPod .brPb.b{bottom:0}#brPod .mvpT{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(9vh + 10px);background:rgba(15,20,29,.9);box-shadow:inset 0 3px 0 #F26A1B;padding:7px 16px 8px;text-align:left;white-space:nowrap}#brPod .mvpT small{display:block;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:#F2A65A;font-weight:700}#brPod .mvpT b{display:block;font-weight:900;font-size:26px;line-height:1.05;text-transform:uppercase}#brPod .mvpT span{font-size:14px;opacity:.8}'+'.brPn{position:absolute;transform:translate(-50%,-100%);background:rgba(15,20,29,.86);padding:3px 12px 4px 34px;white-space:nowrap;text-align:left;box-shadow:inset 3px 0 0 #9aa3b0}.brPn.n0{box-shadow:inset 3px 0 0 #F2C230}.brPn.n2{box-shadow:inset 3px 0 0 #b9794a}.brPn u{position:absolute;left:10px;top:50%;transform:translateY(-50%);text-decoration:none;font-weight:900;font-size:26px;color:#9aa3b0}.brPn.n0 u{color:#F2C230}.brPn.n2 u{color:#b9794a}.brPn b{display:block;font-size:18px;line-height:1.05;text-transform:uppercase}.brPn span{font-size:12px;opacity:.75}'+'#brPod .brPm{position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(9vh + 10px);max-width:44vw;background:rgba(15,20,29,.86);padding:5px 12px;text-align:left;font-size:12px}#brPod .brB{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(9vh + 10px);display:flex;flex-direction:column;gap:6px;pointer-events:auto}#brPod .brB button{background:rgba(15,20,29,.9);border:1px solid rgba(241,233,216,.4);color:#F1E9D8;font:700 15px Rajdhani,sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:9px 14px;white-space:nowrap}#brPod .brB button:first-child{background:#F26A1B;border-color:#F26A1B;color:#10141c}'+'#pEquipo,#mapas,#segModo,#reglas .rGrid,#tutBtn,#onBtn,#cuChip,#campana,#finVotar,#finAzar,#finEq,#menu nav button[data-pan=panEco],#menu nav button[data-pan=panRank],#menu nav button[data-pan=panClan],#menu nav button[data-pan=panPase],#menu nav button[data-pan=panTienda]{display:none!important}#panNueva .dosCol .fila:first-child{display:none}.elige{grid-template-columns:1fr!important}#radar{width:112px;height:112px;pointer-events:auto}body.raton #radar{width:176px;height:176px}#bMarca{position:absolute;left:calc(var(--rl,8px) + var(--rw,112px) + 8px);top:var(--rt,8px);width:42px;height:42px;border-radius:50%;border:1px solid rgba(241,233,216,.55);background:rgba(15,20,29,.6);color:#F2C230;font-size:18px;pointer-events:auto;z-index:5}#brMarcaD{position:absolute;transform:translate(-50%,-100%);color:#F2C230;font:700 12px/1 Rajdhani,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap}#bAgarra{top:50%!important}#brGas{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,rgba(120,150,40,.35) 0%,rgba(70,95,20,.8) 100%)}#brFin{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,11,17,.72);font-family:Rajdhani,sans-serif;color:#F1E9D8}#brFin.oculto{display:none}.brP{position:relative;width:min(92vw,560px);padding:18px 22px 16px;background:linear-gradient(180deg,rgba(20,26,38,.97),rgba(12,16,24,.97));border-top:3px solid #F26A1B;box-shadow:0 20px 60px rgba(0,0,0,.6);text-align:center}.brP>i{position:absolute;right:14px;top:10px;width:70px;height:9px;background:repeating-linear-gradient(-45deg,#F26A1B 0 6px,transparent 6px 12px)}.brT{font:700 13px/1 Rajdhani,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#F26A1B}.brN{font:700 58px/1 Rajdhani,sans-serif;margin:4px 0 0}.brN small{font-size:18px;opacity:.6}.brQ{font-size:14px;opacity:.85;margin:2px 0 10px}.brS{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 12px}.brS div{background:rgba(255,255,255,.05);padding:8px 2px}.brS b{display:block;font:700 24px/1 Rajdhani,sans-serif}.brS span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.6}.brX{display:flex;align-items:center;gap:10px;font:700 13px/1 Rajdhani,sans-serif;margin:0 0 14px}.brX em{flex:1;height:8px;background:rgba(255,255,255,.1)}.brX u{display:block;height:100%;background:#F26A1B;transition:width 1.2s ease-out}.brB{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.brB button{font:700 14px/1 Rajdhani,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:11px 14px;border:1px solid rgba(241,233,216,.35);background:transparent;color:#F1E9D8;cursor:pointer}.brB #brOtra{background:#F26A1B;border-color:#F26A1B;color:#0F141D}#eOtra{background:#F26A1B!important;color:#0F141D!important}#radar.gr,body.raton #radar.gr{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vh,86vw);height:min(86vh,86vw);z-index:40;border:2px solid #F26A1B}';document.head.append(st);
  const r=$('radar');r.width=360;r.height=360;r.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(BR.mapaG){const q=r.getBoundingClientRect();BR.marcar((e.clientX-q.left)/q.width*W*CELL,(e.clientY-q.top)/q.height*H*CELL)}BR.mapaTog()});
  {const m=document.createElement('button');m.id='bMoch';m.textContent='▦';m.className='oculto';m.setAttribute('aria-label','Mochila');$('hud').append(m);toque('bMoch',()=>BR.mochTog());const d=document.createElement('div');d.id='brMoch';d.className='oculto';document.body.append(d);d.addEventListener('pointerdown',e=>{e.stopPropagation();const a=e.target&&e.target.dataset&&e.target.dataset.a;if(!a)return;e.preventDefault();if(a==='x')BR.mochTog(false);else BR.tirar(a)});const q=document.createElement('div');q.id='brPod';q.className='oculto';document.body.append(q)}
  {const m=document.createElement('button');m.id='bMarca';m.textContent='◆';m.className='oculto';$('hud').append(m);toque('bMarca',()=>BR.marcar());{const w=document.createElement('div');w.id='brBruC';w.innerHTML='<canvas id="brBru" class="oculto" aria-label="Brújula"></canvas><b id="brRum"></b>';$('hud').append(w)}const d=document.createElement('div');d.id='brMarcaD';d.style.display='none';$('hud').append(d)}$('iniciar').textContent='Jugar';{const d=document.createElement('div');d.id='brJug';d.innerHTML='<span>Jugadores</span>'+[20,50,100].map(n=>'<button type="button" data-n="'+n+'">'+n+'</button>').join('');$('iniciar').before(d);d.addEventListener('click',e=>{const n=e.target&&e.target.dataset&&e.target.dataset.n;if(n){try{clic()}catch(x){}BR.jugPone(n)}});let g=20;try{g=+localStorage.getItem('br.hz.jug')||20}catch(e){}BR.jugPone(g)}
  if(V2&&typeof HD!=='undefined'&&HD.MAPA)HD.MAPA[BR.K]=Object.assign({},HD.MAPA[0],{agua:.3,pela:0})};

// ───────── Textos nuevos en los otros idiomas: inglés, alemán, italiano, chino y japonés
BR.CONSEJOS=['Tocá el minimapa para ver la isla entera.','La zona hostil se achica: en el minimapa, el círculo blanco es la próxima zona segura.','Dentro de los galpones y de la pirámide hay mejores armas.','Con un botiquín recuperás 60 de vida: mantené el botón para curarte.','Caer lejos de los barrios es más tranquilo, pero hay menos armas.'];
// casilla caminable más cercana de verdad, para el bot que quedó arriba o adentro de algo sin salida
BR.libre=c=>{const x0=c%W,z0=c/W|0;let me=-1,md=1e9;for(let R=1;R<9&&me<0;R++)for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(Math.max(Math.abs(a),Math.abs(b))!==R)continue;const x=x0+a,z=z0+b;if(x<0||z<0||x>=W||z>=H)continue;const j=z*W+x;if(solid[j]||!BR.alc[j]||!ady[j*2].length||EST.tapa&&EST.tapa[j])continue;const d=a*a+b*b;if(d<md){md=d;me=j}}return me};
BR.saca=b=>{const j=BR.libre(idxAt(b.x,b.z));if(j<0)return;const x=hueco[j]?nodX[j]:cxOf(j),z=hueco[j]?nodZ[j]:czOf(j);b.x=x;b.z=z;b.y=b.py=sueloEn(x,z);b.yObj=undefined;b.celY=-1;b.meta=-1;b.salT=0;b.fren=0};
// una piedra de cordón entre dos puntos del borde: canto biselado, altura, giro y largo distintos; algunas faltan o están hundidas
BR.cordon=function(K,x,z,dx,dz,a,N,p,q){const R=k=>{const v=Math.sin(x*37.7+z*91.3+dx*11.1+dz*5.7+a*17.3+k*41.9)*43758.5453;return v-Math.floor(v)},h0=R(1);
  if(h0<.09)return;const hu=h0<.2?-.07-.05*R(2):(R(3)-.5)*.035,an=.17+.05*R(4),sa=.02+.05*R(5)*(h0>.85?2:1),g=.012+.03*R(6),bi=.028+.02*R(7),L=(1)/N*CELL,y0=Math.min(p[3],q[3])-.05,ya=p[2]+hu+.012,yb=q[2]+hu+.012+(R(8)-.5)*.02,tx=dz?1:0,tz=dx?1:0,gi=(R(9)-.5)*.05;
  const P=(t,o,y)=>{const X=p[0]+(q[0]-p[0])*t,Z=p[1]+(q[1]-p[1])*t,oo=o+gi*(t-.5);return[X+dx*oo,y,Z+dz*oo]},t0=g/L,t1=1-g/L,b=bi/L,cl=(()=>{const v=.8+.3*R(10);return R(11)<.16?[.62*v,.6*v,.5*v]:[.76*v,.74*v,.69*v]})(),Q=(A,B,C,D,n,k)=>{K.mt=49;const c=k?cl.map(v=>v*k):cl;K.cuad(A,B,C,D,c,n)};
  Q(P(t0,sa,y0),P(t1,sa,y0),P(t1,sa,yb-bi),P(t0,sa,ya-bi),[dx,0,dz],.9);Q(P(t0,sa,ya-bi),P(t1,sa,yb-bi),P(t1-b,sa-bi,yb),P(t0+b,sa-bi,ya),[dx*.7,.7,dz*.7],1.08);Q(P(t0+b,sa-bi,ya),P(t1-b,sa-bi,yb),P(t1-b,-an,yb),P(t0+b,-an,ya),[0,1,0]);
  Q(P(t0+b,-an,ya),P(t1-b,-an,yb),P(t1-b,-an,y0),P(t0+b,-an,y0),[-dx,0,-dz],.8);for(const[t,u,s,yy]of[[t0,t0+b,-1,ya],[t1,t1-b,1,yb]]){Q(P(t,-an,y0),P(t,sa,y0),P(t,sa,yy-bi),P(t,-an,yy-bi),[tx*s,0,tz*s],.8);Q(P(t,-an,yy-bi),P(t,sa,yy-bi),P(u,sa-bi,yy),P(u,-an,yy),[tx*s*.7,.7,tz*s*.7])}
  if(R(12)<.1){K.mt=28;const m=P(.3+.4*R(13),sa+.18+.2*R(14),y0+.05),r=.1+.12*R(15);for(let k=0;k<5;k++){const A=k*1.2566,B=A+1.2566;K.cuad([m[0],m[1]+.05,m[2]],[m[0]+Math.cos(A)*r,m[1],m[2]+Math.sin(A)*r],[m[0]+Math.cos(B)*r,m[1],m[2]+Math.sin(B)*r],[m[0]+Math.cos(B)*r,m[1],m[2]+Math.sin(B)*r],[.5,.42,.34],[0,1,0])}}};
BR.TX={'Humo tóxico':['Toxic smoke','Giftiger Rauch','Fumo tossico','毒烟','毒ガス'],'Humo tóxico: volvé a la zona segura':['Toxic smoke: get back to the safe zone','Giftiger Rauch: zurück in die sichere Zone','Fumo tossico: torna nella zona sicura','毒烟：返回安全区','毒ガス：安全地帯に戻れ'],'El humo tóxico avanza':['The toxic smoke is closing in','Der giftige Rauch rückt vor','Il fumo tossico avanza','毒烟正在逼近','毒ガスが迫っている'],'Mantené: abrir la caja':['Hold: open the crate','Halten: Kiste öffnen','Tieni premuto: apri la cassa','按住：打开补给箱','長押し：箱を開ける'],'Jugar otra partida':['Play again','Nochmal spielen','Gioca ancora','再来一局','もう一度プレイ'],'Mirar la partida':['Spectate','Zuschauen','Guarda la partita','观战','観戦する'],'Repetición':['Replay','Wiederholung','Replay','回放','リプレイ'],'Eliminado':['Eliminated','Eliminiert','Eliminato','已被淘汰','脱落'],'Victoria':['Victory','Sieg','Vittoria','胜利','勝利'],'Daño':['Damage','Schaden','Danno','伤害','ダメージ'],'Tiempo':['Time','Zeit','Tempo','时间','時間'],'Así te eliminaron':['How you were eliminated','So wurdest du eliminiert','Così ti hanno eliminato','你是这样被淘汰的','こうして倒された'],'Te alcanzó el humo tóxico':['The toxic smoke got you','Der giftige Rauch hat dich erwischt','Il fumo tossico ti ha raggiunto','你被毒烟吞没了','毒ガスにやられた'],'Marca quitada':['Marker removed','Markierung entfernt','Segnale rimosso','已移除标记','マーカーを消した'],'Caja de suministros en camino':['Supply crate incoming','Versorgungskiste im Anflug','Cassa di rifornimenti in arrivo','补给箱正在空投','補給物資が投下される'],'Cayó la caja de suministros':['The supply crate has landed','Die Versorgungskiste ist gelandet','La cassa di rifornimenti è atterrata','补给箱已落地','補給物資が着地した'],'Común':['Common','Gewöhnlich','Comune','普通','コモン'],'Raro':['Rare','Selten','Raro','稀有','レア'],'Épico':['Epic','Episch','Epico','史诗','エピック'],'Legendario':['Legendary','Legendär','Leggendario','传说','レジェンダリー'],'Tocá el minimapa para ver la isla entera.':['Tap the minimap to see the whole island.','Tippe auf die Minikarte, um die ganze Insel zu sehen.','Tocca la minimappa per vedere tutta l\'isola.','点击小地图查看整座岛屿。','ミニマップをタップすると島全体が見える。'],'Isla Hostil':['Hostile Island','Feindliche Insel','Isola Ostile','敌对岛','敵対の島'],'Ocho barrios':['Eight districts','Acht Viertel','Otto quartieri','八个街区','8つの街区'],
 'Veinte caen en paracaídas sobre una isla con ocho barrios. Buscá armas, mantenete dentro de la zona segura y quedá último en pie.':['Twenty players parachute onto an island with eight districts. Find weapons, stay inside the safe zone and be the last one standing.','Zwanzig Spieler springen über einer Insel mit acht Vierteln ab. Finde Waffen, bleib in der sicheren Zone und überlebe als Letzter.','Venti giocatori si paracadutano su un\'isola con otto quartieri. Trova le armi, resta nella zona sicura e sii l\'ultimo in piedi.','二十名玩家空降到拥有八个街区的岛屿。寻找武器，留在安全区内，成为最后的幸存者。','20人が8つの街区がある島に降下。武器を探し、安全地帯にとどまり、最後の一人になれ。'],
 'Veinte caen en paracaídas sobre la isla. Se empieza solo con el cuchillo: las armas, el chaleco y los botiquines están en el piso. La zona segura se achica y afuera se pierde vida. Gana el último en pie.':['Twenty players parachute onto the island. You start with just the knife: weapons, vests and medkits are on the ground. The safe zone shrinks and you lose health outside it. Last one standing wins.','Zwanzig Spieler springen über der Insel ab. Du startest nur mit dem Messer: Waffen, Westen und Medikits liegen am Boden. Die sichere Zone schrumpft, außerhalb verlierst du Leben. Der letzte Überlebende gewinnt.','Venti giocatori si paracadutano sull\'isola. Si parte solo con il coltello: armi, giubbotti e kit medici sono a terra. La zona sicura si restringe e fuori si perde vita. Vince l\'ultimo in piedi.','二十名玩家空降到岛上。开局只有匕首：武器、防弹衣和急救包都在地上。安全区不断缩小，在区外会持续掉血。最后的幸存者获胜。','20人が島に降下。最初はナイフだけ：武器、ベスト、救急キットは地面に落ちている。安全地帯は縮小し、外では体力が減る。最後の一人が勝ち。'],
 'en pie':['standing','am Leben','in piedi','存活','生存'],'En pie':['Alive','Am Leben','In piedi','存活','生存'],'Estado':['Status','Status','Stato','状态','状態'],'baja':['kill','Kill','uccisione','击杀','キル'],
 'Lanzarse':['Jump','Springen','Lanciati','跳伞','降下'],'Paracaídas':['Parachute','Fallschirm','Paracadute','开伞','パラシュート'],
 'Tocá LANZARSE para saltar del avión':['Tap JUMP to leave the plane','Tippe SPRINGEN, um abzuspringen','Tocca LANCIATI per saltare dall\'aereo','点击“跳伞”离开飞机','「降下」をタップして飛び降りよう'],
 'Tocá PARACAÍDAS para abrirlo antes':['Tap PARACHUTE to open it early','Tippe FALLSCHIRM, um ihn früher zu öffnen','Tocca PARACADUTE per aprirlo prima','点击“开伞”可提前打开','「パラシュート」で早めに開ける'],
 'Buscá un arma':['Find a weapon','Such dir eine Waffe','Trova un\'arma','去找武器','武器を探せ'],'La zona se achica':['The zone is shrinking','Die Zone schrumpft','La zona si restringe','安全区正在缩小','ゾーンが縮小中'],
 'Zona hostil: volvé a la zona segura':['Hostile zone: get back to the safe zone','Feindliche Zone: zurück in die sichere Zone','Zona ostile: torna nella zona sicura','敌对区域：返回安全区','敵対ゾーン：安全地帯に戻れ'],'Zona hostil':['Hostile zone','Feindliche Zone','Zona ostile','敌对区域','敵対ゾーン'],
 '¡Último en pie!':['Last one standing!','Letzter Überlebender!','Ultimo in piedi!','最后的幸存者！','最後の生き残り！'],'¡Rey de la zona!':['Victory! Last one standing','Sieg! Letzter Überlebender','Vittoria! Ultimo in piedi','胜利！最后的幸存者','勝利！最後の生き残り'],
 'Mantené: curarte':['Hold: heal','Halten: heilen','Tieni premuto: curati','按住：治疗','長押し：回復'],'Te curaste':['Healed','Geheilt','Ti sei curato','已治疗','回復した'],'Chaleco puesto':['Vest on','Weste angelegt','Giubbotto indossato','已穿上防弹衣','ベスト装備'],'Casco puesto':['Helmet on','Helm aufgesetzt','Casco indossato','已戴上头盔','ヘルメット装備'],'Munición':['Ammo','Munition','Munizioni','弹药','弾薬'],
 'botiquín':['medkit','Medikit','kit medico','急救包','救急キット'],'botiquines':['medkits','Medikits','kit medici','急救包','救急キット'],'La Habana':['Havana','Havanna','L\'Avana','哈瓦那','ハバナ'],'Nápoles':['Naples','Neapel','Napoli','那不勒斯','ナポリ'],
 'La zona hostil se achica: en el minimapa, el círculo blanco es la próxima zona segura.':['The hostile zone shrinks: on the minimap, the white circle is the next safe zone.','Die feindliche Zone schrumpft: Auf der Minikarte zeigt der weiße Kreis die nächste sichere Zone.','La zona ostile si restringe: nella minimappa il cerchio bianco è la prossima zona sicura.','敌对区域会缩小：小地图上的白圈是下一个安全区。','敵対ゾーンは縮小する：ミニマップの白い円が次の安全地帯。'],
 'Dentro de los galpones y de la pirámide hay mejores armas.':['Better weapons are inside the warehouses and the pyramid.','In den Lagerhallen und in der Pyramide liegen bessere Waffen.','Dentro i capannoni e la piramide ci sono armi migliori.','仓库和金字塔里有更好的武器。','倉庫とピラミッドの中には良い武器がある。'],
 'Con un botiquín recuperás 60 de vida: mantené el botón para curarte.':['A medkit restores 60 health: hold the button to heal.','Ein Medikit stellt 60 Leben wieder her: Halte die Taste zum Heilen.','Un kit medico ripristina 60 di vita: tieni premuto il pulsante per curarti.','急救包可恢复 60 点生命：按住按钮进行治疗。','救急キットで体力60回復：ボタン長押しで回復。'],
 'Caer lejos de los barrios es más tranquilo, pero hay menos armas.':['Landing far from the districts is quieter, but there are fewer weapons.','Abseits der Viertel zu landen ist ruhiger, aber es gibt weniger Waffen.','Atterrare lontano dai quartieri è più tranquillo, ma ci sono meno armi.','远离街区降落更安全，但武器更少。','街区から離れて降りると安全だが、武器は少ない。']};
BR.TXR=[[/^Marca a (\d+) m$/,['Marker at $1 m','Markierung in $1 m','Segnale a $1 m','标记距离 $1 米','マーカーまで$1m']],[/^Mirando a (.+)$/,['Watching $1','Zuschauen: $1','Stai guardando $1','正在观看 $1','$1 を観戦中']],[/^Quedan (\d+)$/,['$1 left','Noch $1','Ne restano $1','剩余 $1 人','残り$1人']],[/^Quedaste #(\d+) de (\d+)$/,['You placed #$1 of $2','Platz $1 von $2','Sei arrivato #$1 su $2','第 $1 名（共 $2 人）','$2人中 $1位']],[/^Ganó (.+)$/,['$1 won','$1 hat gewonnen','Ha vinto $1','$1 获胜','$1 の勝利']],[/^Botiquín \((\d) de 3\)$/,['Medkit ($1 of 3)','Medikit ($1 von 3)','Kit medico ($1 di 3)','急救包（$1/3）','救急キット（$1/3）']]];
if(typeof module!=='undefined')module.exports=BR;

// campo con historia: tierra al pie de paredes, cajones y troncos; piedras de tres tamaños en grupos; arbustos bajos
BR.campoDet=function(K,c,x,z,mx,g,mz){if(c!=='g'&&c!=='t')return;const R=a=>{const v=Math.sin(x*12.9898+z*78.233+a*37.719)*43758.5453;return v-Math.floor(v)},Y=(px,pz)=>sueloEn(clamp(px,.05,W*CELL-.05),clamp(pz,.05,H*CELL-.05))+.025,
  q4=(a,b2,c2,d,col,n)=>{K.cuad(a,b2,c2,d,col,n);K.cuad(d,c2,b2,a,col,n)},x0=x*CELL,z0=z*CELL,ti=[.5,.42,.34],P3=(px,pz)=>[px,Y(px,pz),pz];
  K.mt=28;
  if(c==='t'){const C=P3(mx,mz),pt=i=>{const an=i/9*6.2832,r=.5+.55*R(1+i%9);return P3(mx+Math.cos(an)*r,mz+Math.sin(an)*r)};for(let i=0;i<9;i++){const A=pt(i),B=pt(i+1);q4(C,A,B,B,ti,[0,1,0])}return}
  for(const[dx,dz]of[[0,-1],[0,1],[-1,0],[1,0]]){const nc=MAP[z+dz]&&MAP[z+dz][x+dx];if(nc!=='#'&&nc!=='c')continue;const ins=nc==='c'?-.3:-.02,Wd=k=>.14+.42*R(k*1.7+dx*3+dz*7+3),
      Q=(u,o)=>dx?P3(dx>0?x0+CELL-o:x0+o,z0+u):P3(x0+u,dz>0?z0+CELL-o:z0+o);
    for(let k=0;k<3;k++){const u0=k*CELL/3,u1=u0+CELL/3;q4(Q(u0,ins),Q(u1,ins),Q(u1,Wd(k+1)),Q(u0,Wd(k)),ti,[0,1,0])}}
  const h=R(9),ab=MAPAS[mapaAct].arbd?MAPAS[mapaAct].arbd(x,z):0,mo=ab>.8?.2:ab>.68?.07:.016;if(h>mo)return;for(let b2=-1;b2<2;b2++)for(let a=-1;a<2;a++)if(!MAP[z+b2]||MAP[z+b2][x+a]!=='g')return;
  if(h<mo*.5&&(mo<.05||R(77)<.22)){const roca=(cx,cz,sx,sy,sz,s)=>{const b0=Y(cx,cz)-.12,p=[];for(let i=0;i<8;i++){const t=i&4,k=t?.55+.3*R(s+i):1;p.push([cx+(i&1?1:-1)*sx*k*(.8+.4*R(s+i+8)),b0+(t?sy*(.75+.5*R(s+i+16)):0),cz+(i&2?1:-1)*sz*k*(.8+.4*R(s+i+24))])}
      const col=[.5,.49,.46].map(v=>v*(.7+.45*R(s+40)));K.mt=5;
      for(const f of[[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]){const A=p[f[0]],B=p[f[1]],C=p[f[2]],D=p[f[3]],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        const m=[(A[0]+C[0])/2-cx,(A[1]+C[1])/2-b0-sy*.4,(A[2]+C[2])/2-cz];if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)n=n.map(q=>-q);const l=Math.hypot(n[0],n[1],n[2])||1;q4(A,B,C,D,col,n.map(q=>q/l))}};
    roca(mx+R(11)*.6-.3,mz+R(12)*.6-.3,.42+.3*R(13),.3+.25*R(14),.38+.3*R(15),50);
    for(let i=0;i<2;i++){const a=R(20+i)*6.28,d=.9+.5*R(22+i);roca(mx+Math.cos(a)*d,mz+Math.sin(a)*d,.18+.12*R(24+i),.14+.1*R(26+i),.18+.12*R(28+i),60+i*50)}
    for(let i=0;i<4;i++){const a=R(30+i)*6.28,d=.6+1.5*R(34+i);roca(mx+Math.cos(a)*d,mz+Math.sin(a)*d,.07+.06*R(38+i),.05+.05*R(42+i),.07+.06*R(46+i),160+i*50)}}
  else{const n=2+(R(60)*3|0);for(let i=0;i<n;i++){const a=R(61+i)*6.28,d=i?.7+1.1*R(65+i):0,px=mx+Math.cos(a)*d,pz=mz+Math.sin(a)*d;(HD.arbs=HD.arbs||[]).push(px,Y(px,pz),pz,-(.31+.1*R(70+i)),.36+.09*R(74+i),.17+.07*R(78+i))}}};

// ───────── Isla grande por zonas (celular): la malla fina se arma solo en una ventana alrededor del jugador; el resto va en bloques simples de 4 x 4 casillas
BR.VR=56;
BR.venPone=function(px,pz){if(!(BR.movil&&W>300)){BR.ven=null;return}const B=4,n=Math.ceil(BR.VR*2/B)*B,x0=clamp(Math.round((px/CELL-n/2)/B)*B,0,Math.max(0,W-n)),z0=clamp(Math.round((pz/CELL-n/2)/B)*B,0,Math.max(0,H-n));
  BR.ven={x0,z0,x1:x0+n-1,z1:z0+n-1,cx:(x0+n/2)*CELL,cz:(z0+n/2)*CELL}};
BR.lejosCol=function(i,j){if(i<0||j<0||i>=W||j>=H)return null;const c=MAP[j][i];if(c==='~')return null;const m=MAPAS[mapaAct],T=(m.temaEn&&m.temaEn(i,j))||m.tema,fl=m.piso?m.piso[j*W+i]:0,S=T.suelo;return c==='s'||fl===2?(S.s||[.86,.78,.6]):c==='g'||c==='t'||fl===1?S.g:(S['.']||S.g)};
// color de cada esquina de bloque: promedio del suelo real de las 16 casillas de alrededor, así dos bloques vecinos comparten color en el borde y los terrenos se funden
BR.lejosEsq=function(x,z){const n=(W>>2)+2,o=((z>>2)*n+(x>>2))*3,C=BR.lejC;if(C[o]>=0)return[C[o],C[o+1],C[o+2]];let r=0,g=0,b2=0,k=0;for(let j=z-2;j<z+2;j++)for(let i=x-2;i<x+2;i++){const c=BR.lejosCol(i,j);if(c){r+=c[0];g+=c[1];b2+=c[2];k++}}
  if(!k){r=.86;g=.78;b2=.6;k=1}const q=(.95+.09*(Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1))/k;C[o]=r*q;C[o+1]=g*q;C[o+2]=b2*q;return[C[o],C[o+1],C[o+2]]};
// cuánto hay de arena, pasto y calle en las 16 casillas de alrededor de cada esquina
BR.lejosPes=function(x,z){const qi=(z>>2)*((W>>2)+2)+(x>>2),Pc=BR.lejP;if(Pc&&Pc[qi]>=0)return Pc[qi];const v=BR.lejosPes0(x,z);if(Pc)Pc[qi]=v;return v};
BR.lejosPes0=function(x,z){const o=[0,0,0,0];let k=0;for(let j=z-2;j<z+2;j++)for(let i=x-2;i<x+2;i++){if(i<0||j<0||i>=W||j>=H)continue;const c=MAP[j][i],m=MAPAS[mapaAct],f=m.piso?m.piso[j*W+i]:0;if(c==='~')continue;o[c==='s'||f===2?0:c==='g'||c==='t'||f===1?1:3]++;k++}if(!k)return 100;for(let i=0;i<4;i++)o[i]/=k;return BR.fusW(o)};
BR.lejos=function(K,x,z){if(x&3||z&3)return;if(!BR.lejC||BR.lejM!==MAP||BR.lejW!==W){const q=((W>>2)+2)*((H>>2)+2);BR.lejC=new Float32Array(q*3).fill(-1);BR.lejP=new Float32Array(q).fill(-1);BR.lejY=new Float32Array(q).fill(-99);BR.lejM=MAP;BR.lejW=W}
  const B=4,xe=Math.min(W,x+B),ze=Math.min(H,z+B);let ed=0,ar=0,ti=0,hs=0;
  for(let j=z;j<ze;j++)for(let i=x;i<xe;i++){const c=MAP[j][i];if(c==='~')continue;ti++;if(c==='#'||MAPAS[mapaAct].pE&&[1,2].includes(MAPAS[mapaAct].pE[j*W+i])){ed++;const q=(bh[j*W+i]||0)-(gh[j*W+i]||0);hs+=q>2&&q<14?q:4.6}else if(c==='s')ar++}
  if(!ti)return;const LX=W*CELL-.02,LZ=H*CELL-.02,Yc=BR.lejY,nq=(W>>2)+2,Y=(i,j)=>{const q=(j>>2)*nq+(i>>2);return Yc[q]>-90?Yc[q]:(Yc[q]=sueloEn(clamp(i*CELL,.02,LX),clamp(j*CELL,.02,LZ)))},a=[x*CELL,Y(x,z),z*CELL],b2=[xe*CELL,Y(xe,z),z*CELL],c2=[xe*CELL,Y(xe,ze),ze*CELL],d=[x*CELL,Y(x,ze),ze*CELL];
  K.mt=35;K.cuadC(a,b2,c2,d,[BR.lejosEsq(x,z),BR.lejosEsq(xe,z),BR.lejosEsq(xe,ze),BR.lejosEsq(x,ze)],[0,1,0],[BR.lejosPes(x,z),BR.lejosPes(xe,z),BR.lejosPes(xe,ze),BR.lejosPes(x,ze)]);
  if(ed>=6){const m=MAPAS[mapaAct],T=(m.temaEn&&m.temaEn(x+2,z+2))||m.tema,f=T.fachadas&&T.fachadas[(x*7+z*3>>2)%T.fachadas.length]||[.78,.72,.63],h=hs/ed,y0=Math.min(a[1],b2[1],c2[1],d[1])-.3,y1=Math.max(a[1],b2[1],c2[1],d[1])+h,mg=CELL*.6,X0=a[0]+mg,X1=b2[0]-mg,Z0=a[2]+mg,Z1=d[2]-mg,col=[f[0],f[1],f[2]];K.mt=4;
    K.cuad([X0,y1,Z0],[X1,y1,Z0],[X1,y1,Z1],[X0,y1,Z1],[.5,.38,.3],[0,1,0]);K.cuad([X0,y0,Z0],[X1,y0,Z0],[X1,y1,Z0],[X0,y1,Z0],col,[0,0,-1]);K.cuad([X1,y0,Z1],[X0,y0,Z1],[X0,y1,Z1],[X1,y1,Z1],col,[0,0,1]);
    K.cuad([X0,y0,Z1],[X0,y0,Z0],[X0,y1,Z0],[X0,y1,Z1],col,[-1,0,0]);K.cuad([X1,y0,Z0],[X1,y0,Z1],[X1,y1,Z1],[X1,y1,Z0],col,[1,0,0])}};
// rehace la ventana cuando el que mira se alejó del centro; desde muy alto no hace falta (se ve la isla simple)
BR.venTick=function(){const V=BR.ven;if(!V||!enJuego)return;if(BR.dx&&BR.dx.zs)return;if(!HD.chico&&BR.movil)try{HD.achica()}catch(e){HD.chico=1}if(HD.Hs)HD.Hs=null;if(SND.musica&&!mus){SND.musica=null;pedirSonP.musica=0} // en el celular se suelta lo que no se usa durante la partida; la música se vuelve a pedir para las repeticiones
  const y=cam.y-sueloEn(clamp(cam.x,.1,W*CELL-.1),clamp(cam.z,.1,H*CELL-.1));if(y>70)return;
  if(Math.max(Math.abs(cam.x-V.cx),Math.abs(cam.z-V.cz))<BR.VR*CELL*.42){BR.venF=0;return}const t=performance.now();
  // muerto o en una repetición la cámara salta de un lado a otro: se espera a que se quede quieta en el lugar nuevo
  if((RPL.rep||!P||!P.vivo)&&enJuego){if(RPL.on&&!G.fin&&BR.movil)return;if(!BR.venF){BR.venF=t;return}if(t-BR.venF<900||t-(BR.venU||0)<4000)return}BR.venF=0;BR.venU=t;BR.paso('ARMANDO zona '+((BR.venN|0)+1)+' a '+Math.round(y)+' m del piso');BR.venPone(cam.x,cam.z);BR.arb=[];HD.arbs=[];HD.faros=[];HD.fSucio=1;construirMalla();BR.venN=(BR.venN|0)+1;BR.venMs=performance.now()-t;BR.suelta();BR.paso('zona '+BR.venN+' armada en '+Math.round(BR.venMs)+' ms, '+Math.round((BR.vn||0)/12e3)+' mil puntos');BR.pasoZ=3};
// último paso de la partida, guardado al instante (sobrevive al cierre de la página). Se lee en el menú
// celular por zonas: los bloques de trabajo del armado (unos 50 MB) se sueltan al terminar; se vuelven a pedir en el próximo armado
BR.suelta=function(){if(!BR.ven)return;BR.vbG=null;HD.sbB=null;HD.enB=null};
BR.paso=function(t){try{const a=JSON.parse(localStorage.getItem('br.hz.paso')||'[]');a.push(Math.round(tiempoTot||0)+'s '+t);localStorage.setItem('br.hz.paso',JSON.stringify(a.slice(-7)))}catch(e){}};

// ───────── Pruebas en el teléfono: tres interruptores para aislar qué cierra la página, y una «caja negra» que guarda el último segundo de la partida anterior
BR.dx=(()=>{try{return JSON.parse(localStorage.getItem('br.hz.dx')||'{}')||{}}catch(e){return{}}})();
BR.dxUI=function(){const j=$('brJug');if(!j||$('brDx'))return;const d=document.createElement('div');d.id='brDx';d.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin:0 0 8px;font:600 12px Rajdhani,sans-serif;color:#F1E9D8';
  const pinta=()=>{d.innerHTML='<span style="opacity:.7;text-transform:uppercase;letter-spacing:.08em">Pruebas</span>';for(const[k,t]of[['son','Sin sonido'],['par','Sin paracaídas de bots'],['pj','Sin bots en el aire'],['zs','Sin zona con detalle'],['ho','Sin pasto ni hojas']]){const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='background:'+(BR.dx[k]?'#E8742A':'rgba(15,20,29,.7)')+';border:1px solid rgba(241,233,216,.35);color:#F1E9D8;font:600 12px Rajdhani,sans-serif;padding:5px 9px';
      b.onclick=()=>{BR.dx[k]=BR.dx[k]?0:1;try{localStorage.setItem('br.hz.dx',JSON.stringify(BR.dx))}catch(e){}pinta()};d.append(b)}
    let c='';try{c=localStorage.getItem('br.hz.caja')||''}catch(e){}if(c){const p=document.createElement('div');p.style.cssText='flex-basis:100%;text-align:center;opacity:.8;font:500 11px monospace';p.textContent='Última partida: '+c;d.append(p)}
    let q=[];try{q=JSON.parse(localStorage.getItem('br.hz.paso')||'[]')}catch(e){}if(q.length){const p=document.createElement('div');p.style.cssText='flex-basis:100%;text-align:center;opacity:.8;font:500 11px monospace;user-select:text;-webkit-user-select:text';p.textContent='Pasos: '+q.join(' › ');d.append(p)}};
  pinta();j.after(d)};
BR.negraTick=function(){const t=performance.now();if(!enJuego)return;{const v=P&&P.vuelo,f=!P||!P.vivo?'muerto':v?(v.f||'vuelo'):'piso';if(f!==BR.pasoF){if(BR.pasoF===undefined)try{localStorage.setItem('br.hz.paso','[]')}catch(e){}BR.pasoF=f;BR.paso(f+(v?' a '+Math.round(P.py||cam.y)+' m':''))}if(BR.pasoZ>0&&--BR.pasoZ===0)BR.paso('3 cuadros dibujados tras armar')}if(t-(BR.cajaT||0)<300)return;BR.cajaT=t;const A=BR.msA,n=BR.msN|0;let md=0;if(A&&n>20){const s=Array.from(A.subarray(0,n)).sort((a,b)=>a-b);md=s[s.length>>1]}
  const v=P&&P.vuelo,ai=ents.filter(e=>e.vuelo).length,pr=[BR.dx.son?'sin sonido':'',BR.dx.par?'sin paracaídas':'',BR.dx.pj?'sin bots en el aire':'',BR.dx.zs?'sin zona':'',BR.dx.ho?'sin pasto ni hojas':''].filter(Boolean).join(', ');
  try{localStorage.setItem('br.hz.caja',BR.JUG+' jug · '+(v?(v.f||'vuelo')+' a '+Math.round(P.py||cam.y)+' m':'en el piso')+' · '+ai+' en el aire · '+BR.vivos()+' vivos · '+md.toFixed(0)+' ms · '+Math.round((tiempoTot||0))+' s'+(pr?' · '+pr:''))}catch(e){}};
{const o=BR.dibuja;BR.dibuja=function(){if(BR.dx&&BR.dx.par){const L=ents.filter(e=>e!==P&&e.vuelo),v=L.map(e=>e.vuelo);for(const e of L)e.vuelo=null;try{return o.apply(this,arguments)}finally{L.forEach((e,i)=>e.vuelo=v[i])}}return o.apply(this,arguments)};
 const l=BR.lazo;BR.lazo=function(){if(BR.dx&&BR.dx.son)return null;return l.apply(this,arguments)}}

// en el aire solo se dibujan los bots más cercanos (y sus paracaídas): con 50 cayendo a la vez el iPhone cerraba la página al abrirse los paracaídas
BR.vueloVis=function(e){if(e===P)return true;if(BR.vvT!==tiempoTot||!BR.vvS){BR.vvT=tiempoTot;const L=[],lim=BR.movil?150:280;for(const q of ents)if(q!==P&&q.vivo&&q.vuelo){const d=Math.hypot(q.x-cam.x,q.z-cam.z,((q.y||0)-cam.y)*.6);if(d<lim)L.push([d,q])}
    L.sort((a,c)=>a[0]-c[0]);BR.vvS=new Set(L.slice(0,BR.movil?8:24).map(a=>a[1]))}return BR.vvS.has(e)};

// qué isla se juega: la elige el jugador (chica de 690 m o grande con biomas); si no eligió, grande solo con 100
BR.islaSel=(()=>{try{return localStorage.getItem('br.hz.isla')||''}catch(e){return''}})();
BR.islaGrande=()=>BR.islaSel==='g'?true:BR.islaSel==='c'?false:BR.JUG>50;
BR.islaUI=function(){const j=$('brJug');if(!j)return;let d=$('brIsla');if(!d){d=document.createElement('div');d.id='brIsla';d.style.cssText='display:flex;gap:6px;align-items:center;justify-content:center;margin:0 0 8px;font:700 14px Rajdhani,sans-serif;color:#F1E9D8;text-transform:uppercase;letter-spacing:.08em';j.after(d)}
  d.innerHTML='<span style="opacity:.7;margin-right:4px">Isla</span>';const g=BR.islaGrande();for(const[k,t]of[['c','Chica'],['g','Grande']]){const b2=document.createElement('button');b2.type='button';b2.textContent=t;const on=(k==='g')===g;
    b2.style.cssText='background:'+(on?'#E8742A':'rgba(15,20,29,.7)')+';border:1px solid rgba(241,233,216,.35);color:'+(on?'#10151d':'#F1E9D8')+';font:700 15px Rajdhani,sans-serif;padding:6px 14px;text-transform:uppercase';
    b2.onclick=()=>{BR.islaSel=k;try{localStorage.setItem('br.hz.isla',k)}catch(e){}BR.islaUI()};d.append(b2)}};

// ───────── Piso fundido (0.40): cada punto del suelo lleva cuánto hay de arena, pasto, losa y calle a su alrededor, y el sombreador decide el borde por píxel
// clases: 0 no se funde (paredes, muelle, veredas de barrio, techados, escaleras) · 1 arena · 2 pasto · 3 losa de patio · 4 calle o camino
BR.fusIni=function(){const F=BR.fus;if(F&&F.m===MAP&&F.W===W)return F;const m=MAPAS[mapaAct],n=W*H,K=new Uint8Array(n),A=new Uint8Array(n),C=new Float32Array(n*3),PU=new Uint8Array(n),es=new Set();for(const e of m.esc||[])es.add(e[1]*W+e[0]);
  const T=(x,z)=>(m.temaEn&&m.temaEn(x,z))||m.tema,ar=[.86,.78,.6];
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=z*W+x,c=MAP[z][x],f=m.piso?m.piso[i]:0;if('#P~mnAB'.includes(c)||tc[i]&&!(m.pE&&m.pE[i]===5)||es.has(i)||mar[i])continue;
    const k=c==='s'||f===2?1:c==='g'||f===1?2:ve[i]?(m.bar[i]>=10?3:0):4;K[i]=k;if(!k)continue;const S=T(x,z).suelo;let q;
    if(k<3){let r=0,g=0,l=0,w=0;for(let dz=-3;dz<=3;dz+=3)for(let dx=-3;dx<=3;dx+=3){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=W||Z>=H)continue;const U=T(X,Z).suelo,p=k===1?U.s||ar:U.g;r+=p[0];g+=p[1];l+=p[2];w++}const v=(1+.03*Math.sin(x*.11+z*.07)*Math.sin(z*.13-x*.05))/w;q=[r*v,g*v,l*v]}
    else{q=k===3?S[',']:S['.'];if(k===4&&T(x,z).adoquin)A[i]=1;if(k===4&&(m.bar[i]===17||m.bar[i]===18))A[i]=2}
    C[i*3]=q[0];C[i*3+1]=q[1];C[i*3+2]=q[2]}
  // pura: en dos casillas a la redonda hay una sola clase, así que no hace falta mezclar
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=z*W+x,k=K[i];if(!k)continue;let p=1;for(let b=-2;b<=2&&p;b++)for(let a=-2;a<=2;a++){const X=x+a,Z=z+b;if(X<0||Z<0||X>=W||Z>=H)continue;const q=K[Z*W+X];if(q&&q!==k){p=0;break}}PU[i]=p}
  return BR.fus={m:MAP,W,K,A,C,PU}};
// mezcla en un punto: [arena, pasto, losa, calle, r, g, b]. El lugar se corre con ondas suaves para que ningún borde quede recto
BR.fusP=function(px,pz){const F=BR.fusIni(),K=F.K,C=F.C,u0=px/CELL,v0=pz/CELL,u=u0+.3*Math.sin(v0*1.7+1.3*Math.sin(u0*.9))+.2*Math.sin(v0*3.7-u0*1.9+2.),v=v0+.3*Math.sin(u0*1.6+1.2*Math.sin(v0*1.1+4.))+.2*Math.sin(u0*3.9+v0*2.1+5.),R=1.5,o=[0,0,0,0,0,0,0];let t=0;
  for(let z=Math.floor(v-R);z<=v+R;z++)for(let x=Math.floor(u-R);x<=u+R;x++){if(x<0||z<0||x>=W||z>=H)continue;const i=z*W+x,k=K[i];if(!k)continue;const d=1-((x+.5-u)**2+(z+.5-v)**2)/(R*R);if(d<=0)continue;const w=d*d;o[k-1]+=w;o[4]+=w*C[i*3];o[5]+=w*C[i*3+1];o[6]+=w*C[i*3+2];t+=w}
  if(t<1e-4)return null;for(let i=0;i<7;i++)o[i]/=t;return o};
// color de un punto en suelo de una sola clase: se funde entre los cuatro centros de casilla más cercanos
BR.fusC=function(px,pz,k){const F=BR.fusIni(),K=F.K,C=F.C,u=px/CELL-.5,v=pz/CELL-.5,x=Math.floor(u),z=Math.floor(v),a=u-x,b=v-z;let r=0,g=0,l=0,t=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const X=x+i,Z=z+j;if(X<0||Z<0||X>=W||Z>=H)continue;const q=Z*W+X;if(K[q]!==k)continue;const w=(i?a:1-a)*(j?b:1-b)+1e-4;r+=w*C[q*3];g+=w*C[q*3+1];l+=w*C[q*3+2];t+=w}return t?[r/t,g/t,l/t]:null};
BR.fusW=o=>Math.round(o[0]*100)+128*Math.round(o[1]*100)+16384*Math.round(o[2]*100);
// calle adoquinada o lisa, según la calle más cercana
BR.fusM=function(x,z){const F=BR.fusIni();let m=35,d=99;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const X=x+a,Z=z+b;if(X<0||Z<0||X>=W||Z>=H)continue;const i=Z*W+X,q=a*a+b*b;if(F.K[i]===4&&q<d){d=q;m=F.A[i]===2?37:F.A[i]?36:35}}return m};
// inclinación compartida: en el borde entre casillas se promedia la de todas las que se tocan ahí, así la luz y la roca no cortan casilla por casilla
BR.fusN=function(px,pz,y){const K=BR.fus.K,e=.05,X0=Math.floor((px-e)/CELL),X1=Math.floor((px+e)/CELL),Z0=Math.floor((pz-e)/CELL),Z1=Math.floor((pz+e)/CELL),r=REL(px,pz);y-=r;let a=0,b=0,t=0;
  for(let z=Z0;z<=Z1;z++)for(let x=X0;x<=X1;x++){if(x<0||z<0||x>=W||z>=H)continue;const i=z*W+x;if(!K[i])continue;const u=px/CELL-x,w=pz/CELL-z,o=i*4,A=cor[o],B=cor[o+1],C=cor[o+2],D=cor[o+3];if(Math.abs(A*(1-u)*(1-w)+B*u*(1-w)+C*u*w+D*(1-u)*w+ac[i]-y)>.06)continue;a+=((B-A)*(1-w)+(C-D)*w)/CELL;b+=((D-A)*(1-u)+(C-B)*u)/CELL;t++}
  return t?[a/t+(REL(px+.1,pz)-r)*10,b/t+(REL(px,pz+.1)-r)*10]:null};
// distancia de un punto a la pared más cercana, contando las de esquina: la suciedad al pie no corta de casilla en casilla
BR.fusD=function(px,pz,x,z){let m=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Z=z+b;if(X<0||Z<0||X>=W||Z>=H)continue;const c=MAP[Z][X];if(c!=='#'&&c!=='P')continue;const dx=Math.max(X*CELL-px,0,px-(X+1)*CELL),dz=Math.max(Z*CELL-pz,0,pz-(Z+1)*CELL);m=Math.min(m,Math.hypot(dx,dz))}return m};

// ───────── Brújula (0.41): franja arriba con rumbo de 0 a 360, puntos cardinales, marcas y disparos que se oyen
BR.oidos=[];
BR.CARD={es:'NESO',it:'NESO',de:'NOSW',zh:'北东南西',ja:'北東南西'};
BR.oye=function(x,z,d){if(!enJuego||G.modo!=='br'||RPL.rep||d<1.5||d>BR.OYE)return;for(const o of BR.oidos)if(Math.hypot(o.x-x,o.z-z)<7){o.x=x;o.z=z;o.t=tiempoTot;return}BR.oidos.push({x,z,t:tiempoTot});if(BR.oidos.length>24)BR.oidos.shift()};
BR.OYE=170;BR.OYT=2.6;
BR.rumbo=(x,z)=>((Math.atan2(x-cam.x,-(z-cam.z))*180/Math.PI)%360+360)%360;
BR.brujula=function(){const el=$('brBru');if(!el)return;const on=enJuego&&G.modo==='br'&&!RPL.rep&&!G.fin&&!BR.mapaG;if(el.classList.contains('oculto')===on)el.classList.toggle('oculto',!on);document.body.classList.toggle('conBru',on);{const mb=enJuego&&G.modo==='br'&&!RPL.rep&&!G.fin;document.body.classList.toggle('marBr',mb);const t=performance.now();if(mb&&!BR.mapaG&&t-(BR.rcT||0)>500){BR.rcT=t;const q=$('radar'),h=$('hud').getBoundingClientRect(),r=q.getBoundingClientRect(),z=h.width/($('hud').offsetWidth||h.width)||1;if(q.offsetWidth){const y=$('hud').style,v=[q.offsetLeft,q.offsetTop,q.offsetWidth,q.offsetHeight].join();if(v!==BR.rcV){BR.rcV=v;y.setProperty('--rl',q.offsetLeft+'px');y.setProperty('--rt',q.offsetTop+'px');y.setProperty('--rw',q.offsetWidth+'px');y.setProperty('--rh',q.offsetHeight+'px')}}}}if(!on)return;
  const t=performance.now();if(t-(BR.bruT||0)<30)return;BR.bruT=t;const A=el.clientWidth,Al=el.clientHeight,k=Math.min(2,window.devicePixelRatio||1);if(!A)return;if(el.width!==Math.round(A*k)||el.height!==Math.round(Al*k)){el.width=Math.round(A*k);el.height=Math.round(Al*k)}
  const c=el.getContext('2d'),AB=60,px=A/(AB*2),h=((cam.yaw*180/Math.PI)%360+360)%360,dif=g=>((g-h+540)%360+360)%360-180,mx=A/2;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,A,Al);
  const vel=x=>Math.min(1,(1-Math.abs(x-mx)/mx)*3.2),let4=BR.CARD[cfg.idioma]||'NESW',Y=16; // lo de los costados se desvanece
  c.textAlign='center';c.textBaseline='alphabetic';
  for(let g=0;g<360;g+=5){const d=dif(g);if(Math.abs(d)>AB)continue;const x=mx+d*px,a=Math.max(0,vel(x));if(g%90===0){c.globalAlpha=a;c.fillStyle=g===0?'#FF6A2B':'#F1E9D8';c.font='900 14px "Saira Condensed",sans-serif';c.fillText(let4[g/90],x,12)}
    else if(g%30===0){c.globalAlpha=a*.7;c.fillStyle='#F1E9D8';c.font='700 9px "Saira Condensed",sans-serif';c.fillText(g,x,11)}
    c.globalAlpha=a*(g%15===0?.9:.4);c.fillStyle='#F1E9D8';c.fillRect(x-.5,Y-(g%15===0?2:1),1,g%15===0?4:2)}
  // disparos: cuanto más cerca, más grande y más rojo; se apagan en un par de segundos
  BR.oidos=BR.oidos.filter(o=>tiempoTot-o.t<BR.OYT&&tiempoTot>=o.t);
  for(const o of BR.oidos){const d=Math.hypot(o.x-cam.x,o.z-cam.z),f=1-(tiempoTot-o.t)/BR.OYT,ce=1-Math.min(1,d/BR.OYE);let q=dif(BR.rumbo(o.x,o.z));const fu=Math.abs(q)>AB-3;q=clamp(q,-AB+3,AB-3);const x=mx+q*px,al=6+6*ce;c.globalAlpha=Math.min(1,f*1.6)*(.45+.55*ce);c.fillStyle=ce>.6?'#FF3B2B':'#FF8A3C';
    if(fu){const s=q<0?-1:1;c.beginPath();c.moveTo(x+s*5,20);c.lineTo(x-s*3,20-al/2);c.lineTo(x-s*3,20+al/2);c.closePath();c.fill()}else for(const[e,m]of[[0,1],[-4,.6],[4,.6]])c.fillRect(x+e-1.1,20-al*m/2,2.2,al*m)}
  // marcas: la propia; las de compañeros van a entrar acá cuando haya equipos
  for(const m of BR.marcas?BR.marcas():BR.marca?[BR.marca]:[]){let q=dif(BR.rumbo(m.x,m.z));q=clamp(q,-AB+4,AB-4);const x=mx+q*px;c.globalAlpha=1;c.fillStyle=m.c||'#F2C230';c.strokeStyle='#0F141D';c.lineWidth=1.5;c.beginPath();c.moveTo(x,15);c.lineTo(x+5,20);c.lineTo(x,25);c.lineTo(x-5,20);c.closePath();c.fill();c.stroke()}
  c.globalAlpha=1;c.fillStyle='#FF6A2B';c.beginPath();c.moveTo(mx-4,Al);c.lineTo(mx+4,Al);c.lineTo(mx,Al-5);c.closePath();c.fill();
  const n=$('brRum'),v=String(Math.round(h)%360)+'°';if(n.textContent!==v)n.textContent=v};
// ───────── Vista de los bots (0.41). Al jugador lo ven de lejos, según cómo esté; entre ellos ven menos para que la isla no se vacíe
BR.VEJ=()=>BR.JUG>50?90:BR.JUG>20?110:140;
BR.VEB=()=>BR.JUG>50?32:BR.JUG>20?46:65;
BR.alcanza=function(b,e){const pr=armaDe(b).def.cat==='Precisión';if(e!==P)return pr?70:BR.VEB();if(P.vuelo)BR.pisoT=tiempoTot;if(tiempoTot-(BR.pisoT??-99)<12)return BR.VEB(); // cayendo y los primeros 12 segundos en el piso no lo buscan de lejos
  return BR.VEJ()*(pr?1.25:1)*(tiempoTot-(P.ultT??-9)<2.5?1.15:P.agach?(P.mov?.6:.45):P.mov?1:.75)};
// de lejos no lo descubren al instante: cuanto más cerca del límite, más tardan
BR.nota=function(b,e,d,l){if(e!==P||d<45||b.obj===e||b.heridoPor===e&&b.heridoT>0)return true;return Math.random()<.07+.5*Math.pow(1-d/l,1.3)};
// hasta dónde tira cada tipo de arma, y desde dónde deja de acercarse
BR.TIRA={Escopetas:28,Pistolas:55,Subfusiles:75,Fusiles:150,Ametralladoras:130,'Precisión':190};BR.PARA={Fusiles:50,Ametralladoras:50,'Precisión':100};
BR.tira=(b,d)=>G.modo!=='br'||d<=(BR.TIRA[armaDe(b).def.cat]||60);
BR.para=b=>G.modo==='br'?BR.PARA[armaDe(b).def.cat]||26:26;
// un tiro del jugador se oye lejos
BR.ruidoJ=()=>BR.JUG>50?55:BR.JUG>20?70:90;

// en ladera de campo abierto el bot camina: solo salta cuando de verdad hay un escalón
BR.rampa=function(i,j){const m=MAPAS[mapaAct];if(!m.tema.isla||(i&1)||(j&1))return false;const a=i>>1,b=j>>1;if(solid[a]||solid[b]||tc[a]||tc[b])return false;const ax=a%W,az=a/W|0,bx=b%W,bz=b/W|0,x=(ax+bx+1)*CELL/2,z=(az+bz+1)*CELL/2,e=.01,dx=(bx-ax),dz=(bz-az);const h1=sueloEn(x-dx*e,z-dz*e),h2=sueloEn(x+dx*e,z+dz*e);return Math.abs(h1-h2)<.25};

BR.bioEn=(x,z)=>{const m=MAPAS[mapaAct],i=z*W+x,k=m.bar?m.bar[i]:0;return k>10&&k<15?k-10:m.bioZ?m.bioZ[i]:0};
