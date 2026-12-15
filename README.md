# Menú de casa

Web instalable (PWA) para planificar el menú semanal de la familia, con recetas y lista de la compra hecha con **productos y precios reales** del supermercado.

- Abre la web en el iPhone con Safari → botón Compartir → **Añadir a pantalla de inicio**.
- Los precios de Mercadona se descargan solos cada día desde su tienda online pública (`scripts/fetch-mercadona.mjs`, ejecutado por GitHub Actions).
- Cada ingrediente de las recetas busca su producto en el catálogo descargado: si no existe, la app lo indica en vez de inventarlo.

## Añadir otro supermercado
1. Un script que genere `data/<super>.json` con el mismo formato que `data/mercadona.json`.
2. Añadirlo a `STORES` en `app.js` y al workflow.

## Zona de precios
Mercadona tiene precios por almacén. Para fijar una zona, define la variable `WH` (por ejemplo `mad1`, `vlc1`, `bcn1`) en el paso de descarga del workflow.

## Lidl
Lidl bloquea la descarga automática de su web (responde 401), así que en la pestaña Súper se enlazan sus ofertas semanales y la persona apunta a mano los productos que le interesan con su precio.
