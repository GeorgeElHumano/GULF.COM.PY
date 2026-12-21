// Servidor de Hostile Zone: salas en línea (Durable Objects) y búsqueda de partida.
// El anfitrión de cada sala corre la partida; el servidor reparte los mensajes, controla el ritmo y avisa entradas y salidas.

const MAX_JUGADORES = 14;          // humanos por sala
const MAX_MSG = 6000;              // bytes por mensaje
const MAX_POR_SEG = { host: 90, cliente: 45 };
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });
const codigo = () => Array.from({ length: 6 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const limpio = (t, n) => String(t || '').replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, n);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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

    // conexión en vivo a una sala
    if (ruta === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'se esperaba websocket' }, 426);
      const sala = limpio(url.searchParams.get('sala'), 6).toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(sala)) return json({ error: 'sala inválida' }, 400);
      const obj = env.SALA.get(env.SALA.idFromName(sala));
      return obj.fetch(req);
    }
    // cuentas: usuario y contraseña; la primera contraseña que se usa con un usuario nuevo queda como la suya
    if (ruta === '/cuenta/entrar' && req.method === 'POST') {
      let d; try { d = await req.json(); } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      const usuario = String(d.usuario || '').trim().toLowerCase();
      const clave = String(d.clave || '');
      if (!/^[a-z0-9_.]{3,16}$/.test(usuario)) return json({ error: 'usuario inválido' }, 400);
      if (clave.length < 4 || clave.length > 64) return json({ error: 'contraseña inválida' }, 400);
      return cuenta(env, usuario).fetch(new Request('https://cuenta/entrar', { method: 'POST', body: JSON.stringify({ usuario, clave }) }));
    }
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
    return json({ error: 'no encontrado' }, 404);
  },
};
const cuenta = (env, u) => env.CUENTA.get(env.CUENTA.idFromName(u));

// ───────── Cuenta: una por usuario. La contraseña se guarda solo como hash (PBKDF2), nunca tal cual.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashClave(clave, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, k, 256));
}
const igual = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
export class Cuenta {
  constructor(state) { this.state = state; }
  async tokenOk(tok) {
    if (!tok || tok.length !== 64) return false;
    const toks = (await this.state.storage.get('tokens')) || {};
    return !!toks[tok] && toks[tok] > Date.now();
  }
  async fetch(req) {
    const url = new URL(req.url), st = this.state.storage;
    if (url.pathname === '/entrar') {
      const { usuario, clave } = await req.json();
      const ahora = Date.now();
      let d = await st.get('datos');
      const fallos = ((await st.get('fallos')) || []).filter(t => ahora - t < 600_000);
      if (fallos.length >= 8) return json({ error: 'demasiados intentos' }, 429);
      let nuevo = false;
      if (!d) { // usuario nuevo: esta contraseña queda como la suya
        const salt = crypto.getRandomValues(new Uint8Array(16));
        d = { usuario, salt: hex(salt), hash: await hashClave(clave, salt), creado: ahora, prog: null };
        await st.put('datos', d); nuevo = true;
      } else {
        const salt = new Uint8Array(d.salt.match(/../g).map(h => parseInt(h, 16)));
        if (!igual(await hashClave(clave, salt), d.hash)) { fallos.push(ahora); await st.put('fallos', fallos); return json({ error: 'contraseña incorrecta' }, 401); }
      }
      await st.put('fallos', []);
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const toks = (await st.get('tokens')) || {};
      for (const [t, v] of Object.entries(toks)) if (v < ahora) delete toks[t];
      const lista = Object.entries(toks).sort((a, b) => a[1] - b[1]); while (lista.length >= 10) delete toks[lista.shift()[0]];
      toks[token] = ahora + 180 * 864e5; await st.put('tokens', toks);
      return json({ ok: true, usuario: d.usuario, token, nuevo, prog: d.prog });
    }
    if (!(await this.tokenOk(req.headers.get('x-tok')))) return json({ error: 'sesión vencida' }, 401);
    if (url.pathname === '/prog') { const d = await st.get('datos'); return json({ ok: true, prog: d ? d.prog : null }); }
    if (url.pathname === '/guardar') {
      let prog; try { prog = JSON.parse(await req.text()).prog; } catch (e) { return json({ error: 'datos inválidos' }, 400); }
      if (!prog || typeof prog !== 'object') return json({ error: 'datos inválidos' }, 400);
      const d = await st.get('datos'); if (!d) return json({ error: 'no existe' }, 404);
      d.prog = prog; d.act = Date.now(); await st.put('datos', d);
      return json({ ok: true });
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
      if (!c) { c = codigo(); this.salas[c] = { n: 0, max: 10, t: ahora, publica: true }; }
      else this.salas[c].n++; // reserva el lugar hasta que la sala confirme
      await this.state.storage.put('salas', this.salas);
      return json({ sala: c, nueva: !mejor });
    }
    if (url.pathname === '/aviso') { // la sala informa cuántos hay
      const d = await req.json();
      if (d.n <= 0 || !d.publica) delete this.salas[d.sala];
      else this.salas[d.sala] = { n: d.n, max: d.max, t: ahora, publica: true };
      await this.state.storage.put('salas', this.salas);
      return json({ ok: true });
    }
    return json({ error: 'no encontrado' }, 404);
  }
}

// ───────── Sala: reparte los mensajes entre el anfitrión y los demás
export class Sala {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.jug = new Map();   // id -> {ws, nombre, host, cuenta, ventana}
    this.host = null; this.sig = 1; this.publica = false; this.max = 10; this.empezada = false; this.codigo = '';
  }
  avisarLobby() {
    if (!this.publica) return;
    const lobby = this.env.LOBBY.get(this.env.LOBBY.idFromName('global'));
    this.state.waitUntil(lobby.fetch(new Request('https://lobby/aviso', { method: 'POST', body: JSON.stringify({ sala: this.codigo, n: this.jug.size, max: this.max, publica: true }) })).catch(() => {}));
  }
  lista() { return [...this.jug].map(([id, j]) => ({ id, nombre: j.nombre, host: id === this.host })); }
  enviar(id, o) { const j = this.jug.get(id); if (j) try { j.ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  todos(o, menos) { const s = JSON.stringify(o); for (const id of this.jug.keys()) if (id !== menos) this.enviar(id, s); }

  async fetch(req) {
    const url = new URL(req.url);
    this.codigo = limpio(url.searchParams.get('sala'), 6).toUpperCase();
    if (url.searchParams.get('publica') === '1') this.publica = true;
    if (this.jug.size >= MAX_JUGADORES || this.jug.size >= this.max) return json({ error: 'sala llena' }, 409);
    const par = new WebSocketPair(); const [cli, srv] = Object.values(par);
    srv.accept();
    const id = this.sig++;
    const nombre = limpio(url.searchParams.get('nombre'), 14) || 'Jugador';
    const j = { ws: srv, nombre, cuenta: 0, ventana: Date.now() };
    this.jug.set(id, j);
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
      if (++j.cuenta > MAX_POR_SEG[esHost ? 'host' : 'cliente']) return;
      if (typeof ev.data !== 'string' || ev.data.length > MAX_MSG) return;
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'ping') return this.enviar(id, { t: 'pong', k: m.k });
      if (esHost) {
        if (m.t === 'config') { this.max = Math.max(2, Math.min(MAX_JUGADORES, m.max | 0 || 10)); this.avisarLobby(); return; }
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
        else { this.host = null; this.empezada = false; }
      } else {
        this.enviar(this.host, { t: 'sale', id });
        this.todos({ t: 'jugadores', jugadores: this.lista() });
      }
      this.avisarLobby();
    };
    srv.addEventListener('close', salir);
    srv.addEventListener('error', salir);
    return new Response(null, { status: 101, webSocket: cli });
  }
}
