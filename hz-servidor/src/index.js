// Servidor de Hostile Zone: salas en línea (Durable Objects) y búsqueda de partida.
// El anfitrión de cada sala corre la partida; el servidor reparte los mensajes, controla el ritmo y avisa entradas y salidas.

import { EDAD_MIN, EDAD_COMPRA, TOPE_USD_30D, MOTIVOS, edadDe, nombreMalo } from './moderacion.js';
import { PASE, PREMIOS, TEMPORADAS, REGALOS, nivelPase, sumarPuntos } from './pase.js';
import { clanOp, clanBorrar, clanBaja, CLAN_MAX } from './clanes.js';
import { invitar, pintar, fotoOk, FOTO_MAX } from './invitar.js';
import { metAnotar, metResumen, metTexto } from './metricas.js';

const MAX_JUGADORES = 14;          // humanos por sala
const MAX_MSG = 6000;              // bytes por mensaje
const MAX_POR_SEG = { host: 90, cliente: 45 };
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// ───────── Tienda: Hostile Coins (moneda del juego) y skins premium. Solo estéticas: nunca cambian daño, puntería ni nada del juego.
// Paquetes de Hostile Coins en dólares (se cobran en Tebex; el paquete de Tebex con ese precio se configura en TEBEX_PAQUETES)
const PACKS = {
  c300:  { creditos: 300,  usd: 2.99 },
  c500:  { creditos: 500,  usd: 4.99 },
  c1100: { creditos: 1100, usd: 9.99 },
  c2400: { creditos: 2400, usd: 19.99 },
  c6500: { creditos: 6500, usd: 49.99 },
};
// precio en Hostile Coins de cada skin premium (a_ = de arma, sirve para todas las armas; p_ = ropa de personaje)
const PREMIUM = {
  // 100 Hostile Coins = US$ 1. Skin de arma: 50 HC (US$ 0,50). Ropa de personaje: 300 HC (US$ 3).
  a_neon: 50, a_onix: 50, a_hostil: 50, a_cobalto: 50, a_jade: 50, a_magma: 50,
  p_comando: 300, p_neon: 300, p_hazmat: 300, p_digital: 300, p_flamenco: 300, p_realeza: 300,
  // personajes completos de Mixamo (solo se ven distintos; reciben los tiros igual que el soldado base)
  p_mx_esqueleto: 300, p_mx_vampiro: 300, p_mx_exo: 300, p_mx_alien: 300, p_mx_caballero: 300, p_mx_pirata: 300, p_mx_payaso: 300, p_mx_piloto: 300, p_mx_ninja: 300, p_mx_polizombi: 300,
  // grafitis animados de arma y personajes esculpidos
  a_f_cristal: 80, a_f_hielo: 80, a_f_espinas: 80, a_f_craneos: 80, a_f_dragon: 80, a_f_engranajes: 80, a_f_alambre: 80, a_f_magma: 80, a_f_tentaculos: 80, a_f_aracnido: 80,
  a_g_zona: 50, a_g_firma: 50, a_g_calacas: 50, a_g_boom: 50, a_g_incendio: 50, a_g_siempre: 50, a_g_arcoiris: 50, a_g_aerosol: 50, a_g_reyes: 50, a_g_falla: 50, a_g_toxico: 50, a_g_baba: 50, a_g_vapor: 50, a_g_garabato: 50, a_g_ojo: 50, a_g_historieta: 50, a_g_llamafria: 50, a_g_asfalto: 50, a_g_chicle: 50, a_g_medianoche: 50,
  p_e_esqueleto: 300, p_e_vampiro: 300, p_e_segador: 300, p_e_lobo: 300, p_e_demonio: 300, p_e_samurai: 300, p_e_vikingo: 300, p_e_centurion: 300, p_e_momia: 300, p_e_peste: 300, p_e_buzo: 300, p_e_astronauta: 300, p_e_robot: 300, p_e_calabaza: 300, p_e_tiburon: 300, p_e_minotauro: 300, p_e_dragon: 300, p_e_soldador: 300, p_e_forajido: 300, p_e_gorila: 300,
};
const TEBEX_IPS = ['18.209.80.3', '54.87.231.232'];
const sha256hex = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
async function hmacHex(clave, dato) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(dato)));
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-usuario',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });
const codigo = () => Array.from({ length: 6 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const limpio = (t, n) => String(t || '').replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, n);

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/hz/i/')) return invitar(req, env, url, cuenta, esNombreAdmin); // link de invitación con vista previa
    const ruta = url.pathname.replace(/^\/hz-api/, '');
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (ruta === '/' || ruta === '/estado') return json({ ok: true, juego: 'Hostile Zone', version: '1.1' });

    // sala privada nueva
    if (ruta === '/sala/nueva' && req.method === 'POST') {
      const c = codigo();
      return json({ sala: c });
    }

    // búsqueda de partida: el lobby devuelve una sala pública con lugar, o una nueva
    if (ruta === '/buscar') {
      const lobby = env.LOBBY.get(env.LOBBY.idFromName('global'));
      return lobby.fetch(new Request('https://lobby/buscar', { method: 'POST' }));
    }
    // partidas públicas en curso con lugar, para elegir a cuál sumarse
    if (ruta === '/partidas') {
      const lobby = env.LOBBY.get(env.LOBBY.idFromName('global'));
      return lobby.fetch(new Request('https://lobby/partidas'));
    }

    // conexión en vivo a una sala
    if (ruta === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'se esperaba websocket' }, 426);
      const sala = limpio(url.searchParams.get('sala'), 6).toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(sala)) return json({ error: 'sala inválida' }, 400);
      // solo entra quien tiene sesión: el pase lo da su cuenta, dura un minuto y sirve una vez; el nombre que ven los demás es el de la cuenta
      const usuario = String(url.searchParams.get('u') || '').toLowerCase(), pase = String(url.searchParams.get('pase') || '');
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario) || !/^[0-9a-f]{32}$/.test(pase)) return json({ error: 'hace falta iniciar sesión' }, 401);
      const v = await (await cuenta(env, usuario).fetch(new Request('https://cuenta/pase-usar', { method: 'POST', body: JSON.stringify({ p: pase }) }))).json();
      if (!v.ok) return json({ error: 'pase vencido' }, 401);
      // un nombre que no cumple las reglas (o que un administrador ocultó) se ve como «Jugador»
      const u2 = new URL(req.url); u2.searchParams.delete('pase'); u2.searchParams.set('nombre', v.oculto || (!v.admin && nombreMalo(usuario)) ? 'Jugador' : usuario); u2.searchParams.set('usr', usuario);
      { const q = v.oculto ? {} : await (await registro(env).fetch(new Request('https://registro/clan-de?u=' + usuario))).json().catch(() => ({})); u2.searchParams.set('clan', q.tag || ''); }
      const obj = env.SALA.get(env.SALA.idFromName(sala));
      return obj.fetch(new Request(u2.toString(), req));
    }
    if (ruta.startsWith('/admin')) return admin(ruta, req, env, url);

    // ───────── tienda
    if (ruta === '/tienda/catalogo') return json({ ok: true, packs: PACKS, premium: PREMIUM, abierta: !!(env.TEBEX_TOKEN && env.TEBEX_PRIVADA) });
    if (ruta === '/cuenta/billetera' || ruta === '/cuenta/comprar' || ruta === '/tienda/pagar') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase();
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      const c = cuenta(env, usuario);
      if (ruta === '/cuenta/billetera') return c.fetch(new Request('https://cuenta/billetera', { headers: { 'x-tok': tok } }));
      if (req.method !== 'POST') return json({ error: 'método' }, 405);
      let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      if (ruta === '/cuenta/comprar') return c.fetch(new Request('https://cuenta/comprar', { method: 'POST', headers: { 'x-tok': tok }, body: JSON.stringify({ item: String(d.item || '') }) }));
      // pagar: crea la canasta en Tebex con el paquete elegido y devuelve el link de pago
      const pk = PACKS[String(d.pack || '')]; if (!pk) return json({ error: 'paquete inválido' }, 400);
      const v = await c.fetch(new Request('https://cuenta/pagar-permiso?usd=' + pk.usd, { headers: { 'x-tok': tok } }));
      if (!v.ok) return v; // sin sesión, sin edad, menor de 18 o pasó el límite de 30 días
      return pagar(env, usuario, String(d.pack || ''), req);
    }
    // pase de temporada
    if (ruta === '/cuenta/temporada' || ruta === '/cuenta/temporada/comprar' || ruta === '/cuenta/temporada/cofre') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase(); if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), c = cuenta(env, usuario);
      if (ruta === '/cuenta/temporada') return c.fetch(new Request('https://cuenta/temporada', { headers: { 'x-tok': tok } }));
      if (req.method !== 'POST') return json({ error: 'método' }, 405);
      let d = {}; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      return c.fetch(new Request('https://cuenta' + (ruta.endsWith('comprar') ? '/temporada-comprar' : '/temporada-cofre'), { method: 'POST', headers: { 'x-tok': tok }, body: JSON.stringify({ mk: String(d.mk || ''), i: d.i | 0, item: String(d.item || '') }) }));
    }
    // clanes
    if (ruta === '/clanes') { const r = await registro(env).fetch(new Request('https://registro/clanes?q=' + encodeURIComponent(String(url.searchParams.get('q') || '').slice(0, 20)))); return new Response(await r.text(), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } }); }
    if (ruta === '/cuenta/clan') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase(); if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      const h = { 'x-tok': (req.headers.get('Authorization') || '').replace(/^Bearer /, '') }, c = cuenta(env, usuario);
      const v = await (await c.fetch(new Request('https://cuenta/clan-permiso', { headers: h }))).json(); if (!v.ok) return json(v, v.error === 'edad' ? 428 : 401);
      let d = { op: 'mio' }; if (req.method === 'POST') try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      if (d.op === 'reportar') {
        const id = String(d.id || '').toLowerCase(); if (!/^[a-z0-9]{2,4}$/.test(id)) return json({ error: 'no existe' }, 404);
        const q = await (await registro(env).fetch(new Request('https://registro/clan-de?id=' + id))).json(); if (!q.lid) return json({ error: 'no existe' }, 404);
        const r = await c.fetch(new Request('https://cuenta/rep-permiso', { method: 'POST', headers: h, body: JSON.stringify({ a: 'clan:' + id, mot: 'clan' }) })), j = await r.json();
        if (r.ok && !j.repetido) await guardarReporte(env, ctx, { de: usuario, a: q.lid, mot: 'clan', sala: q.tag }); return json(j, r.status);
      }
      if (d.op === 'crear' && !esNombreAdmin(env, usuario) && (v.oculto || nombreMalo(usuario))) return json({ error: 'nombre' }, 403);
      const r = await registro(env).fetch(new Request('https://registro/clan', { method: 'POST', body: JSON.stringify({ op: String(d.op || ''), u: usuario, nom: String(d.nom || '').slice(0, 40), tag: String(d.tag || '').slice(0, 8), i: d.i, c: d.c, ab: d.ab, id: String(d.id || '').slice(0, 8), a: String(d.a || '').slice(0, 16), que: String(d.que || '') }) }));
      return json(await r.json(), r.status);
    }
    // métricas: contadores sin identificar a nadie. La IP solo se usa en memoria para cortar abusos, no se guarda
    if (ruta === '/met' && req.method === 'POST') {
      const t = await req.text(); if (t.length > 300) return json({ error: 'grande' }, 413); let d; try { d = JSON.parse(t); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      if (!d || typeof d !== 'object') return json({ error: 'datos inválidos' }, 400); d.pais = (req.cf && req.cf.country) || ''; // solo el país, puesto por Cloudflare: pisa lo que mande el juego
      return registro(env).fetch(new Request('https://registro/met', { method: 'POST', headers: { 'x-ip': req.headers.get('CF-Connecting-IP') || '' }, body: JSON.stringify(d) }));
    }
    if (ruta === '/tebex/webhook' && req.method === 'POST') return webhookTebex(req, env);

    // cuentas: usuario y contraseña; la primera contraseña que se usa con un usuario nuevo queda como la suya
    if (ruta === '/cuenta/entrar' && req.method === 'POST') {
      let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      const usuario = String(d.usuario || '').trim().toLowerCase();
      const clave = String(d.clave || '');
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      if (clave.length < 4 || clave.length > 64) return json({ error: 'contraseña inválida' }, 400);
      return cuenta(env, usuario).fetch(new Request('https://cuenta/entrar', { method: 'POST', body: JSON.stringify({ usuario, clave, nac: String(d.nac || ''), acepta: d.acepta === true, admin: esNombreAdmin(env, usuario) }) }));
    }
    // foto del soldado para la invitación: la arma el juego, y solo se acepta con el molde exacto de la tarjeta
    if (ruta === '/cuenta/tarjeta' && req.method === 'POST') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase(), h = String(url.searchParams.get('h') || '');
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario) || !/^[a-z0-9]{1,8}$/.test(h)) return json({ error: 'usuario inválido' }, 400);
      if (+(req.headers.get('Content-Length') || 0) > FOTO_MAX) return json({ error: 'demasiado grande' }, 413);
      const b = new Uint8Array(await req.arrayBuffer()); if (!(await fotoOk(env, b))) return json({ error: 'imagen inválida' }, 400);
      return cuenta(env, usuario).fetch(new Request('https://cuenta/tarjeta?h=' + h, { method: 'POST', headers: { 'x-tok': (req.headers.get('Authorization') || '').replace(/^Bearer /, '') }, body: b }));
    }
    if (SEGURIDAD.includes(ruta)) return seguridad(ruta, req, env, url, ctx);
    if (ruta === '/cuenta/progreso') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase();
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      if (req.method === 'GET') return cuenta(env, usuario).fetch(new Request('https://cuenta/prog', { headers: { 'x-tok': tok } }));
      if (req.method === 'PUT') {
        const cuerpo = await req.text();
        if (cuerpo.length > 60_000) return json({ error: 'demasiado grande' }, 413);
        return cuenta(env, usuario).fetch(new Request('https://cuenta/guardar', { method: 'PUT', headers: { 'x-tok': tok }, body: cuerpo }));
      }
    }
    // avisos al celular: clave pública, alta y baja de un dispositivo
    if (ruta === '/push/clave') return registro(env).fetch(new Request('https://registro/push-clave'));
    if ((ruta === '/push/alta' || ruta === '/push/baja') && req.method === 'POST') {
      let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      const s = d.sub || {}, ep = String(s.endpoint || d.ep || ''), k = s.keys || {};
      let host = ''; try { const x = new URL(ep); if (x.protocol === 'https:' || env.PUSH_PRUEBA) host = x.hostname; } catch (e) {}
      if (!host || ep.length > 700 || !(env.PUSH_PRUEBA || PUSH_HOSTS.some(h => host === h || host.endsWith('.' + h)))) return json({ error: 'dispositivo inválido' }, 400);
      if (ruta === '/push/baja') return registro(env).fetch(new Request('https://registro/push-baja', { method: 'POST', body: JSON.stringify({ ep }) }));
      const p256 = String(k.p256dh || ''), auth = String(k.auth || '');
      if (!/^[A-Za-z0-9_-]{80,100}$/.test(p256) || !/^[A-Za-z0-9_-]{16,32}$/.test(auth)) return json({ error: 'dispositivo inválido' }, 400);
      let u = ''; const usuario = String(d.u || '').toLowerCase(), tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      if (/^[a-z0-9_.]{3,16}$/.test(usuario) && tok.length === 64) { const v = await (await cuenta(env, usuario).fetch(new Request('https://cuenta/verificar', { headers: { 'x-tok': tok } }))).json(); if (v.ok) u = usuario; }
      const pr = d.pr || {};
      return registro(env).fetch(new Request('https://registro/push-alta', { method: 'POST', body: JSON.stringify({ ep, p256, auth, u, id: Math.max(0, IDIOMAS_P.indexOf(String(d.idioma || 'es'))), tz: Math.max(-840, Math.min(840, Math.round(+d.tz || 0))), pr: { inv: pr.inv !== false, nov: pr.nov !== false, dia: pr.dia !== false } }) }));
    }
    // novedades: las escribe el administrador desde el panel; cualquiera las lee
    if (ruta === '/ranking') {
      const u = String(url.searchParams.get('u') || '').toLowerCase();
      let yo = ''; const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); // "mi puesto" solo con sesión: así un nombre oculto no se puede consultar desde afuera
      if (/^[a-z0-9_.]{3,16}$/.test(u) && tok.length === 64) { const v = await (await cuenta(env, u).fetch(new Request('https://cuenta/verificar', { headers: { 'x-tok': tok } }))).json(); if (v.ok) yo = u; }
      const r = await registro(env).fetch(new Request('https://registro/ranking' + (yo ? '?u=' + yo : '')));
      return new Response(await r.text(), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    }
    if (ruta === '/novedades') {
      const r = await registro(env).fetch(new Request('https://registro/nov'));
      return new Response(await r.text(), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=120', ...cors } });
    }
    // invitaciones a una sala entre cuentas
    if (ruta === '/cuenta/avisos' || ruta === '/cuenta/pase' || ruta === '/cuenta/invitar' || ruta === '/cuenta/invitacion') {
      const usuario = String(url.searchParams.get('u') || '').toLowerCase();
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      const c = cuenta(env, usuario);
      if (ruta === '/cuenta/avisos') return c.fetch(new Request('https://cuenta/avisos', { headers: { 'x-tok': tok } }));
      if (ruta === '/cuenta/pase') return c.fetch(new Request('https://cuenta/pase', { headers: { 'x-tok': tok } }));
      if (req.method !== 'POST') return json({ error: 'método' }, 405);
      let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      const otro = String(d.a || d.de || '').trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,16}$/.test(otro) || otro === usuario) return json({ error: 'usuario inválido' }, 400);
      if (ruta === '/cuenta/invitacion') return c.fetch(new Request('https://cuenta/inv-quitar', { method: 'POST', headers: { 'x-tok': tok }, body: JSON.stringify({ de: otro, silenciar: d.silenciar === true }) }));
      const sala = String(d.sala || '').toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(sala)) return json({ error: 'sala inválida' }, 400);
      if (!esNombreAdmin(env, usuario) && nombreMalo(usuario)) return json({ error: 'nombre' }, 403);
      const p = await c.fetch(new Request('https://cuenta/inv-permiso', { method: 'POST', headers: { 'x-tok': tok } }));
      if (!p.ok) return p;
      const ri = await cuenta(env, otro).fetch(new Request('https://cuenta/inv-recibir', { method: 'POST', body: JSON.stringify({ de: usuario, sala }) }));
      const ji = await ri.json(); if (!ji.ok) return json(ji, ri.status);
      if (!ji.sil) ctx.waitUntil(registro(env).fetch(new Request('https://registro/push-a', { method: 'POST', body: JSON.stringify({ u: otro, tipo: 'inv', tit: IDIOMAS_P.map(() => 'Hostile Zone'), txt: INV_TXT.map(x => usuario + x), url: '/fps/?sala=' + sala, tag: 'inv-' + usuario }) })).catch(() => {}));
      return json({ ok: true });
    }
    return json({ error: 'no encontrado' }, 404);
  },
  // cada hora: recordatorios del día, a cada dispositivo según su hora local
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(registro(env).fetch(new Request('https://registro/ranking')).catch(() => {}));
    ctx.waitUntil(registro(env).fetch(new Request('https://registro/push-todos', { method: 'POST', body: JSON.stringify({ tipo: 'dia', h: new Date(ev.scheduledTime || Date.now()).getUTCHours() }) })).catch(() => {}));
    ctx.waitUntil(registro(env).fetch(new Request('https://registro/rep-limpiar')).catch(() => {}));
    if (new Date(ev.scheduledTime || Date.now()).getUTCHours() === 12) ctx.waitUntil(registro(env).fetch(new Request('https://registro/met-avisar', { method: 'POST' })).catch(() => {}));
  },
};
// ───────── seguridad: edad, reportes, bloqueos, privacidad y borrado de la cuenta
const SEGURIDAD = ['/cuenta/edad', '/cuenta/reportar', '/cuenta/bloquear', '/cuenta/privacidad', '/cuenta/borrar', '/cuenta/ajustes'];
const listaAdmins = env => String(env.ADMINS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
const esNombreAdmin = (env, u) => listaAdmins(env).includes(u);
const MOT_TXT = { nombre: 'nombre ofensivo', acoso: 'acoso', menor: 'POSIBLE RIESGO PARA UN MENOR', trampas: 'trampas', otro: 'otro motivo', clan: 'nombre de su clan', edad: 'cuenta de menor de ' + EDAD_MIN };
async function guardarReporte(env, ctx, r) {
  await registro(env).fetch(new Request('https://registro/rep-poner', { method: 'POST', body: JSON.stringify(r) }));
  const tx = r.a + ': ' + MOT_TXT[r.mot];
  for (const u of listaAdmins(env)) ctx.waitUntil(registro(env).fetch(new Request('https://registro/push-a', { method: 'POST', body: JSON.stringify({ u, tipo: 'rep', tit: IDIOMAS_P.map(() => 'Reporte en Hostile Zone'), txt: IDIOMAS_P.map(() => tx), url: '/fps/', tag: 'rep' + (r.mot === 'menor' ? '-menor' : '') }) })).catch(() => {}));
}
async function seguridad(ruta, req, env, url, ctx) {
  const usuario = String(url.searchParams.get('u') || '').toLowerCase();
  if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
  const h = { 'x-tok': (req.headers.get('Authorization') || '').replace(/^Bearer /, '') }, c = cuenta(env, usuario);
  if (ruta === '/cuenta/privacidad' && req.method === 'GET') return c.fetch(new Request('https://cuenta/privacidad', { headers: h }));
  if (ruta === '/cuenta/ajustes' && req.method === 'GET') return c.fetch(new Request('https://cuenta/ajustes', { headers: h }));
  if (req.method !== 'POST') return json({ error: 'método' }, 405);
  let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
  const post = (r, o) => c.fetch(new Request('https://cuenta' + r, { method: 'POST', headers: h, body: JSON.stringify(o) }));
  if (ruta === '/cuenta/privacidad') return post('/privacidad', { inv: d.inv === true });
  if (ruta === '/cuenta/ajustes') return post('/ajustes', { a: d.a, t: +d.t || 0 });
  if (ruta === '/cuenta/edad') {
    const r = await post('/edad', { nac: String(d.nac || ''), acepta: d.acepta === true }), j = await r.json();
    if (j.error === 'menor') await guardarReporte(env, ctx, { de: 'sistema', a: usuario, mot: 'edad', sala: '' });
    return json(j, r.status);
  }
  if (ruta === '/cuenta/borrar') {
    if (esNombreAdmin(env, usuario)) return json({ error: 'es administrador' }, 403);
    const r = await post('/borrar', { clave: String(d.clave || '') });
    if (r.ok) await registro(env).fetch(new Request('https://registro/baja', { method: 'POST', body: JSON.stringify({ u: usuario }) }));
    return r;
  }
  // a quién: por su número en la sala (así sirve aunque el nombre esté oculto) o por su usuario
  const sala = String(d.sala || '').toUpperCase(); let otro = String(d.a || '').trim().toLowerCase();
  if (d.id && /^[A-Z0-9]{6}$/.test(sala)) {
    const v = await (await c.fetch(new Request('https://cuenta/verificar', { headers: h }))).json(); if (!v.ok) return json({ error: 'sesión vencida' }, 401);
    otro = (await (await env.SALA.get(env.SALA.idFromName(sala)).fetch(new Request('https://sala/quien?id=' + (d.id | 0) + '&de=' + encodeURIComponent(usuario)))).json()).a;
  }
  if (!/^[a-z0-9_.]{3,16}$/.test(otro || '') || otro === usuario) return json({ error: 'usuario inválido' }, 400);
  if (ruta === '/cuenta/bloquear') return post('/bloquear', { a: otro, si: d.si !== false });
  if (!MOTIVOS.includes(d.motivo)) return json({ error: 'motivo inválido' }, 400);
  if (!(await (await cuenta(env, otro).fetch(new Request('https://cuenta/existe'))).json()).ok) return json({ error: 'no existe' }, 404);
  const r = await post('/rep-permiso', { a: otro, mot: d.motivo }), j = await r.json();
  if (r.ok && !j.repetido) await guardarReporte(env, ctx, { de: usuario, a: otro, mot: d.motivo, sala: /^[A-Z0-9]{6}$/.test(sala) ? sala : '' });
  return json(j, r.status);
}
// ───────── avisos al celular (Web Push estándar con WebCrypto; las claves se crean solas la primera vez y quedan guardadas en el servidor)
const IDIOMAS_P = ['es', 'en', 'de', 'it', 'zh', 'ja'];
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.apple.com', 'notify.windows.com', 'push.services.mozilla.com'];
const CLAN_PED = ['Alguien quiere entrar a tu clan [#]', 'Someone wants to join your clan [#]', 'Jemand möchte deinem Clan [#] beitreten', 'Qualcuno vuole entrare nel tuo clan [#]', '有人想加入你的战队 [#]', 'クラン [#] への参加申請が届きました'];
const INV_TXT = [' te invita a su sala', ' invites you to their room', ' lädt dich in seinen Raum ein', ' ti invita nella sua stanza', ' 邀请你加入房间', ' からルームに招待されました'];
// recordatorios por hora local del dispositivo. sinJugar: solo si esa cuenta todavía no jugó hoy
const RECORD = {
  12: { tit: ['Desafíos del día listos', 'Daily challenges are ready', 'Tagesaufgaben sind bereit', 'Sfide del giorno pronte', '每日挑战已刷新', 'デイリーチャレンジ更新'],
        txt: ['Hay 3 desafíos nuevos. Completalos y sumá XP.', '3 new challenges. Complete them and earn XP.', '3 neue Aufgaben. Schließe sie ab und sammle XP.', '3 nuove sfide. Completale e guadagna XP.', '3 个新挑战，完成即可获得经验。', '新しいチャレンジが3つ。クリアしてXPを獲得しよう。'] },
  18: { sinJugar: true, tit: ['Tu racha te espera', 'Your streak is waiting', 'Deine Serie wartet', 'La tua serie ti aspetta', '连续登录等你延续', '連続プレイを続けよう'],
        txt: ['Jugá una partida hoy para no cortar tu racha de días.', 'Play one match today to keep your day streak alive.', 'Spiele heute eine Partie, damit deine Tagesserie hält.', 'Gioca una partita oggi per non interrompere la serie.', '今天打一局，保持你的连续天数。', '今日1試合プレイして連続日数を守ろう。'] },
  21: { sinJugar: true, tit: ['Hostile Ops contra Zone Ops', 'Hostile Ops vs Zone Ops', 'Hostile Ops gegen Zone Ops', 'Hostile Ops contro Zone Ops', 'Hostile Ops 对 Zone Ops', 'Hostile Ops 対 Zone Ops'],
        txt: ['Todavía hay tiempo para una partida antes de cerrar el día.', 'There is still time for one match before the day ends.', 'Noch Zeit für eine Partie, bevor der Tag endet.', "C'è ancora tempo per una partita prima di chiudere la giornata.", '今天结束前还来得及打一局。', '今日が終わる前にもう1試合どうですか。'] },
};
const b64u = u8 => { let s = ''; const a = new Uint8Array(u8); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const pCat = (...l) => { const out = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of l) { out.set(x, o); o += x.length; } return out; };
const pHkdf = async (salt, ikm, info, bytes) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), bytes * 8));
// cifrado del mensaje (RFC 8291, aes128gcm, un solo registro)
async function cifrarPush(p256dh, authSecret, plain) {
  const enc = new TextEncoder(), uaPub = unb64u(p256dh), auth = unb64u(authSecret);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await pHkdf(auth, ecdh, pCat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await pHkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await pHkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, pCat(enc.encode(plain), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = asPub.length;
  return pCat(head, asPub, ct);
}
// ───────── progreso: el juego lo cuenta en el dispositivo, así que el servidor lo limpia y le pone un techo a cuánto puede subir por minuto
const TOPES = { xp: 150, bt: 14, hs: 14, cu: 6, gr: 6, rg: 3, pl: 2, de: 2, pj: 1.5, pg: 1, as: 1, ul: 1, ca: 1 }; // por minuto de juego
const BOLSA_MAX = 1200; // minutos de reserva: lo jugado sin conexión o como invitado entra de a poco
function sanear(v, prof) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e13) : 0;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return limpio(v, 40);
  if (!v || typeof v !== 'object' || Array.isArray(v) || prof >= 3) return undefined;
  const o = {}; let n = 0;
  for (const k of Object.keys(v)) { if (!/^[\w.\-]{1,24}$/.test(k) || ++n > 400) continue; const x = sanear(v[k], prof + 1); if (x !== undefined) o[k] = x; }
  return o;
}
function validarProg(nuevo, viejo, minutos) {
  const p = sanear(nuevo, 0) || {}; const v = viejo && typeof viejo === 'object' ? viejo : {};
  let usado = 0, ajustado = false;
  for (const [k, r] of Object.entries(TOPES)) {
    const a = Math.floor(+v[k] || 0); let b = Math.floor(+p[k] || 0);
    if (b > a + r * minutos) { b = Math.floor(a + r * minutos); ajustado = true; }
    if (b < a) b = a;
    usado = Math.max(usado, (b - a) / r); p[k] = b;
  }
  if (p.hs > p.bt) { p.hs = p.bt; ajustado = true; }
  if (p.pg > p.pj) { p.pg = p.pj; ajustado = true; }
  return { prog: p, usado, ajustado };
}
const cuenta = (env, u) => env.CUENTA.get(env.CUENTA.idFromName(u));

// ───────── Tebex
async function pagar(env, usuario, pack, req) {
  const P = PACKS[pack]; if (!P) return json({ error: 'paquete inválido' }, 400);
  let mapa = {}; try { mapa = JSON.parse(env.TEBEX_PAQUETES || '{}'); } catch (e) {}
  if (!env.TEBEX_TOKEN || !env.TEBEX_PRIVADA || !mapa[pack]) return json({ error: 'tienda no configurada' }, 503);
  const auth = 'Basic ' + btoa(env.TEBEX_TOKEN + ':' + env.TEBEX_PRIVADA);
  // thebnkrmedia.com cobra solo con TIENDA_BNKR = "1" en wrangler.jsonc (aceptada por Tebex el 27/12/2026)
  const nueva = /(^|\.)thebnkrmedia\.com$/.test(new URL(req.url).hostname);
  if (nueva && env.TIENDA_BNKR !== '1') return json({ error: 'tienda no configurada' }, 503);
  const vuelta = 'https://www.thebnkrmedia.com/hz/?compra=';
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const custom = { usuario, pack };
  const r1 = await fetch(`https://headless.tebex.io/api/accounts/${env.TEBEX_TOKEN}/baskets`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth },
    body: JSON.stringify({ complete_url: vuelta + 'ok', cancel_url: vuelta + 'cancelada', complete_auto_redirect: true, custom, ...(ip ? { ip_address: ip } : {}) }) });
  const b = await r1.json().catch(() => ({}));
  const ident = b && b.data && b.data.ident;
  if (!r1.ok || !ident) return json({ error: 'Tebex no creó la canasta', detalle: b && (b.detail || b.title || b.message) || r1.status }, 502);
  const cuerpo = JSON.stringify({ package_id: String(mapa[pack]), quantity: 1, custom });
  let r2 = await fetch(`https://headless.tebex.io/api/baskets/${ident}/packages`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth }, body: cuerpo });
  if (r2.status === 404) r2 = await fetch(`https://headless.tebex.io/api/accounts/${env.TEBEX_TOKEN}/${ident}/packages`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth }, body: cuerpo });
  const b2 = await r2.json().catch(() => ({}));
  const link = b2 && b2.data && b2.data.links && b2.data.links.checkout || b.data.links && b.data.links.checkout;
  if (!r2.ok || !link) return json({ error: 'Tebex no agregó el paquete', detalle: b2 && (b2.detail || b2.title || b2.message) || r2.status }, 502);
  return json({ ok: true, url: link });
}
// webhook: Tebex avisa los pagos. Se comprueba la IP y la firma; cada transacción se acredita una sola vez.
async function webhookTebex(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (!env.TEBEX_PRUEBA && !TEBEX_IPS.includes(ip)) return json({ error: 'no encontrado' }, 404);
  const cuerpo = await req.text();
  if (!env.TEBEX_SECRETO) return json({ error: 'sin secreto' }, 500);
  const firma = await hmacHex(env.TEBEX_SECRETO, await sha256hex(cuerpo));
  if (!igual(firma, (req.headers.get('X-Signature') || '').toLowerCase())) return json({ error: 'firma inválida' }, 403);
  let w; try { w = JSON.parse(cuerpo); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
  if (w.type === 'validation.webhook') return json({ id: w.id });
  const signo = w.type === 'payment.completed' ? 1 : (w.type === 'payment.refunded' || w.type === 'payment.dispute.opened') ? -1 : 0;
  if (!signo) return json({ ok: true, ignorado: w.type });
  const S = w.subject || {};
  if (signo > 0 && S.status && S.status.id !== undefined && S.status.id !== 1) return json({ ok: true, ignorado: 'no completo' });
  let mapa = {}; try { mapa = JSON.parse(env.TEBEX_PAQUETES || '{}'); } catch (e) {}
  const porPaquete = Object.fromEntries(Object.entries(mapa).map(([k, v]) => [String(v), k]));
  const res = [];
  for (const [i, p] of (S.products || []).entries()) {
    const cu = p.custom || {};
    const pack = cu.pack && PACKS[cu.pack] ? cu.pack : porPaquete[String(p.id)];
    const usuario = String(cu.usuario || (p.username && p.username.username) || '').toLowerCase();
    if (!pack || !/^[a-z0-9_.]{3,16}$/.test(usuario)) { res.push({ i, error: 'sin usuario o paquete' }); continue; }
    if (mapa[pack] && String(p.id) !== String(mapa[pack])) { res.push({ i, error: 'el paquete pagado no coincide' }); continue; }
    const n = signo * PACKS[pack].creditos * Math.max(1, p.quantity | 0);
    const r = await cuenta(env, usuario).fetch(new Request('https://cuenta/acreditar', { method: 'POST', body: JSON.stringify({ tx: `${S.transaction_id}:${i}:${w.type}`, n, usd: signo * PACKS[pack].usd * Math.max(1, p.quantity | 0), motivo: w.type + ' ' + pack }) }));
    const jr = await r.json();
    if (jr.ok && !jr.repetido) await anotar(env, { tipo: signo > 0 ? 'venta' : 'reembolso', u: usuario, det: pack, usd: signo * PACKS[pack].usd * Math.max(1, p.quantity | 0), hc: n });
    res.push({ i, usuario, n, ...jr });
  }
  return json({ ok: true, res });
}
// día en hora de Paraguay (UTC-3), como AAAA-MM-DD
const diaPY = (t = Date.now()) => new Date(t - 3 * 3600e3).toISOString().slice(0, 10);
// semana en hora de Paraguay: empieza el lunes. Se identifica por la fecha de ese lunes
const semanaPY = (t = Date.now()) => { const d = new Date(t - 3 * 3600e3), dia = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia)).toISOString().slice(0, 10); };
const finSemanaPY = (t = Date.now()) => Date.parse(semanaPY(t) + 'T03:00:00Z') + 7 * 864e5;
const mesPY = (t = Date.now()) => diaPY(t).slice(0, 7);
const iniMesPY = mk => Date.parse(mk + '-01T03:00:00Z');
const finMesPY = (t = Date.now()) => { const [a, m] = mesPY(t).split('-').map(Number); return Date.parse((m === 12 ? a + 1 : a) + '-' + String(m === 12 ? 1 : m + 1).padStart(2, '0') + '-01T03:00:00Z'); };
// lo que subió una cuenta en un período: si se creó dentro del período, cuenta todo
const subio = (v, base, ini) => Math.max(0, (v.xp | 0) - ((v.creado || 0) >= ini ? 0 : base | 0));
const anotar = (env, e) => registro(env).fetch(new Request('https://registro/ev', { method: 'POST', body: JSON.stringify(e) })).catch(() => {});
const registro = env => env.REGISTRO.get(env.REGISTRO.idFromName('global'));

// ───────── Registro: la lista de usuarios, para buscarlos desde el panel de administración
export class Registro {
  constructor(state, env) { this.state = state; this.env = env; }
  async vapid() {
    if (this.V) return this.V; const st = this.state.storage; let v = await st.get('vapid');
    if (!v) { const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); v = { pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), jwk: await crypto.subtle.exportKey('jwk', kp.privateKey) }; await st.put('vapid', v); }
    this.V = { pub: v.pub, key: await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), jwts: new Map() };
    return this.V;
  }
  async vapidAuth(ep) {
    const V = await this.vapid(), aud = new URL(ep).origin, now = Math.floor(Date.now() / 1000), c = V.jwts.get(aud);
    if (c && c.exp - now > 3600) return 'vapid t=' + c.jwt + ', k=' + V.pub;
    const e = new TextEncoder(), exp = now + 12 * 3600, head = b64u(e.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), body = b64u(e.encode(JSON.stringify({ aud, exp, sub: 'mailto:ayuda@thebnkrmedia.com' })));
    const jwt = head + '.' + body + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, V.key, e.encode(head + '.' + body)));
    V.jwts.set(aud, { jwt, exp }); return 'vapid t=' + jwt + ', k=' + V.pub;
  }
  // manda un aviso a un dispositivo. Si el dispositivo ya no existe (404/410) lo borra. Nunca tira error.
  async enviar(k, s, m, cambio) {
    const st = this.state.storage; let cod = 0;
    try {
      const body = await cifrarPush(s.p256, s.auth, JSON.stringify({ title: m.tit, body: m.txt, url: m.url || '/fps/', tag: m.tag || 'hz' }));
      cod = (await fetch(s.ep, { method: 'POST', headers: { TTL: '43200', Urgency: m.tag && m.tag.startsWith('inv') ? 'high' : 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await this.vapidAuth(s.ep) }, body })).status;
    } catch (e) { cod = 0; }
    if (cod === 404 || cod === 410 || (cod >= 300 && (s.f | 0) >= 20)) { await st.delete('ps:' + k); if (s.u) await st.delete('pu:' + s.u + ':' + k); return false; }
    if (cod >= 200 && cod < 300) { if (cambio || s.f) { s.f = 0; await st.put('ps:' + k, s); } return true; }
    s.f = (s.f | 0) + 1; await st.put('ps:' + k, s); return false;
  }
  async contarPush(tipo, n) { // enviados por día y en total, por tipo
    const st = this.state.storage, k = 'dia:' + diaPY(), D = (await st.get(k)) || {}, T = (await st.get('tot')) || { desde: diaPY() }, c = 'p' + tipo;
    D[c] = (D[c] || 0) + n; T[c] = (T[c] || 0) + n; await st.put(k, D); await st.put('tot', T);
  }
  // reparte los avisos a todos de a 25 dispositivos por tanda, para no pasarse de los límites del servidor
  async avisarAdm(que, tit, txt, tag) { // que: alta | venta | compra | dia. Cada uno se prende o apaga desde el panel
    try { const pr = (await this.state.storage.get('avAdm')) || {}; if (pr[que] === false) return;
      for (const u of listaAdmins(this.env)) await this.pushA({ u, tipo: 'adm', tit: IDIOMAS_P.map(() => tit), txt: IDIOMAS_P.map(() => txt), url: '/fps/', tag: tag || 'adm-' + que }); } catch (e) {}
  }
  async pushA(d) { // a los dispositivos de una cuenta
    const st = this.state.storage, m = await st.list({ prefix: 'pu:' + d.u + ':', limit: 6 }); let n = 0;
    for (const kk of m.keys()) { const k = kk.split(':')[2], s = await st.get('ps:' + k); if (!s || (s.pr && s.pr[d.tipo] === false)) continue; if (await this.enviar(k, s, { tit: d.tit[s.id | 0] || d.tit[1], txt: d.txt[s.id | 0] || d.txt[1], url: d.url, tag: d.tag })) n++; }
    if (n) await this.contarPush(d.tipo, n); return n;
  }
  async altasPorDia() { const st = this.state.storage, a = {}; let cur; for (;;) { const m = await st.list(cur ? { prefix: 'u:', limit: 1000, startAfter: cur } : { prefix: 'u:', limit: 1000 }); for (const [kk, v] of m) { cur = kk; const d = diaPY(v.creado || 0); a[d] = (a[d] || 0) + 1; } if (m.size < 1000) return a; } }
  async cerrarRanking() {
    const st = this.state.storage, wk = semanaPY(), mk = mesPY(); let c = await st.get('rkc');
    if (!c) { c = { wk, mk, n: 0, camp: [] }; await st.put('rkc', c); return c.camp; }
    if (c.wk === wk && c.mk === mk) return c.camp;
    const us = []; let cur;
    for (;;) { const m = await st.list(cur ? { prefix: 'u:', limit: 1000, startAfter: cur } : { prefix: 'u:', limit: 1000 }); for (const [kk, v] of m) { cur = kk; if (v.xp > 0 && !v.su) us.push([kk.slice(2), v]); } if (m.size < 1000) break; }
    const mejor = f => { let g = null; for (const [u, v] of us) { const q = f(v); if (q > 0 && (!g || q > g.g || (q === g.g && (v.xp | 0) > g.xp))) g = { u, g: q, xp: v.xp | 0 }; } return g; };
    if (c.wk !== wk) { const w = c.wk, ini = Date.parse(w + 'T03:00:00Z'), g = mejor(v => v.wk === w ? subio(v, v.xw, ini) : v.pw && v.pw.wk === w ? v.pw.g | 0 : 0); c.n = (c.n | 0) + 1; if (g) c.camp.push({ t: 's', n: c.n, u: g.u, g: g.g, k: w }); c.wk = wk; }
    if (c.mk !== mk) { const m0 = c.mk, ini = iniMesPY(m0), g = mejor(v => v.mk === m0 ? subio(v, v.xm, ini) : v.pm && v.pm.mk === m0 ? v.pm.g | 0 : 0); if (g) c.camp.push({ t: 'm', u: g.u, g: g.g, k: m0 }); c.mk = mk; }
    c.camp = c.camp.slice(-400); await st.put('rkc', c); this.rk = null; return c.camp;
  }
  async alarm() {
    const st = this.state.storage, c = (await st.get('cola')) || [], j = c[0]; if (!j) return;
    const m = await st.list(j.cur ? { prefix: 'ps:', limit: 25, startAfter: j.cur } : { prefix: 'ps:', limit: 25 }), hoy = diaPY();
    for (const [kk, s] of m) {
      j.cur = kk; const k = kk.slice(3); if (s.pr && s.pr[j.tipo] === false) continue;
      let tit = j.tit, txt = j.txt, cambio = false;
      if (j.tipo === 'dia') {
        const h = (((j.h | 0) + Math.round((s.tz | 0) / 60)) % 24 + 24) % 24, R = RECORD[h], marca = hoy + '-' + h; if (!R || s.ult === marca) continue;
        if (R.sinJugar && s.u) { const U = await st.get('u:' + s.u); if (U && U.visto === hoy) continue; }
        tit = R.tit[s.id | 0] || R.tit[1]; txt = R.txt[s.id | 0] || R.txt[1]; s.ult = marca; cambio = true;
      }
      if (await this.enviar(k, s, { tit, txt, url: j.url, tag: j.tipo }, cambio)) j.ok = (j.ok | 0) + 1;
    }
    if (m.size < 25) { c.shift(); if (j.tipo !== 'dia' || j.ok) { const l = (await st.get('plog')) || []; l.unshift(j.tipo === 'dia' ? { t: j.id, auto: 1, tit: 'Recordatorio automático', txt: '', ok: j.ok | 0 } : { t: j.id, tit: j.tit, txt: j.txt, ok: j.ok | 0 }); await st.put('plog', l.slice(0, 30)); } }
    if (j.ok > (j.cont | 0)) { await this.contarPush(j.tipo, j.ok - (j.cont | 0)); j.cont = j.ok; }
    await st.put('cola', c); if (c.length) await st.setAlarm(Date.now() + 300);
  }
  async fetch(req) {
    const url = new URL(req.url), st = this.state.storage;
    if (url.pathname === '/alta') { const d = await req.json(); await st.put('u:' + d.usuario, { creado: d.creado });
      const k = 'dia:' + diaPY(), D = (await st.get(k)) || {}; D.cn = (D.cn || 0) + 1; await st.put(k, D);
      this.state.waitUntil(this.avisarAdm('alta', 'Cuenta nueva', d.usuario + ' creó su cuenta · ' + D.cn + (D.cn === 1 ? ' nueva hoy' : ' nuevas hoy'))); return json({ ok: true }); }
    if (url.pathname === '/adm-prefs') { if (req.method === 'POST') { const d = await req.json(), p = {}; for (const c of ['alta', 'venta', 'compra', 'dia']) p[c] = d[c] !== false; await st.put('avAdm', p); } return json({ ok: true, prefs: { alta: true, venta: true, compra: true, dia: true, ...((await st.get('avAdm')) || {}) } }); }
    if (url.pathname === '/adm-probar') { const d = await req.json(), n = await this.pushA({ u: d.u, tipo: 'adm', tit: IDIOMAS_P.map(() => 'Hostile Zone'), txt: IDIOMAS_P.map(() => 'Aviso de prueba: este dispositivo recibe los avisos de administración.'), url: '/fps/', tag: 'adm-prueba' }); return json({ ok: true, n }); }
    if (url.pathname === '/met') {
      const ah = Date.now(), ip = req.headers.get('x-ip') || ''; if (!this.mip || ah - this.mip.t > 3600e3) this.mip = { t: ah, m: new Map() }; const n = (this.mip.m.get(ip) || 0) + 1; this.mip.m.set(ip, n); if (n > 200) return json({ error: 'demasiado' }, 429);
      return json({ ok: await metAnotar(st, await req.json()) });
    }
    if (url.pathname === '/met-resumen') return json(await metResumen(st, await this.altasPorDia()));
    if (url.pathname === '/met-avisar') { // cada mañana: ayer; los lunes, la semana; el día 1, el mes. Una sola vez por día
      const hoy = diaPY(); if ((await st.get('metAv')) === hoy) return json({ ok: true, ya: true }); await st.put('metAv', hoy);
      const R = await metResumen(st, await this.altasPorDia()); await this.avisarAdm('dia', 'Resumen de ayer', metTexto(R.dia[0]), 'adm-dia');
      if (semanaPY() === hoy) await this.avisarAdm('dia', 'Resumen de la semana', metTexto(R.semana[0]), 'adm-semana');
      if (hoy.endsWith('-01')) await this.avisarAdm('dia', 'Resumen de los últimos 30 días', metTexto(R.mes[0]), 'adm-mes');
      return json({ ok: true });
    }
    if (url.pathname === '/clan') {
      const wk = semanaPY(), ini = Date.parse(wk + 'T03:00:00Z'), [j, e, cambio] = await clanOp(st, await req.json(), v => v.wk === wk && !v.su ? subio(v, v.xw, ini) : 0);
      if (cambio) this.rk = null; if (j.pedido && j.lid) { const l = j.lid, t = j.tag; delete j.lid; this.state.waitUntil(this.pushA({ u: l, tipo: 'inv', tit: CLAN_PED.map(() => 'Hostile Zone'), txt: CLAN_PED.map(x => x.replace('#', t)), url: '/fps/', tag: 'clan' }).catch(() => {})); }
      return json(j, e);
    }
    if (url.pathname === '/clan-de') { const id = url.searchParams.get('id') || ((await st.get('u:' + url.searchParams.get('u'))) || {}).cl, c = id && await st.get('cl:' + id); return json(c ? { tag: c.tag, lid: c.lid } : {}); }
    if (url.pathname === '/clan-borrar') { const d = await req.json(), ok = await clanBorrar(st, String(d.id || '').toLowerCase()); this.rk = null; return json({ ok }, ok ? 200 : 404); }
    if (url.pathname === '/clanes') { // ordenados por la experiencia de la semana de sus miembros
      if (!this.rk || Date.now() - this.rk.t > 60000) await this.fetch(new Request('https://registro/ranking'));
      const q = (url.searchParams.get('q') || '').toLowerCase().trim(), l = q ? this.rk.clanes.filter(c => c.tag.toLowerCase().startsWith(q) || c.nom.toLowerCase().includes(q)) : this.rk.clanes; return json({ ok: true, total: this.rk.clanes.length, clanes: l.slice(0, 50) });
    }
    if (url.pathname === '/baja') { // cuenta borrada: sale de la lista y se borran sus dispositivos. Las ventas quedan como registro contable
      const d = await req.json(); await clanBaja(st, d.u); this.rk = null; await st.delete('u:' + d.u);
      for (;;) { const m = await st.list({ prefix: 'pu:' + d.u + ':', limit: 50 }); if (!m.size) break; for (const kk of m.keys()) { await st.delete('ps:' + kk.split(':')[2]); await st.delete(kk); } }
      return json({ ok: true });
    }
    if (url.pathname === '/rep-poner') { const d = await req.json(); await st.put('rep:' + String(Date.now()).padStart(14, '0') + hex(crypto.getRandomValues(new Uint8Array(3))), { t: Date.now(), de: d.de, a: d.a, mot: d.mot, sala: d.sala || '', est: 0 }); return json({ ok: true }); }
    if (url.pathname === '/rep-lista') {
      const m = await st.list({ prefix: 'rep:', reverse: true, limit: 200 }), cu = {};
      for (const v of m.values()) if (v.de !== 'sistema') (cu[v.a] = cu[v.a] || new Set()).add(v.de);
      return json({ ok: true, reps: [...m].map(([k, v]) => ({ k: k.slice(4), ...v, n: cu[v.a] ? cu[v.a].size : 0 })) });
    }
    if (url.pathname === '/rep-cerrar') { const d = await req.json(), k = 'rep:' + d.k, v = await st.get(k); if (!v) return json({ error: 'no existe' }, 404); v.est = d.abrir ? 0 : 1; v.por = d.por; v.tc = Date.now(); await st.put(k, v); return json({ ok: true }); }
    if (url.pathname === '/rep-limpiar') { // los reportes se guardan 12 meses
      const m = await st.list({ prefix: 'rep:', end: 'rep:' + String(Date.now() - 365 * 864e5).padStart(14, '0'), limit: 100 }); for (const k of m.keys()) await st.delete(k); return json({ ok: true, n: m.size });
    }
    if (url.pathname === '/regalo-num') { const k = 'rgn:' + String((await req.json()).id || ''), n = ((await st.get(k)) | 0) + 1; await st.put(k, n); return json({ ok: true, n }); } // número de orden de cada regalo entregado
    if (url.pathname === '/push-clave') return json({ ok: true, pub: (await this.vapid()).pub });
    if (url.pathname === '/push-alta') {
      const d = await req.json(), k = (await sha256hex(d.ep)).slice(0, 32), v0 = await st.get('ps:' + k);
      if (v0 && v0.u && v0.u !== d.u) await st.delete('pu:' + v0.u + ':' + k);
      await st.put('ps:' + k, { ep: d.ep, p256: d.p256, auth: d.auth, u: d.u || '', id: d.id | 0, tz: d.tz | 0, pr: d.pr || {}, t: Date.now(), f: 0, ult: (v0 && v0.ult) || '' });
      if (d.u) await st.put('pu:' + d.u + ':' + k, 1);
      return json({ ok: true });
    }
    if (url.pathname === '/push-baja') { const d = await req.json(), k = (await sha256hex(d.ep)).slice(0, 32), v0 = await st.get('ps:' + k); if (v0) { await st.delete('ps:' + k); if (v0.u) await st.delete('pu:' + v0.u + ':' + k); } return json({ ok: true }); }
    if (url.pathname === '/push-a') { // a los dispositivos de una cuenta (invitaciones)
      const n = await this.pushA(await req.json());
      return json({ ok: true, n });
    }
    if (url.pathname === '/push-todos') {
      const d = await req.json(), c = (await st.get('cola')) || [];
      if (c.length < 30) { c.push({ id: Date.now(), tipo: d.tipo, h: d.h | 0, tit: d.tit || '', txt: d.txt || '', url: d.url || '/fps/', cur: '' }); await st.put('cola', c); }
      await st.setAlarm(Date.now() + 200); return json({ ok: true });
    }
    if (url.pathname === '/push-estado') {
      let n = 0, cu = 0, cur; const idi = [0, 0, 0, 0, 0, 0], pr = { inv: 0, nov: 0, dia: 0 }; let nuevos = 0; const sem = Date.now() - 7 * 864e5;
      for (;;) { const m = await st.list(cur ? { prefix: 'ps:', limit: 1000, startAfter: cur } : { prefix: 'ps:', limit: 1000 }); for (const [kk, v] of m) { n++; if (v.u) cu++; idi[v.id | 0] = (idi[v.id | 0] || 0) + 1; for (const q in pr) if (!v.pr || v.pr[q] !== false) pr[q]++; if (v.t > sem) nuevos++; cur = kk; } if (m.size < 1000) break; }
      const dias = []; for (let i = 6; i >= 0; i--) dias.push(diaPY(Date.now() - i * 864e5));
      const dd = await st.get(dias.map(d => 'dia:' + d)), T = (await st.get('tot')) || {};
      return json({ ok: true, dispositivos: n, conCuenta: cu, nuevos, idiomas: idi, prefs: pr, total: { dia: T.pdia | 0, inv: T.pinv | 0, nov: T.pnov | 0 },
        dias: dias.map(d => { const x = dd.get('dia:' + d) || {}; return { day: d, dia: x.pdia | 0, inv: x.pinv | 0, nov: x.pnov | 0 }; }),
        horas: Object.keys(RECORD).map(h => ({ h: +h, sinJugar: !!RECORD[h].sinJugar, tit: RECORD[h].tit[0], txt: RECORD[h].txt[0] })),
        log: (await st.get('plog')) || [], enCola: ((await st.get('cola')) || []).length });
    }
    if (url.pathname === '/ev') {
      const e = await req.json(), dia = diaPY(), k = 'dia:' + dia;
      const D = (await st.get(k)) || {}, T = (await st.get('tot')) || { desde: dia };
      const mas = (c, n) => { n = +n || 0; D[c] = (D[c] || 0) + n; T[c] = (T[c] || 0) + n; };
      const U = (await st.get('u:' + e.u)) || { creado: Date.now() }; let cu = false;
      if (e.tipo === 'juego' || e.tipo === 'compra') { if (U.visto !== dia) { U.visto = dia; cu = true; mas('act', 1); } }
      if (e.tipo === 'juego') { mas('pj', e.pj | 0); mas('bt', e.bt | 0); if (e.pj > 0 && !U.jugo) { U.jugo = 1; cu = true; }
        if (e.xp != null) { // para el ranking: experiencia total y la que tenía al empezar la semana
          const wk = semanaPY(), xp = Math.max(0, e.xp | 0), oc = e.oc ? 1 : 0;
          const mk = mesPY();
          if (U.xp == null || U.wk !== wk) { if (U.xp != null && U.wk) U.pw = { wk: U.wk, g: subio(U, U.xw, Date.parse(U.wk + 'T03:00:00Z')) }; U.xw = U.xp == null ? xp : U.xp; U.wk = wk; cu = true; }
          if (U.xp == null || U.mk !== mk) { if (U.xp != null && U.mk) U.pm = { mk: U.mk, g: subio(U, U.xm, iniMesPY(U.mk)) }; U.xm = U.xp == null ? xp : U.xp; U.mk = mk; cu = true; }
          if (U.xp !== xp || (U.oc | 0) !== oc || !U.n) { U.xp = xp; U.oc = oc; U.n = e.u; cu = true; this.rk = null; }
        } }
      else if (e.tipo === 'venta') { mas('usd', e.usd); mas('paq', 1); mas('hcV', e.hc); }
      else if (e.tipo === 'reembolso') { mas('usd', e.usd); mas('reemb', 1); mas('hcV', e.hc); }
      else if (e.tipo === 'compra') { mas('comp', 1); mas('hcG', e.hc); const s = (await st.get('sk')) || {}; s[e.det] = (s[e.det] || 0) + 1; await st.put('sk', s); if (!U.compro) { U.compro = 1; cu = true; } }
      else if (e.tipo === 'regalo') mas('hcA', e.hc);
      else return json({ error: 'tipo' }, 400);
      if (e.tipo !== 'juego') { const m = (await st.get('movs')) || []; m.unshift({ t: Date.now(), tipo: e.tipo, u: e.u, det: String(e.det || '').slice(0, 40), usd: +e.usd || 0, hc: e.hc | 0 }); await st.put('movs', m.slice(0, 200)); }
      await st.put(k, D); await st.put('tot', T); if (cu) await st.put('u:' + e.u, U);
      if (e.tipo === 'venta') this.state.waitUntil(this.avisarAdm('venta', 'Venta: US$ ' + (+e.usd).toFixed(2), e.u + ' compró ' + e.hc + ' Hostile Coins', 'adm-venta-' + Date.now()));
      else if (e.tipo === 'reembolso') this.state.waitUntil(this.avisarAdm('venta', 'Reembolso: US$ ' + Math.abs(+e.usd).toFixed(2), e.u + ' · ' + e.hc + ' Hostile Coins', 'adm-venta-' + Date.now()));
      else if (e.tipo === 'compra') this.state.waitUntil(this.avisarAdm('compra', e.det.startsWith('pase_') ? 'Pase de temporada vendido' : 'Skin comprada', e.u + ' gastó ' + e.hc + ' HC en ' + e.det));
      return json({ ok: true });
    }
    if (url.pathname === '/movs') { const tp = url.searchParams.get('tipo'); const m = (await st.get('movs')) || []; return json({ ok: true, movs: (tp ? m.filter(x => x.tipo === tp) : m).slice(0, 100) }); }
    if (url.pathname === '/rk-susp') { const d = await req.json(), U = await st.get('u:' + d.u); if (U) { if (d.s) U.su = 1; else delete U.su; await st.put('u:' + d.u, U); this.rk = null; } return json({ ok: true }); }
    if (url.pathname === '/ranking') { // se arma como mucho una vez por minuto
      const ahora = Date.now(), wk = semanaPY(), mk = mesPY();
      if (!this.rk || ahora - this.rk.t > 60000 || this.rk.wk !== wk || this.rk.mk !== mk) {
        const camp = await this.cerrarRanking();
        const l = [], ini = finSemanaPY() - 7 * 864e5; let cur;
        for (;;) { const m = await st.list(cur ? { prefix: 'u:', limit: 1000, startAfter: cur } : { prefix: 'u:', limit: 1000 }); for (const [kk, v] of m) { cur = kk; if (v.xp > 0 && !v.su) l.push({ u: kk.slice(2), xp: v.xp, a: v.wk === wk ? 1 : 0, g: v.wk === wk ? subio(v, v.xw, ini) : 0, am: v.mk === mk ? 1 : 0, gm: v.mk === mk ? subio(v, v.xm, iniMesPY(mk)) : 0, oc: v.oc | 0, cl: v.cl || '' }); } if (m.size < 1000) break; }
        const tot = l.slice().sort((a, b) => b.xp - a.xp), sem = l.filter(x => x.a).sort((a, b) => b.g - a.g || b.xp - a.xp);
        const mes = l.filter(x => x.am).sort((a, b) => b.gm - a.gm || b.xp - a.xp), ocu = new Set(l.filter(x => x.oc).map(x => x.u));
        const clanes = [], CP = {}, SG = {}; for (const x of l) if (x.cl) CP[x.cl] = (CP[x.cl] || 0) + x.g;
        { let cc; for (;;) { const m = await st.list(cc ? { prefix: 'cl:', limit: 1000, startAfter: cc } : { prefix: 'cl:', limit: 1000 }); for (const [kk, c] of m) { cc = kk; SG[c.id] = c.tag; clanes.push({ id: c.id, tag: c.tag, nom: c.nom, e: c.e, n: c.mi.length, max: CLAN_MAX, ab: c.ab ? 1 : 0, g: CP[c.id] || 0 }); } if (m.size < 1000) break; } }
        clanes.sort((a, b) => b.g - a.g || b.n - a.n); for (const x of l) x.cl = SG[x.cl] || '';
        this.rk = { clanes, t: ahora, wk, mk, tot, sem, mes, camp: (camp || []).filter(c => !ocu.has(c.u)) };
      }
      const yo = String(url.searchParams.get('u') || ''), ver = (x, i) => ({ p: i + 1, c: x.oc ? '' : x.cl, u: x.oc && x.u !== yo ? '' : x.u, xp: x.xp, g: x.g }), verM = (x, i) => ({ p: i + 1, c: x.oc ? '' : x.cl, u: x.oc && x.u !== yo ? '' : x.u, xp: x.xp, g: x.gm }), R = this.rk;
      const mio = a => { const i = yo ? a.findIndex(x => x.u === yo) : -1; return i < 0 ? null : ver(a[i], i); };
      return json({ ok: true, jugadores: R.tot.length, total: R.tot.slice(0, 50).map(ver), semana: R.sem.slice(0, 50).map(ver), mes: R.mes.slice(0, 50).map(verM), yo: yo ? { total: mio(R.tot), semana: mio(R.sem), mes: (i => i < 0 ? null : verM(R.mes[i], i))(R.mes.findIndex(x => x.u === yo)) } : null, hasta: finSemanaPY(), hastaMes: finMesPY(), campeones: R.camp });
    }
    if (url.pathname === '/resumen') {
      const us = []; let cur;
      for (;;) { const m = await st.list(cur ? { prefix: 'u:', limit: 1000, startAfter: cur } : { prefix: 'u:', limit: 1000 }); for (const [kk, v] of m) { us.push(v); cur = kk; } if (m.size < 1000) break; }
      const hoy = diaPY(), dias = []; for (let i = 13; i >= 0; i--) dias.push(diaPY(Date.now() - i * 864e5));
      const sem = dias[7], altas = {}; let aSem = 0, vSem = 0, vHoy = 0, jug = 0, compr = 0;
      for (const v of us) { const dc = diaPY(v.creado || 0); altas[dc] = (altas[dc] || 0) + 1; if (dc >= sem) aSem++; if (v.visto && v.visto >= sem) vSem++; if (v.visto === hoy) vHoy++; if (v.jugo) jug++; if (v.compro) compr++; }
      const dd = await st.get(dias.map(d => 'dia:' + d)), T = (await st.get('tot')) || {}, s = (await st.get('sk')) || {};
      const fila = dias.map(d => ({ day: d, altas: altas[d] || 0, ...(dd.get('dia:' + d) || {}) }));
      const suma = c => fila.slice(7).reduce((a, x) => a + (x[c] || 0), 0);
      return json({ ok: true, hoy, cuentas: { total: us.length, hoy: altas[hoy] || 0, semana: aSem }, activos: { hoy: vHoy, semana: vSem }, jugaron: jug, compradores: compr, tot: T,
        semana: { usd: suma('usd'), pj: suma('pj'), paq: suma('paq') }, dias: fila, top: Object.entries(s).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([item, n]) => ({ item, n })), novedades: ((await st.get('nov')) || []).length });
    }
    if (url.pathname === '/nov') return json({ ok: true, nov: (await st.get('nov')) || [] });
    if (url.pathname === '/nov-poner') { const d = await req.json(); const l = (await st.get('nov')) || []; l.unshift({ id: Date.now(), tit: d.tit, txt: d.txt }); await st.put('nov', l.slice(0, 20)); return json({ ok: true, nov: l.slice(0, 20) }); }
    if (url.pathname === '/nov-borrar') { const d = await req.json(); const l = ((await st.get('nov')) || []).filter(x => x.id !== d.id); await st.put('nov', l); return json({ ok: true, nov: l }); }
    if (url.pathname === '/lista') {
      const q = (url.searchParams.get('q') || '').toLowerCase().replace(/[^a-z0-9_.]/g, '');
      const m = await st.list({ prefix: 'u:' + q, limit: 50 });
      return json({ ok: true, usuarios: [...m].map(([k, v]) => ({ usuario: k.slice(2), creado: v.creado })), total: (await st.get('n')) || null });
    }
    return json({ error: 'no encontrado' }, 404);
  }
}

// ───────── Panel de administración
async function esAdmin(req, env) {
  const usuario = (req.headers.get('x-usuario') || '').toLowerCase();
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const admins = String(env.ADMINS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
  if (!usuario || !admins.includes(usuario)) return false;
  const r = await cuenta(env, usuario).fetch(new Request('https://cuenta/verificar', { headers: { 'x-tok': tok } }));
  return (await r.json()).ok === true;
}
async function admin(ruta, req, env, url) {
  if (ruta === '/admin' || ruta === '/admin/') return new Response(PANEL, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline'; connect-src 'self'" } });
  if (ruta === '/admin/api/soy') {
    const usuario = (req.headers.get('x-usuario') || '').toLowerCase();
    const admins = String(env.ADMINS || '').toLowerCase().split(',').map(x => x.trim());
    return json({ ok: admins.includes(usuario) && await esAdmin(req, env) });
  }
  if (!(await esAdmin(req, env))) return json({ error: 'sin permiso' }, 403);
  if (ruta === '/admin/api/usuarios') return registro(env).fetch(new Request('https://registro/lista?q=' + encodeURIComponent(url.searchParams.get('q') || '')));
  if (ruta === '/admin/api/resumen') {
    const [a, b] = await Promise.all([registro(env).fetch(new Request('https://registro/resumen')), env.LOBBY.get(env.LOBBY.idFromName('global')).fetch(new Request('https://lobby/estado'))]);
    return json({ ...(await a.json()), online: await b.json(), tienda: !!(env.TEBEX_TOKEN && env.TEBEX_PRIVADA), packs: PACKS });
  }
  if (ruta === '/admin/api/movimientos') return registro(env).fetch(new Request('https://registro/movs?tipo=' + encodeURIComponent(url.searchParams.get('tipo') || '')));
  if (ruta === '/admin/api/novedades') {
    if (req.method !== 'POST') return registro(env).fetch(new Request('https://registro/nov'));
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
    if (d.borrar) return registro(env).fetch(new Request('https://registro/nov-borrar', { method: 'POST', body: JSON.stringify({ id: +d.borrar }) }));
    const tit = limpio(d.tit, 60), txt = limpio(d.txt, 400);
    if (!tit || !txt) return json({ error: 'falta el título o el texto' }, 400);
    if (d.avisar !== false) await registro(env).fetch(new Request('https://registro/push-todos', { method: 'POST', body: JSON.stringify({ tipo: 'nov', tit, txt }) })).catch(() => {});
    return registro(env).fetch(new Request('https://registro/nov-poner', { method: 'POST', body: JSON.stringify({ tit, txt }) }));
  }
  if (ruta === '/admin/api/push') {
    if (req.method !== 'POST') return registro(env).fetch(new Request('https://registro/push-estado'));
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
    const tit = limpio(d.tit, 60), txt = limpio(d.txt, 180); if (!tit || !txt) return json({ error: 'falta el título o el texto' }, 400);
    return registro(env).fetch(new Request('https://registro/push-todos', { method: 'POST', body: JSON.stringify({ tipo: 'nov', tit, txt }) }));
  }
  if (ruta === '/admin/api/metricas') return registro(env).fetch(new Request('https://registro/met-resumen'));
  if (ruta === '/admin/api/avisosadm') return registro(env).fetch(new Request('https://registro/adm-prefs', req.method === 'POST' ? { method: 'POST', body: await req.text() } : undefined));
  if (ruta === '/admin/api/avisosprobar' && req.method === 'POST') return registro(env).fetch(new Request('https://registro/adm-probar', { method: 'POST', body: JSON.stringify({ u: (req.headers.get('x-usuario') || '').toLowerCase() }) }));
  if (ruta === '/admin/api/clanes') { if (req.method !== 'POST') return registro(env).fetch(new Request('https://registro/clanes?q=' + encodeURIComponent(url.searchParams.get('q') || ''))); let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); } return registro(env).fetch(new Request('https://registro/clan-borrar', { method: 'POST', body: JSON.stringify({ id: String(d.borrar || '') }) })); }
  if (ruta === '/admin/api/reportes') {
    if (req.method !== 'POST') return registro(env).fetch(new Request('https://registro/rep-lista'));
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
    return registro(env).fetch(new Request('https://registro/rep-cerrar', { method: 'POST', body: JSON.stringify({ k: String(d.k || '').slice(0, 30), abrir: d.abrir === true, por: (req.headers.get('x-usuario') || '').toLowerCase() }) }));
  }
  const u = String(url.searchParams.get('u') || '').toLowerCase();
  if (!/^[a-z0-9_.]{3,16}$/.test(u)) return json({ error: 'usuario inválido' }, 400);
  if (ruta === '/admin/api/usuario') return cuenta(env, u).fetch(new Request('https://cuenta/admin-info'));
  if (ruta === '/admin/api/medida' && req.method === 'POST') {
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
    if (esNombreAdmin(env, u) && d.que !== 'edad') return json({ error: 'es administrador' }, 403);
    if (d.que === 'borrar') { const r = await cuenta(env, u).fetch(new Request('https://cuenta/admin-borrar', { method: 'POST' })); if (r.ok) await registro(env).fetch(new Request('https://registro/baja', { method: 'POST', body: JSON.stringify({ u }) })); return r; }
    const rm = await cuenta(env, u).fetch(new Request('https://cuenta/admin-medida', { method: 'POST', body: JSON.stringify({ que: String(d.que || ''), dias: Math.max(0, Math.min(3650, d.dias | 0)), mot: limpio(d.mot, 40) }) }));
    if (rm.ok && (d.que === 'suspender' || d.que === 'levantar')) await registro(env).fetch(new Request('https://registro/rk-susp', { method: 'POST', body: JSON.stringify({ u, s: d.que === 'suspender' ? 1 : 0 }) })).catch(() => {}); // una cuenta suspendida sale del ranking
    return rm;
  }
  if (ruta === '/admin/api/billetera') return cuenta(env, u).fetch(new Request('https://cuenta/admin-bill'));
  if (ruta === '/admin/api/creditos' && req.method === 'POST') {
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
    const n = Math.trunc(+d.n || 0); if (!n || Math.abs(n) > 100000) return json({ error: 'cantidad inválida' }, 400);
    const quien = (req.headers.get('x-usuario') || '').toLowerCase();
    const r = await cuenta(env, u).fetch(new Request('https://cuenta/acreditar', { method: 'POST', body: JSON.stringify({ n, motivo: 'admin ' + quien }) }));
    const j = await r.json(); if (j.ok) await anotar(env, { tipo: 'regalo', u, det: quien, hc: n });
    return json(j, r.status);
  }
  if (ruta === '/admin/api/restablecer' && req.method === 'POST') return cuenta(env, u).fetch(new Request('https://cuenta/admin-reset', { method: 'POST' }));
  return json({ error: 'no encontrado' }, 404);
}

const PANEL = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Hostile Zone · Administración</title>
<link rel="icon" type="image/png" href="/fps/admin-192.png"><link rel="apple-touch-icon" sizes="180x180" href="/fps/admin-180.png"><link rel="manifest" href="/fps/admin.webmanifest">
<meta name="apple-mobile-web-app-title" content="HZ Admin"><meta name="application-name" content="HZ Admin"><meta name="theme-color" content="#141A26">
<link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@700;800;900&family=Saira:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--noche:#141A26;--marino:#1C2232;--peligro:#F26A1B;--crema:#F1E9D8;--acero:#A9B1C4;--linea:#2E3750}
*{box-sizing:border-box}body{margin:0;background:var(--noche);color:var(--crema);font-family:Saira,system-ui,sans-serif;min-height:100vh}
header{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--linea)}
.hz{width:42px;height:42px;border-radius:9px;background:var(--marino);position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none}
.hz i{position:absolute;left:0;right:0;height:6px;background:repeating-linear-gradient(-45deg,var(--peligro) 0 3px,var(--noche) 3px 6px)}.hz i:first-child{top:0}.hz i:last-child{bottom:0}
.hz b{font-family:"Saira Condensed",sans-serif;font-weight:900;font-size:20px;line-height:.85}
h1{margin:0;font-family:"Saira Condensed",sans-serif;font-weight:900;font-size:24px;letter-spacing:.02em}h1 span{color:var(--peligro)}
h1 small{display:block;font-size:12px;letter-spacing:.25em;color:var(--acero);font-weight:700}
main{max-width:760px;margin:0 auto;padding:20px}
#tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}#tabs button{flex:1;min-width:104px;padding:10px 4px;font-size:15px;letter-spacing:.02em;background:var(--marino);color:var(--acero);box-shadow:inset 0 -3px 0 var(--linea)}#tabs button.on{color:var(--crema);box-shadow:inset 0 -3px 0 var(--peligro)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px}.kpi{background:var(--marino);padding:12px 14px;box-shadow:inset 0 3px 0 var(--peligro)}.kpi span{display:block;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--acero)}.kpi b{display:block;font-family:"Saira Condensed",sans-serif;font-weight:900;font-size:34px;line-height:1.05}.kpi em{font-style:normal;font-size:13px;color:var(--acero)}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:7px 4px;border-bottom:1px solid var(--linea);text-align:left;vertical-align:top}th{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--acero);font-weight:600}.n{text-align:right;white-space:nowrap}
.bars{display:flex;align-items:flex-end;gap:3px;height:110px;margin-top:6px}.bars div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-width:0}.bars i{display:block;width:100%;background:var(--peligro);min-height:1px}.bars i.b{background:#5B8DEF}.bars i.g{background:#7be07b}.bars u{text-decoration:none;font-size:11px;color:var(--crema)}.bars small{font-size:10px;color:var(--acero);margin-top:3px}
.ley{font-size:12px;color:var(--acero);margin:4px 0 14px}.tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:1px 6px;background:var(--linea);color:var(--crema)}.tag.venta{background:#7be07b;color:var(--noche)}.tag.reembolso{background:#ff8a70;color:var(--noche)}.tag.compra{background:#5B8DEF;color:var(--noche)}.tag.regalo{background:var(--peligro);color:var(--noche)}
.seg{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.seg button{padding:7px 12px;font-size:14px;background:transparent;color:var(--acero);box-shadow:inset 0 0 0 1px var(--linea)}.seg button.on{color:var(--noche);background:var(--crema)}.vacio{color:var(--acero);font-size:14px;padding:6px 0}.arr{display:flex;justify-content:flex-end;margin-bottom:10px}
.caja{background:var(--marino);box-shadow:inset 3px 0 0 var(--peligro);padding:16px 18px;margin-bottom:16px}
h2{margin:0 0 10px;font-family:"Saira Condensed",sans-serif;font-weight:800;font-size:20px;text-transform:uppercase;letter-spacing:.04em}
p{margin:0 0 10px;color:var(--acero);font-size:14px}
label{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--acero);margin:8px 0 4px}
input,textarea{width:100%;background:var(--noche);border:1px solid var(--linea);color:inherit;font:inherit;padding:10px 12px}
.fila{display:flex;gap:8px;align-items:flex-end}.fila>*{flex:1}.fila button{flex:none}
button{font-family:"Saira Condensed",sans-serif;font-weight:800;font-size:16px;letter-spacing:.05em;text-transform:uppercase;border:0;cursor:pointer;padding:11px 18px;background:var(--peligro);color:var(--noche)}
button.sec{background:transparent;color:var(--crema);box-shadow:inset 0 0 0 1px var(--linea)}
button:disabled{opacity:.5;cursor:default}
.msg{min-height:20px;font-size:14px;margin-top:8px}.ok{color:#7be07b}.mal{color:#ff8a70}
#lista button{display:flex;justify-content:space-between;width:100%;background:var(--noche);color:var(--crema);text-transform:none;font-family:Saira,sans-serif;font-weight:600;font-size:15px;letter-spacing:0;margin-top:4px;box-shadow:inset 0 0 0 1px var(--linea)}
#lista small{color:var(--acero);font-weight:400}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0 0 14px}dt{color:var(--acero);font-size:13px}dd{margin:0;font-weight:600}
.oculto{display:none}
</style></head><body>
<header><div class="hz"><i></i><b>HZ</b><i></i></div><h1>HOSTILE <span>ZONE</span><small>ADMINISTRACIÓN</small></h1></header>
<main>
<section class="caja" id="entrar"><h2>Entrar</h2><p>Solo para administradores. Usá tu cuenta del juego.</p>
<label for="u">Usuario</label><input id="u" autocomplete="username" autocapitalize="none">
<label for="c">Contraseña</label><input id="c" type="password" autocomplete="current-password">
<div style="margin-top:12px"><button id="bEntrar">Entrar</button></div><div class="msg" id="mEntrar"></div></section>
<section class="oculto" id="panel">
<nav id="tabs"><button data-t="resumen" class="on">Resumen</button><button data-t="cuentas">Cuentas</button><button data-t="ventas">Ventas</button><button data-t="metricas">Métricas</button><button data-t="partidas">Partidas</button><button data-t="clanes">Clanes</button><button data-t="reportes">Reportes</button><button data-t="avisos">Avisos</button><button data-t="novedades">Novedades</button></nav>
<div class="arr"><button class="sec" id="bAct">Actualizar</button></div>
<div data-v="resumen" id="vResumen"></div><div data-v="ventas" id="vVentas" class="oculto"></div><div data-v="partidas" id="vPartidas" class="oculto"></div><div data-v="metricas" id="vMetricas" class="oculto"></div><div data-v="clanes" id="vClanes" class="oculto"></div><div data-v="reportes" id="vReportes" class="oculto"></div>
<div data-v="cuentas" class="oculto">
<div class="caja"><h2>Buscar cuenta</h2><div class="fila"><div><label for="q">Usuario o comienzo del usuario</label><input id="q" autocapitalize="none"></div><button id="bBuscar">Buscar</button></div><div id="lista"></div><div class="msg" id="mBuscar"></div></div>
<div class="caja oculto" id="ficha"><h2 id="fNombre"></h2><dl id="fDatos"></dl>
<p>Restablecer la contraseña cierra todas las sesiones de esta cuenta. La próxima contraseña que se use para entrar queda como la nueva. El progreso no se toca.</p>
<button id="bReset">Restablecer contraseña</button><div class="msg" id="mReset"></div>
<h2 style="margin-top:18px">Seguridad</h2><dl id="fSeg"></dl>
<div class="seg"><button data-m2="7">Suspender 7 días</button><button data-m2="30">Suspender 30 días</button><button data-m2="0">Suspender sin plazo</button><button data-m2="levantar">Levantar suspensión</button><button data-m2="ocultar">Ocultar o mostrar nombre</button><button data-m2="edad">Volver a pedir la edad</button><button data-m2="borrar">Borrar cuenta</button></div><div class="msg" id="mSeg"></div>
<h2 style="margin-top:18px">Hostile Coins</h2><dl id="fBill"></dl>
<p>Para regalar Hostile Coins o corregir una compra. Usá un número negativo para descontar.</p>
<div class="fila"><div><label for="nCred">Cantidad</label><input id="nCred" type="number" inputmode="numeric" placeholder="500"></div><button id="bCred">Dar Hostile Coins</button></div><div class="msg" id="mCred"></div></div>
</div><div data-v="novedades" class="oculto"><div class="caja"><h2>Novedades</h2><p>Lo que publiques acá aparece en la campanita del menú del juego. Se guardan las últimas 20.</p>
<label for="nTit">Título</label><input id="nTit" maxlength="60">
<label for="nTxt">Texto</label><textarea id="nTxt" maxlength="400" rows="3"></textarea>
<label style="display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--crema);margin-top:10px"><input type="checkbox" id="nAvisar" checked style="width:auto"> Mandarla también como aviso al celular</label>
<div style="margin-top:12px"><button id="bNov">Publicar novedad</button></div><div class="msg" id="mNov"></div><div id="nLista"></div></div>
</div>
<div data-v="avisos" class="oculto"><div class="caja"><h2>Avisos para vos</h2><p>Llegan al celular o a la PC donde tu cuenta administradora tenga activados los avisos del juego (la campanita del menú).</p><div id="aAdm"></div><div style="margin-top:12px"><button class="sec" id="bProbar">Mandarme uno de prueba</button></div><div class="msg" id="mAdm"></div></div><div id="vAvisos"></div>
<div class="caja"><h2>Mandar un aviso ahora</h2><p>Les llega al celular a todos los que tienen activadas las novedades, con el juego cerrado. No queda guardado como novedad.</p>
<label for="pTit">Título</label><input id="pTit" maxlength="60"><label for="pTxt">Texto</label><input id="pTxt" maxlength="180">
<div style="margin-top:12px"><button id="bPush">Mandar aviso</button></div><div class="msg" id="mPush"></div></div>
<div class="caja"><h2>Últimos envíos</h2><div id="pLog"></div></div></div>
<button class="sec" id="bSalir">Salir</button>
</section></main>
<script>
const $=i=>document.getElementById(i);let S=null,actual='';
// la sesión queda guardada en el dispositivo: solo se cierra con «Salir» o si el servidor dice que ya no vale
const guardarS=()=>{for(const a of['localStorage','sessionStorage'])try{window[a].setItem('hzAdmin',JSON.stringify(S));return}catch(e){}};
const cerrarS=()=>{S=null;for(const a of['localStorage','sessionStorage'])try{window[a].removeItem('hzAdmin')}catch(e){}ver(false)};
for(const a of['localStorage','sessionStorage'])try{S=S||JSON.parse(window[a].getItem('hzAdmin')||'null')}catch(e){}
{const h=new URLSearchParams(location.hash.slice(1));if(h.get('t')&&h.get('u')){S={u:h.get('u'),tok:h.get('t')};guardarS();history.replaceState(null,'',location.pathname)}}
const api=(r,o={})=>fetch('/hz-api'+r,{...o,headers:{...(o.headers||{}),'Authorization':'Bearer '+(S&&S.tok),'x-usuario':S&&S.u,'Content-Type':'application/json'}}).then(async x=>({st:x.status,j:await x.json().catch(()=>({}))}));
const fecha=t=>t?new Date(t).toLocaleString('es-PY'):'—';
function msg(id,t,ok){const m=$(id);m.textContent=t;m.className='msg '+(ok?'ok':'mal')}
let ver=function(p){$('entrar').classList.toggle('oculto',p);$('panel').classList.toggle('oculto',!p)};
let reint=0;
async function comprobar(){clearTimeout(reint);if(!S)return ver(false);const mia=S,r=await api('/admin/api/soy').catch(()=>({st:0,j:{}}));if(S!==mia)return;
  if(r.j.ok===true){guardarS();msg('mEntrar','',true);return ver(true)}
  if(r.st===200&&r.j.ok===false){cerrarS();msg('mEntrar','La sesión ya no vale, entrá de nuevo');return}
  ver(false);msg('mEntrar','No se pudo conectar. Tu sesión sigue guardada, reintentando…');reint=setTimeout(comprobar,5000)} // sin conexión o servidor caído: no se borra la sesión
$('bEntrar').onclick=async()=>{const u=$('u').value.trim().toLowerCase(),c=$('c').value;msg('mEntrar','Entrando…',true);
  const r=await fetch('/hz-api/cuenta/entrar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usuario:u,clave:c})});const j=await r.json().catch(()=>({}));
  if(!r.ok){msg('mEntrar',r.status===401?'Contraseña incorrecta':r.status===429?'Demasiados intentos, esperá unos minutos':'No se pudo entrar');return}
  $('c').value='';S={u:j.usuario,tok:j.token};const a=await api('/admin/api/soy');if(!a.j.ok){S=null;msg('mEntrar','Esta cuenta no es administradora');return}
  clearTimeout(reint);guardarS();msg('mEntrar','',true);ver(true)};
$('c').onkeydown=e=>{if(e.key==='Enter')$('bEntrar').click()};
async function buscar(){const q=$('q').value.trim().toLowerCase();$('lista').innerHTML='';msg('mBuscar','Buscando…',true);
  const r=await api('/admin/api/usuarios?q='+encodeURIComponent(q));if(r.st===403){cerrarS();return}
  const l=r.j.usuarios||[];if(/^[a-z0-9_.]{3,16}$/.test(q)&&!l.some(x=>x.usuario===q)){const d=await api('/admin/api/usuario?u='+q);if(d.j.ok)l.unshift({usuario:q,creado:d.j.creado})}
  msg('mBuscar',l.length?'':'No hay cuentas que coincidan',!!l.length);
  for(const x of l){const b=document.createElement('button');const n=document.createElement('span');n.textContent=x.usuario;const s=document.createElement('small');s.textContent='creada '+fecha(x.creado);b.append(n,s);b.onclick=()=>abrir(x.usuario);$('lista').append(b)}}
$('bBuscar').onclick=buscar;$('q').onkeydown=e=>{if(e.key==='Enter')buscar()};
async function abrir(u){actual=u;const r=await api('/admin/api/usuario?u='+encodeURIComponent(u));if(!r.j.ok)return;const d=r.j,R=d.resumen;
  $('ficha').classList.remove('oculto');$('fNombre').textContent=d.usuario;msg('mReset','',true);$('bReset').disabled=false;
  {const b=await api('/admin/api/billetera?u='+encodeURIComponent(u)),bl=$('fBill');bl.innerHTML='';const B=b.j||{};for(const[k,v]of[['Saldo',(B.creditos|0)+' HC'],['Skins premium',(B.premium||[]).join(', ')||'ninguna'],['Últimos movimientos',(B.movs||[]).map(m=>(m.n>0?'+':'')+m.n+' '+m.m).join(' · ')||'—']]){const t=document.createElement('dt');t.textContent=k;const e=document.createElement('dd');e.textContent=v;bl.append(t,e)}}
  pintarSeg(d);msg('mSeg','',true);const dl=$('fDatos');dl.innerHTML='';for(const[k,v]of[['Creada',fecha(d.creado)],['Último guardado',fecha(d.act)],['Contraseña',d.sinClave?'Restablecida, espera una nueva ('+fecha(d.restablecida)+')':'Activa'],['Nivel',R.nivel],['Experiencia',R.xp],['Mejor racha',R.racha+' días'],['Bajas',R.bajas+' ('+R.cabezas+' a la cabeza)'],['Partidas',R.partidas+' ('+R.ganadas+' ganadas)'],['Logros',R.logros]]){const t=document.createElement('dt');t.textContent=k;const e=document.createElement('dd');e.textContent=v;dl.append(t,e)}}
function pintarSeg(d){const dl=$('fSeg');dl.innerHTML='';for(const[k,v]of[['Edad declarada',d.edad],['Suspensión',d.susp?(d.susp.hasta?'hasta el '+fecha(d.susp.hasta):'sin plazo')+(d.susp.mot==='edad'?' · declaró menos de 13 años':''):'no'],['Nombre',d.oculto?'oculto (se ve «Jugador»)':d.nombreMal?'no cumple las reglas: se ve «Jugador»':'visible']]){const t=document.createElement('dt'),e=document.createElement('dd');t.textContent=k;e.textContent=v;dl.append(t,e)}}
document.querySelectorAll('[data-m2]').forEach(b=>b.onclick=async()=>{const m=b.dataset.m2,n=/^\\d+$/.test(m);if(!actual)return;if(!confirm(b.textContent+' · '+actual+(m==='borrar'?'. Se borran su progreso, sus skins y sus Hostile Coins. No se puede deshacer.':'')+' ¿Seguro?'))return;
  const r=await api('/admin/api/medida?u='+encodeURIComponent(actual),{method:'POST',body:JSON.stringify(n?{que:'suspender',dias:+m}:{que:m})});if(!r.j.ok){msg('mSeg',r.j.error==='es administrador'?'No se puede con una cuenta administradora':'No se pudo');return}
  if(m==='borrar'){$('ficha').classList.add('oculto');msg('mBuscar','Cuenta '+actual+' borrada',true);actual='';return}await abrir(actual);msg('mSeg','Listo',true)});
$('bReset').onclick=async()=>{if(!actual||!confirm('¿Restablecer la contraseña de '+actual+'? Se cierran sus sesiones y la próxima contraseña que use queda como la nueva.'))return;
  $('bReset').disabled=true;const r=await api('/admin/api/restablecer?u='+encodeURIComponent(actual),{method:'POST'});
  if(r.j.ok){const u=actual;await abrir(u);$('bReset').disabled=true;msg('mReset','Listo. Avisale a '+u+' que entre con la contraseña nueva que quiera.',true)}else{msg('mReset','No se pudo restablecer');$('bReset').disabled=false}};
$('bCred').onclick=async()=>{const n=Math.trunc(+$('nCred').value||0);if(!actual||!n)return;if(!confirm((n>0?'¿Dar ':'¿Descontar ')+Math.abs(n)+' HC a '+actual+'?'))return;
  const r=await api('/admin/api/creditos?u='+encodeURIComponent(actual),{method:'POST',body:JSON.stringify({n})});if(r.j.ok){$('nCred').value='';await abrir(actual);msg('mCred','Listo. Saldo: '+r.j.creditos+' HC',true)}else msg('mCred','No se pudo')};
$('bSalir').onclick=cerrarS;
function pintarNov(l){const c=$('nLista');c.innerHTML='';for(const x of l||[]){const d=document.createElement('dl'),a=document.createElement('dt'),b=document.createElement('dd'),q=document.createElement('button');a.textContent=fecha(x.id);b.textContent=x.tit+' — '+x.txt;q.textContent='Borrar';q.className='sec';q.onclick=async()=>{if(!confirm('¿Borrar esta novedad?'))return;const r=await api('/admin/api/novedades',{method:'POST',body:JSON.stringify({borrar:x.id})});if(r.j.ok)pintarNov(r.j.nov)};d.style.marginTop='12px';d.append(a,b);c.append(d,q)}}
async function cargarPush(){const r=await api('/admin/api/push');if(!r.j||!r.j.ok){$('vAvisos').innerHTML='<div class="caja vacio">No se pudo leer el estado de los avisos.</div>';return}const A=r.j,h=A.dias[A.dias.length-1]||{},s7=c=>A.dias.reduce((a,x)=>a+(x[c]||0),0),NI=['Español','Inglés','Alemán','Italiano','Chino','Japonés'];
  $('vAvisos').innerHTML='<div class="kpis"><div class="kpi"><span>Dispositivos</span><b>'+num(A.dispositivos)+'</b><em>'+num(A.conCuenta)+' con cuenta · +'+num(A.nuevos)+' en 7 días</em></div>'
   +'<div class="kpi"><span>Enviados hoy</span><b>'+num(h.dia+h.inv+h.nov)+'</b><em>'+num(h.dia)+' recordatorios · '+num(h.inv)+' invitaciones · '+num(h.nov)+' novedades</em></div>'
   +'<div class="kpi"><span>Últimos 7 días</span><b>'+num(s7('dia')+s7('inv')+s7('nov'))+'</b><em>'+num(s7('dia'))+' recordatorios · '+num(s7('inv'))+' invitaciones · '+num(s7('nov'))+' novedades</em></div>'
   +'<div class="kpi"><span>Desde el inicio</span><b>'+num(A.total.dia+A.total.inv+A.total.nov)+'</b><em>'+(A.enCola?num(A.enCola)+' envíos en curso':'nada en curso')+'</em></div></div>'
   +(A.dispositivos?'':'<div class="caja"><p style="margin:0;color:var(--crema)">Todavía ningún dispositivo activó los avisos, por eso no sale ninguno. Cada jugador los prende desde la campanita del menú, en «Avisos en este dispositivo». En iPhone hace falta tener el juego en la pantalla de inicio.</p></div>')
   +'<div class="caja"><h2>Recordatorios automáticos</h2><p>Salen solos cada día, a la hora local de cada jugador y en su idioma.</p><table><tr><th>Hora</th><th>Aviso</th><th>A quién</th></tr>'+A.horas.map(x=>'<tr><td><b>'+x.h+' hs</b></td><td>'+esc(x.tit)+'<br><small>'+esc(x.txt)+'</small></td><td>'+(x.sinJugar?'Solo a quien no jugó hoy':'A todos')+'</td></tr>').join('')+'</table></div>'
   +'<div class="caja" style="overflow-x:auto"><h2>Enviados por día</h2><table><tr><th>Día</th><th class="n">Record.</th><th class="n">Invit.</th><th class="n">Noved.</th></tr>'+A.dias.slice().reverse().map(d=>'<tr><td>'+dm(d.day)+'</td><td class="n">'+num(d.dia)+'</td><td class="n">'+num(d.inv)+'</td><td class="n">'+num(d.nov)+'</td></tr>').join('')+'</table></div>'
   +'<div class="caja"><h2>Quiénes los tienen activados</h2><table><tr><th>Aceptan</th><th class="n">Dispositivos</th></tr><tr><td>Invitaciones a salas</td><td class="n">'+num(A.prefs.inv)+'</td></tr><tr><td>Novedades del juego</td><td class="n">'+num(A.prefs.nov)+'</td></tr><tr><td>Recordatorios del día</td><td class="n">'+num(A.prefs.dia)+'</td></tr></table><table style="margin-top:12px"><tr><th>Idioma</th><th class="n">Dispositivos</th></tr>'+A.idiomas.map((n,i)=>n?'<tr><td>'+NI[i]+'</td><td class="n">'+num(n)+'</td></tr>':'').join('')+'</table></div>';
  const c=$('pLog');c.innerHTML=(A.log||[]).length?'':'<div class="vacio">Todavía no se envió ninguno.</div>';for(const x of A.log||[]){const d=document.createElement('dl'),a=document.createElement('dt'),b=document.createElement('dd');a.textContent=fecha(x.t);b.textContent=(x.auto?x.tit:x.tit+' — '+x.txt)+' · llegó a '+x.ok;d.style.marginTop='10px';d.append(a,b);c.append(d)}}
async function cargarAdm(){const r=await api('/admin/api/avisosadm'),P=r.j&&r.j.prefs,c=$('aAdm');c.innerHTML='';if(!P)return;for(const[k,t]of[['alta','Cuentas nuevas'],['venta','Ventas y reembolsos en US$'],['compra','Skins y pases comprados con Hostile Coins'],['dia','Resumen de cada mañana a las 9 (lunes, también la semana; día 1, también el mes)']]){const l=document.createElement('label'),i=document.createElement('input');l.style.cssText='display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--crema)';i.type='checkbox';i.style.width='auto';i.checked=P[k];i.onchange=async()=>{P[k]=i.checked;const q=await api('/admin/api/avisosadm',{method:'POST',body:JSON.stringify(P)});msg('mAdm',q.j.ok?'Guardado':'No se pudo guardar',q.j.ok)};l.append(i,t);c.append(l)}}
$('bProbar').onclick=async()=>{const r=await api('/admin/api/avisosprobar',{method:'POST'});msg('mAdm',r.j.n?'Enviado a '+r.j.n+(r.j.n===1?' dispositivo':' dispositivos'):'Tu cuenta no tiene ningún dispositivo con los avisos activados. Prendelos desde la campanita del menú del juego.',!!r.j.n)};
$('bPush').onclick=async()=>{const tit=$('pTit').value.trim(),txt=$('pTxt').value.trim();if(!tit||!txt){msg('mPush','Falta el título o el texto');return}if(!confirm('¿Mandar este aviso al celular de todos los que los tienen activados?'))return;const r=await api('/admin/api/push',{method:'POST',body:JSON.stringify({tit,txt})});if(r.j.ok){$('pTit').value='';$('pTxt').value='';msg('mPush','Enviándose…',true);setTimeout(cargarPush,3000)}else msg('mPush',r.j.error||'No se pudo mandar')};
async function cargarNov(){const r=await api('/admin/api/novedades');if(r.j.ok)pintarNov(r.j.nov)}
$('bNov').onclick=async()=>{const tit=$('nTit').value.trim(),txt=$('nTxt').value.trim();if(!tit||!txt){msg('mNov','Falta el título o el texto');return}if(!confirm('¿Publicar esta novedad para todos los jugadores?'))return;
  const r=await api('/admin/api/novedades',{method:'POST',body:JSON.stringify({tit,txt,avisar:$('nAvisar').checked})});if(r.j.ok){setTimeout(cargarPush,2500);$('nTit').value='';$('nTxt').value='';pintarNov(r.j.nov);msg('mNov','Publicada',true)}else msg('mNov',r.j.error||'No se pudo publicar')};
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=x=>Math.round(+x||0).toLocaleString('es-PY'),usd=x=>'US$ '+(+x||0).toLocaleString('es-PY',{minimumFractionDigits:2,maximumFractionDigits:2});
const dm=d=>{const p=d.split('-');return +p[2]+'/'+ +p[1]};
const item=k=>{const m=String(k).match(/^(a|p)_[a-z]+_(.+)$/);return m?(m[2].charAt(0).toUpperCase()+m[2].slice(1))+(m[1]==='a'?' · arma':' · personaje'):k};
function barras(dias,c,cl){const mx=Math.max(1,...dias.map(d=>+d[c]||0));return '<div class="bars">'+dias.map(d=>{const v=+d[c]||0;return '<div title="'+esc(d.day)+': '+v+'"><u>'+(v?(c==='usd'?Math.round(v):v):'')+'</u><i class="'+cl+'" style="height:'+(v/mx*78)+'%"></i><small>'+ +d.day.slice(8)+'</small></div>'}).join('')+'</div>'}
let R=null,tab='resumen',tipoMov='';
async function traer(){const r=await api('/admin/api/resumen');if(r.st===403){cerrarS();return null}R=r.j&&r.j.ok?r.j:null;return R}
function pintarResumen(){const c=$('vResumen');if(!R){c.innerHTML='<div class="caja vacio">No se pudo leer el resumen.</div>';return}const T=R.tot||{},enB=(T.hcV||0)+(T.hcA||0)-(T.hcG||0);
  c.innerHTML='<div class="kpis"><div class="kpi"><span>Cuentas</span><b>'+num(R.cuentas.total)+'</b><em>+'+num(R.cuentas.hoy)+' hoy · +'+num(R.cuentas.semana)+' en 7 días</em></div>'
   +'<div class="kpi"><span>Activos hoy</span><b>'+num(R.activos.hoy)+'</b><em>'+num(R.activos.semana)+' en 7 días · '+num(R.online.jugadores)+' online ahora</em></div>'
   +'<div class="kpi"><span>Ventas</span><b>'+usd(T.usd)+'</b><em>'+num(T.paq)+' paquetes · '+usd(R.semana.usd)+' en 7 días</em></div>'
   +'<div class="kpi"><span>Compras de skins</span><b>'+num(T.comp)+'</b><em>'+num(R.compradores)+(R.compradores===1?' persona · ':' personas · ')+num(T.hcG)+' HC</em></div></div>'
   +'<div class="caja"><h2>Últimos 14 días</h2>'+barras(R.dias,'altas','')+'<div class="ley">Cuentas nuevas por día</div>'+barras(R.dias,'act','b')+'<div class="ley">Cuentas activas por día</div>'+((T.usd||0)?barras(R.dias,'usd','g')+'<div class="ley">US$ vendidos por día</div>':'')+'</div>'
   +'<div class="caja"><h2>Hostile Coins</h2><table><tr><td>En las billeteras ahora</td><td class="n"><b>'+num(enB)+'</b></td></tr><tr><td>Vendidas en paquetes</td><td class="n">'+num(T.hcV)+'</td></tr><tr><td>Regaladas desde este panel</td><td class="n">'+num(T.hcA)+'</td></tr><tr><td>Gastadas en skins</td><td class="n">'+num(T.hcG)+'</td></tr><tr><td>Reembolsos</td><td class="n">'+num(T.reemb)+'</td></tr></table><p style="margin:10px 0 0">Pagos: '+(R.tienda?'Tebex configurado':'Tebex sin configurar')+(T.desde?' · se cuenta desde el '+dm(T.desde):' · el contador arranca con el primer movimiento')+'</p></div>'
   +'<div class="caja"><h2>Skins más compradas</h2>'+(R.top.length?'<table>'+R.top.map(t=>'<tr><td>'+esc(item(t.item))+'</td><td class="n"><b>'+num(t.n)+'</b></td></tr>').join('')+'</table>':'<div class="vacio">Todavía nadie compró skins.</div>')+'</div>'
   +'<div class="caja"><h2>Estado</h2><table><tr><td>Salas públicas abiertas ahora</td><td class="n">'+num(R.online.salas)+'</td></tr><tr><td>Jugadores en salas públicas</td><td class="n">'+num(R.online.jugadores)+'</td></tr><tr><td>Cuentas que jugaron al menos una partida</td><td class="n">'+num(R.jugaron)+'</td></tr><tr><td>Novedades publicadas</td><td class="n">'+num(R.novedades)+'</td></tr></table></div>'}
function pintarPartidas(){const c=$('vPartidas');if(!R){c.innerHTML='';return}const T=R.tot||{},h=R.dias[R.dias.length-1]||{};
  c.innerHTML='<div class="kpis"><div class="kpi"><span>Partidas jugadas</span><b>'+num(T.pj)+'</b><em>'+(T.desde?'desde el '+dm(T.desde):'el contador arranca con la primera partida')+'</em></div><div class="kpi"><span>Hoy</span><b>'+num(h.pj)+'</b><em>'+num(R.semana.pj)+' en 7 días</em></div><div class="kpi"><span>Personas que jugaron</span><b>'+num(R.jugaron)+'</b><em>cuentas con al menos una partida</em></div><div class="kpi"><span>Bajas</span><b>'+num(T.bt)+'</b><em>'+num(h.bt)+' hoy</em></div></div>'
   +'<div class="caja"><h2>Últimos 14 días</h2><table><tr><th>Día</th><th class="n">Partidas</th><th class="n">Bajas</th><th class="n">Activos</th><th class="n">Nuevas</th></tr>'+R.dias.slice().reverse().map(d=>'<tr><td>'+dm(d.day)+'</td><td class="n"><b>'+num(d.pj)+'</b></td><td class="n">'+num(d.bt)+'</td><td class="n">'+num(d.act)+'</td><td class="n">'+num(d.altas)+'</td></tr>').join('')+'</table><p style="margin:10px 0 0">Cuenta las partidas terminadas de jugadores con sesión iniciada, contra bots u online. Las de invitados no suman.</p></div>'}
async function pintarVentas(){const c=$('vVentas'),r=await api('/admin/api/movimientos?tipo='+tipoMov),l=r.j&&r.j.movs||[],N={venta:'Venta',reembolso:'Reembolso',compra:'Compra',regalo:'Regalo'};
  c.innerHTML='<div class="caja"><h2>Movimientos</h2><div class="seg">'+[['','Todo'],['venta','Ventas US$'],['compra','Compras de skins'],['regalo','Regalos'],['reembolso','Reembolsos']].map(x=>'<button data-m="'+x[0]+'" class="'+(tipoMov===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>'
   +(l.length?'<table><tr><th>Qué</th><th>Usuario</th><th class="n">HC</th></tr>'+l.map(m=>'<tr><td><span class="tag '+esc(m.tipo)+'">'+esc(N[m.tipo]||m.tipo)+'</span>'+(m.usd?' <b>'+usd(m.usd)+'</b>':'')+'<br><small>'+esc(m.tipo==='compra'?item(m.det):m.tipo==='regalo'?'por '+m.det:(R&&R.packs&&R.packs[m.det]?R.packs[m.det].creditos+' Hostile Coins':m.det))+' · '+esc(fecha(m.t))+'</small></td><td>'+esc(m.u)+'</td><td class="n" style="color:'+(m.hc<0||m.tipo==='compra'?'#ff8a70':'#7be07b')+'">'+(m.tipo==='compra'?'-':m.hc>0?'+':'')+num(m.hc)+'</td></tr>').join('')+'</table>':'<div class="vacio">Todavía no hay movimientos acá.</div>')+'</div>';
  c.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{tipoMov=b.dataset.m;pintarVentas()})}
const MOT={nombre:'Nombre ofensivo',acoso:'Acoso',menor:'Riesgo para un menor',trampas:'Trampas',otro:'Otro',edad:'Declaró menos de 13',clan:'Nombre de su clan'};
async function pintarReportes(){const c=$('vReportes'),r=await api('/admin/api/reportes'),l=(r.j&&r.j.reps||[]).sort((a,b)=>a.est-b.est||(b.mot==='menor')-(a.mot==='menor')||b.t-a.t),ab=l.filter(x=>!x.est).length;
  c.innerHTML='<div class="caja"><h2>Reportes</h2><p>'+(ab?ab+' sin revisar. ':'Nada sin revisar. ')+'Los de riesgo para un menor van primero: suspendé la cuenta, no borres nada y avisá al 147 (Fono Ayuda) o a la Fiscalía.</p>'+(l.length?'<table>'+l.map(x=>'<tr><td><span class="tag '+(x.est?'':'reembolso')+'">'+esc(MOT[x.mot]||x.mot)+'</span> <b>'+esc(x.a)+'</b>'+(x.n>1?' · '+x.n+' personas':'')+'<br><small>por '+esc(x.de)+(x.sala?' · sala '+esc(x.sala):'')+' · '+esc(fecha(x.t))+(x.est?' · revisado por '+esc(x.por):'')+'</small></td><td class="n"><button class="sec" data-ver="'+esc(x.a)+'">Ver</button> '+(x.est?'':'<button data-ok="'+esc(x.k)+'">Revisado</button>')+'</td></tr>').join('')+'</table>':'<div class="vacio">Todavía no hay reportes.</div>')+'</div>';
  c.querySelectorAll('[data-ver]').forEach(b=>b.onclick=async()=>{await mostrar('cuentas');await abrir(b.dataset.ver);$('ficha').scrollIntoView()});
  c.querySelectorAll('[data-ok]').forEach(b=>b.onclick=async()=>{b.disabled=true;await api('/admin/api/reportes',{method:'POST',body:JSON.stringify({k:b.dataset.ok})});pintarReportes()})}
const pct=x=>x?Math.round(x.p*100)+' %':'—',mins=s=>s?(s/60).toLocaleString('es-PY',{maximumFractionDigits:1})+' min':'—';
let perM='semana',perP='hoy';
const nomPais=(()=>{let D=null;try{D=new Intl.DisplayNames(['es'],{type:'region'})}catch(e){}return p=>{if(p==='ZZ')return 'Sin identificar';try{return D&&D.of(p)||p}catch(e){return p}}})(),bandera=p=>p==='ZZ'?'':String.fromCodePoint(...[...p].map(x=>127397+x.charCodeAt(0)))+' ';
async function pintarMetricas(){const c=$('vMetricas'),r=await api('/admin/api/metricas'),M=r.j;if(!M||!M.ok){c.innerHTML='<div class="caja vacio">No se pudieron leer las métricas.</div>';return}
  const NP={dia:'Ayer',semana:'Últimos 7 días',mes:'Últimos 30 días',siempre:'Desde siempre'},NM={rondas:'Rondas',duelo:'Duelo',carrera:'Carrera'},MP=['Golfo de Nápoles','Asunción','Buenos Aires','Ciudad de México','La Habana Vieja','Valparaíso','Río de Janeiro','Egipto'];
  const pinta=()=>{const[A,B]=M[perM],H=M.enCurso,cmp=(a,b)=>!b?'':a===b?' · igual que antes':' · '+(a>b?'+':'')+Math.round((a-b)/b*100)+' % contra el período anterior',ret=(x,n)=>x?x.v+' de '+x.n+' volvieron':(n===1?'falta que pase 1 día':'falta que pasen '+n+' días'),ma=Math.max(1,...A.baldes),ab=A.ini?A.aba/A.ini:0;
   c.innerHTML='<div class="seg">'+Object.keys(NP).map(k=>'<button data-p="'+k+'" class="'+(perM===k?'on':'')+'">'+NP[k]+'</button>').join('')+'</div>'
   +'<div class="kpis"><div class="kpi"><span>Vuelven al otro día</span><b>'+pct(A.r1)+'</b><em>'+ret(A.r1,1)+(A.r1&&B.r1?' · antes '+pct(B.r1):'')+'</em></div><div class="kpi"><span>Vuelven a los 7 días</span><b>'+pct(A.r7)+'</b><em>'+ret(A.r7,7)+(A.r7&&B.r7?' · antes '+pct(B.r7):'')+'</em></div><div class="kpi"><span>Duración promedio</span><b>'+mins(A.dur)+'</b><em>'+num(A.fin)+' partidas terminadas</em></div><div class="kpi"><span>Partidas abandonadas</span><b>'+(A.ini?Math.round(ab*100)+' %':'—')+'</b><em>'+num(A.aba)+' de '+num(A.ini)+' empezadas</em></div></div>'
   +'<div class="caja"><h2>De la visita a la partida</h2><table><tr><td>Visitas (cada dispositivo, una por día)</td><td class="n"><b>'+num(A.visitas)+'</b></td></tr><tr><td>De esas, por primera vez</td><td class="n">'+num(A.nuevos)+'</td></tr><tr><td>Empezaron al menos una partida ese día</td><td class="n">'+num(A.jugaron)+(A.visitas?' ('+Math.round(A.jugaron/A.visitas*100)+' %)':'')+'</td></tr><tr><td>Cuentas nuevas</td><td class="n">'+num(A.altas)+'</td></tr><tr><td>Partidas online</td><td class="n">'+num(A.online)+'</td></tr><tr><td>Ventas</td><td class="n">'+usd(A.usd)+'</td></tr></table><p style="margin:10px 0 0">'+NP[perM]+': '+num(A.visitas)+' visitas'+cmp(A.visitas,B.visitas)+'.</p></div>'
   +(()=>{const O=[['tiktok','TikTok'],['instagram','Instagram'],['facebook','Facebook'],['itch','itch.io']],v=(o,k)=>(A[o]||{})[k]||0,resto={},f=(t,X)=>'<tr><td>'+t+'<br><small>'+num(X.nuevos)+' por primera vez · '+num(X.ini)+' partidas empezadas, '+num(X.fin)+' terminadas</small></td><td class="n"><b>'+num(X.visitas)+'</b></td><td class="n"><b>'+num(X.jugaron)+'</b></td><td class="n">'+num(X.sinC)+'</td></tr>',T=A.tiktok||{},U=B.tiktok||{};
    for(const k of['visitas','nuevos','jugaron','ini','fin','sinC'])resto[k]=Math.max(0,(A[k]||0)-O.reduce((n,o)=>n+v(o[0],k),0));
    return '<div class="caja"><h2>De dónde entran</h2><table><tr><th></th><th class="n">Visitas</th><th class="n">Jugaron</th><th class="n">Sin cuenta</th></tr>'+O.map(o=>f(o[1],{visitas:0,nuevos:0,jugaron:0,ini:0,fin:0,sinC:0,...A[o[0]]})).join('')+f('Directo y otros',resto)+'</table><p style="margin:10px 0 0">TikTok, '+NP[perM].toLowerCase()+': '+num(T.visitas)+' visitas'+cmp(T.visitas||0,U.visitas||0)+(T.visitas?' y '+Math.round((T.jugaron||0)/T.visitas*100)+' % empezó a jugar':'')+'. TikTok, Instagram y Facebook se cuentan desde el 29/12/2026; itch.io, desde el 27/12. Quien toca «Abrir en el navegador» puede contar dos veces: una en la app y otra en el navegador.</p></div>'})()
   +(()=>{const NQ={hoy:'Hoy',dia:'Ayer',semana:'7 días',mes:'30 días',siempre:'Desde siempre'},X=perP==='hoy'?H:M[perP][0],l=X.paises||[],tk=l.reduce((n,x)=>n+x.V,0),pa=l.filter(x=>x.p!=='ZZ').length;
    return '<div class="caja"><h2>Países</h2><div class="seg">'+Object.keys(NQ).map(k=>'<button data-pp="'+k+'" class="'+(perP===k?'on':'')+'">'+NQ[k]+'</button>').join('')+'</div>'+(l.length?'<table><tr><th>'+num(pa)+(pa===1?' país':' países')+'</th><th class="n" style="letter-spacing:0">Visitas</th><th class="n" style="letter-spacing:0">Jugaron</th><th class="n" style="letter-spacing:0">Terminadas</th></tr>'+l.map(x=>{const t=x.V||x.J||x.F,e=t?' style="border-bottom:0;padding-bottom:0"':'';return '<tr><td'+e+'>'+bandera(x.p)+esc(nomPais(x.p))+'</td><td class="n"'+e+'><b>'+num(x.v)+'</b></td><td class="n"'+e+'>'+num(x.j)+'</td><td class="n"'+e+'>'+num(x.f)+'</td></tr>'+(t?'<tr><td style="padding-top:0"><small>de TikTok</small></td>'+[x.V,x.J,x.F].map(v=>'<td class="n" style="padding-top:0"><small>'+num(v)+'</small></td>').join('')+'</tr>':'')}).join('')+'</table>':'<div class="vacio">Sin datos en este período.</div>')+'<p style="margin:10px 0 0">'+(tk?num(tk)+' de '+num(l.reduce((n,x)=>n+x.v,0))+' visitas llegaron de TikTok. ':'')+'Salen todos los países, desde 1 visita. Visitas y jugaron: cada dispositivo, una por día. Terminadas: partidas. Se cuenta desde que se publicó esta tabla; lo anterior no tiene país. Puede incluir robots, y quien usa VPN figura en el país de la VPN.</p></div>'})()
   +(()=>{const t=A.sinC+A.conC,p=A.iniSin+A.iniCon,g=(a,b)=>num(a)+(b?' ('+Math.round(a/b*100)+' %)':'');return '<div class="caja"><h2>Con cuenta y sin cuenta</h2>'+(p?'<table><tr><th></th><th class="n">Sin cuenta</th><th class="n">Con cuenta</th></tr><tr><td>Jugaron (cada dispositivo, una por día)</td><td class="n"><b>'+g(A.sinC,t)+'</b></td><td class="n">'+g(A.conC,t)+'</td></tr><tr><td>Partidas empezadas</td><td class="n"><b>'+g(A.iniSin,p)+'</b></td><td class="n">'+g(A.iniCon,p)+'</td></tr></table>':'<div class="vacio">Sin datos en este período.</div>')+'<p style="margin:10px 0 0">Se cuenta desde el 29/12/2026. Vale cómo empezó la primera partida del día: si después se crea la cuenta, ese día sigue como sin cuenta.</p></div>'})()
   +'<div class="caja"><h2>En qué momento abandonan</h2>'+(A.aba?'<table>'+M.baldes.map((b,i)=>'<tr><td style="width:130px">'+b+'</td><td><i style="display:block;height:12px;background:var(--peligro);width:'+(A.baldes[i]/ma*100)+'%"></i></td><td class="n">'+num(A.baldes[i])+' ('+Math.round(A.baldes[i]/A.aba*100)+' %)</td></tr>').join('')+'</table><p style="margin:10px 0 0">Minutos jugados hasta salir. '+num(A.cerro)+' cerraron el juego de golpe y el resto volvió al menú.</p>':'<div class="vacio">Todavía no hay abandonos en este período.</div>')+'</div>'
   +'<div class="caja"><h2>Por modo</h2><table><tr><th>Modo</th><th class="n">Empezadas</th><th class="n">Abandono</th><th class="n">Duración</th></tr>'+A.modos.map(m=>'<tr><td>'+NM[m.m]+'</td><td class="n">'+num(m.i)+'</td><td class="n">'+(m.i?Math.round(m.a/m.i*100)+' %':'—')+'</td><td class="n">'+mins(m.dur)+'</td></tr>').join('')+'</table></div>'
   +'<div class="caja"><h2>Por mapa</h2>'+(Object.keys(A.mapas).length?'<table><tr><th>Mapa</th><th class="n">Empezadas</th><th class="n">Abandono</th></tr>'+Object.entries(A.mapas).sort((a,b)=>b[1].i-a[1].i).map(([k,v])=>'<tr><td>'+esc(MP[k]||'Mapa '+k)+'</td><td class="n">'+num(v.i)+'</td><td class="n">'+(v.i?Math.round(v.a/v.i*100)+' %':'—')+'</td></tr>').join('')+'</table>':'<div class="vacio">Sin partidas en este período.</div>')+'</div>'
   +'<div class="caja"><h2>Hoy, en curso</h2><table><tr><td>Visitas</td><td class="n">'+num(H.visitas)+' ('+num(H.nuevos)+' nuevas)</td></tr><tr><td>De TikTok</td><td class="n">'+num((H.tiktok||{}).visitas)+' visitas · '+num((H.tiktok||{}).jugaron)+' jugaron</td></tr><tr><td>De Instagram y Facebook</td><td class="n">'+num(((H.instagram||{}).visitas||0)+((H.facebook||{}).visitas||0))+' visitas · '+num(((H.instagram||{}).jugaron||0)+((H.facebook||{}).jugaron||0))+' jugaron</td></tr><tr><td>Jugaron sin cuenta</td><td class="n">'+num(H.sinC)+' (con cuenta: '+num(H.conC)+')</td></tr><tr><td>De itch.io</td><td class="n">'+num((H.itch||{}).visitas)+' visitas · '+num((H.itch||{}).ini)+' partidas empezadas</td></tr><tr><td>Partidas</td><td class="n">'+num(H.fin)+' terminadas · '+num(H.aba)+' abandonadas</td></tr><tr><td>Cuentas nuevas</td><td class="n">'+num(H.altas)+'</td></tr></table><p style="margin:10px 0 0">Ayer, 7 días y 30 días cierran ayer, para comparar días completos. «Desde siempre» va del '+dm(M.desde)+' a hoy, con lo de hoy incluido. Se cuenta también a quienes juegan sin cuenta. No se guarda quién es cada uno.</p></div>';
   c.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{perM=b.dataset.p;pinta()});c.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{perP=b.dataset.pp;pinta()})};pinta()}
async function pintarClanes(){const c=$('vClanes'),r=await api('/admin/api/clanes'),l=r.j&&r.j.clanes||[];c.innerHTML='<div class="caja"><h2>Clanes</h2><p>'+num(r.j&&r.j.total)+' en total, ordenados por la experiencia de la semana. Borrar un clan no toca las cuentas de sus miembros.</p>'+(l.length?'<table>'+l.map(x=>'<tr><td><b>['+esc(x.tag)+']</b> '+esc(x.nom)+'<br><small>'+num(x.n)+' de '+num(x.max)+' miembros · '+num(x.g)+' XP esta semana</small></td><td class="n"><button class="sec" data-cl="'+esc(x.id)+'">Borrar</button></td></tr>').join('')+'</table>':'<div class="vacio">Todavía no hay clanes.</div>')+'</div>';
  c.querySelectorAll('[data-cl]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Borrar el clan ['+b.dataset.cl.toUpperCase()+']? No se puede deshacer.'))return;await api('/admin/api/clanes',{method:'POST',body:JSON.stringify({borrar:b.dataset.cl})});pintarClanes()})}
async function mostrar(t,nuevo){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('[data-v]').forEach(e=>e.classList.toggle('oculto',e.dataset.v!==t));
  if(t==='novedades')return cargarNov();if(t==='avisos'){cargarAdm();return cargarPush()}if(t==='metricas')return pintarMetricas();if(t==='clanes')return pintarClanes();if(t==='reportes')return pintarReportes();if(t==='cuentas')return;if(nuevo||!R)await traer();if(t==='resumen')pintarResumen();else if(t==='partidas')pintarPartidas();else if(t==='ventas')await pintarVentas()}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>mostrar(b.dataset.t));
$('bAct').onclick=async()=>{const b=$('bAct');b.disabled=true;b.textContent='Actualizando…';await mostrar(tab,true);b.disabled=false;b.textContent='Actualizar'};
{const v0=ver;ver=p=>{v0(p);if(p)mostrar('resumen',true)}}
comprobar();
</script></body></html>`;

// ───────── Cuenta: una por usuario. La contraseña se guarda solo como hash (PBKDF2), nunca tal cual.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashClave(clave, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, k, 256));
}
const igual = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
// invitaciones: abiertas para mayores de 18, cerradas para menores hasta que las prendan
const invAbiertas = d => d.invOk !== undefined ? d.invOk : d.nac ? edadDe(d.nac) >= EDAD_COMPRA : false;
export class Cuenta {
  constructor(state, env) { this.state = state; this.env = env; }
  async tokenOk(tok) {
    if (!tok || tok.length !== 64) return false;
    const toks = (await this.state.storage.get('tokens')) || {};
    if (!toks[tok] || toks[tok] <= Date.now()) return false;
    // sesión deslizante: cada vez que se usa, vuelve a durar 180 días (se escribe como mucho una vez por día)
    const nuevo = Date.now() + 180 * 864e5;
    if (nuevo - toks[tok] > 864e5) { toks[tok] = nuevo; await this.state.storage.put('tokens', toks); }
    return true;
  }
  // temporada: puntos y pase de un mes. Al llegar a su nivel con el pase comprado, cada exclusiva entra a la cuenta
  async tempDar(mk, t) { const T = TEMPORADAS[mk], st = this.state.storage; if (!T || !t.c) return; const nv = nivelPase(t.p), l = PREMIOS.filter(([q], j) => q === 'x' && j < nv).map(x => T.exc[x[1]]); if (!l.length) return; const b = (await st.get('bill')) || { c: 0, p: {} }, n = l.filter(x => !b.p[x]); if (!n.length) return; for (const x of n) b.p[x] = Date.now(); await st.put('bill', b); }
  async tempVer() {
    const st = this.state.storage, mk = mesPY(), T = TEMPORADAS[mk], M = await st.list({ prefix: 'tmp:' }), tit = [], pend = [];
    for (const [k, t] of M) { const m = k.slice(4), X = TEMPORADAS[m]; if (!X || !t.c) continue; const nv = nivelPase(t.p); PREMIOS.forEach(([q, i], j) => { if (j >= nv) return; if (q === 't') tit.push('t' + X.n + '.' + i); if ((q === 'c' || q === 'p') && !(t.q && t.q[i])) pend.push({ mk: m, n: X.n, i, p: q === 'p' }); }); }
    const base = { ok: true, tit, pend, precio: PASE.precio, porNivel: PASE.porNivel, topeDia: PASE.topeDia, premios: PREMIOS, compras: Object.fromEntries([...M].filter(([k, t]) => t.c).map(([k, t]) => [k.slice(4), t.q || {}])) };
    if (!T) { const pr = Object.keys(TEMPORADAS).filter(k => k > mk).sort()[0]; return { ...base, act: null, prox: pr ? { mk: pr, n: TEMPORADAS[pr].n, exc: TEMPORADAS[pr].exc, ini: iniMesPY(pr) } : null }; }
    const t = M.get('tmp:' + mk) || {}; return { ...base, act: { mk, n: T.n, exc: T.exc, hasta: finMesPY(), pts: t.p | 0, hoy: t.d === diaPY() ? t.h | 0 : 0, nivel: nivelPase(t.p), tiene: !!t.c } };
  }
  async fetch(req) {
    const url = new URL(req.url), st = this.state.storage;
    if (url.pathname === '/entrar') {
      const { usuario, clave, nac, acepta, admin } = await req.json();
      const ahora = Date.now();
      if (await st.get('borrada')) return json({ error: 'no disponible' }, 410);
      let d = await st.get('datos');
      const fallos = ((await st.get('fallos')) || []).filter(t => ahora - t < 600_000);
      if (fallos.length >= 8) return json({ error: 'demasiados intentos' }, 429);
      let nuevo = false;
      if (!d) { // usuario nuevo: esta contraseña queda como la suya
        const mal = admin ? '' : nombreMalo(usuario); if (mal) return json({ error: 'nombre', por: mal }, 422);
        const ed = edadDe(nac);
        if (ed === null || !acepta) return json({ error: 'edad', nuevo: true }, 428); // todavía no se creó nada: el juego pide la fecha y vuelve a mandar
        if (ed < EDAD_MIN) return json({ error: 'menor' }, 403); // no se guarda ningún dato
        const salt = crypto.getRandomValues(new Uint8Array(16));
        d = { usuario, salt: hex(salt), hash: await hashClave(clave, salt), creado: ahora, prog: null, nac, acepto: ahora };
        await st.put('datos', d); nuevo = true;
        this.state.waitUntil(registro(this.env).fetch(new Request('https://registro/alta', { method: 'POST', body: JSON.stringify({ usuario, creado: ahora }) })).catch(() => {}));
      } else if (!d.hash) { // un administrador restableció la contraseña: la que se use ahora queda como la nueva
        const salt = crypto.getRandomValues(new Uint8Array(16));
        d.salt = hex(salt); d.hash = await hashClave(clave, salt); delete d.restablecida; await st.put('datos', d);
      } else {
        const salt = new Uint8Array(d.salt.match(/../g).map(h => parseInt(h, 16)));
        if (!igual(await hashClave(clave, salt), d.hash)) { fallos.push(ahora); await st.put('fallos', fallos); return json({ error: 'contraseña incorrecta' }, 401); }
      }
      if (d.susp && (!d.susp.hasta || d.susp.hasta > ahora)) return json({ error: 'suspendida', hasta: d.susp.hasta || 0, mot: d.susp.mot || '' }, 403);
      await st.put('fallos', []);
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const toks = (await st.get('tokens')) || {};
      for (const [t, v] of Object.entries(toks)) if (v < ahora) delete toks[t];
      const lista = Object.entries(toks).sort((a, b) => a[1] - b[1]); while (lista.length >= 10) delete toks[lista.shift()[0]];
      toks[token] = ahora + 180 * 864e5; await st.put('tokens', toks);
      return json({ ok: true, usuario: d.usuario, token, nuevo, prog: d.prog, faltaEdad: !d.nac });
    }
    // pedidos del panel de administración (el Worker ya comprobó que quien pide es administrador)
    if (url.pathname === '/admin-info') {
      const d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      const pr = d.prog || {};
      return json({ ok: true, usuario: d.usuario, creado: d.creado, act: d.act || null, restablecida: d.restablecida || null, sinClave: !d.hash,
        edad: d.nac ? (edadDe(d.nac) >= EDAD_COMPRA ? '18 o más' : EDAD_MIN + ' a 17') : 'sin declarar', oculto: !!d.oculto, susp: d.susp && (!d.susp.hasta || d.susp.hasta > Date.now()) ? d.susp : null, nombreMal: nombreMalo(d.usuario),
        resumen: { nivel: Math.floor((1 + Math.sqrt(1 + (pr.xp | 0) / 25)) / 2), racha: pr.rmax | 0, xp: pr.xp | 0, bajas: pr.bt | 0, cabezas: pr.hs | 0, partidas: pr.pj | 0, ganadas: pr.pg | 0, logros: Object.keys(pr.lg || {}).length } });
    }
    if (url.pathname === '/admin-reset') {
      const d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      d.hash = ''; d.salt = ''; d.restablecida = Date.now(); await st.put('datos', d);
      await st.put('tokens', {}); await st.put('fallos', []); // cierra todas sus sesiones
      return json({ ok: true });
    }
    if (url.pathname === '/admin-medida') { // suspender, levantar, ocultar el nombre o volver a pedir la edad
      const m = await req.json(), d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      if (m.que === 'suspender') { d.susp = { t: Date.now(), hasta: m.dias > 0 ? Date.now() + m.dias * 864e5 : 0, mot: m.mot || '' }; await st.put('tokens', {}); await st.put('pases', []); }
      else if (m.que === 'levantar') delete d.susp;
      else if (m.que === 'ocultar') d.oculto = !d.oculto;
      else if (m.que === 'edad') { delete d.nac; delete d.invOk; }
      else return json({ error: 'medida' }, 400);
      await st.put('datos', d); return json({ ok: true });
    }
    if (url.pathname === '/admin-borrar') { if (!(await st.get('datos'))) return json({ error: 'no existe' }, 404); await st.deleteAll(); await st.put('borrada', Date.now()); return json({ ok: true }); }
    if (url.pathname === '/existe') return json({ ok: !!(await st.get('datos')) });
    if (url.pathname === '/visible' || url.pathname === '/invitacion') { // solo desde el Worker: si su nombre se puede mostrar en una invitación, y la imagen con su soldado
      const d = await st.get('datos'), ve = !!d && !d.oculto && !(d.susp && (!d.susp.hasta || d.susp.hasta > Date.now()));
      if (url.pathname === '/visible') return new Response(null, { status: ve ? 200 : 404 });
      const u = ve && url.searchParams.get('u'); return pintar(this.env, url.searchParams.get('k') || '', u || 'jugador', u ? await st.get('tarjeta') : null);
    }
    if (url.pathname === '/acreditar') { // solo desde el webhook de Tebex o el panel de administración
      const d = await req.json();
      if (d.tx && await st.get('tx:' + d.tx)) return json({ ok: true, repetido: true });
      const b = (await st.get('bill')) || { c: 0, p: {} };
      b.c += d.n | 0; await st.put('bill', b);
      if (d.usd) { const g = ((await st.get('gasto')) || []).filter(x => Date.now() - x.t < 30 * 864e5); g.push({ t: Date.now(), usd: +d.usd }); await st.put('gasto', g); }
      if (d.tx) await st.put('tx:' + d.tx, { n: d.n | 0, t: Date.now() });
      const h = (await st.get('movs')) || []; h.unshift({ t: Date.now(), n: d.n | 0, m: String(d.motivo || '').slice(0, 60) }); await st.put('movs', h.slice(0, 50));
      return json({ ok: true, creditos: b.c });
    }
    if (url.pathname === '/admin-bill') { const b = (await st.get('bill')) || { c: 0, p: {} }; return json({ ok: true, creditos: b.c, premium: Object.keys(b.p), movs: ((await st.get('movs')) || []).slice(0, 10) }); }
    if (url.pathname === '/pase-usar') { // solo desde el Worker
      const d = await req.json(), l = ((await st.get('pases')) || []).filter(x => x.t > Date.now()), i = l.findIndex(x => igual(x.p, String(d.p || '')));
      if (i < 0) return json({ ok: false });
      l.splice(i, 1); await st.put('pases', l); const dd = await st.get('datos'); return json({ ok: true, oculto: !!(dd && dd.oculto), admin: esNombreAdmin(this.env, dd ? dd.usuario : '') });
    }
    if (url.pathname === '/inv-recibir') { // solo desde el Worker, que ya comprobó la sesión de quien invita
      const d = await req.json(); const ahora = Date.now();
      const yo = await st.get('datos'); if (!yo) return json({ error: 'no existe' }, 404);
      if (!invAbiertas(yo)) return json({ ok: true, sil: true }); // tiene las invitaciones apagadas: no se le avisa a quien invita
      if (((await st.get('sil')) || []).includes(d.de)) return json({ ok: true, sil: true });
      const l = ((await st.get('inv')) || []).filter(x => ahora - x.t < 600_000 && x.de !== d.de);
      l.unshift({ de: d.de, sala: d.sala, t: ahora }); await st.put('inv', l.slice(0, 10));
      return json({ ok: true });
    }
    if (url.pathname === '/verificar') return json({ ok: await this.tokenOk(req.headers.get('x-tok')) });
    if (!(await this.tokenOk(req.headers.get('x-tok')))) return json({ error: 'sesión vencida' }, 401);
    if (url.pathname === '/tarjeta') { // una sola por cuenta, la última; hasta 40 por día
      const d = await st.get('datos'), ahora = Date.now(), v = await st.get('tarjeta'), n = v && ahora - v.d < 864e5 ? v.n + 1 : 1; if (!d || d.oculto) return json({ error: 'nombre' }, 403);
      if (n > 40) return json({ error: 'esperá' }, 429);
      await st.put('tarjeta', { h: url.searchParams.get('h'), b: new Uint8Array(await req.arrayBuffer()), n, d: n === 1 ? ahora : v.d }); return json({ ok: true });
    }
    if (url.pathname === '/edad') {
      const { nac, acepta } = await req.json(), d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      if (d.nac) return json({ ok: true, ya: true }); // se declara una sola vez; para corregirla, un administrador
      const ed = edadDe(nac); if (ed === null || !acepta) return json({ error: 'edad' }, 428);
      if (ed < EDAD_MIN) { d.susp = { t: Date.now(), hasta: 0, mot: 'edad' }; await st.put('datos', d); await st.put('tokens', {}); return json({ error: 'menor' }, 403); }
      d.nac = nac; d.acepto = Date.now(); await st.put('datos', d); return json({ ok: true });
    }
    if (url.pathname === '/ajustes') { // ajustes del jugador (sensibilidad, volumen, botones, skin en uso...): se guardan con la cuenta y viajan entre dispositivos
      if (!(await st.get('datos'))) return json({ error: 'no existe' }, 404);
      if (req.method === 'POST') {
        const d = await req.json(), a = d.a;
        if (!a || typeof a !== 'object' || Array.isArray(a) || JSON.stringify(a).length > 8000) return json({ error: 'datos inválidos' }, 400);
        const t = Math.min(Date.now() + 60_000, Math.max(1, +d.t || Date.now())); await st.put('aj', { a, t }); return json({ ok: true, t });
      }
      const v = await st.get('aj'); return json({ ok: true, a: v ? v.a : null, t: v ? v.t : 0 });
    }
    if (url.pathname === '/privacidad') {
      const d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      if (req.method === 'POST') { d.invOk = (await req.json()).inv === true; await st.put('datos', d); }
      const g = ((await st.get('gasto')) || []).filter(x => Date.now() - x.t < 30 * 864e5).reduce((a, x) => a + x.usd, 0);
      return json({ ok: true, faltaEdad: !d.nac, adulto: d.nac ? edadDe(d.nac) >= EDAD_COMPRA : false, inv: invAbiertas(d), bloq: (await st.get('sil')) || [], gasto: Math.max(0, Math.round(g * 100) / 100), tope: TOPE_USD_30D });
    }
    if (url.pathname === '/bloquear') {
      const { a, si } = await req.json(); let s = ((await st.get('sil')) || []).filter(x => x !== a); if (si) s.push(a);
      await st.put('sil', s.slice(-200)); if (si) await st.put('inv', ((await st.get('inv')) || []).filter(x => x.de !== a));
      return json({ ok: true, bloq: s.slice(-200) });
    }
    if (url.pathname === '/rep-permiso') { // 10 reportes por día, y uno por persona y motivo cada 24 horas
      const { a, mot } = await req.json(), ahora = Date.now(), l = ((await st.get('repT')) || []).filter(x => ahora - x.t < 864e5);
      if (l.some(x => x.a === a && x.mot === mot)) return json({ ok: true, repetido: true });
      if (l.length >= 10 && mot !== 'menor' || l.length >= 30) return json({ error: 'demasiados reportes' }, 429);
      l.push({ a, mot, t: ahora }); await st.put('repT', l); return json({ ok: true });
    }
    if (url.pathname === '/borrar') {
      const { clave } = await req.json(), d = await st.get('datos'), ahora = Date.now(), f = ((await st.get('fallos')) || []).filter(t => ahora - t < 600_000);
      if (f.length >= 8) return json({ error: 'demasiados intentos' }, 429);
      if (!d || !d.hash || !igual(await hashClave(clave, new Uint8Array(d.salt.match(/../g).map(h => parseInt(h, 16)))), d.hash)) { f.push(ahora); await st.put('fallos', f); return json({ error: 'contraseña incorrecta' }, 401); }
      await st.deleteAll(); await st.put('borrada', ahora); return json({ ok: true });
    }
    if (url.pathname === '/pagar-permiso') {
      const d = await st.get('datos'), usd = +url.searchParams.get('usd') || 0;
      if (!d || !d.nac) return json({ error: 'edad' }, 428);
      if (edadDe(d.nac) < EDAD_COMPRA) return json({ error: 'solo mayores' }, 403);
      const g = ((await st.get('gasto')) || []).filter(x => Date.now() - x.t < 30 * 864e5).reduce((a, x) => a + x.usd, 0);
      if (g + usd > TOPE_USD_30D) return json({ error: 'límite', gasto: g, tope: TOPE_USD_30D }, 409);
      return json({ ok: true });
    }
    if (url.pathname === '/pase' && !((await st.get('datos')) || {}).nac) return json({ error: 'edad' }, 428); // sin edad declarada no hay online
    if (url.pathname === '/pase') { const l = ((await st.get('pases')) || []).filter(x => x.t > Date.now()).slice(-4), p = hex(crypto.getRandomValues(new Uint8Array(16))); l.push({ p, t: Date.now() + 60000 }); await st.put('pases', l); return json({ ok: true, pase: p }); }
    if (url.pathname === '/avisos') { const ahora = Date.now(); return json({ ok: true, inv: ((await st.get('inv')) || []).filter(x => ahora - x.t < 600_000) }); }
    if (url.pathname === '/inv-permiso') { // ritmo: una cada 4 segundos y 40 por hora
      const ahora = Date.now(); const l = ((await st.get('invT')) || []).filter(x => ahora - x < 3_600_000);
      if (l.length >= 40 || (l.length && ahora - l[l.length - 1] < 4000)) return json({ error: 'demasiadas invitaciones' }, 429);
      l.push(ahora); await st.put('invT', l); return json({ ok: true });
    }
    if (url.pathname === '/inv-quitar') {
      const d = await req.json();
      await st.put('inv', ((await st.get('inv')) || []).filter(x => x.de !== d.de));
      if (d.silenciar) { const s = (await st.get('sil')) || []; if (!s.includes(d.de)) { s.push(d.de); await st.put('sil', s.slice(-100)); } }
      return json({ ok: true });
    }
    if (url.pathname === '/billetera') { const b = (await st.get('bill')) || { c: 0, p: {} }, dd = await st.get('datos'); return json({ ok: true, creditos: b.c, premium: Object.keys(b.p), rg: (dd && dd.rg) || {} }); }
    if (url.pathname === '/comprar') {
      const { item } = await req.json(); const precio = PREMIUM[item];
      if (!precio) return json({ error: 'no existe' }, 400);
      const b = (await st.get('bill')) || { c: 0, p: {} };
      if (b.p[item]) return json({ ok: true, creditos: b.c, premium: Object.keys(b.p), ya: true });
      if (b.c < precio) return json({ error: 'Hostile Coins insuficientes', creditos: b.c }, 402);
      b.c -= precio; b.p[item] = Date.now(); await st.put('bill', b);
      { const dd = await st.get('datos'); if (dd) this.state.waitUntil(anotar(this.env, { tipo: 'compra', u: dd.usuario, det: item, hc: precio })); }
      const h = (await st.get('movs')) || []; h.unshift({ t: Date.now(), n: -precio, m: 'compra ' + item }); await st.put('movs', h.slice(0, 50));
      return json({ ok: true, creditos: b.c, premium: Object.keys(b.p) });
    }
    if (url.pathname === '/clan-permiso') { const d = await st.get('datos'); return json(!d ? { error: 'no existe' } : !d.nac ? { error: 'edad' } : { ok: true, oculto: !!d.oculto }); }
    if (url.pathname === '/temporada') return json(await this.tempVer());
    if (url.pathname === '/temporada-comprar') {
      const mk = mesPY(), T = TEMPORADAS[mk]; if (!T || (await req.json()).mk !== mk) return json({ error: 'cerrada' }, 409);
      const t = (await st.get('tmp:' + mk)) || {}, b = (await st.get('bill')) || { c: 0, p: {} }; if (t.c) return json({ ...(await this.tempVer()), creditos: b.c, premium: Object.keys(b.p), ya: true });
      if (b.c < PASE.precio) return json({ error: 'Hostile Coins insuficientes', creditos: b.c }, 402);
      b.c -= PASE.precio; t.c = Date.now(); await st.put('bill', b); await st.put('tmp:' + mk, t); await this.tempDar(mk, t);
      const h = (await st.get('movs')) || []; h.unshift({ t: Date.now(), n: -PASE.precio, m: 'pase temporada ' + T.n }); await st.put('movs', h.slice(0, 50));
      { const dd = await st.get('datos'); if (dd) this.state.waitUntil(anotar(this.env, { tipo: 'compra', u: dd.usuario, det: 'pase_temporada_' + T.n, hc: PASE.precio })); }
      const f = (await st.get('bill')); return json({ ...(await this.tempVer()), creditos: f.c, premium: Object.keys(f.p) });
    }
    if (url.pathname === '/temporada-cofre') { // el jugador elige la skin: no hay azar. Un cofre ganado se puede abrir aunque la temporada haya terminado
      const { mk, i, item } = await req.json(), T = TEMPORADAS[mk], t = T && await st.get('tmp:' + mk), j = PREMIOS.findIndex(x => (x[0] === 'c' || x[0] === 'p') && x[1] === i);
      if (!t || !t.c || j < 0 || nivelPase(t.p) <= j) return json({ error: 'todavía no' }, 403); if (t.q && t.q[i]) return json({ error: 'ya abierto' }, 409);
      if (!PREMIUM[item] || (PREMIOS[j][0] === 'p' && !item.startsWith('p_'))) return json({ error: 'no existe' }, 400); const b = (await st.get('bill')) || { c: 0, p: {} }; if (b.p[item]) return json({ error: 'ya la tenés' }, 409);
      b.p[item] = Date.now(); (t.q = t.q || {})[i] = item; await st.put('bill', b); await st.put('tmp:' + mk, t);
      const h = (await st.get('movs')) || []; h.unshift({ t: Date.now(), n: 0, m: 'cofre ' + item }); await st.put('movs', h.slice(0, 50));
      return json({ ...(await this.tempVer()), creditos: b.c, premium: Object.keys(b.p) });
    }
    if (url.pathname === '/prog') { const d = await st.get('datos'); return json({ ok: true, prog: d ? d.prog : null }); }
    if (url.pathname === '/guardar') {
      let prog; try { prog = JSON.parse(await req.text()).prog; } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      if (!prog || typeof prog !== 'object') return json({ error: 'datos inválidos' }, 400);
      const d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      const ahora = Date.now();
      const bolsa = Math.min(BOLSA_MAX, (d.pm === undefined ? BOLSA_MAX : d.pm) + Math.max(0, ahora - (d.act || ahora)) / 60000 * 1.5);
      const v = validarProg(prog, d.prog, bolsa);
      { const o = d.prog || {}, pe = d.pe || { pj: 0, bt: 0 }, dpj = Math.max(0, v.prog.pj - (o.pj | 0)), dbt = Math.max(0, v.prog.bt - (o.bt | 0)), hoy = diaPY(ahora);
        if (dpj <= 3) { pe.pj += dpj; pe.bt += Math.min(dbt, 300); } // un salto grande es progreso traído de otro dispositivo, no partidas de hoy
        if (pe.pj > 0 || d.dia !== hoy) { d.dia = hoy; this.state.waitUntil(anotar(this.env, { tipo: 'juego', u: d.usuario, pj: pe.pj, bt: pe.bt, xp: v.prog.xp | 0, oc: !!d.oculto || (!esNombreAdmin(this.env, d.usuario) && !!nombreMalo(d.usuario)) })); pe.pj = 0; pe.bt = 0; }
        d.pe = pe; }
      { const mk = mesPY(ahora); if (TEMPORADAS[mk] && d.prog) { const t = (await st.get('tmp:' + mk)) || {}; if (sumarPuntos(t, (v.prog.xp | 0) - (d.prog.xp | 0), diaPY(ahora))) { await st.put('tmp:' + mk, t); await this.tempDar(mk, t); } } }
      let regalo = null; // regalo del mes: la primera partida jugada con la cuenta entrega la skin, con su número de orden
      { const R = REGALOS[mesPY(ahora)];
        if (R && v.prog.pj > ((d.prog || {}).pj | 0)) { const b = (await st.get('bill')) || { c: 0, p: {} };
          if (!b.p[R.id]) { let n = 0; try { n = (await (await registro(this.env).fetch(new Request('https://registro/regalo-num', { method: 'POST', body: JSON.stringify({ id: R.id }) }))).json()).n | 0; } catch (e) {}
            b.p[R.id] = ahora; await st.put('bill', b); (d.rg = d.rg || {})[R.id] = n; regalo = { id: R.id, n };
            const h = (await st.get('movs')) || []; h.unshift({ t: ahora, n: 0, m: 'regalo ' + R.id }); await st.put('movs', h.slice(0, 50)); } } }
      d.prog = v.prog; d.pm = Math.max(0, bolsa - v.usado); d.act = ahora; await st.put('datos', d);
      return json(regalo ? { ok: true, ajustado: v.ajustado, regalo } : { ok: true, ajustado: v.ajustado });
    }
    return json({ error: 'no encontrado' }, 404);
  }
}

// ───────── Lobby: lista de salas públicas y cuántos lugares tienen
export class Lobby {
  constructor(state) { this.state = state; this.salas = null; }
  async cargar() { if (!this.salas) this.salas = (await this.state.storage.get('salas')) || {}; }
  async fetch(req) {
    await this.cargar();
    const url = new URL(req.url);
    const ahora = Date.now();
    for (const [c, s] of Object.entries(this.salas)) if (ahora - s.t > 90_000) delete this.salas[c]; // sin noticias: se cerró
    if (url.pathname === '/buscar') {
      let mejor = null;
      for (const [c, s] of Object.entries(this.salas)) if (s.n > 0 && s.n < s.max && (!mejor || s.n > mejor.n)) mejor = { c, ...s };
      let c = mejor && mejor.c;
      if (!c) { c = codigo(); this.salas[c] = { n: 0, max: MAX_JUGADORES, t: ahora, publica: true }; }
      else this.salas[c].n++; // reserva el lugar hasta que la sala confirme
      await this.state.storage.put('salas', this.salas);
      return json({ sala: c, nueva: !mejor });
    }
    if (url.pathname === '/partidas') return json({ partidas: Object.entries(this.salas).filter(([, s]) => s.n > 0 && s.n < s.max).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([c, s]) => ({ sala: c, n: s.n, max: s.max, quien: s.quien || [], mapa: s.mapa ?? -1, modo: s.modo || '', juega: !!s.juega })) });
    if (url.pathname === '/estado') { const l = Object.values(this.salas); return json({ salas: l.length, jugadores: l.reduce((a, s) => a + (s.n | 0), 0) }); }
    if (url.pathname === '/aviso') { // la sala informa cuántos hay
      const d = await req.json();
      if (d.n <= 0 || !d.publica) delete this.salas[d.sala];
      else this.salas[d.sala] = { n: d.n, max: d.max, t: ahora, publica: true, quien: (d.quien || []).slice(0, 3), mapa: d.mapa, modo: d.modo, juega: d.juega };
      await this.state.storage.put('salas', this.salas);
      return json({ ok: true });
    }
    return json({ error: 'no encontrado' }, 404);
  }
}

// ───────── Sala: reparte los mensajes entre el anfitrión y los demás
const SALA_MUDA = 150_000; // sin señales durante este tiempo, la conexión se da por muerta (el juego manda un latido cada 10 s)
const SALA_SIN_LATIDO = 600_000; // lo mismo para una conexión que nunca llegó a mandar un latido
export class Sala {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.jug = new Map();   // id -> {ws, nombre, host, cuenta, ventana}
    this.vistos = new Map(); // id -> cuenta, para poder reportar o bloquear también a quien ya se fue
    this.host = null; this.sig = 1; this.publica = false; this.max = MAX_JUGADORES; this.empezada = false; this.codigo = '';
  }
  // el lobby borra las salas que pasan 90 s sin noticias: por eso la sala avisa al entrar o salir alguien y también cada 30 s mientras haya gente
  avisarLobby() {
    if (!this.publica) return;
    this.ultA = Date.now();
    const lobby = this.env.LOBBY.get(this.env.LOBBY.idFromName('global'));
    this.state.waitUntil(lobby.fetch(new Request('https://lobby/aviso', { method: 'POST', body: JSON.stringify({ sala: this.codigo, n: this.jug.size, max: this.max, publica: true, quien: [...this.jug.values()].slice(0, 3).map(j => j.nombre), mapa: this.mapa, modo: this.modo, juega: this.juega }) })).catch(() => {}));
  }
  echar(id, cod) { const o = this.jug.get(id); if (!o) return; try { o.ws.close(cod, 'fuera'); } catch (e) {} if (o.salir) o.salir(); }
  // cada tanto, con el latido de alguien que sí está: saca a los que hace rato no mandan nada
  barrer(ahora) { if (ahora - (this.ultB || 0) < 10000) return; this.ultB = ahora; for (const [oid, o] of [...this.jug]) if (ahora - o.visto > (o.late ? SALA_MUDA : SALA_SIN_LATIDO)) this.echar(oid, 4002); }
  // si la última conexión queda colgada nadie más late: sin este reloj la sala seguiría despierta gastando el cupo diario
  reloj() { if (this.rel) return; this.rel = setInterval(() => { this.barrer(Date.now()); if (!this.jug.size) { clearInterval(this.rel); this.rel = null; } }, 60_000); }
  lista() { return [...this.jug].map(([id, j]) => ({ id, nombre: j.nombre, clan: j.clan, host: id === this.host })); }
  enviar(id, o) { const j = this.jug.get(id); if (j) try { j.ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  todos(o, menos) { const s = JSON.stringify(o); for (const id of this.jug.keys()) if (id !== menos) this.enviar(id, s); }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/quien') { // solo desde el Worker: qué cuenta es el jugador número id, si quien pregunta estuvo en la sala
      const de = url.searchParams.get('de'), a = this.vistos.get(+url.searchParams.get('id'));
      return json({ a: a && [...this.vistos.values()].includes(de) ? a : '' });
    }
    this.codigo = limpio(url.searchParams.get('sala'), 6).toUpperCase();
    if (url.searchParams.get('publica') === '1') this.publica = true;
    { // antes de entrar: si esta cuenta ya estaba (otra pestaña, la app instalada, una conexión que quedó colgada), la vieja sale; y se van las que dejaron de dar señales
      const usr0 = String(url.searchParams.get('usr') || ''), ah = Date.now();
      for (const [oid, o] of [...this.jug]) { if (usr0 && o.usr === usr0) this.echar(oid, 4001); else if (o.late && ah - o.visto > SALA_MUDA) this.echar(oid, 4002); }
    }
    if (this.jug.size >= MAX_JUGADORES || this.jug.size >= this.max) return json({ error: 'sala llena' }, 409);
    const par = new WebSocketPair(); const [cli, srv] = Object.values(par);
    srv.accept();
    const id = this.sig++;
    const nombre = limpio(url.searchParams.get('nombre'), 16) || 'Jugador';
    const usr = String(url.searchParams.get('usr') || '');
    this.vistos.set(id, usr); if (this.vistos.size > 60) this.vistos.delete(this.vistos.keys().next().value);
    const clan = /^[A-Z0-9]{2,4}$/.test(url.searchParams.get('clan') || '') ? url.searchParams.get('clan') : '';
    const j = { ws: srv, nombre, clan, cuenta: 0, ventana: Date.now(), usr, visto: Date.now(), late: false };
    this.jug.set(id, j); this.reloj();
    if (!this.host || !this.jug.has(this.host)) this.host = id;
    this.enviar(id, { t: 'hola', id, host: this.host === id, sala: this.codigo, publica: this.publica, empezada: this.empezada, jugadores: this.lista() });
    this.todos({ t: 'jugadores', jugadores: this.lista() }, id);
    if (this.host !== id) this.enviar(this.host, { t: 'entra', id, nombre });
    this.avisarLobby();

    srv.addEventListener('message', ev => {
      const esHost = id === this.host;
      // ritmo y tamaño: corta lo que no es normal
      const ahora = Date.now();
      if (ahora - j.ventana > 1000) { j.ventana = ahora; j.cuenta = 0; }
      j.visto = ahora;
      if (++j.cuenta > MAX_POR_SEG[esHost ? 'host' : 'cliente']) return;
      if (typeof ev.data !== 'string' || ev.data.length > MAX_MSG) return;
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'ping') { j.late = true; this.enviar(id, { t: 'pong', k: m.k }); if (ahora - (this.ultA || 0) > 30_000) this.avisarLobby(); return this.barrer(ahora); }
      if (esHost) {
        if (m.t === 'config') { this.max = Math.max(2, Math.min(MAX_JUGADORES, m.max | 0 || 10)); if (Number.isInteger(m.mapa) && m.mapa >= 0 && m.mapa < 40) this.mapa = m.mapa; if (['rondas', 'duelo', 'carrera'].includes(m.modo)) this.modo = m.modo; this.juega = !!m.juega; this.avisarLobby(); return; }
        if (m.t === 'inicio') this.empezada = true;
        if (m.para) { const p = m.para; delete m.para; return this.enviar(p, m); } // a un jugador
        return this.todos(m, id); // a todos los demás
      }
      m.de = id; // lo que manda un jugador va al anfitrión con su número
      this.enviar(this.host, m);
    });
    const salir = () => {
      if (!this.jug.has(id)) return;
      this.jug.delete(id);
      if (id === this.host) { // el anfitrión se fue: el que sigue toma la partida desde donde estaba
        if (this.jug.size) { this.host = this.jug.keys().next().value; this.todos({ t: 'host', id: this.host, sale: id }); this.todos({ t: 'jugadores', jugadores: this.lista() }); }
        else { this.host = null; this.empezada = false; this.juega = false; }
      } else {
        this.enviar(this.host, { t: 'sale', id });
        this.todos({ t: 'jugadores', jugadores: this.lista() });
      }
      this.avisarLobby();
    };
    j.salir = salir;
    srv.addEventListener('close', salir);
    srv.addEventListener('error', salir);
    return new Response(null, { status: 101, webSocket: cli });
  }
}
