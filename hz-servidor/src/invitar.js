// Invitación para compartir por WhatsApp: www.thebnkrmedia.com/hz/i/SALA/usuario/T48es
//  - la página lleva los datos que WhatsApp lee para armar la vista previa (título e imagen) y, al abrirla, pasa directo al juego con la sala
//  - la imagen /hz/i/img/usuario/T48es.jpg es el personaje de quien invita con su nick
// T48es = equipo (T o D) + ropa (a-d: los cuatro atuendos; número: skin de SKINS_P) + idioma
// Las tarjetas de inv/ ya vienen dibujadas sin nick. Son JPEG con una marca de reinicio en cada bloque de 8x8, así que el nick se arma
// copiando bloques de inv/letras.jpg: no se decodifica ni se comprime nada, y casi no gasta procesador.
import { nombreMalo } from './moderacion.js';
import { LETRAS } from './letras.js';

const SITIO = 'https://www.thebnkrmedia.com/hz/';
const TXT = {
  es: ['{n} te invita a jugar Hostile Zone', 'Tocá para entrar a su sala. Gratis, en el navegador, sin descargar nada.', 'Entrar a la sala'],
  en: ['{n} invites you to play Hostile Zone', 'Tap to join the room. Free, in your browser, nothing to download.', 'Join the room'],
  de: ['{n} lädt dich zu Hostile Zone ein', 'Tippe, um dem Raum beizutreten. Kostenlos im Browser, ohne Download.', 'Raum beitreten'],
  it: ['{n} ti invita a giocare a Hostile Zone', 'Tocca per entrare nella stanza. Gratis, nel browser, senza scaricare nulla.', 'Entra nella stanza'],
  zh: ['{n} 邀请你一起玩 Hostile Zone', '点击进入房间。免费，浏览器直接玩，无需下载。', '进入房间'],
  ja: ['{n} から Hostile Zone への招待', 'タップしてルームに参加。無料、ブラウザで遊べます。ダウンロード不要。', 'ルームに参加'],
};
const CLAVE = /^([TD])([a-d]|\d{1,3})(es|en|de|it|zh|ja)$/;

// separa un JPEG en cabecera y bloques; ini[i]..fin[i] son los bytes del bloque i, sin su marca de reinicio
function abrir(b) {
  let i = 2;
  for (;;) { const m = b[i + 1], l = (b[i + 2] << 8) | b[i + 3]; i += 2 + l; if (m === 0xda) break; }
  const cab = i, ini = [i], fin = [];
  for (let p = b.indexOf(0xff, i); p >= 0; p = b.indexOf(0xff, p + 2)) {
    const m = b[p + 1];
    if (m >= 0xd0 && m <= 0xd7) { fin.push(p); ini.push(p + 2); } else if (m === 0xd9) { fin.push(p); break; }
  }
  return { b, cab, ini, fin };
}

// pega el nick y la frase del idioma sobre la tarjeta
export function componer(base, letras, nick, idioma) {
  const B = abrir(base), L = letras.ini ? letras : abrir(letras), W = LETRAS.ancho, cambia = new Map();
  const pega = (sx, sy, w, h, dx, dy) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cambia.set((dy + y) * W + dx + x, (sy + y) * W + sx + x); };
  const [cx, cy, cw, ch] = LETRAS.caja, [fx, fy, fw, fh] = LETRAS.frase;
  const l = [...nick].filter(c => LETRAS.t[0][c]);
  const T = LETRAS.t.find(t => l.reduce((a, c) => a + t[c][2], 0) <= cw) || LETRAS.t[LETRAS.t.length - 1];
  let x = 0; for (const c of l) { const g = T[c]; if (x + g[2] > cw) break; pega(g[0], g[1], g[2], ch, cx + x, cy); x += g[2]; }
  pega(0, LETRAS.f[idioma] ?? LETRAS.f.es, fw, fh, fx, fy);
  const n = B.fin.length; let largo = base.length;
  for (const [d, s] of cambia) largo += (L.fin[s] - L.ini[s]) - (B.fin[d] - B.ini[d]);
  const out = new Uint8Array(largo); let o = 0, desde = 0; // tramos sin cambios se copian de una vez, con sus marcas
  const copia = (a, z) => { out.set(base.subarray(a, z), o); o += z - a; };
  for (const d of [...cambia.keys()].sort((a, b) => a - b)) {
    if (d >= n) continue;
    copia(desde, B.ini[d]); const s = cambia.get(d); out.set(L.b.subarray(L.ini[s], L.fin[s]), o); o += L.fin[s] - L.ini[s]; desde = B.fin[d];
  }
  copia(desde, base.length);
  return out;
}

let letrasMem = null;
const archivo = async (env, n) => { const r = await env.INV.fetch(new Request('https://inv/' + n)); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; };
const esc = t => t.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// nombre que se muestra: el de la cuenta si existe y cumple las reglas; si no, uno genérico
async function nombreVisible(env, u, cuenta, esAdmin) {
  if (!/^[a-z0-9_.]{3,16}$/.test(u) || (!esAdmin(env, u) && nombreMalo(u))) return 'jugador';
  try { const v = await (await cuenta(env, u).fetch(new Request('https://cuenta/visible'))).json(); return v.ok ? u : 'jugador'; } catch (e) { return 'jugador'; }
}

export async function invitar(req, env, url, cuenta, esAdmin) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
  const p = url.pathname.replace(/^\/hz\/i\//, '').split('/');
  if (p[0] === 'img') {
    const u = String(p[1] || '').toLowerCase(), k = CLAVE.exec(String(p[2] || '').replace(/\.jpg$/, ''));
    if (!k) return new Response('', { status: 404 });
    const nom = await nombreVisible(env, u, cuenta, esAdmin);
    const base = (await archivo(env, k[1] + k[2] + '.jpg')) || (await archivo(env, k[1] + 'a.jpg')); // una skin nueva sin tarjeta sale con la ropa básica
    if (!letrasMem) { const b = await archivo(env, 'letras.jpg'); if (b) letrasMem = abrir(b); }
    if (!base || !letrasMem) return new Response('', { status: 503 });
    return new Response(componer(base, letrasMem, nom, k[3]), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
  }
  const sala = String(p[0] || '').toUpperCase(), k = CLAVE.exec(p[2] || '') || CLAVE.exec('Taes');
  if (!/^[A-Z0-9]{6}$/.test(sala)) return Response.redirect(SITIO, 302);
  const nom = await nombreVisible(env, String(p[1] || '').toLowerCase(), cuenta, esAdmin), T = TXT[k[3]];
  const tit = esc(T[0].replace('{n}', nom === 'jugador' ? 'Jugador' : nom)), des = esc(T[1]), img = SITIO + 'i/img/' + nom + '/' + k[0] + '.jpg', yo = SITIO + 'i/' + sala + '/' + nom + '/' + k[0], ir = SITIO + '?sala=' + sala;
  return new Response(`<!DOCTYPE html><html lang="${k[3]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tit}</title>
<meta name="description" content="${des}"><meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hostile Zone"><meta property="og:title" content="${tit}"><meta property="og:description" content="${des}"><meta property="og:url" content="${yo}">
<meta property="og:image" content="${img}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="632"><meta property="og:image:alt" content="${tit}">
<meta name="twitter:card" content="summary_large_image">
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:#141A26;color:#F1E9D8;font:700 18px system-ui,sans-serif;text-align:center}img{width:min(92vw,600px);height:auto}a{background:#F26A1B;color:#141A26;padding:14px 26px;text-decoration:none}</style>
<script>location.replace(${JSON.stringify(ir)})</script></head><body><img src="${img}" alt="" width="1200" height="632"><a href="${ir}">${esc(T[2])}</a></body></html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
}
