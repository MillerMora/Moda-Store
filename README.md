# Moda Store – versión 3 (base de datos `pintapp`)

    docker compose up --build

- Tienda: http://localhost:8080 — Inicio, Tienda, detalle de prenda, Nosotros, Contacto, Carrito, Mi perfil
- Ingreso único: /ingresar · Registro: /registro · Recuperar contraseña: /recuperar
- Panel: /admin (entra por /ingresar con admin@tienda.com / admin123)

Usa un volumen nuevo (`pintapp_data`). El volumen de versiones anteriores (`..._dbdata`) ya no se usa y puede borrarse con
`docker volume ls` y `docker volume rm <nombre>`.

La recuperación de contraseña aún no envía correos: con `DEMO_RESET_LINK: "true"` (docker-compose.yml) el enlace se muestra
en pantalla y siempre queda en `docker compose logs backend`. Ponlo en "false" en producción.
