# noventaiuno.py — menú resumido: barra de 5 botones abajo, Inicio y Perfil juntos, títulos desde Inicio
# uso: python3 noventaiuno.py fps/index.html   (falla sin escribir nada si algún punto de enganche no aparece exactamente una vez)
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    n=s.count(a);assert n==1,(n,a[:90]);s=s.replace(a,b)
sv=lambda d:f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'
IC=dict(ini='<path d="M5 12H3l9-9 9 9h-2"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6"/>',
 par='<circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
 ski='<path d="M12 3 4 6v5c0 5 3.400 8.500 8 10 4.600-1.500 8-5 8-10V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>',
 pas='<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 7v2M14 11v2M14 15v2"/>',
 aju='<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 pro='<path d="M4 20V12h4v8M10 20V4h4v16M16 20V9h4v11M3 20h18"/>',
 ran='<path d="M8 21h8M12 17v4M7 4h10v7a5 5 0 0 1-10 0z"/><path d="M7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5"/>',
 cla='<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500"/>')
bar=''.join(f'<button type="button" data-g="{g}" aria-pressed="{"true" if g=="ini" else "false"}">{sv(IC[i])}<b>{t}</b></button>' for g,i,t in [('ini','ini','Inicio'),('par','par','Partida'),('ski','ski','Skins'),('pas','pas','Pase'),('aju','aju','Ajustes')])
acc=''.join(f'<button type="button" data-ir="{q}">{sv(IC[i])}<b>{t}</b></button>' for q,i,t in [('panProg','pro','Progreso'),('panRank','ran','Ranking'),('panClan','cla','Clanes')])
# HTML
r('<div id="menu">\n','<div id="menu" class="mb" data-pan="panIni">\n')
r('    <figure id="vistaRiel"><canvas id="mapaRiel" width="640" height="400"></canvas><figcaption id="rielNom"></figcaption></figure>\n','')
r('<div id="vTitulo"><b id="vNombre">','<div id="vTitulo"><div class="marca"><div class="hz" aria-hidden="true"><i></i><b>HZ</b><em>1.1</em><i></i></div><div class="hzNom"><b>HOSTILE <span>ZONE</span></b></div></div><div id="navS" class="oculto"></div><b id="vNombre">')
r('          <h3>Desafíos de hoy<span id="iniDiaN">',f'          <div id="iniIr">{acc}</div>\n          <h3>Desafíos de hoy<span id="iniDiaN">')
r('          <div id="iniArma"></div>\n        </div>\n','          <div id="iniArma"></div>\n        </div>\n        <div class="iniJug"><button id="vistaRiel" type="button" data-ir="panNueva"><canvas id="mapaRiel" width="640" height="400"></canvas><span id="rielNom"></span></button></div>\n')
r('<button id="iniciar">Un jugador</button></div>\n  </div>\n</div>\n',f'''<button id="iniciar">Un jugador</button></div>
  </div>
  <div id="navB" role="navigation" aria-label="Menú principal">{bar}</div>
</div>
<div id="titSel" class="capa oculto"><div class="cab"><h2>Tu título</h2><button class="btn" id="titListo" type="button">Listo</button></div><div id="titCuerpo"></div></div>
''')
# CSS: al final de la última hoja del juego
css='''
/* ── menú resumido: barra de abajo, portada en tres columnas ── */
#menu.mb{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
#menu.mb #riel{display:none}
#menu.mb #ventana{margin:10px 16px;clip-path:none}
#menu.mb::before{z-index:3}
#navB{position:relative;z-index:2;display:flex;margin:0 calc(-1*var(--sd)) calc(-1*var(--sb)) calc(-1*var(--si));padding:0 calc(16px + var(--sd)) calc(6px + var(--sb)) calc(16px + var(--si));background:#10141F;border-top:1px solid var(--linea)}
#navB button{flex:1 1 0;min-width:0;height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:var(--gris);border-top:3px solid transparent}
#navB svg{width:24px;height:24px;flex:none}
#navB b,#iniIr b,#navS button{font-family:"Saira Condensed",sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;line-height:1;white-space:nowrap}
#navB b{font-size:17px;max-width:100%;overflow:hidden;text-overflow:ellipsis}
#navB button[aria-pressed=true]{color:#F26A1B;border-top-color:#F26A1B;background:linear-gradient(rgba(242,106,27,.2),transparent)}
#navB button:hover:not([aria-pressed=true]){color:var(--hueso)}
#navS{display:flex;align-self:stretch;min-width:0;overflow-x:auto;scrollbar-width:none;margin:-6px 0}#navS.oculto{display:none}#navS::-webkit-scrollbar{display:none}
#navS button{flex:none;padding:0 13px;min-height:44px;font-size:18px;color:var(--gris);border-bottom:3px solid transparent}
#navS button[aria-pressed=true]{color:var(--hueso);border-bottom-color:#F26A1B}
#menu.mb #vTitulo .marca{flex:none}#menu.mb #vTitulo .marca b::before{content:none}#menu.mb #vTitulo .marca b{display:block}#menu.mb #vTitulo .marca .hzNom b{font-size:26px;line-height:.9;letter-spacing:0}#menu.mb #vTitulo .marca .hzNom span{font-size:inherit;color:#F26A1B;letter-spacing:inherit}
#menu.mb #vTitulo .marca .hz{--t:36px}#menu.mb #vTitulo .marca .hz b{font-size:calc(var(--t)*.42)}
#menu.mb:not([data-pan=panIni]) #vTitulo .marca,#menu.mb.conSub #vNombre,#menu.mb[data-pan=panIni] #vNombre,#menu.mb .vSub{display:none}
#menu.mb #vTitulo{padding-right:12px}
#menu.mb:not([data-pan=panIni]):not([data-pan=panNueva]) .pie{display:none}
#menu.mb[data-pan=panIni] #ventana{background:rgba(24,29,43,.93)}
#menu.mb[data-pan=panIni] .cont{overflow:hidden}
#menu.mb .ini{grid-template-columns:minmax(0,38fr) minmax(0,30fr) minmax(0,30fr);gap:14px}
#menu.mb .iniDer{grid-column:1;grid-row:1}#menu.mb .iniPJ{grid-column:2;grid-row:1;background:none;box-shadow:none;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}
#menu.mb .iniPJ::after{content:none}
#menu.mb .iniJug{grid-column:3;grid-row:1;min-height:0;display:flex;flex-direction:column;padding-bottom:var(--pieH,134px)}
#menu.mb #vistaRiel{flex:1 1 0;min-height:0;max-height:none;display:block;margin:0!important;max-height:none!important;padding:0;position:relative;overflow:hidden;border:1px solid var(--linea)}
#menu.mb #vistaRiel canvas{display:block;width:100%;height:100%;object-fit:cover}
#menu.mb #rielNom{position:absolute;left:0;right:0;bottom:0;padding:14px 9px 6px;font-size:13px;line-height:1.2;text-align:left;color:#F1E9D8;background:linear-gradient(transparent,rgba(12,16,26,.92))}
#menu.mb[data-pan=panIni] .pie{position:absolute;right:16px;bottom:14px;width:calc((100% - 60px)*30/98);padding:0;border:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#menu.mb[data-pan=panIni] .pie #resumen{display:none}#menu.mb[data-pan=panIni] .pie button{min-width:0;padding:0 6px;height:52px;margin:0}
#menu.mb[data-pan=panIni] .pie #iniciar{grid-column:1/3;grid-row:1;height:60px;font-size:25px}#menu.mb[data-pan=panIni] .pie #onBtn{grid-column:1;grid-row:2}#menu.mb[data-pan=panIni] .pie #tutBtn{grid-column:2;grid-row:2}
#iniIr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#iniIr button{height:46px;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 5px;background:#232A3E;box-shadow:inset 0 0 0 1px #46516F;color:var(--hueso)}
#iniIr svg{width:19px;height:19px;flex:none;color:#F26A1B}#iniIr b{font-size:17px;overflow:hidden;text-overflow:ellipsis}
#iniTit{display:inline-flex;align-items:center;gap:3px;padding:7px 4px 7px 0;margin:-7px 0;max-width:100%;color:#F26A1B;font:800 16px/1 "Saira Condensed",sans-serif;text-transform:uppercase}#iniTit .rg.g{margin-right:1px}
#titSel{z-index:50;background:#141A26}#titSel #titCuerpo{flex:1;min-height:0;width:100%;overflow:auto;touch-action:pan-y}#titSel.oculto{display:none}
@media (max-height:480px){
#menu.mb #ventana{margin:6px 10px 4px}
#navB button{height:50px;gap:3px}#navB svg{width:20px;height:20px}#navB b{font-size:15px}
#menu.mb #vTitulo{padding:3px 10px}#navS{margin:-3px 0}#navS button{min-height:42px;font-size:17px;padding:0 11px}
#menu.mb #vTitulo :is(#campana,#cuChip,#salirBtn){height:36px}
#menu.mb #vTitulo .marca .hz{--t:32px}#menu.mb #vTitulo .marca .hzNom b{font-size:22px}
#menu.mb[data-pan=panIni] .cont{padding:8px 12px}
#menu.mb .iniDer{gap:6px}#menu.mb #iniNom{font-size:clamp(24px,4vw,36px)}#menu.mb #iniArma{display:none}
#menu.mb .iniXp{gap:2px}#menu.mb .iniXp small{font-size:11px}
#iniIr button{height:40px}#iniIr b{font-size:16px}#menu.mb #panIni h3{margin:0}
#menu.mb #iniDia{gap:4px}#menu.mb #iniDia .dz{flex-direction:row;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px}#menu.mb #iniDia .dz .prBar{display:none}#menu.mb #iniDia .dz b{min-width:0;font-size:12.5px;line-height:1.15}#menu.mb #iniDia .dz small{flex:none;gap:7px;font-size:11.5px}
#menu.mb .iniJug{padding-bottom:108px}#menu.mb[data-pan=panIni] .pie{right:12px;bottom:8px;width:calc((100% - 52px)*30/98);gap:6px}
#menu.mb[data-pan=panIni] .pie #iniciar{height:50px;font-size:22px}#menu.mb[data-pan=panIni] .pie button{height:46px}}
@media (max-height:400px){#navB button{height:40px;flex-direction:row;gap:6px}#navB svg{width:18px;height:18px}#menu.mb #iniNom{font-size:24px}#menu.mb .iniDer{gap:4px}#menu.mb .iniJug{padding-bottom:98px}#menu.mb[data-pan=panIni] .pie button,#menu.mb[data-pan=panIni] .pie #iniciar{height:44px}}
@media (max-width:760px) and (min-aspect-ratio:1/1){#iniIr svg{display:none}#iniIr b{font-size:14px}#menu.mb #vTitulo #cuChip{max-width:150px}#navB b{font-size:14px}#menu.mb .ini{gap:10px;grid-template-columns:minmax(0,42fr) minmax(0,26fr) minmax(0,30fr)}#menu.mb[data-pan=panIni] .pie button{font-size:15px}#menu.mb[data-pan=panIni] .pie #iniciar{font-size:19px}#navS button{font-size:15px;padding:0 8px}}
@media (max-height:480px){#iniIr button{gap:4px;padding:0 3px}#iniIr svg{width:16px;height:16px}#iniIr b{font-size:15px;letter-spacing:0}
#menu.mb[data-pan=panNueva] .cont{padding:6px 12px}#menu.mb[data-pan=panNueva] .mapas .mapa canvas{height:clamp(34px,11.5vh,50px)}#menu.mb[data-pan=panNueva] #panNueva{gap:4px}#menu.mb[data-pan=panNueva] .pie{padding:4px 12px}#menu.mb[data-pan=panNueva] .pie button{padding-top:6px;padding-bottom:6px}#menu.mb #reglas{padding-top:4px;gap:4px}}
@media (max-height:480px) and (max-width:900px){#iniIr svg{display:none}}
@media (max-height:480px){html:not([lang^="es"]) #iniIr svg{display:none}#menu.mb #iniDia .dz{padding:4px 8px}#menu.mb #iniDia .dz b{font-size:12px}#menu.mb #iniNom{line-height:.86}}
@media (max-height:400px){#menu.mb[data-pan=panIni] .cont{padding:5px 12px}#menu.mb .iniXp{grid-template-columns:1fr auto;align-items:center;gap:8px}#menu.mb #iniNv b{font-size:18px}#menu.mb #iniNv .rg.g{font-size:13px}#iniTit{padding:4px 4px 4px 0;margin:-4px 0}#iniIr button{height:36px}#menu.mb #panIni h3{font-size:14px;line-height:1.1}#menu.mb #iniDia{gap:3px}#menu.mb #iniDia .dz{padding:4px 7px;gap:6px}#menu.mb #iniDia .dz b{font-size:11.5px}#menu.mb #iniDia .dz small{font-size:11px;gap:5px}#menu.mb #vTitulo{padding:1px 10px}}
@media (max-height:345px){#menu.mb #iniNom{display:none}}
html[lang="ja"] #menu.mb[data-pan=panIni] .pie #tutBtn{font-size:13px;letter-spacing:0;white-space:nowrap}
html[lang^="zh"] :is(#navB b,#iniIr b,#navS button),html[lang="ja"] :is(#navB b,#iniIr b,#navS button){letter-spacing:0;font-weight:700}
'''
i=s.rindex('</style>');s=s[:i]+css.lstrip('\n')+s[i:]
# JS
r("if(b.dataset.pan==='panClan')clanAbrir()};","if(b.dataset.pan==='panClan')clanAbrir();navPinta(b.dataset.pan)};navIni();")
r("(tm?titChip(tm,true):''));\n","(tm?'':''));iniTitulo(z,tm);\n")
r("// Progreso: elegir qué título mostrar\n",r'''// menú resumido: la barra de abajo agrupa las pestañas; los botones [data-pan] viejos siguen siendo el camino para abrir cada una
const NAVG={ini:[['panIni','Inicio'],['panProg','Progreso'],['panRank','Ranking'],['panClan','Clanes']],par:[['panNueva','Jugar'],['panEco','Economía']],ski:[['panTienda','Skins']],pas:[['panPase','Pase']],aju:[['panOpc','Opciones'],['panAyuda','Controles']]};
function navIr(pan){const b=document.querySelector('#riel [data-pan='+pan+']');if(b)b.click()}
function navPinta(pan){const g=Object.keys(NAVG).find(k=>NAVG[k].some(x=>x[0]===pan))||'ini',m=$('menu'),z=$('navS'),sub=pan!=='panIni'&&NAVG[g].length>1;m.dataset.pan=pan;m.classList.toggle('conSub',sub);
  for(const b of document.querySelectorAll('#navB button'))b.setAttribute('aria-pressed',b.dataset.g===g);
  z.classList.toggle('oculto',!sub);z.textContent='';if(sub)for(const[q,t]of NAVG[g]){const b=nodo('button',t);b.type='button';b.setAttribute('aria-pressed',q===pan);b.onclick=()=>navIr(q);z.append(b)}
  const c=document.querySelector('#menu .cont');if(c)c.scrollTop=0}
function navIni(){for(const b of document.querySelectorAll('#navB button'))b.onclick=()=>navIr(NAVG[b.dataset.g][0][0]);for(const b of document.querySelectorAll('#panIni [data-ir]'))b.onclick=()=>navIr(b.dataset.ir);$('titListo').onclick=titCierra;navPinta('panIni')}
// título propio en Inicio: se toca para elegir otro; la lista es la misma de Progreso, prestada a la ventana mientras está abierta
let titLugar=null;
function iniTitulo(z,tm){const b=nodo('button',null,'');b.id='iniTit';b.type='button';b.setAttribute('aria-label',trad('Elegir título'));if(tm)b.insertAdjacentHTML('beforeend',titChip(tm,true));else b.append(nodo('span','Elegir título'));b.append(nodo('span','›'));b.onclick=titAbre;z.append(b)}
function titAbre(){if(titLugar)return;clic();const p=$('prTits');titLugar=document.createComment('');p.before(titLugar);$('titCuerpo').append(p);pintarTitulos();$('titCuerpo').scrollTop=0;$('titSel').classList.remove('oculto')}
function titCierra(){if(!titLugar)return;clic();titLugar.replaceWith($('prTits'));titLugar=null;$('titSel').classList.add('oculto');pintarIni()}
// Progreso: elegir qué título mostrar
''')
r('Object.assign(I18N,{"Clanes": [','Object.assign(I18N,{"Partida":["Match","Partie","Partita","对局","マッチ"],"Ajustes":["Settings","Einstellungen","Impostazioni","设置","設定"],"Tu título":["Your title","Dein Titel","Il tuo titolo","你的称号","あなたの称号"],"Elegir título":["Choose title","Titel wählen","Scegli titolo","选择称号","称号を選ぶ"]});\nObject.assign(I18N,{"Clanes": [')
s=s.replace("rangoChip(nv,true)+(tm?'':''));iniTitulo","rangoChip(nv,true));iniTitulo")
open(p,'w',encoding='utf-8').write(s);print('ok')
