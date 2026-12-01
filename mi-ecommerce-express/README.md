# MiEcommerce Express
Versión independiente basada en React Bits. front: React, JSX, Context, hooks, Atomic Design y fetch. back: Express, Router, middleware y operaciones REST. bd: conexión Neon. Se conserva el manejador existente para no cambiar contratos ni credenciales de usuarios; sus consultas todavía están dentro de handlers.js. La autenticación heredada utiliza un token firmado propio, no JWT estándar. El relay WebSocket existente está en front/realtime y requiere despliegue separado. El paso 7 de Notion no pudo consultarse: fidelidad exacta pendiente.

Ejecutar npm install en la raíz, configurar DATABASE_URL, SESSION_SECRET y FRONTEND_URL, npm start; en front ejecutar npm install y npm run dev. No publicar secretos. Las pruebas de integración, stock y despliegue están pendientes.
