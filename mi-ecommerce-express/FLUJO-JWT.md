# Flujo de autenticación JWT — MiEcommerce Express

## 1. ¿Para qué usamos JWT?

En la aplicación React (SPA), usamos JSON Web Token (JWT) para autenticar al usuario ante la API REST de Express.

El token permite que el backend reconozca al usuario en las peticiones protegidas sin volver a enviar su contraseña. El JWT está **firmado**, no cifrado: su contenido puede decodificarse, pero la firma permite detectar modificaciones.

> Importante: este documento describe el flujo de autenticación de React contra `/api/v1`. El proyecto también incluye vistas renderizadas en servidor (SSR) que utilizan sesiones con cookie. Son dos mecanismos distintos.

## 2. Recorrido completo

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as React (Login.jsx)
    participant API as api.js / Fetch
    participant X as Express API
    participant C as authController
    participant S as authService
    participant DB as Modelo / PostgreSQL
    participant M as Middleware JWT

    U->>R: Ingresa email y contraseña
    R->>API: authApi.login(email, password)
    API->>X: POST /api/v1/auth/login (JSON)
    X->>C: Ejecuta controlador de autenticación
    C->>S: login(credenciales)
    S->>DB: Busca usuario por email
    DB-->>S: Usuario y hash de contraseña
    S->>S: bcrypt.compare()
    S->>S: jwt.sign() si las credenciales son válidas
    S-->>C: Usuario público + token
    C-->>API: Respuesta JSON
    API-->>R: Resultado del login
    R->>R: setSession(result)
    R->>R: StoreContext persiste pweb2-session en localStorage
    Note over R,API: En siguientes peticiones protegidas
    R->>API: request(path, { token })
    API->>X: Authorization: Bearer <token>
    X->>M: verifyToken
    M->>S: authenticate(token)
    S->>S: jwt.verify() y comprueba expiración
    S->>DB: Busca usuario por ID (sub)
    DB-->>S: Usuario
    S-->>M: Identidad validada
    M-->>X: req.user y next()
    X-->>R: Respuesta del recurso autorizado
```

## 3. Inicio de sesión: desde React hasta Express

### Paso 1 — Formulario React

Archivo: `front/src/views/Login.jsx`

El usuario ingresa email y contraseña. Al enviar el formulario, el componente ejecuta:

```jsx
const result = await authApi.login(email, password);
setSession(result);
navigate("/");
```

- `authApi.login()` solicita iniciar sesión.
- `setSession(result)` actualiza el estado global de sesión.
- `navigate("/")` vuelve a la tienda después de iniciar sesión.

El componente no genera el JWT: eso lo hace el backend.

### Paso 2 — Servicio HTTP del frontend

Archivo: `front/src/services/api.js`

La función de autenticación ejecuta:

```js
login: (email, password) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  })
```

La función `request()` utiliza `fetch()` para comunicarse con Express. El cuerpo viaja como JSON.

Endpoint: `POST /api/v1/auth/login`.

### Paso 3 — Controlador del backend

Archivo: `back/src/controllers/authController.js`

El controlador recibe la solicitud y delega la operación al servicio de autenticación. Su responsabilidad es coordinar la petición y la respuesta HTTP; la validación de credenciales y la creación del token pertenecen al servicio.

### Paso 4 — Servicio de autenticación

Archivo: `back/src/services/authService.js`

La función `login()` realiza estas operaciones:

1. Valida que email y contraseña tengan el formato esperado.
2. Busca al usuario mediante `userModel.findByEmail()`.
3. Comprueba la contraseña con `verifyPassword()`, que utiliza `bcrypt.compare()` para hashes bcrypt.
4. Si las credenciales no coinciden, genera un error 401.
5. Si son correctas, genera el token con `jwt.sign()`.

Fragmento representativo del proyecto:

```js
jwt.sign(
  { sub: String(u.id) },
  secret(),
  {
    algorithm: "HS256",
    expiresIn: "24h"
  }
)
```

Significado:

| Elemento | Función |
|---|---|
| `sub` | Identificador del usuario (subject). |
| `secret()` | Obtiene `JWT_SECRET` desde las variables de entorno. |
| `HS256` | Algoritmo de firma HMAC-SHA256. |
| `expiresIn: "24h"` | El token vence a las 24 horas. |

El secreto debe estar configurado en el backend y tener al menos 32 caracteres según la validación del servicio. No debe incluirse en React ni subirse al repositorio.

El servicio devuelve un objeto con el usuario público y el token. El usuario público se construye con datos seleccionados; no incluye el hash de la contraseña.

## 4. ¿Dónde se guarda el JWT?

Archivo: `front/src/context/StoreContext.jsx`

El componente `StoreProvider` administra la sesión global de React.

La clave utilizada es:

```js
pweb2-session
```

Cuando React ejecuta `setSession(result)`, cambia el estado `session`. Un efecto de React persiste el objeto de sesión:

```js
useEffect(() => {
  if (session) {
    localStorage.setItem(
      "pweb2-session",
      JSON.stringify(session)
    );
  } else {
    localStorage.removeItem("pweb2-session");
  }
}, [session]);
```

Al iniciar la aplicación, el contexto intenta recuperar la sesión guardada. Si encuentra un token con formato básico de JWT, restaura el objeto y luego llama a `authApi.me(token)` para que el backend valide la sesión. Si la validación falla, limpia el estado de sesión.

**Aclaración:** localStorage almacena el objeto de sesión del frontend, que incluye el token y los datos públicos del usuario. El JWT no se guarda en la base de datos como una sesión de servidor.

## 5. ¿Cómo se envía el JWT en las siguientes peticiones?

Archivo: `front/src/services/api.js`

La función `request()` recibe el token como opción y agrega el encabezado:

```js
const headers = {
  ...(options.body
    ? { "Content-Type": "application/json" }
    : {}),
  ...(token
    ? { Authorization: "Bearer " + token }
    : {}),
  ...options.headers
};
```

Ejemplo conceptual de petición:

```http
GET /api/v1/auth/me
Authorization: Bearer eyJhbGciOi...
```

El prefijo `Bearer` identifica el esquema de autenticación. El token viaja en el encabezado HTTP, no en la URL.

## 6. ¿Cómo lo verifica Express?

Archivo: `back/src/middleware/auth.js`

El middleware `verifyToken`:

1. Lee `req.headers.authorization`.
2. Comprueba que tenga el formato `Bearer <token>`.
3. Extrae el token.
4. Llama a `authService.authenticate(token)`.
5. Si es válido, asigna el usuario autenticado a `req.user`.
6. Ejecuta `next()` para continuar hacia el siguiente middleware o controlador.
7. Si falta el token, es inválido o venció, deriva un error 401 al manejador de errores.

En `authService.authenticate()`, el backend ejecuta `jwt.verify()` con el secreto y acepta únicamente el algoritmo HS256. También comprueba que el identificador `sub` sea válido y busca nuevamente al usuario por ID.

### Autenticación y autorización

El proyecto diferencia dos responsabilidades:

- **Autenticación (AuthN):** comprobar quién es el usuario. La realiza `verifyToken`.
- **Autorización (AuthZ):** comprobar qué puede hacer. Por ejemplo, `requireAdmin` verifica que `req.user.role` sea `admin`; si no, devuelve 403.

| Código HTTP | Significado | Ejemplo |
|---|---|---|
| 401 | No autenticado | Falta un token, es inválido o venció. |
| 403 | Sin permiso | El usuario está autenticado, pero no tiene rol de administrador. |

## 7. ¿Qué sucede al cerrar sesión?

En React, cerrar sesión consiste en ejecutar `setSession(null)`. El efecto de `StoreContext.jsx` elimina la clave `pweb2-session` de localStorage.

Como el JWT es autocontenido y no se mantiene una lista de revocación en este flujo, eliminarlo del navegador no invalida por sí solo una copia que alguien ya hubiera obtenido. El token seguirá siendo verificable hasta su vencimiento, salvo que se implemente una estrategia adicional de revocación.

## 8. Diferencia entre JWT de React y sesiones SSR

El backend también tiene rutas SSR que utilizan sesiones del servidor.

| React SPA + API REST | Vistas SSR |
|---|---|
| Envía email y contraseña a `/api/v1/auth/login`. | Envía credenciales al formulario SSR. |
| Recibe un JWT. | El servidor guarda el usuario en `req.session.user`. |
| El frontend persiste el token en `localStorage`. | El navegador conserva una cookie de sesión. |
| Envía `Authorization: Bearer`. | El navegador envía la cookie de sesión. |
| `verifyToken` valida el JWT. | El middleware de sesión recupera la sesión. |

Por lo tanto, no hay que afirmar que todas las pantallas o rutas del proyecto usan JWT: la aplicación React usa JWT para la API y las vistas SSR utilizan sesiones.

## 9. Seguridad: puntos para explicar

- Las contraseñas se almacenan como hashes, no como texto plano.
- El JWT está firmado, no cifrado.
- El secreto JWT permanece exclusivamente en el backend.
- El token tiene vencimiento de 24 horas.
- El backend verifica firma y expiración en cada petición protegida.
- Guardar tokens en localStorage es práctico, pero una vulnerabilidad XSS podría permitir que un script los lea. Una alternativa es usar cookies `HttpOnly`, `Secure` y `SameSite`, con protección CSRF y configuración apropiada.

## 10. Defensa oral: respuesta modelo

**Pregunta: ¿Cómo implementaron JWT en MiEcommerce Express?**

En nuestra aplicación React utilizamos JWT para autenticar las peticiones contra la API REST desarrollada con Express. Cuando el usuario inicia sesión, React envía el email y la contraseña mediante una petición POST al endpoint de autenticación. El backend busca al usuario en la base de datos y verifica la contraseña utilizando bcrypt. Si las credenciales son correctas, el servicio genera un JWT firmado con HS256, que contiene el identificador del usuario y tiene una duración de 24 horas. Express devuelve el token al frontend y React lo guarda en localStorage mediante StoreContext. En las siguientes peticiones protegidas, el frontend envía el token en el encabezado Authorization con el esquema Bearer. Un middleware de Express verifica su firma y vencimiento, identifica al usuario y permite continuar. Si el token no es válido, devuelve 401. Si el usuario está autenticado pero no tiene permisos suficientes, devuelve 403.

## 11. Preguntas típicas del examen

**¿JWT se guarda en la base de datos?**  
No en este flujo. Se guarda en localStorage del navegador. El backend conserva el secreto para verificar su firma.

**¿Qué diferencia hay entre bcrypt y JWT?**  
bcrypt verifica contraseñas mediante hashes. JWT permite transportar una identidad autenticada entre el frontend y el backend.

**¿JWT está cifrado?**  
No necesariamente. En nuestro proyecto está firmado con HS256, pero su contenido no está cifrado.

**¿Qué pasa si modifico el token?**  
La firma deja de ser válida y `jwt.verify()` rechaza el token.

**¿Qué pasa cuando vence?**  
Después de las 24 horas, la verificación falla. El usuario debe iniciar sesión nuevamente; en este flujo no se documenta un mecanismo de refresh token.

**¿Qué hace Bearer?**  
Indica el esquema utilizado para enviar el token en el encabezado Authorization.

**¿Por qué usamos middleware?**  
Para centralizar la verificación de identidad y reutilizarla en las rutas protegidas, sin repetir la lógica en cada controlador.

**¿Qué diferencia hay entre 401 y 403?**  
401 significa que la petición no está autenticada. 403 significa que el usuario autenticado no tiene permiso para realizar esa acción.

## 12. Archivos del proyecto para seguir el recorrido

1. `front/src/views/Login.jsx` — formulario y envío del login.
2. `front/src/services/api.js` — `authApi.login` y encabezado Bearer.
3. `front/src/context/StoreContext.jsx` — estado y persistencia de sesión.
4. `back/src/controllers/authController.js` — controlador de autenticación de la API.
5. `back/src/services/authService.js` — bcrypt, generación y verificación del JWT.
6. `back/src/middleware/auth.js` — middleware de autenticación y autorización.
7. `back/src/models/userModel.js` — acceso a los datos del usuario.

---

**Idea para memorizar:** Login → Express → bcrypt → jwt.sign → respuesta → localStorage → Authorization: Bearer → verifyToken → req.user → acceso permitido.
