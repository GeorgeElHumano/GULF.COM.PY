# hz-servidor

Servidor en línea de Hostile Zone: salas privadas, búsqueda de partida y reparto de mensajes entre el anfitrión y los jugadores.

- `src/index.js`: Worker con dos Durable Objects, `Sala` (una por código de sala) y `Lobby` (lista de salas públicas).
- El juego se conecta a `https://gulf.com.py/hz-api` (ruta configurada en `wrangler.jsonc`).
- Para probar en local: `npm install` y `npx wrangler dev`, y abrir el juego con `?api=http://127.0.0.1:8787`.
