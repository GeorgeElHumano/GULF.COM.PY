# hz-servidor

Servidor en línea de Hostile Zone: salas privadas, búsqueda de partida y reparto de mensajes entre el anfitrión y los jugadores.

- `src/index.js`: Worker con dos Durable Objects, `Sala` (una por código de sala) y `Lobby` (lista de salas públicas).
- El juego se conecta a `https://gulf.com.py/hz-api` (ruta configurada en `wrangler.jsonc`).
- Para probar en local: `npm install` y `npx wrangler dev`, y abrir el juego con `?api=http://127.0.0.1:8787`.

## Publicar: parche obligatorio

Antes de cada `git push` que cambie el juego (`fps/`), marcar el parche:

```
sh hz-servidor/parche.sh "Título del parche" "novedad 1" "novedad 2"
```

Eso pone la versión en `fps/index.html` (`HZ_BUILD`) y escribe `fps/parche.json` y `fps/parches.json`; los tres archivos van en el mismo commit que el cambio. El juego compara su versión con `min` de `parche.json` y muestra «Parche obligatorio» con el título y las novedades: en el menú, al terminar una partida y antes de entrar a una sala. Nunca en medio de una partida. Sin este paso el cambio se publica igual, pero los jugadores que ya tienen el juego abierto no se enteran hasta que recargan.

Para un arreglo chico que no hace falta forzar: `OPCIONAL=1 sh hz-servidor/parche.sh "Título" "novedad"`.
