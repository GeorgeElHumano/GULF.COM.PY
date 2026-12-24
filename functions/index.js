// Portada según el dominio: thebnkrmedia.com muestra portal/, gulf.com.py sigue con su página.
export const onRequest = ({ request, env, next }) => {
  const u = new URL(request.url);
  if (![u.hostname, request.headers.get('host') || ''].some(h => /(^|\.)thebnkrmedia\.com(:\d+)?$/.test(h))) return next();
  return env.ASSETS.fetch(new Request(new URL('/portal/', u), request));
};
