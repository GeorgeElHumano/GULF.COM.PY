// ───────── Métricas del juego: solo contadores por día, sin usuario, sin identificador del dispositivo y sin guardar la IP.
// Cada dispositivo sabe qué día abrió el juego por primera vez y manda cuántos días pasaron; el servidor suma en el día de esa primera vez.
const MODOS = ['rondas', 'duelo', 'carrera'];
const diaDe = t => new Date(t - 3 * 3600e3).toISOString().slice(0, 10);
export const BALDES = ['menos de 1 min', '1 a 3 min', '3 a 5 min', '5 a 10 min', 'más de 10 min'];
// de dónde entran: it_*, tk_*, ig_*, fb_* son los mismos contadores, solo de quienes llegan por ahí
export const ORIG = { itch: 'it_', tiktok: 'tk_', instagram: 'ig_', facebook: 'fb_' };
// país: lo dice Cloudflare por la conexión (código de dos letras), nunca el juego. p_AR_v: visitas, _n por primera vez, _j jugaron, _i partidas empezadas, _f terminadas; en mayúscula (_V, _J, _F), solo las de TikTok
const paisDe = p => /^[A-Z]{2}$/.test(p || '') && p !== 'XX' ? p : 'ZZ'; // ZZ: sin identificar
function metPaises(S) {
  const P = {}; for (const [k, v] of Object.entries(S)) { const x = /^p_([A-Z]{2})_([vnjifVJF])$/.exec(k); if (x) (P[x[1]] = P[x[1]] || { p: x[1], v: 0, n: 0, j: 0, i: 0, f: 0, V: 0, J: 0, F: 0 })[x[2]] = v; }
  return Object.values(P).sort((a, b) => b.v - a.v || b.j - a.j || b.f - a.f || (a.p < b.p ? -1 : 1)); // todos, desde 1
}
export async function metAnotar(st, d, ahora = Date.now()) {
  const hoy = diaDe(ahora), k = 'met:' + hoy, D = (await st.get(k)) || {}, mas = (c, n = 1) => { D[c] = (D[c] || 0) + n; }, o = Object.hasOwn(ORIG, d.o) ? ORIG[d.o] : '', los = (c, n = 1) => { mas(c, n); if (o) mas(o + c, n); }; // los(): suma al total y al origen
  const pais = 'p_' + paisDe(d.pais) + '_', por = c => { mas(pais + c); if (d.o === 'tiktok' && 'vjf'.includes(c)) mas(pais + c.toUpperCase()); };
  if (d.t === 'dia') {
    const n = Math.max(0, Math.min(400, d.n | 0)); los('dv'); por('v'); if (!n) { los('dn'); por('n'); }
    if (n === 0 || n === 1 || n === 7 || n === 30) { const r = 'ret:' + diaDe(ahora - n * 864e5), C = (await st.get(r)) || {}; C[n] = (C[n] || 0) + 1; await st.put(r, C); }
  } else if (d.t === 'ini' || d.t === 'fin' || d.t === 'aba') {
    const m = MODOS.indexOf(d.m); if (m < 0) return false; const mp = Math.max(0, Math.min(40, d.mp | 0));
    if (d.t === 'ini') { los('mi'); por('i'); if (d.p) por('j'); mas('mi_' + m); mas('mpi_' + mp); if (d.on) mas('mo'); if (d.p) los('dj');
      if (d.c === 0 || d.c === 1) { const q = d.c ? 'c' : 's'; los('mi' + q); if (d.p) los('dj' + q); } } // c: con cuenta (…c) o sin cuenta (…s); las versiones viejas del juego no lo mandan
    else { const s = Math.max(0, Math.min(7200, Math.round(+d.s || 0)));
      if (d.t === 'fin') { los('mf'); por('f'); mas('mf_' + m); los('ms', s); mas('ms_' + m, s); }
      else { los('ma'); mas('ma_' + m); mas('mpa_' + mp); mas('ab_' + (s < 60 ? 0 : s < 180 ? 1 : s < 300 ? 2 : s < 600 ? 3 : 4)); if (d.x) mas('ax'); } }
  } else return false;
  await st.put(k, D); return true;
}
const cta = (S, x) => ({ sinC: S[x + 'djs'] | 0, conC: S[x + 'djc'] | 0, iniSin: S[x + 'mis'] | 0, iniCon: S[x + 'mic'] | 0 });
async function traer(st, l) { const M = new Map(); for (let i = 0; i < l.length; i += 100) for (const [k, v] of await st.get(l.slice(i, i + 100))) M.set(k, v); return M; }
// períodos que terminan ayer (días completos), cada uno con el período anterior para comparar
export async function metResumen(st, altasDe, ahora = Date.now()) {
  // desde siempre: del primer día con algún dato (métricas, ventas o cuentas) hasta hoy
  const d = i => diaDe(ahora - i * 864e5), uno1 = async p => { for (const k of (await st.list({ prefix: p, limit: 1 })).keys()) return k.slice(p.length); };
  const pri = [await uno1('met:'), await uno1('dia:'), ...Object.keys(altasDe)].filter(x => x >= '2026-12-01').sort()[0] || d(0), N = Math.max(1, Math.round((Date.parse(d(0)) - Date.parse(pri)) / 864e5) + 1);
  const l = [...Array(Math.max(62, N)).keys()].map(d), ls = [...Array(Math.max(100, N + 31)).keys()].map(d);
  const M = await traer(st, l.map(x => 'met:' + x)), V = await traer(st, l.map(x => 'dia:' + x)), Rr = await traer(st, ls.map(x => 'ret:' + x));
  const uno = (i0, n) => { // de i0 días atrás hacia el pasado, n días
    const S = {}, G = {}; for (let i = i0; i < i0 + n; i++) { for (const [k, v] of Object.entries(M.get('met:' + d(i)) || {})) S[k] = (S[k] || 0) + v; const q = V.get('dia:' + d(i)) || {}; for (const c of ['usd', 'pj']) G[c] = (G[c] || 0) + (+q[c] || 0); G.altas = (G.altas || 0) + (altasDe[d(i)] || 0); }
    const ret = q => { let a = 0, b = 0; for (let i = Math.max(1, i0); i < i0 + n; i++) { const C = Rr.get('ret:' + d(i + q)); if (C && C[0]) { a += C[0]; b += Math.min(C[0], C[q] || 0); } } return a ? { n: a, v: b, p: b / a } : null; };
    const mp = {}; for (const [k, v] of Object.entries(S)) { const x = /^mp([ia])_(\d+)$/.exec(k); if (x) (mp[x[2]] = mp[x[2]] || { i: 0, a: 0 })[x[1]] = v; }
    return { nuevos: S.dn | 0, visitas: S.dv | 0, jugaron: S.dj | 0, ini: S.mi | 0, fin: S.mf | 0, aba: S.ma | 0, cerro: S.ax | 0, online: S.mo | 0, dur: S.mf ? S.ms / S.mf : 0, modos: MODOS.map((m, i) => ({ m, i: S['mi_' + i] | 0, f: S['mf_' + i] | 0, a: S['ma_' + i] | 0, dur: S['mf_' + i] ? S['ms_' + i] / S['mf_' + i] : 0 })), baldes: BALDES.map((b, i) => S['ab_' + i] | 0), mapas: mp, r1: ret(1), r7: ret(7), r30: ret(30), usd: G.usd, altas: G.altas, paises: metPaises(S),
      ...cta(S, ''), ...Object.fromEntries(Object.entries(ORIG).map(([k, x]) => [k, { visitas: S[x + 'dv'] | 0, nuevos: S[x + 'dn'] | 0, jugaron: S[x + 'dj'] | 0, ini: S[x + 'mi'] | 0, fin: S[x + 'mf'] | 0, aba: S[x + 'ma'] | 0, dur: S[x + 'mf'] ? S[x + 'ms'] / S[x + 'mf'] : 0, ...cta(S, x) }])) };
  };
  return { ok: true, hoy: d(0), enCurso: uno(0, 1), dia: [uno(1, 1), uno(2, 1)], semana: [uno(1, 7), uno(8, 7)], mes: [uno(1, 30), uno(31, 30)], siempre: [uno(0, N), uno(0, 0)], desde: pri, baldes: BALDES };
}
const pc = x => x ? Math.round(x.p * 100) + ' %' : 'sin datos';
export const metTexto = q => `${q.altas} cuentas nuevas · ${q.visitas} visitas (${q.tiktok.visitas} de TikTok, ${q.itch.visitas} de itch.io)${q.sinC + q.conC ? ' · ' + q.sinC + ' jugaron sin cuenta y ' + q.conC + ' con cuenta' : ''} · ${q.fin} partidas${q.fin ? ' de ' + (q.dur / 60).toFixed(1).replace('.', ',') + ' min' : ''} · vuelven al otro día: ${pc(q.r1)}${q.usd ? ' · US$ ' + q.usd.toFixed(2) : ''}`;
