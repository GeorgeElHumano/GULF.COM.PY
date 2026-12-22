// Hostile Zone: reglas de seguridad. Edad, nombres de usuario, motivos de reporte y límite de compras.
export const EDAD_MIN = 13;        // edad mínima para tener cuenta
export const EDAD_COMPRA = 18;     // edad mínima para comprar Hostile Coins
export const TOPE_USD_30D = 100;   // máximo que una cuenta puede gastar en 30 días
export const MOTIVOS = ['nombre', 'acoso', 'menor', 'trampas', 'otro'];

// nac = 'AAAA-MM'. Sin el día: cuenta como cumplido recién al terminar el mes de cumpleaños.
export function edadDe(nac, ahora = Date.now()) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(nac || '')); if (!m) return null;
  const a = +m[1], me = +m[2], h = new Date(ahora - 3 * 3600e3), ha = h.getUTCFullYear(), hm = h.getUTCMonth() + 1;
  if (me < 1 || me > 12 || a < ha - 110 || a > ha || (a === ha && me > hm)) return null;
  return ha - a - (hm > me ? 0 : 1);
}

// ───────── nombres de usuario (solo a-z 0-9 _ .)
// se buscan en cualquier parte del nombre
const DENTRO = ('hitler nazi swastika kkk holocaust nigger nigga faggot retrasad mongolic maricon ' +
  'pedofil pedophil paedophil childporn incest violador violacion rapist ' +
  'porn hentai blowjob dildo vagina masturb onlyfan prostitut nudes sexting ' +
  'fuck fvck phuck pvta motherf bitch whore asshole cunt ' +
  'hijodeputa hdeputa puta puto pendejo mierda cabron verga chupapija pelotudo conchatumadre conchuda culiad ' +
  'caralho foder buceta viado porra ' +
  'arschloch hurensohn schlampe wichser fotze scheiss scheisse schwuchtel ' +
  'cazzo vaffanculo stronzo troia puttana frocio negro_de ' +
  'suicid killyourself matate').split(' ').map(x => x.replace(/_/g, ''));
// solo si son una palabra entera del nombre (separada por _ . o números), porque también aparecen dentro de palabras comunes
const ENTERA = ('rape anal anus cum cock dick pussy slut fag coon spic chink tit tits penis sex sexo sexy pene pija pito culo teta tetas concha coger garchar trola zorra puta puto pedo pedos pedo13 kike isis shit ' +
  'negrata sudaca bolita cu pau pica fick nutte hure figa culo merda cazzo kys').split(' ');
// palabras comunes que contienen algo de la lista de arriba
const COMUNES = ('computadora computador computacion computa disputa reputacion diputado diputada imputado imputada amputado ignazio ignacio porraso porrazo destroyer destroia').split(' ');
const FUERA = 'discord whatsap wasap watsap guasap telegram instagram snapchat tiktok facebook twitter youtube messenger kikme skype'.split(' ');
const FUERA_ENTERA = 'insta ig snap wsp wpp dsc fb tg yt x_com cel tel telefono phone kik wechat vk'.split(' ');
const OFICIAL = 'admin moderador moderator hostilezone soporte support tebex staff oficial official'.split(' ');
const NUM = [{ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' }, { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' }];
const junta = t => t.replace(/(.)\1+/g, '$1');

// devuelve '' si el nombre está bien, o por qué no: 'ofensivo' | 'contacto' | 'oficial'
export function nombreMalo(u) {
  u = String(u || '').toLowerCase();
  if (u.replace(/\D/g, '').length >= 6) return 'contacto'; // teléfonos y fechas de nacimiento
  if (/(^|[._])(www|https?)([._]|$)|[._](com|net|org|gg|io|me|py|ar|br|tv|xyz|app|link|ly)$/.test(u) || /puntocom|dotcom/.test(u)) return 'contacto';
  const formas = NUM.map(n => u.replace(/\d/g, c => n[c] || '').replace(/[._]/g, '')).concat(u.replace(/[._\d]/g, ''));
  const trozos = new Set(); for (const s of [u, ...NUM.map(n => u.replace(/\d/g, c => n[c] || ''))]) for (const p of s.split(/[._]+/)) { trozos.add(p); trozos.add(junta(p)); trozos.add(p.replace(/\d+/g, '')); }
  for (const s of formas) { trozos.add(s); trozos.add(junta(s)); }
  const hay = (lista, limpiar) => formas.some(f => { let t = f; if (limpiar) for (const c of COMUNES) t = t.split(c).join('#'); const j = junta(t); return lista.some(w => t.includes(w) || j.includes(junta(w)) && junta(w).length >= 4 && junta(w) !== 'niger' && junta(w) !== 'niga'); });
  if (hay(FUERA) || FUERA_ENTERA.some(w => trozos.has(w))) return 'contacto';
  if (formas.some(f => /ni+gg+(a|er)/.test(f)) || hay(DENTRO, true) || ENTERA.some(w => trozos.has(w))) return 'ofensivo';
  if (hay(OFICIAL)) return 'oficial';
  return '';
}
