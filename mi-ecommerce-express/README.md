# MiEcommerce — Express + React
Tres carpetas: front (Vite y React), back (Express, CommonJS, API REST), bd (PostgreSQL). Instalar con npm install y npm --prefix front install. Copiar .env.example a .env y configurar DATABASE_URL y JWT_SECRET (mínimo 32 caracteres). Ejecutar npm start y npm --prefix front run dev. npm test ejecuta pruebas unitarias. API: GET /api/v1/products?page=1&limit=20, GET /products/:id, POST/PUT/DELETE products (admin), auth/register, auth/login, auth/me, auth/profile, orders y favorites bajo /api/v1. Consultar NOTION.md para diferencias. No subir credenciales.

SSR EJS: /ssr, /ssr/products/:id, /ssr/login, /ssr/register, /ssr/account. Comparte productService y authService con la API. SESSION_SECRET independiente (mínimo 32 caracteres) para sesiones persistentes en PostgreSQL. No usar credenciales de la base original para las pruebas.

Carrito SSR: /ssr/cart y /ssr/checkout. Ejecutar npm run db:init solo sobre una base nueva o de pruebas; SQL idempotente sin borrar datos. WebSocket local: ws://localhost:3000/ssr/ws (misma sesión). En Vercel se usa polling HTTP para SSR; el relay de catálogo React requiere otro servicio. No hay pasarela de pago real.
