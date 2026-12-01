# Defensa oral — versión Express Notion
Inicio: "Evolucionamos desde Express con EJS y MVC hacia una SPA React que consume una API REST. Ambas interfaces reutilizan servicios. Las rutas no escriben SQL: el controlador interpreta HTTP, el servicio concentra reglas y el modelo consulta PostgreSQL."
## Flujo de productos
front/src/services/api.js → GET /api/v1/products → back/app.js → back/src/api/routes/index.js → productApiRoutes.js → productApiController.list → productService.getProducts → productModel.findAll/search → bd/database.js.
## Seguridad
JWT estándar con jsonwebtoken, bcrypt, verifyToken (401), requireAdmin (403), dotenv y sesiones EJS en PostgreSQL. El rol heredado user se traduce a consumer. Los hashes PBKDF2 antiguos se convierten al iniciar sesión.
## Diferencias justificadas
Neon en lugar de SQLite: persistencia remota. Vercel ejecuta Express bajo demanda, no mantiene el servidor ws abierto. El ws de carrito está implementado en el servidor local, SSR publicado usa polling y React usa storage para pestañas, relay para catálogo pendiente. EJS y React tienen carritos separados: sesión servidor y estado local respectivamente. No hay cobro real.
## Fuentes
Paso 7: https://app.notion.com/p/f73d4c11c8b7820686a80190f01496ae
Sprint 4: https://app.notion.com/p/ffcd4c11c8b783d49e21812ddf93d207
Sprint 5: https://app.notion.com/p/e35d4c11c8b7822d9a5c81e943b9f830
Sprint 6: https://app.notion.com/p/60ad4c11c8b783cca5a201bc1eb8b319
React: https://app.notion.com/p/3e0d4c11c8b78215908201f141faccec
