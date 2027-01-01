// 1/1/2027: el servidor ya no atiende en gulf.com.py/hz-api (pedido de Jorge). Está en www.thebnkrmedia.com/hz-api (Worker hz-servidor).
// El panel viejo lleva al nuevo; lo demás contesta 410 para que nadie reciba la portada de Gulf con un 200.
export const onRequest = ({ request, next }) => {
  const u = new URL(request.url);
  if (![u.hostname, request.headers.get('host') || ''].some(h => /^(www\.)?gulf\.com\.py(:\d+)?$/.test(h))) return next();
  if (/^\/hz-api\/admin\/?$/.test(u.pathname)) return Response.redirect('https://www.thebnkrmedia.com/hz-api/admin', 302);
  return new Response(JSON.stringify({ error: 'servidor mudado a www.thebnkrmedia.com/hz-api' }), { status: 410, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
};
