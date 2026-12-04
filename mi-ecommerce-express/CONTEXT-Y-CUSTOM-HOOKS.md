# Context API y Custom Hooks en MiEcommerce Express

## Objetivo de este documento

Explicar cómo se utilizan **Context API** y los **Custom Hooks** en el frontend de MiEcommerce Express, por qué se eligieron y cómo se relacionan con la arquitectura de React del proyecto.

Archivos principales:

- `front/src/context/StoreContext.jsx`
- `front/src/hooks/useProducts.js`
- `front/src/App.jsx`
- `front/src/views/Catalog.jsx`
- `front/src/views/Cart.jsx`
- `front/src/components/Layout.jsx`

---

## 1. ¿Qué es Context API?

Context API es una funcionalidad de React que permite compartir información entre componentes sin tener que pasarla manualmente mediante props por cada nivel de la estructura.

Cuando un dato debe llegar a componentes que están separados dentro del árbol de React, pasar props por todos los componentes intermedios puede generar **prop drilling**. Context permite evitar ese encadenamiento.

En MiEcommerce Express se utiliza para compartir principalmente:

- El carrito.
- La sesión del usuario.
- Los productos favoritos.
- Las operaciones para agregar, modificar o eliminar elementos del carrito y administrar favoritos.
- Los valores calculados del carrito, como la cantidad de unidades y el total.

### 1.1. Creación del contexto

En `front/src/context/StoreContext.jsx` se crea el contexto:

```jsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const StoreContext = createContext(null);
```

- `createContext(null)` crea el contexto que servirá como canal para compartir el valor.
- `useContext` permite consumir ese valor desde los componentes.
- `useState` administra los estados que se comparten.
- `useEffect` sincroniza ciertos estados con servicios o almacenamiento.
- `useMemo` memoriza el objeto de valor que se entrega al Provider mientras no cambien sus dependencias.

### 1.2. StoreProvider

El componente `StoreProvider` administra los estados y las funciones compartidas. Recibe `children`, es decir, los componentes que estarán dentro del proveedor.

De forma resumida, el patrón es:

```jsx
export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [session, setSession] = useState(null);

  const value = {
    cart,
    session,
    setSession
    // También se exponen favoritos y operaciones del carrito.
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}
```

Este fragmento es esquemático: el archivo real también inicializa datos desde `localStorage`, valida la sesión, obtiene favoritos y define las operaciones del carrito.

El objeto `value` es la información que queda disponible para los componentes consumidores.

### 1.3. ¿Dónde se activa el Provider?

En `front/src/App.jsx`, el proveedor envuelve las rutas:

```jsx
export default function App() {
  return (
    <StoreProvider>
      <Routes>
        {/* Rutas de la aplicación */}
      </Routes>
    </StoreProvider>
  );
}
```

Por estar las páginas dentro de `StoreProvider`, pueden acceder al mismo estado compartido a través del contexto.

### 1.4. ¿Qué comparte el StoreContext?

| Estado o función | Responsabilidad |
|---|---|
| `cart` | Lista de productos agregados al carrito y sus cantidades. |
| `session` | Datos de la sesión y del usuario autenticado. |
| `favorites` | Identificadores de los productos favoritos. |
| `add(product)` | Agrega un producto o incrementa su cantidad si ya estaba. |
| `change(id, quantity)` | Cambia la cantidad de un producto, con un mínimo de una unidad. |
| `remove(id)` | Quita un producto del carrito. |
| `clear()` | Vacía el carrito. |
| `toggleFavorite(id)` | Agrega o elimina un favorito mediante la API, si existe una sesión. |
| `count` | Calcula la suma de las unidades del carrito. |
| `total` | Calcula la suma de precio por cantidad de cada producto. |

### 1.5. Persistencia y sincronización

El Context no guarda datos por sí solo en una base de datos. En este proyecto se combina con otros mecanismos:

- El carrito se inicializa desde `localStorage` y se vuelve a guardar cuando cambia.
- La sesión se recupera desde `localStorage` y se valida con el backend mediante `authApi.me()`.
- Los favoritos se consultan desde la API cuando hay una sesión.
- El evento del navegador `storage` permite sincronizar el carrito cuando cambia en otra pestaña del mismo origen.

Es importante distinguir estas responsabilidades: Context comparte estado dentro de la aplicación React; `localStorage` conserva ciertos datos en el navegador; y el backend con PostgreSQL persiste los datos que corresponden al servidor.

### 1.6. Ejemplos de consumo

En `Cart.jsx`:

```jsx
const { cart, change, remove, total, clear, session } = useStore();
```

La pantalla del carrito obtiene los productos, las funciones para modificarlo, el total y la sesión sin recibirlos como props desde todos los componentes superiores.

En `Layout.jsx`:

```jsx
const { count, session, setSession } = useStore();
```

El encabezado puede mostrar el contador del carrito y las opciones de usuario.

---

## 2. ¿Qué es un Custom Hook?

Un **Custom Hook** es una función propia que utiliza hooks de React y encapsula una lógica que puede ser utilizada por componentes funcionales.

Por convención, su nombre comienza con `use`. Algunos hooks nativos de React son `useState`, `useEffect`, `useRef`, `useCallback` y `useContext`.

Un Custom Hook no es un componente visual: organiza lógica y devuelve datos o funciones para que el componente los utilice.

En este proyecto se destacan dos:

1. `useStore`: Custom Hook que facilita el acceso al Context.
2. `useProducts`: Custom Hook que concentra la lógica de obtención y actualización del catálogo.

## 3. Custom Hook useStore

Al final de `StoreContext.jsx` se define:

```jsx
export const useStore = () => useContext(StoreContext);
```

Es un Custom Hook porque es una función propia que utiliza el hook nativo `useContext`.

Su objetivo es simplificar el acceso al contexto. En lugar de importar el contexto y escribir `useContext(StoreContext)` en cada componente, se importa y utiliza `useStore()`.

Ejemplo:

```jsx
import { useStore } from "../context/StoreContext";

function Cart() {
  const { cart, total, remove } = useStore();

  // La interfaz utiliza esos datos y operaciones.
}
```

Por lo tanto:

- `StoreContext` crea el contexto.
- `StoreProvider` proporciona el valor.
- `useStore` permite consumirlo de forma sencilla.

## 4. Custom Hook useProducts

El otro Custom Hook principal está en:

`front/src/hooks/useProducts.js`

Su responsabilidad es gestionar la lógica relacionada con la obtención y actualización de los productos del catálogo. Así, el componente visual no necesita implementar por sí mismo todos los detalles de las peticiones, los estados de carga, los errores y la conexión opcional por WebSocket.

### 4.1. Parámetros de entrada

```jsx
export function useProducts({
  q = "",
  category = "",
  sort = ""
} = {}) {
  // Lógica del hook
}
```

Recibe:

- `q`: texto de búsqueda.
- `category`: categoría seleccionada.
- `sort`: criterio de ordenamiento.

Los valores predeterminados permiten llamar al hook sin proporcionar todos los parámetros.

### 4.2. Estados y hooks internos

El hook utiliza:

- `useState` para mantener `products`, `loading`, `error` y `live`.
- `useRef` para guardar un identificador de la última solicitud y evitar que una respuesta antigua reemplace datos más recientes.
- `useCallback` para mantener estable la función `reload` mientras no cambien sus dependencias.
- `useEffect` para cargar productos cuando cambian los parámetros y para administrar la conexión WebSocket opcional.

### 4.3. Obtención de productos

La función `reload` llama a:

```jsx
const result = await productsApi.all({ q, category, sort });
```

Esto no consulta Neon directamente desde React. El recorrido es:

1. El hook llama al servicio del frontend `productsApi.all()`.
2. El servicio realiza una petición HTTP al backend Express.
3. Las rutas y capas del backend procesan la solicitud.
4. El modelo ejecuta las consultas correspondientes a PostgreSQL en Neon.
5. El backend devuelve una respuesta JSON.
6. El hook actualiza el estado `products`.
7. React vuelve a renderizar el componente que utiliza esos datos.

### 4.4. Carga, errores y solicitudes concurrentes

- Al comenzar una carga normal, el hook activa `loading` y limpia el error anterior.
- Si la petición tiene éxito, actualiza `products`.
- Si falla, guarda el mensaje en `error`.
- Al finalizar, desactiva `loading`.
- El contador almacenado en `useRef` permite ignorar respuestas de solicitudes anteriores cuando ya se inició una solicitud más reciente.

También admite una recarga silenciosa (`reload({ silent: true }))), que actualiza los datos sin mostrar nuevamente el estado de carga de la pantalla.

### 4.5. Integración opcional con WebSocket

El hook comprueba la variable de entorno `VITE_WS_URL`.

- Si no está configurada, informa que el catálogo funciona por HTTP.
- Si la URL no tiene el formato esperado, informa que es inválida.
- Si se configura, intenta establecer una conexión WebSocket.
- Cuando recibe un mensaje cuyo tipo es `products:changed`, programa una recarga silenciosa de los productos.
- Si la conexión se cierra, intenta reconectarse con una espera progresiva.
- Al desmontarse el componente o cambiar las dependencias, limpia temporizadores, listeners y la conexión.

**WebSocket no reemplaza Fetch/HTTP ni entrega necesariamente todo el catálogo.** En esta implementación funciona como mecanismo de aviso: al recibir el evento de cambio, el hook vuelve a pedir los productos a la API HTTP. Si WebSocket no está configurado, el catálogo sigue funcionando mediante HTTP.

### 4.6. ¿Qué devuelve useProducts?

Al final devuelve:

```jsx
return { products, loading, error, reload, live };
```

| Valor | Uso |
|---|---|
| `products` | Productos obtenidos desde la API. |
| `loading` | Indica si se está realizando una carga visible. |
| `error` | Mensaje de error, si la solicitud falla. |
| `reload` | Función para volver a solicitar los productos. |
| `live` | Estado informativo de la conexión en tiempo real. |

### 4.7. ¿Cómo lo utiliza Catalog.jsx?

En `Catalog.jsx` se llama al hook:

```jsx
const {
  products,
  loading,
  error,
  reload,
  live
} = useProducts({
  q: query,
  category: category === "Todas" ? "" : category,
  sort
});
```

El catálogo recibe los resultados y decide qué mostrar:

- Si `loading` es verdadero, muestra un mensaje de carga.
- Si existe `error`, muestra el error y permite reintentar con `reload`.
- Si hay productos, renderiza los componentes de presentación.
- Si no hay resultados, muestra un mensaje indicando que no se encontraron productos.
- Utiliza `live` para informar el estado de la conexión en tiempo real.

De esta forma, `Catalog.jsx` se concentra en la interfaz y `useProducts.js` encapsula la lógica de datos.

---

## 5. Diferencia entre Context y Custom Hook

Aunque se complementan, no son lo mismo:

| Concepto | Función en el proyecto |
|---|---|
| Context API | Comparte información entre componentes. |
| Provider | Publica el valor del contexto para sus descendientes. |
| `useStore` | Custom Hook que facilita el acceso al Context. |
| `useProducts` | Custom Hook que administra la lógica del catálogo. |

Una forma sencilla de recordarlo:

- **Context responde:** ¿cómo comparto un estado entre diferentes componentes?
- **Custom Hook responde:** ¿cómo organizo y reutilizo una lógica de React?

No todo tiene que ir en Context. El carrito y la sesión se comparten en varias pantallas, por eso forman parte del estado global. La lógica de consulta del catálogo se encapsula en `useProducts`, porque corresponde a esa funcionalidad y no necesita convertirse en estado global de toda la aplicación.

---

## 6. ¿Por qué se eligieron estas soluciones?

### Context API

Se eligió para evitar prop drilling y permitir que distintas partes de la tienda accedan a datos comunes, como el carrito, la sesión y los favoritos.

### useStore

Se creó para no repetir la llamada a `useContext(StoreContext)` en cada componente. Centraliza y simplifica la forma de consumir el contexto.

### useProducts

Se creó para separar la lógica de obtención de productos de la presentación visual. Esto hace que el catálogo sea más sencillo de leer y que la gestión de carga, errores, filtros y actualizaciones esté concentrada en un lugar.

---

## 7. Guion para la defensa oral

En mi proyecto utilicé Context API para compartir información global entre los componentes de React, principalmente el carrito, la sesión del usuario y los favoritos.

Para eso creé un StoreContext y un StoreProvider que envuelve las rutas de la aplicación. Así, componentes como Layout y Cart pueden acceder a los mismos datos sin tener que recibirlos mediante props por todos los niveles.

También creé Custom Hooks para separar y organizar la lógica. Por un lado, useStore simplifica el acceso al contexto. Por otro, useProducts administra la obtención de productos, los estados de carga y error, los filtros y la actualización opcional mediante WebSocket.

De esta manera, Catalog se concentra en mostrar el catálogo, mientras que useProducts se encarga de la lógica para obtener y mantener actualizados los datos.

En definitiva, utilicé Context para compartir estados y Custom Hooks para encapsular y organizar la lógica de React.

---

## 8. Preguntas posibles del profesor

### ¿Cuál es la diferencia entre Context y Custom Hook?

Context permite compartir valores entre componentes. Un Custom Hook es una función propia que encapsula lógica de React. Pueden trabajar juntos, como sucede con useStore.

### ¿Qué es prop drilling?

Es pasar props por varios componentes intermedios para que un componente más profundo pueda recibir un dato. Context permite evitar ese recorrido cuando el dato es compartido.

### ¿Qué sucede si cambia el carrito?

Se actualiza el estado del Provider. React vuelve a renderizar los componentes consumidores que dependen del valor actualizado, como el contador que muestra Layout.

### ¿useProducts consulta directamente Neon?

No. El hook llama a `productsApi.all()`, que realiza una petición HTTP al backend Express. Es el backend el que accede a PostgreSQL en Neon.

### ¿Por qué no pusiste toda la lógica de productos en Context?

Porque la lógica de obtención del catálogo pertenece a esa funcionalidad y no necesita ser global. El Custom Hook la mantiene separada de la interfaz y evita cargar el contexto global con responsabilidades que no corresponden.

### ¿useStore y useProducts son hooks nativos?

No. Son Custom Hooks propios del proyecto. Internamente utilizan hooks nativos de React.

---

## 9. Archivos del proyecto para revisar

- [StoreContext.jsx](front/src/context/StoreContext.jsx): creación del Context, Provider, estados, operaciones y useStore.
- [useProducts.js](front/src/hooks/useProducts.js): Custom Hook de obtención y actualización del catálogo.
- [App.jsx](front/src/App.jsx): ubicación del Provider envolviendo las rutas.
- [Catalog.jsx](front/src/views/Catalog.jsx): consumo de useProducts.
- [Cart.jsx](front/src/views/Cart.jsx): consumo de useStore.
- [Layout.jsx](front/src/components/Layout.jsx): consumo del contador y la sesión mediante useStore.
