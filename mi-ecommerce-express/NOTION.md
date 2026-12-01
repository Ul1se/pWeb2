# Trazabilidad con Programación Web
Fuente: https://app.notion.com/p/f73d4c11c8b7820686a80190f01496ae
Paso 7: app.js monta /api/v1; src/api/routes/index.js delega en productApiRoutes; productApiController.list llama a productService.getProducts y productModel.findAll. JSON data/meta, paginación y Location en POST. Diferencias: ESM en lugar de CommonJS, Neon en lugar de SQLite, paginación en memoria. Escrituras y otros recursos aún delegan en handlers.js; JWT, WebSocket y despliegue requieren verificación.
