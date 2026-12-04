# MiEcommerce — recorrido de los formularios

> Guía de defensa oral para la rama `feat/ecommerce-express-notion` del repositorio `Ul1se/pWeb2`.
>
> Esta guía describe la implementación de la carpeta `mi-ecommerce-express/`: frontend React + Vite, backend Express y PostgreSQL (Neon). Los nombres de archivos y recorridos se contrastaron con el código de esta rama.

## 1. Idea central

El formulario de React **no se conecta directamente con PostgreSQL**. React recoge los datos y envía una petición HTTP a la API. Express recibe la petición, aplica los middleware correspondientes, ejecuta la lógica de negocio y delega las consultas SQL al modelo. Finalmente devuelve una respuesta HTTP/JSON y React actualiza la interfaz.

La separación principal es:

```text
FRONTEND — React
Formulario → estado → validación básica
          │
          │ Fetch / HTTP / JSON
          ▼
BACKEND — Express
Middleware → Router → Controller → Service
                                      │
                                      ▼
                                  Model / SQL
                                      │
                                      ▼
BASE DE DATOS — PostgreSQL (Neon)
          │
          ▼
Respuesta HTTP / JSON
          │
          ▼
React actualiza estado, mensajes o navegación
```

**Responsabilidades:**

- **React:** interfaz, captura de datos, estado y experiencia del usuario.
- **Fetch y `api.js`:** comunicación HTTP con la API.
- **Express:** recepción y organización de las peticiones.
- **Middleware:** procesamiento previo, autenticación y autorización.
- **Controller:** traduce la petición HTTP a una llamada de servicio y arma la respuesta.
- **Service:** aplica reglas de negocio y validaciones.
- **Model:** concentra las consultas SQL parametrizadas.
- **Neon/PostgreSQL:** persiste los datos.

## 2. Login y registro

### Archivos principales

- `front/src/views/Login.jsx`
- `front/src/services/api.js`
- `back/src/api/routes/authApiRoutes.js`
- `back/src/api/controllers/authApiController.js`
- `back/src/services/authService.js`
- `back/src/models/userModel.js`
- `bd/database.js`

### Recorrido del login

1. **El usuario completa el formulario.** En `Login.jsx`, React mantiene `name`, `email`, `password`, `mode` y los estados de error/procesamiento mediante `useState`. El campo nombre aparece en el modo registro.
2. **Se ejecuta `submit(e)`.** `e.preventDefault()` evita la recarga tradicional del navegador. Se activa el estado de procesamiento y se limpia el error anterior.
3. **React llama al servicio del frontend.** Para iniciar sesión ejecuta `authApi.login(email, password)`, definido en `front/src/services/api.js`.
4. **Se envía la petición HTTP.** La función utiliza `fetch` y serializa las credenciales como JSON:

   ```http
   POST /api/v1/auth/login
   Content-Type: application/json

   {
     "email": "usuario@mail.com",
     "password": "********"
   }
   ```

   La URL base se define con `VITE_API_URL` o, si no está configurada, usa `/api/v1`.
5. **Express recibe la petición.** En `back/app.js`, `express.json()` interpreta el cuerpo JSON y las rutas de la API se montan bajo `/api/v1`. La ruta de autenticación está en `authApiRoutes.js`:

   ```js
   router.post('/login', wrap(c.login));
   ```

6. **El controlador delega.** `authApiController.js` recibe `req.body`, llama a `service.login(req.body)` y devuelve el resultado en JSON.
7. **El servicio aplica la lógica de autenticación.** En `authService.js` se busca el usuario, se verifica la contraseña con bcrypt y se genera el JWT. La contraseña no debe guardarse en texto plano.
8. **El modelo consulta PostgreSQL.** `userModel.findByEmail(email)` busca el usuario por email mediante una consulta parametrizada. El modelo utiliza `bd/database.js` para acceder a la base de datos.
9. **La respuesta vuelve a React.** Si el login es correcto, `Login.jsx` ejecuta `setSession(result)` y `navigate('/')`.
10. **Se actualiza el estado global.** `StoreContext.jsx` expone la sesión mediante Context API y la persiste en el almacenamiento local del navegador. Al iniciar la aplicación también intenta validar la sesión con `authApi.me(token)`.

### Recorrido del registro

El registro utiliza el mismo componente y la misma arquitectura, pero llama a:

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "name": "Usuario",
  "email": "usuario@mail.com",
  "password": "********"
}
```

En el código actual, cuando el registro termina correctamente, el formulario vuelve al modo login, limpia la contraseña y muestra el acceso para iniciar sesión. **El registro no inicia automáticamente la sesión.**

## 3. Crear un producto desde Admin

### Archivos principales

- `front/src/views/Admin.jsx`
- `front/src/services/api.js`
- `back/src/api/routes/productApiRoutes.js`
- `back/src/api/controllers/productApiController.js`
- `back/src/services/productService.js`
- `back/src/models/productModel.js`
- `bd/database.js`

### Recorrido de creación

1. **El administrador completa el formulario.** En `Admin.jsx`, el estado `form` contiene `name`, `description`, `price`, `stock`, `category_id` e `image`. La función `update(key, value)` modifica un campo sin perder los demás.
2. **Se ejecuta `save(e)`.** Se evita la recarga con `preventDefault()`. El componente prepara `payload`, convierte los valores numéricos y conserva algunos datos existentes cuando corresponde.
3. **Se llama al servicio del frontend.** Para crear se ejecuta `productsApi.create(payload, session.token)`.
4. **Se prepara la petición HTTP.** En `api.js`, `request()` utiliza Fetch, convierte el objeto a JSON y agrega el token en el encabezado:

   ```http
   POST /api/v1/products
   Content-Type: application/json
   Authorization: Bearer <token>

   {
     "name": "Producto",
     "description": "Descripción",
     "price": 15000,
     "stock": 8,
     "category_id": 1,
     "image": "https://..."
   }
   ```

5. **Express procesa la petición.** Primero intervienen los middleware generales de `back/app.js`, entre ellos `express.json()`. Luego se resuelve la ruta `/api/v1/products`.
6. **La ruta protege la operación.** En `productApiRoutes.js`:

   ```js
   router.post('/', verifyToken, requireAdmin, wrap(c.add));
   ```

   - `verifyToken`: verifica que la petición tenga una autenticación válida.
   - `requireAdmin`: comprueba que el usuario tenga permisos de administrador.
7. **El controlador recibe y responde.** `productApiController.add` llama a `productService.create(req.body)`. Si se crea correctamente, responde con HTTP **201 Created**, incluye la ubicación del recurso en `Location` y devuelve los datos en JSON.
8. **El servicio valida las reglas de negocio.** `productService.create()` usa `normalize()` para limpiar y validar los datos antes de llamar al modelo. Después de crear, notifica el cambio del catálogo mediante `notifyProductChanged()`.
9. **El modelo ejecuta el INSERT.** `productModel.create()` ejecuta un `INSERT INTO products` con parámetros SQL (`$1`, `$2`, etc.). La conexión se obtiene desde `bd/database.js`.
10. **React actualiza la pantalla.** Si la petición sale bien, Admin muestra “Producto guardado correctamente”, limpia el formulario y ejecuta `reload()` para volver a consultar el catálogo.

## 4. Eliminar un producto

La eliminación sigue el mismo recorrido por capas, pero utiliza el método HTTP **DELETE** porque se elimina un recurso identificado por su ID.

```text
Admin.jsx
  │ del(id)
  ▼
productsApi.remove(id, token) — api.js
  │ DELETE /products/:id
  ▼
productApiRoutes.js
  │ verifyToken → requireAdmin
  ▼
productApiController.remove(req.params.id)
  ▼
productService.remove(id)
  ▼
productModel.remove(id)
  │ DELETE FROM products WHERE id=$1
  ▼
PostgreSQL / Neon
  │
  ▼
Respuesta JSON → reload() → React actualiza el listado
```

El modelo utiliza una consulta parametrizada:

```js
const remove = async id =>
  (await db.query(
    'DELETE FROM products WHERE id=$1',
    [id]
  )).rowCount > 0;
```

No hace falta enviar todos los campos del producto: el ID identifica el recurso que se quiere eliminar. En esta implementación, si el producto no existe, el servicio genera un error de recurso no encontrado (HTTP 404).

Sobre los errores de seguridad:

- **401 Unauthorized:** la petición no presenta una autenticación válida.
- **403 Forbidden:** el usuario está autenticado, pero no tiene el rol/permisos requeridos.

## 5. Editar un producto

La edición reutiliza el formulario de administración y el mismo recorrido por capas.

1. Al presionar Editar, Admin guarda el identificador en `editing` y carga los valores del producto en `form`.
2. El administrador modifica los campos.
3. Al enviar, `save()` detecta que `editing` contiene un ID y ejecuta `productsApi.update(editing, payload, session.token)`.
4. `api.js` envía una petición:

   ```http
   PUT /api/v1/products/:id
   Authorization: Bearer <token>
   Content-Type: application/json
   ```

5. Express aplica `verifyToken` y `requireAdmin`.
6. El controlador llama a `productService.update(id, req.body)`.
7. El servicio valida los datos con `normalize()` y delega al modelo.
8. El modelo ejecuta `UPDATE products ... WHERE id=$9` con parámetros SQL.
9. El servicio notifica el cambio del catálogo y Admin ejecuta `reload()`.

La diferencia principal respecto de crear es que la operación identifica un producto existente y ejecuta un **UPDATE**, no un INSERT.

## 6. Archivos que conviene reconocer

| Archivo | Responsabilidad |
|---|---|
| `front/src/views/Login.jsx` | Formularios de login y registro |
| `front/src/views/Admin.jsx` | Formularios de alta, edición y eliminación de productos |
| `front/src/services/api.js` | Fetch, encabezados, JSON y manejo de errores HTTP |
| `front/src/context/StoreContext.jsx` | Estado global, sesión, carrito y favoritos |
| `front/src/hooks/useProducts.js` | Carga y actualización del listado de productos |
| `back/app.js` | Configuración de Express y middleware generales |
| `back/src/api/routes/` | Definición de endpoints y middleware por ruta |
| `back/src/api/controllers/` | Recepción de peticiones y respuestas HTTP |
| `back/src/services/` | Reglas de negocio y validaciones |
| `back/src/models/` | Consultas SQL parametrizadas |
| `bd/database.js` | Conexión con PostgreSQL/Neon |

## 7. Métodos HTTP utilizados

| Operación | Método | Endpoint |
|---|---|---|
| Listar productos | GET | `/api/v1/products` |
| Consultar un producto | GET | `/api/v1/products/:id` |
| Registrar usuario | POST | `/api/v1/auth/register` |
| Iniciar sesión | POST | `/api/v1/auth/login` |
| Consultar sesión/usuario actual | GET | `/api/v1/auth/me` |
| Crear producto | POST | `/api/v1/products` |
| Modificar producto | PUT | `/api/v1/products/:id` |
| Eliminar producto | DELETE | `/api/v1/products/:id` |

## 8. Conceptos que pueden preguntarte

### ¿Por qué el formulario no consulta directamente la base de datos?

Porque el frontend no debe tener credenciales ni acceso directo a PostgreSQL. El backend centraliza la seguridad, las validaciones y las reglas de negocio. React solamente necesita conocer los endpoints y el formato de los datos; no necesita conocer las tablas ni ejecutar SQL.

### ¿Qué diferencia hay entre Router, Controller, Service y Model?

- **Router:** determina qué función atiende un método y una URL.
- **Controller:** recibe `req`, extrae parámetros/cuerpo y construye la respuesta HTTP.
- **Service:** contiene las reglas de negocio, validaciones y coordinación de operaciones.
- **Model:** conoce la estructura de persistencia y ejecuta SQL.

### ¿Qué hace Fetch?

Es la API del navegador que permite realizar peticiones HTTP. En este proyecto, `api.js` centraliza Fetch, los encabezados, la serialización JSON y el tratamiento de respuestas con error.

### ¿Qué hace `express.json()`?

Es un middleware de Express que interpreta cuerpos JSON y deja los datos disponibles en `req.body`.

### ¿Por qué se parametriza SQL?

Para separar los valores de la consulta y reducir el riesgo de inyección SQL. Por ejemplo, `WHERE id=$1` recibe el ID como parámetro y no lo concatena directamente en el texto SQL.

### ¿Qué diferencia hay entre autenticación y autorización?

- **Autenticación:** comprobar quién realiza la petición (por ejemplo, validar el JWT).
- **Autorización:** comprobar qué puede hacer esa persona (por ejemplo, exigir el rol admin).

### ¿Qué significan 201, 401, 403 y 404?

- **201 Created:** el recurso se creó correctamente.
- **401 Unauthorized:** falta una autenticación válida.
- **403 Forbidden:** la identidad está reconocida, pero no tiene permiso.
- **404 Not Found:** no se encontró la ruta o el recurso solicitado.

## 9. Guion para la defensa oral

> “En MiEcommerce los formularios están desarrollados en React. Por ejemplo, el login utiliza estados para capturar el email y la contraseña.
>
> Cuando el usuario envía el formulario, se ejecuta una función que evita la recarga de la página y utiliza Fetch para realizar una petición HTTP a nuestra API Express.
>
> Express recibe la petición mediante una ruta. Antes de llegar al controlador pueden ejecutarse middleware, como el que interpreta JSON o los que verifican el token y los permisos.
>
> El controlador delega el trabajo al servicio, donde se encuentran las reglas de negocio y las validaciones. Después, el servicio se comunica con el modelo, que ejecuta consultas SQL parametrizadas contra PostgreSQL en Neon.
>
> Finalmente, Express devuelve una respuesta HTTP con datos JSON y React actualiza el estado, muestra un mensaje o realiza una navegación.
>
> En el panel de administración, además, las operaciones para crear, modificar y eliminar productos están protegidas: primero se verifica el token y después se comprueba que el usuario tenga rol administrador.
>
> De esta manera separamos la interfaz, la comunicación, la lógica de negocio y el acceso a datos. React no conoce las credenciales ni necesita saber cómo están organizadas las tablas de la base de datos.”

## 10. Recorrido para practicar

Elegí una operación y tratá de reconstruir el camino de los datos sin mirar la respuesta:

1. **Login:** `Login.jsx` → `authApi.login()` → ruta → controlador → servicio → modelo de usuario → Neon → JWT/respuesta → `setSession()`.
2. **Crear producto:** `Admin.jsx` → `productsApi.create()` → ruta protegida → controlador → servicio/normalización → modelo/INSERT → Neon → 201 → `reload()`.
3. **Editar producto:** `Admin.jsx` → `productsApi.update()` → ruta protegida → controlador → servicio → modelo/UPDATE → Neon → respuesta → `reload()`.
4. **Eliminar producto:** `Admin.jsx` → `productsApi.remove()` → ruta protegida → controlador → servicio → modelo/DELETE → Neon → respuesta → `reload()`.

### Los siete archivos prioritarios para estudiar

1. `Login.jsx`
2. `Admin.jsx`
3. `front/src/services/api.js`
4. `back/src/api/routes/productApiRoutes.js`
5. `back/src/api/controllers/productApiController.js`
6. `back/src/services/productService.js`
7. `back/src/models/productModel.js`

Si dominás estos archivos y podés explicar cómo se conectan, vas a poder justificar el recorrido completo desde el formulario hasta la persistencia en Neon.
