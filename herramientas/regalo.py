# Regalo de enero de 2027: la skin Miami se entrega sola a quien juega una partida con su cuenta. Aplica sobre fps/index.html y hz-servidor/src
import sys
D=sys.argv[1] if len(sys.argv)>1 else '/home/claude/g4/'
def ed(f,L):
  s=open(D+f,encoding='utf-8').read()
  for a,b in L:
    assert s.count(a)==1,(f,s.count(a),a[:90]);s=s.replace(a,b)
  open(D+f,'w',encoding='utf-8').write(s)
ed('hz-servidor/src/pase.js',[("export const nivelPase =","// Regalos por mes (hora de Paraguay): la skin se entrega sola a la cuenta que juega una partida ese mes. No se vende ni entra en los cofres\nexport const REGALOS = { '2027-01': { id: 'p_r_miami' } };\nexport const nivelPase =")])
ed('hz-servidor/src/index.js',[
 ("import { PASE, PREMIOS, TEMPORADAS, nivelPase, sumarPuntos } from './pase.js';","import { PASE, PREMIOS, TEMPORADAS, REGALOS, nivelPase, sumarPuntos } from './pase.js';"),
 ("    if (url.pathname === '/billetera') { const b = (await st.get('bill')) || { c: 0, p: {} }; return json({ ok: true, creditos: b.c, premium: Object.keys(b.p) }); }",
  "    if (url.pathname === '/billetera') { const b = (await st.get('bill')) || { c: 0, p: {} }, dd = await st.get('datos'); return json({ ok: true, creditos: b.c, premium: Object.keys(b.p), rg: (dd && dd.rg) || {} }); }"),
 ("      d.prog = v.prog; d.pm = Math.max(0, bolsa - v.usado); d.act = ahora; await st.put('datos', d);\n      return json({ ok: true, ajustado: v.ajustado });",
  "      let regalo = null; // regalo del mes: la primera partida jugada con la cuenta entrega la skin, con su número de orden\n      { const R = REGALOS[mesPY(ahora)];\n        if (R && v.prog.pj > ((d.prog || {}).pj | 0)) { const b = (await st.get('bill')) || { c: 0, p: {} };\n          if (!b.p[R.id]) { let n = 0; try { n = (await (await registro(this.env).fetch(new Request('https://registro/regalo-num', { method: 'POST', body: JSON.stringify({ id: R.id }) }))).json()).n | 0; } catch (e) {}\n            b.p[R.id] = ahora; await st.put('bill', b); (d.rg = d.rg || {})[R.id] = n; regalo = { id: R.id, n };\n            const h = (await st.get('movs')) || []; h.unshift({ t: ahora, n: 0, m: 'regalo ' + R.id }); await st.put('movs', h.slice(0, 50)); } } }\n      d.prog = v.prog; d.pm = Math.max(0, bolsa - v.usado); d.act = ahora; await st.put('datos', d);\n      return json(regalo ? { ok: true, ajustado: v.ajustado, regalo } : { ok: true, ajustado: v.ajustado });"),
 ("    if (url.pathname === '/push-clave') return json({ ok: true, pub: (await this.vapid()).pub });","    if (url.pathname === '/regalo-num') { const k = 'rgn:' + String((await req.json()).id || ''), n = ((await st.get(k)) | 0) + 1; await st.put(k, n); return json({ ok: true, n }); } // número de orden de cada regalo entregado\n    if (url.pathname === '/push-clave') return json({ ok: true, pub: (await this.vapid()).pub });")])
TR='''Object.assign(I18N,{"Regalo de enero":["January gift","Januar-Geschenk","Regalo di gennaio","一月礼物","1月のプレゼント"],"Jugá una partida y la skin Miami es tuya":["Play one match and the Miami skin is yours","Spiele eine Partie und der Miami-Skin gehört dir","Gioca una partita e la skin Miami è tua","完成一场对局即可获得 Miami 皮肤","1試合プレイで Miami スキンをゲット"],"Entrá con tu cuenta, jugá una partida y la skin Miami es tuya":["Sign in, play one match and the Miami skin is yours","Melde dich an, spiele eine Partie und der Miami-Skin gehört dir","Accedi, gioca una partita e la skin Miami è tua","登录并完成一场对局即可获得 Miami 皮肤","ログインして1試合プレイで Miami スキンをゲット"],"Skin Miami desbloqueada. Tocá para usarla":["Miami skin unlocked. Tap to wear it","Miami-Skin freigeschaltet. Tippe, um ihn zu tragen","Skin Miami sbloccata. Tocca per usarla","Miami 皮肤已解锁。点击使用","Miami スキン解放。タップで装備"],"Skin Miami":["Miami skin","Miami-Skin","Skin Miami","Miami 皮肤","Miami スキン"],"Ya es tuya":["It's yours","Er gehört dir","È tua","已归你所有","あなたのものです"]});
I18R.push([/^Sos el jugador N\\.º (\\d+) en llevarla$/,["You are player No. $1 to get it","Du bist Spieler Nr. $1 mit diesem Skin","Sei il giocatore n. $1 a riceverla","你是第 $1 位获得者","$1 人目の獲得者です"]]);
'''
JS='''// regalo del mes: la skin Miami llega sola al jugar una partida con la cuenta en enero de 2027 (la entrega el servidor, ver REGALOS en hz-servidor/src/pase.js)
const REGALO={id:'p_r_miami',mes:'2027-01'},regaloMes=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,7)===REGALO.mes,regaloMia=()=>!!(CUENTA.tok&&BILL.u===CUENTA.u&&BILL.p[REGALO.id]);
function regaloLlego(g){if(!g||g.id!==REGALO.id||!CUENTA.tok)return;BILL.u=CUENTA.u;BILL.p[g.id]=1;(BILL.rg=BILL.rg||{})[g.id]=g.n|0;guardarBill();avisoProg('Regalo de enero','Skin Miami',g.n?'Sos el jugador N.º '+(g.n|0)+' en llevarla':'Ya es tuya');try{pintarIni()}catch(e){}}
function regaloPinta(){const b=$('iniReg');if(!b)return;const i=SKINS_P.findIndex(z=>z.pid===REGALO.id),mia=regaloMia(),ver=i>0&&(mia?skinPropia()!==i:regaloMes());b.classList.toggle('oculto',!ver);if(!ver)return;
  b.firstChild.textContent='Regalo de enero';b.lastChild.textContent=mia?'Skin Miami desbloqueada. Tocá para usarla':CUENTA.tok?'Jugá una partida y la skin Miami es tuya':'Entrá con tu cuenta, jugá una partida y la skin Miami es tuya';
  b.onclick=()=>{clic();if(regaloMia()){SKP=i;try{localStorage.setItem('hz.skp',i)}catch(e){}pintarIni()}else if(!CUENTA.tok)abrirAcceso();else{const v=$('vistaRiel');if(v)v.click()}}}
'''
s=open(D+'fps/index.html',encoding='utf-8').read()
assert 0<s.index('const I18R')<s.index('\nfunction trad1(')
open(D+'fps/index.html','w',encoding='utf-8').write(s.replace('\nfunction trad1(','\n'+TR+'function trad1(',1))
ed('fps/index.html',[
 ("body:JSON.stringify({prog:PR})});if(r.status===401){","body:JSON.stringify({prog:PR})});if(r.ok){try{const j=await r.clone().json();if(j&&j.regalo)regaloLlego(j.regalo)}catch(e){}}if(r.status===401){"),
 ("function ponerBill(j){BILL.u=CUENTA.u;BILL.c=j.creditos|0;","function ponerBill(j){BILL.u=CUENTA.u;BILL.rg=j.rg||BILL.rg||{};BILL.c=j.creditos|0;"),
 ('<figure class="iniPJ"><canvas id="iniCv" width="520" height="560"></canvas></figure>','<figure class="iniPJ"><canvas id="iniCv" width="520" height="560"></canvas><button id="iniReg" type="button" class="oculto"><b></b><span></span></button></figure>'),
 ("\nfunction pintarIni(){","\n"+JS+"function pintarIni(){try{regaloPinta()}catch(e){}"),
 (".iniPJ:active{cursor:grabbing}",".iniPJ:active{cursor:grabbing}#iniReg{position:absolute;left:50%;transform:translateX(-50%);top:6px;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:1px;width:max-content;max-width:72%;padding:6px 10px 6px 9px;border:0;border-left:3px solid #F26A1B;background:rgba(20,26,38,.9);color:#EDE6D6;text-align:left;font:700 12px/1.15 \"Saira Condensed\",sans-serif;cursor:pointer}#iniReg b{color:#F26A1B;font-size:13px;letter-spacing:.06em;text-transform:uppercase}#iniReg.oculto{display:none}")])
