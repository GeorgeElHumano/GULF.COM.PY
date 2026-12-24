// ───────── Clanes: los crea cualquier jugador. Nombre y sigla pasan por el mismo filtro que los usuarios; el emblema se elige de una lista, no se dibuja ni se sube.
// Viven en el Registro: 'cl:<id>' = el clan (id = sigla en minúsculas) y en 'u:<usuario>' queda cl = id.
import { nombreMalo } from './moderacion.js';
export const CLAN_MAX = 30, CLAN_ICONOS = 12, CLAN_COLORES = 8;
const quitaTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function clanMalo(nom, tag) {
  if (!/^[A-Z0-9]{2,4}$/.test(tag)) return 'sigla';
  if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)*$/.test(nom) || nom.length < 3 || nom.length > 20) return 'largo';
  const n = quitaTildes(nom).toLowerCase();
  for (const x of [n.replace(/ /g, '_'), n.replace(/ /g, ''), tag.toLowerCase(), tag.toLowerCase() + '_' + n.replace(/ /g, '_')]) if (nombreMalo(x)) return 'nombre';
  return '';
}
const num = (v, max) => Math.max(0, Math.min(max - 1, v | 0));
const vista = (c, extra) => ({ id: c.id, tag: c.tag, nom: c.nom, e: c.e, n: c.mi.length, max: CLAN_MAX, ab: c.ab ? 1 : 0, ...extra });
// d = { op, u, ... }. Devuelve [respuesta, estado, cambió]
export async function clanOp(st, d, puntos) {
  const mal = (error, s = 400) => [{ error }, s, false];
  const U = await st.get('u:' + d.u); if (!U) return mal('sin cuenta', 404);
  const mio = U.cl ? await st.get('cl:' + U.cl) : null;
  const sacar = async (c, u) => { // saca a alguien; si se iba el líder, sigue el más antiguo; sin nadie, el clan se borra
    c.mi = c.mi.filter(x => x !== u); const V = await st.get('u:' + u); if (V) { delete V.cl; await st.put('u:' + u, V); }
    if (!c.mi.length) { await st.delete('cl:' + c.id); return; } if (c.lid === u) c.lid = c.mi[0]; await st.put('cl:' + c.id, c);
  };
  const meter = async (c, u) => { const V = await st.get('u:' + u); if (!V || V.cl || c.mi.length >= CLAN_MAX) return false; V.cl = c.id; c.mi.push(u); c.ped = (c.ped || []).filter(x => x !== u); await st.put('u:' + u, V); await st.put('cl:' + c.id, c); return true; };
  if (d.op === 'mio') {
    if (!mio) return [{ ok: true, clan: null }, 200, false];
    const L = await st.get(mio.mi.map(u => 'u:' + u)), mi = mio.mi.map(u => { const V = L.get('u:' + u) || {}; return { u: V.oc && u !== d.u ? '' : u, xp: V.xp | 0, g: puntos(V), l: u === mio.lid ? 1 : 0, k: u }; }).sort((a, b) => b.g - a.g || b.xp - a.xp);
    const lider = mio.lid === d.u;
    return [{ ok: true, clan: vista(mio, { lider, mi: mi.map(x => ({ ...x, k: lider ? x.k : undefined })), ped: lider ? mio.ped || [] : undefined, g: mi.reduce((a, x) => a + x.g, 0) }) }, 200, false];
  }
  if (d.op === 'crear') {
    if (mio) return mal('ya tenés clan', 409); if (U.clt && Date.now() - U.clt < 864e5) return mal('uno por día', 429);
    const nom = String(d.nom || '').trim().replace(/ +/g, ' '), tag = String(d.tag || '').trim().toUpperCase(), m = clanMalo(nom, tag); if (m) return mal(m, 422);
    const id = tag.toLowerCase(); if (await st.get('cl:' + id)) return mal('sigla usada', 409);
    const llave = 'cn:' + quitaTildes(nom).toLowerCase().replace(/ /g, ''), otro = await st.get(llave); if (otro && await st.get('cl:' + otro)) return mal('nombre usado', 409);
    U.cl = id; U.clt = Date.now(); await st.put('u:' + d.u, U); await st.put(llave, id);
    await st.put('cl:' + id, { id, tag, nom, e: [num(d.i, CLAN_ICONOS), num(d.c, CLAN_COLORES)], lid: d.u, mi: [d.u], ped: [], ab: d.ab ? 1 : 0, t: Date.now() });
    return [{ ok: true }, 200, true];
  }
  if (d.op === 'entrar') {
    if (mio) return mal('ya tenés clan', 409); const c = await st.get('cl:' + String(d.id || '').toLowerCase()); if (!c) return mal('no existe', 404);
    if (c.mi.length >= CLAN_MAX) return mal('lleno', 409); if (c.ab) { await meter(c, d.u); return [{ ok: true, dentro: true }, 200, true]; }
    c.ped = c.ped || []; if (!c.ped.includes(d.u)) { if (c.ped.length >= 50) return mal('lleno', 409); c.ped.push(d.u); await st.put('cl:' + c.id, c); } return [{ ok: true, pedido: true, lid: c.lid, tag: c.tag }, 200, false];
  }
  if (!mio) return mal('no tenés clan', 409);
  if (d.op === 'salir') { await sacar(mio, d.u); return [{ ok: true }, 200, true]; }
  if (mio.lid !== d.u) return mal('solo el líder', 403);
  if (d.op === 'editar') { if (d.i != null) mio.e = [num(d.i, CLAN_ICONOS), num(d.c, CLAN_COLORES)]; if (d.ab != null) mio.ab = d.ab ? 1 : 0; await st.put('cl:' + mio.id, mio); return [{ ok: true }, 200, true]; }
  if (d.op === 'miembro') {
    const a = String(d.a || '').toLowerCase();
    if (d.que === 'aceptar' || d.que === 'rechazar') { if (!(mio.ped || []).includes(a)) return mal('no existe', 404); if (d.que === 'aceptar' && await meter(mio, a)) return [{ ok: true }, 200, true]; mio.ped = mio.ped.filter(x => x !== a); await st.put('cl:' + mio.id, mio); return d.que === 'aceptar' ? mal('no se pudo', 409) : [{ ok: true }, 200, false]; }
    if (!mio.mi.includes(a) || a === d.u) return mal('no existe', 404);
    if (d.que === 'sacar') { await sacar(mio, a); return [{ ok: true }, 200, true]; }
    if (d.que === 'lider') { mio.lid = a; await st.put('cl:' + mio.id, mio); return [{ ok: true }, 200, true]; }
  }
  return mal('pedido inválido');
}
export async function clanBorrar(st, id) { const c = await st.get('cl:' + id); if (!c) return false; for (const u of c.mi) { const V = await st.get('u:' + u); if (V) { delete V.cl; await st.put('u:' + u, V); } } await st.delete('cl:' + id); return true; }
export async function clanBaja(st, u) { const U = await st.get('u:' + u), c = U && U.cl && await st.get('cl:' + U.cl); if (!c) return; c.mi = c.mi.filter(x => x !== u); if (!c.mi.length) return st.delete('cl:' + c.id); if (c.lid === u) c.lid = c.mi[0]; await st.put('cl:' + c.id, c); }
