# hz-servidor

Servidor en línea de Hostile Zone: salas privadas, búsqueda de partida y reparto de mensajes entre el anfitrión y los jugadores.

- `src/index.js`: Worker con dos Durable Objects, `Sala` (una por código de sala) y `Lobby` (lista de salas públicas).
- El juego se conecta a `https://www.thebnkrmedia.com/hz-api` (ruta configurada en `wrangler.jsonc`).
- Para probar en local: `npm install` y `npx wrangler dev`, y abrir el juego con `?api=http://127.0.0.1:8787`.

## Publicar: parche obligatorio

Antes de cada `git push` que cambie el juego (`fps/`), marcar el parche:

```
sh hz-servidor/parche.sh "Título del parche" "novedad 1" "novedad 2"
```

Eso pone la versión en `fps/index.html` (`HZ_BUILD`) y escribe `fps/parche.json` y `fps/parches.json`; los tres archivos van en el mismo commit que el cambio. El juego compara su versión con `min` de `parche.json` y muestra «Parche obligatorio» con el título y las novedades: en el menú, al terminar una partida y antes de entrar a una sala. Nunca en medio de una partida. Sin este paso el cambio se publica igual, pero los jugadores que ya tienen el juego abierto no se enteran hasta que recargan.

Para un arreglo chico que no hace falta forzar: `OPCIONAL=1 sh hz-servidor/parche.sh "Título" "novedad"`.

## Invitación por WhatsApp

El link de una sala es `www.thebnkrmedia.com/hz/i/SALA/usuario/T48es-abc123` (equipo + skin + idioma + foto). `src/invitar.js` responde la vista previa y la imagen con el soldado y el nick, y manda al juego con `?sala=`.

- **La foto** la saca el juego al entrar a una sala (`invTarj` en `fps/index.html`): el soldado con el arma de más bajas y la skin puesta en esa arma. Se guarda una por cuenta. Las skins nuevas de arma salen solas.
- **Las tarjetas de `inv/`** (una por skin de personaje y equipo) son el respaldo, por si la foto no llegó a subir.

**Regla: cada skin de personaje nueva se entrega con su tarjeta de invitación.** `python3 herramientas/ret.py T_<pid>,D_<pid>` y después `python3 herramientas/tarj.py T<número>,D<número>` (las rutas de trabajo están arriba en cada archivo). `parche.sh` no marca el parche si falta alguna.
