# MiEcommerce — flujo de obtención de productos

> Guía de defensa oral para la rama `feat/ecommerce-express-notion` del repositorio `Ul1se/pWeb2`.
>
> El recorrido se contrastó con la implementación actual de `mi-ecommerce-express/`: React + Vite, API REST con Express y PostgreSQL (Neon). Los ejemplos de respuesta son ilustrativos; no representan una consulta ejecutada ahora contra la base de datos.

## 1. Arquitectura general

Cuando el usuario abre el catálogo, React necesita obtener los productos. La información viaja desde el frontend hacia el backend mediante HTTP y vuelve como JSON.

```text
FRONTEND — React
Catalog.jsx → useProducts.js → services/api.js
                    │
                    │ Fetch / HTTP GET
                    ▼
BACKEND — Express
app.js → routes/index.js → productApiRoutes.js
       → productApiController.js
       → productService.js
       → productModel.js
                    │
                    │ SQL parametrizado
                    ▼
BASE DE DATOS — Neon / PostgreSQL
bd/database.js → tablas products y categories
                    │
                    ▼
Filas SQL → Model → Service → Controller
         → respuesta JSON → Fetch → Hook → React
```

**Idea fundamental:** React no consulta SQL ni se conecta directamente a Neon. El frontend consume endpoints HTTP; el backend concentra las reglas de negocio y el acceso a los datos.

## 2. Recorrido archivo por archivo

### Paso 1. React muestra el catálogo

**Archivo:** `front/src/views/Catalog.jsx`

Es la vista que presenta la tienda. Su responsabilidad es mostrar el catálogo, las categorías, el orden seleccionado y los estados de carga y error.

En la implementación actual:

- Importa y utiliza el hook `useProducts()`.
- Lee el texto de búsqueda desde los parámetros de la URL.
- Mantiene la categoría seleccionada y el orden mediante `useState`.
- Pasa los filtros al hook: `q`, `category` y `sort`.
- Renderiza los productos mediante `ProductGrid`.

El filtrado y el ordenamiento del catálogo se solicitan a la API; no se realizan como filtrado principal en el componente React.

### Paso 2. Hook personalizado

**Archivo:** `front/src/hooks/useProducts.js`

El hook separa la lógica de obtención de datos de la interfaz visual. Administra:

- `products`: productos recibidos.
- `loading`: indica si se está cargando.
- `error`: almacena el mensaje de error.
- `live`: representa el estado de la conexión de tiempo real.
- `reload()`: vuelve a solicitar el catálogo.

Utiliza `useEffect` para cargar los productos cuando se monta el componente o cambian los filtros. La función `reload()` utiliza `productsApi.all({q, category, sort})`.

También utiliza un contador con `useRef` para evitar que una respuesta antigua sobrescriba el resultado de una petición más reciente.

**¿Por qué usamos un hook?** Para reutilizar y separar la lógica de carga, errores, actualización y sincronización de la interfaz.

### Paso 3. Servicio de API y Fetch

**Archivo:** `front/src/services/api.js`

Este archivo centraliza las peticiones HTTP. La función `request()`:

1. Construye la URL a partir de la base `VITE_API_URL` o de `/api/v1`.
2. Ejecuta `fetch()`.
3. Interpreta la respuesta JSON.
4. Si la respuesta HTTP no es exitosa, genera un error.
5. Devuelve los datos al servicio que la llamó.

Para consultar el catálogo, `productsApi.all()` construye parámetros con `URLSearchParams`:

```js
const params = new URLSearchParams({
  page: "1",
  limit: "100",
  q,
  category,
  sort
});
const first = await request("/products?" + params);
```

**Detalle importante de esta implementación:** la primera petición solicita hasta 100 productos. Si los metadatos indican que hay más páginas, el servicio recorre las páginas restantes y concatena los resultados. Por eso no hay que afirmar que el catálogo solicita solamente 20 productos ni que hace una única petición cuando existen más de 100.

Para obtener información utilizamos el método HTTP **GET**, porque no estamos creando ni modificando recursos.

### Paso 4. Express recibe la petición

**Archivo:** `back/app.js`

Este archivo configura el servidor Express y los middleware generales. Entre otras cosas:

- Configura CORS.
- Utiliza `express.json()` para interpretar cuerpos JSON.
- Establece encabezados de caché.
- Monta las rutas de la API bajo `/api/v1`.
- Configura las rutas SSR y el middleware de errores.

La línea importante para la API es:

```js
app.use('/api/v1', apiRoutes);
```

Esto significa que las rutas declaradas en el router principal quedan disponibles bajo el prefijo `/api/v1`.

### Paso 5. Router principal y rutas de productos

**Archivos:**

- `back/src/api/routes/index.js`
- `back/src/api/routes/productApiRoutes.js`

El router principal conecta el grupo de rutas de productos:

```js
router.use('/products', require('./productApiRoutes'));
```

Después, `productApiRoutes.js` determina qué controlador se ejecuta según el método y la URL:

```js
router.get('/', wrap(c.list));
router.get('/suggested', wrap(c.suggested));
router.get('/:id/related', wrap(c.related));
router.get('/:id', wrap(c.detail));
```

| Petición | Función |
|---|---|
| `GET /api/v1/products` | Listar productos |
| `GET /api/v1/products/suggested` | Obtener productos sugeridos |
| `GET /api/v1/products/5/related` | Obtener productos relacionados con el ID 5 |
| `GET /api/v1/products/5` | Obtener el producto con ID 5 |

Las rutas de escritura también están en este archivo, pero requieren autenticación y autorización de administrador.

`wrap()` permite que los errores de controladores asíncronos lleguen al middleware centralizado de errores de Express.

### Paso 6. Controller

**Archivo:** `back/src/api/controllers/productApiController.js`

El controlador recibe la petición HTTP, extrae sus parámetros, llama al servicio y construye la respuesta. No ejecuta consultas SQL.

Para listar productos, el código actual es:

```js
async function list(req, res) {
  const page = req.query.page === undefined
    ? 1
    : Number(req.query.page);

  const limit = req.query.limit === undefined
    ? 20
    : Number(req.query.limit);

  res.status(200).json(
    await productService.getProducts(
      page,
      limit,
      req.query
    )
  );
}
```

Conceptos:

- `req`: contiene la información de la petición.
- `req.query`: contiene los parámetros de la URL, como página, límite, búsqueda, categoría y orden.
- `res`: permite construir la respuesta HTTP.
- `res.status(200).json(...)`: responde con código 200 y un objeto JSON.

El valor predeterminado del controlador es página 1 y límite 20. Sin embargo, el servicio del frontend envía explícitamente `limit=100` en la consulta del catálogo.

### Paso 7. Service

**Archivo:** `back/src/services/productService.js`

Es la capa que contiene las reglas de negocio para obtener productos.

En `getProducts(page, limit, filters)`:

1. Valida que la página y el límite sean números enteros válidos.
2. Impide límites menores a 1 o mayores a 100.
3. Limpia y limita la longitud de los filtros de búsqueda y categoría.
4. Determina si debe realizar una consulta general o una consulta filtrada.
5. Solicita al modelo los productos y el total de registros.
6. Devuelve los datos y los metadatos de paginación.

Una parte importante del código es:

```js
const [data, total] = await Promise.all(
  filtered
    ? [
        productModel.search(clean, limit, offset),
        productModel.countFiltered(clean)
      ]
    : [
        productModel.findAll(limit, offset),
        productModel.count()
      ]
);
```

**¿Qué hace `Promise.all()`?** Espera que terminen varias operaciones asíncronas. En este caso, obtiene los productos de la página y calcula el total de resultados en paralelo.

Luego el servicio construye un resultado con esta estructura:

```js
{
  data,
  meta: {
    page,
    limit,
    total,
    totalPages
  }
}
```

El servicio no necesita conocer los detalles de conexión a Neon: delega el acceso a datos al modelo.

### Paso 8. Model

**Archivo:** `back/src/models/productModel.js`

Es la capa que conoce las consultas SQL. Define una consulta base que selecciona campos de productos y relaciona la tabla de categorías:

```js
const select =
  'SELECT p.id,p.name,p.description,p.price,p.stock,' +
  'p.category_id,p.image,p.emoji,p.featured,' +
  'c.name AS category ' +
  'FROM products p ' +
  'LEFT JOIN categories c ON c.id=p.category_id';
```

Para listar productos sin filtros utiliza:

```js
const findAll = async (limit, offset) =>
  (await db.query(
    select + ' ORDER BY p.id LIMIT $1 OFFSET $2',
    [limit, offset]
  )).rows;
```

Conceptos que tenés que explicar:

- **SELECT:** selecciona los campos que se quieren recuperar.
- **FROM products:** indica la tabla principal.
- **LEFT JOIN categories:** relaciona cada producto con su categoría y permite conservar el producto aunque no tenga una categoría coincidente.
- **LIMIT:** limita la cantidad de registros devueltos.
- **OFFSET:** indica cuántos registros se omiten antes de comenzar.
- **$1, $2:** parámetros que se envían separados del texto SQL.

Cuando existen filtros, `search()` agrega condiciones parametrizadas para el texto y la categoría. El orden se limita a opciones permitidas (`asc` o `desc`), evitando incorporar directamente un valor arbitrario del usuario en la cláusula SQL.

### Paso 9. Conexión con Neon

**Archivo:** `bd/database.js`

Este módulo centraliza el acceso a PostgreSQL mediante el paquete `pg`.

```js
const { Pool } = require('pg');
let pool;

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(
      new Error('Base de datos sin configurar'),
      { status: 503 }
    );
  }

  return pool ||= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5
  });
}

const query = (text, values) =>
  getPool().query(text, values);
```

- `DATABASE_URL` contiene la cadena de conexión y debe configurarse como variable de entorno secreta.
- `Pool` administra conexiones reutilizables.
- `query()` permite que los modelos ejecuten consultas parametrizadas.
- La tabla principal es `products`, relacionada con `categories`.

No se deben incluir credenciales de Neon en el frontend ni subirlas al repositorio.

## 3. ¿Cómo vuelve la información a React?

Después de que PostgreSQL obtiene los registros, la respuesta vuelve por las capas:

1. **Model:** recibe las filas devueltas por PostgreSQL.
2. **Service:** organiza los productos y los metadatos de paginación.
3. **Controller:** responde con JSON y HTTP 200.
4. **Express:** envía la respuesta al cliente.
5. **Fetch:** recibe y convierte el JSON.
6. **Hook:** guarda los productos en el estado mediante `setProducts()`.
7. **React:** vuelve a renderizar los componentes que dependen de ese estado.

Ejemplo ilustrativo de respuesta:

```json
{
  "data": [
    {
      "id": 1,
      "name": "Notebook",
      "price": 850000,
      "stock": 5,
      "category": "Electrónica"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 100,
    "total": 1,
    "totalPages": 1
  }
}
```

Los valores son ficticios y sirven únicamente para mostrar la estructura de la respuesta.

## 4. Ejemplo completo: filtrar por categoría y ordenar

Imaginemos que una persona entra al catálogo y selecciona Electrónica y orden ascendente por precio.

La petición puede representarse así:

```http
GET /api/v1/products?page=1&limit=100&category=Electr%C3%B3nica&sort=asc
```

Recorrido:

1. **Catalog.jsx:** el usuario selecciona una categoría y un orden.
2. **useProducts.js:** al cambiar los filtros, el efecto vuelve a ejecutar `reload()`.
3. **api.js:** `productsApi.all()` construye los parámetros y utiliza Fetch.
4. **Express:** recibe la petición bajo `/api/v1`.
5. **Router:** la dirige a la ruta GET de productos.
6. **Controller:** obtiene los valores de `req.query` y llama a `getProducts()`.
7. **Service:** valida la paginación, limpia los filtros y coordina la consulta y el conteo.
8. **Model:** ejecuta la búsqueda con condiciones SQL parametrizadas y el orden permitido.
9. **Neon:** PostgreSQL devuelve las filas.
10. **React:** el hook actualiza el estado y el catálogo vuelve a renderizar los productos.

La categoría y el orden se procesan en el backend; React se encarga de reflejar el resultado.

## 5. Tiempo real: relación con WebSocket

En esta rama, `useProducts.js` también contempla una conexión WebSocket opcional mediante la variable `VITE_WS_URL`.

Cuando está configurada y se establece la conexión:

- El hook escucha mensajes del servidor.
- Si recibe un mensaje con `type: "products:changed"`, programa una recarga silenciosa del catálogo.
- Al abrir la conexión también vuelve a consultar los productos.
- Si la conexión se cierra, intenta reconectarse con una espera progresiva.
- Cuando la pestaña vuelve a estar visible, también solicita una actualización HTTP.

**Distinción importante para la defensa:** WebSocket no reemplaza la consulta inicial REST. La obtención de los productos sigue realizándose mediante GET/Fetch; WebSocket funciona como mecanismo de aviso para que React vuelva a consultar cuando cambia el catálogo. Si `VITE_WS_URL` no está configurada, el hook informa que el tiempo real no está configurado y el catálogo continúa funcionando por HTTP.

## 6. Guion para explicar al profesor

> “Cuando un usuario ingresa a nuestra tienda, React muestra el catálogo mediante el componente Catalog.jsx.
>
> Para obtener los productos utilizamos un hook personalizado llamado useProducts.js, que administra el estado de los productos, la carga, los errores y las actualizaciones.
>
> El hook utiliza el servicio api.js, donde centralizamos las peticiones HTTP mediante Fetch. Desde ahí realizamos una petición GET al endpoint /api/v1/products, enviando los parámetros de paginación, búsqueda, categoría y orden.
>
> La petición llega al servidor Express, configurado en app.js. Después pasa al router principal y llega a las rutas específicas de productos.
>
> La ruta ejecuta el controlador productApiController.js. Este recibe los parámetros de la petición y llama al servicio productService.js.
>
> El servicio contiene las reglas de negocio: valida la paginación, procesa los filtros y solicita los datos al modelo productModel.js. También obtiene el total de resultados para construir los metadatos de paginación.
>
> El modelo es el encargado de ejecutar las consultas SQL parametrizadas. Para ello utiliza database.js, que administra un Pool de conexiones con PostgreSQL alojado en Neon.
>
> La base de datos devuelve los registros y estos vuelven por las mismas capas hasta llegar al controlador, que responde con JSON y un código HTTP 200.
>
> Finalmente, React recibe la respuesta, actualiza el estado mediante useState y muestra los productos en pantalla.
>
> Además, el hook contempla WebSocket como mecanismo opcional de notificación de cambios: cuando recibe un aviso de que cambió el catálogo, vuelve a consultar la API REST. Así mantenemos separada la consulta de datos de las notificaciones en tiempo real.
>
> De esta manera separamos responsabilidades: React se ocupa de la interfaz, Express de las peticiones, el controlador de coordinar la solicitud, el servicio de las reglas de negocio, el modelo del acceso a datos y Neon del almacenamiento persistente.”

## 7. Preguntas que puede hacerte el profesor

| Pregunta | Respuesta |
|---|---|
| ¿React consulta SQL? | No. React consume una API HTTP. |
| ¿Dónde está el SQL? | En `back/src/models/productModel.js`. |
| ¿Qué hace Express? | Gestiona las peticiones y respuestas HTTP. |
| ¿Qué diferencia hay entre Controller y Service? | El Controller coordina la petición HTTP; el Service aplica reglas de negocio. |
| ¿Para qué sirve el Model? | Encapsula las consultas SQL y el acceso a los datos. |
| ¿Qué es Neon? | Un servicio de PostgreSQL en la nube. |
| ¿Qué hace Fetch? | Permite realizar peticiones HTTP desde el frontend. |
| ¿Qué es JSON? | Es el formato utilizado para intercambiar datos entre frontend y backend. |
| ¿Qué hace Promise.all? | Espera varias operaciones asíncronas que se ejecutan en paralelo. |
| ¿Qué hace LIMIT? | Limita la cantidad de registros devueltos. |
| ¿Qué hace OFFSET? | Salta una cantidad de registros antes de devolver resultados. |
| ¿Para qué sirve LEFT JOIN? | Relaciona productos con categorías sin descartar productos por no tener coincidencia en la tabla relacionada. |
| ¿Qué es una API REST? | Una interfaz que expone recursos mediante endpoints y métodos HTTP. |
| ¿WebSocket reemplaza a Fetch? | No. Fetch obtiene los datos; WebSocket puede avisar que cambiaron para volver a consultarlos. |
| ¿Qué es la paginación? | Dividir los resultados en páginas para controlar cuántos registros se consultan en cada petición. |

## 8. Archivos que tenés que saber ubicar

```text
mi-ecommerce-express/
│
├── front/src/views/
│   └── Catalog.jsx
│
├── front/src/hooks/
│   └── useProducts.js
│
├── front/src/services/
│   └── api.js
│
├── back/
│   ├── app.js
│   └── src/
│       ├── api/
│       │   ├── routes/
│       │   │   ├── index.js
│       │   │   └── productApiRoutes.js
│       │   └── controllers/
│       │       └── productApiController.js
│       └── services/
│           └── productService.js
│       └── models/
│           └── productModel.js
│
└── bd/
    └── database.js
```

## 9. Qué conviene dominar para la defensa

1. **Controller vs. Service vs. Model:** saber explicar por qué son capas diferentes.
2. **Fetch y GET:** entender cómo React solicita información.
3. **Paginación:** explicar `page`, `limit`, `LIMIT`, `OFFSET` y `totalPages`.
4. **SQL parametrizado:** explicar por qué se utilizan parámetros y no concatenación de valores.
5. **LEFT JOIN:** explicar cómo se obtiene el nombre de la categoría.
6. **Promise.all:** explicar por qué se consultan los datos y el total en paralelo.
7. **REST y WebSocket:** distinguir la consulta de productos de las notificaciones de cambios.

Si podés seguir una petición desde Catalog.jsx hasta Neon y explicar cómo vuelve la respuesta hasta React, estás demostrando que comprendés la arquitectura completa y no solamente los nombres de los archivos.
