// ───────── Pase de temporada: una temporada por mes (hora de Paraguay). Solo estética: títulos, skins ya existentes a elección y una skin exclusiva.
// Los puntos salen de la experiencia ganada jugando, con un tope por día: para completar los 12 niveles hacen falta al menos 18 días de juego.
export const PASE = { precio: 1000, porNivel: 1600, topeDia: 1000 };
// premio de cada nivel (1 a 12): t = título (número), c = cofre donde el jugador ELIGE una skin (nunca al azar), p = igual, pero solo personajes, x = exclusiva (0 arma, 1 personaje)
export const PREMIOS = [['t', 0], ['t', 1], ['c', 0], ['t', 2], ['p', 3], ['t', 3], ['c', 1], ['t', 4], ['x', 0], ['c', 2], ['t', 5], ['x', 1]];
// Sin una entrada acá, ese mes no hay pase a la venta: cada temporada necesita su skin de arma y su personaje exclusivos nuevos (también en fps/index.html, TEMPS)
export const TEMPORADAS = { '2027-01': { n: 1, exc: ['a_t_vanguardia', 'p_t_halcon'] } };
// Regalos por mes (hora de Paraguay): la skin se entrega sola a la cuenta que juega una partida ese mes. No se vende ni entra en los cofres
export const REGALOS = { '2027-01': { id: 'p_r_miami' } };
export const nivelPase = pts => Math.min(PREMIOS.length, 1 + Math.floor((pts || 0) / PASE.porNivel));
// suma a los puntos lo que se ganó de experiencia hoy, hasta el tope del día. Devuelve true si cambió algo
export function sumarPuntos(t, dxp, hoy) {
  if (t.d !== hoy) { t.d = hoy; t.h = 0; }
  const mas = Math.max(0, Math.min(dxp | 0, PASE.topeDia - (t.h | 0), PASE.porNivel * (PREMIOS.length - 1) - (t.p | 0)));
  if (!mas) return false; t.h = (t.h | 0) + mas; t.p = (t.p | 0) + mas; return true;
}
