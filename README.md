# HardStore · E-commerce full stack

Trabajo Práctico Final de **Plataformas de Desarrollo**.

Aplicación web completa de e-commerce construida con **React + Vite + Bootstrap 5** en el frontend y
**Node.js + Express + Prisma + SQLite** en el backend. La autenticación es real con **JWT** y
contraseñas hasheadas con **bcrypt**, las rutas se protegen por rol y todos los datos se leen y
escriben en una base de datos mediante la API.

Incluye catálogo público, carrito persistente, checkout con pago simulado, reseñas con votos, perfil
con historial, panel de administración con dos CRUD completos, modo claro/oscuro y notificaciones.

---

## Puesta en marcha

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run db:setup
npm run dev:full
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:3001/api>
- Health check: <http://localhost:3001/api/health>

`npm run db:setup` aplica las migraciones de Prisma y carga los datos iniciales de `db.json`.
La suite de tests es independiente y se ejecuta con `npm test`.

Si el gestor de paquetes bloquea los scripts de instalación de Prisma, aprobalos y regenerá el
cliente:

```bash
npm install-scripts approve @prisma/client @prisma/engines prisma
npm run prisma:generate
```

También se pueden ejecutar los procesos en dos terminales:

```bash
npm run server   # API Express con recarga automática
npm run dev      # Vite en http://localhost:5173
```

## Cuentas de prueba

| Rol | Correo | Contraseña | Permisos |
| --- | --- | --- | --- |
| Administrador | `admin@hardstore.com` | `admin123` | Comprar, opinar, ver su perfil y administrar productos, categorías, pedidos, opiniones, usuarios y configuración |
| Usuario | `user@hardstore.com` | `user123` | Comprar, opinar, consultar su historial y sus pedidos |
| Visitante | — | — | Catálogo, detalle, carrito, login y registro |

Las cuentas se guardan en la base con contraseñas hasheadas. El registro público crea usuarios con
rol `user`. Además de las dos cuentas de prueba, la semilla incluye tres autores históricos de
reseñas (`u-maria`, `u-javier` y `u-sofia`).

---

## Requisitos de la consigna

### Frontend

- **Más de 5 componentes propios** con props: `Navbar`, `ProductCard`, `ProductForm`, `Footer`,
  `SearchBar`, `ConfirmModal`, `Loader`, `ErrorMessage`, `EmptyState`, `ProtectedRoute`, `Layout`,
  `QuantityControl`, `StarRating`, `ReviewsSection`, `OrderStatusBadge` y `ThemeToggle`.
- **Estado con Hooks**: `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`,
  `useDeferredValue` y `useId`.
- **Custom Hooks propios**: `useProducts`, `useProduct`, `useOrders`, `useOrder`, `useReviews` y
  `useUsers`.
- **React Context** para estado global: autenticación, carrito, configuración de la tienda, tema y
  notificaciones.
- **Formularios con validaciones**: login, registro, producto, categoría, reseña, checkout y
  búsqueda.
- **LocalStorage**: sesión con token JWT, carrito y preferencia de tema.
- **React Router DOM** con rutas públicas, privadas y protegidas por rol.
- **Peticiones HTTP** con `fetch`: GET, POST, PUT/PATCH y DELETE.
- **Modal con React Portals**: `ConfirmModal` se renderiza con `createPortal` sobre `document.body`.

### Backend

- **Express modularizado**: `/routes`, `/controllers`, `/middlewares`, `/models` y `/prisma`.
- **Middlewares personalizados**: autenticación JWT, autorización por rol, validación, logger,
  manejo centralizado de errores y 404.
- **DTOs de validación con Zod** para creación y actualización de productos, categorías, reseñas,
  pedidos, usuarios y autenticación.
- **Prisma + SQLite** con migraciones aplicadas y semilla reproducible.
- **CRUD completo de productos** y **segundo CRUD completo de categorías**.
- **JWT** en login y registro, con protección de rutas privadas.
- **Dos roles** (`admin` y `user`) con permisos distintos validados en el backend.
- **Códigos HTTP correctos**: 200, 201, 204, 400, 401, 403, 404, 409 y 500.
- **CORS configurado** por lista de orígenes permitidos.

### Integración frontend + backend

- Login y registro reales contra la API.
- Token JWT persistido y enviado en cada petición autenticada.
- Si el token vence o falta, el frontend redirige al login.
- Si el rol no coincide, el frontend muestra la página 403 y el backend responde 403.
- Los datos de catálogo, configuración, reseñas y pedidos provienen de la base de datos.

### Mejoras opcionales incluidas

- **Nivel intermedio**: segundo módulo CRUD completo de categorías con interfaz de administración,
  validaciones de backend con Zod y validaciones de frontend en tiempo real.
- **Nivel avanzado**:
  - Rutas protegidas por rol en frontend y backend, con vistas específicas para administradores.
  - Sistema de notificaciones propio (Toasts).
  - Loaders de carga reutilizables.
  - Modales animados implementados con React Portals.
  - Búsqueda en tiempo real, filtros por categoría y ordenamiento.
  - Panel de administración con estadísticas de inventario y actualización de estados de pedidos.
  - Tablas de administración para todas las entidades de la base: productos, categorías, pedidos,
    opiniones, usuarios y configuración.

---

## Rutas del frontend

| Ruta | Acceso | Descripción |
| --- | --- | --- |
| `/` | Público | Landing con destacados y categorías |
| `/productos` | Público | Catálogo con búsqueda, filtro y orden |
| `/productos/:id` | Público | Detalle, ficha técnica y reseñas |
| `/carrito` | Público | Carrito persistente con resumen de compra |
| `/login` | Público | Inicio de sesión real contra la API |
| `/registro` | Público | Creación de una cuenta nueva |
| `/checkout` | Autenticado | Datos de envío, pago simulado y confirmación |
| `/perfil` | Autenticado | Historial, resumen, reseñas y datos de cuenta |
| `/perfil/pedidos/:id` | Autenticado | Detalle de un pedido propio o de cualquier pedido si es admin |
| `/admin` | Solo `admin` | CRUD de productos, estadísticas e inventario |
| `/admin/categorias` | Solo `admin` | Segundo CRUD completo de categorías |
| `/admin/pedidos` | Solo `admin` | Tabla de todos los pedidos, cambio de estado y eliminación |
| `/admin/opiniones` | Solo `admin` | Moderación de reseñas: edición y eliminación |
| `/admin/usuarios` | Solo `admin` | CRUD de usuarios y cambio de rol |
| `/admin/configuracion` | Solo `admin` | Edición de la tabla de configuración de la tienda |
| `/acceso-denegado` | Público | Página 403 para roles sin permiso |
| `*` | Público | Página 404 |

## Endpoints de la API

Todas las rutas tienen el prefijo `/api`.

### Autenticación

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/auth/register` | Público | Crea una cuenta con rol `user` y devuelve un JWT |
| POST | `/auth/login` | Público | Valida credenciales y devuelve un JWT |
| GET | `/auth/me` | Autenticado | Devuelve el usuario del token |

### Productos

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/products` | Público | Lista productos (admite `category`, `featured` y `search`) |
| GET | `/products/:id` | Público | Obtiene un producto |
| POST | `/products` | Admin | Crea un producto |
| PUT / PATCH | `/products/:id` | Admin | Actualiza un producto |
| DELETE | `/products/:id` | Admin | Elimina un producto |

### Categorías

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/categories` | Público | Lista categorías |
| POST | `/categories` | Admin | Crea una categoría |
| PUT / PATCH | `/categories/:id` | Admin | Actualiza una categoría |
| DELETE | `/categories/:id` | Admin | Elimina una categoría sin productos asociados |

### Reseñas

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/reviews` | Público | Lista reseñas (filtro `?productId=`) |
| GET | `/reviews/:id` | Público | Obtiene una reseña |
| POST | `/reviews` | Autenticado | Publica una reseña |
| POST | `/reviews/:id/vote` | Autenticado | Vota `like` o `dislike` |
| PATCH | `/reviews/:id` | Autor o admin | Edita una reseña |
| DELETE | `/reviews/:id` | Autor o admin | Elimina una reseña |

### Pedidos

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/orders` | Autenticado | El usuario ve sus pedidos; el admin ve todos |
| GET | `/orders/:id` | Dueño o admin | Obtiene un pedido |
| POST | `/orders` | Autenticado | Crea el pedido, calcula totales y descuenta stock en una transacción |
| PATCH | `/orders/:id/status` | Admin | Actualiza el estado y repone stock si se cancela |
| DELETE | `/orders/:id` | Admin | Elimina un pedido y repone stock si no estaba cancelado |

### Configuración y usuarios

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/settings` | Público | Envío, medios de pago, estados y provincias |
| PUT / PATCH | `/settings` | Admin | Actualiza la configuración de la tienda |
| GET | `/users` | Admin | Lista usuarios sin contraseñas |
| POST | `/users` | Admin | Crea una cuenta con rol `admin` o `user` |
| PATCH | `/users/:id` | Admin | Actualiza nombre, correo, contraseña o rol |
| PATCH | `/users/:id/role` | Admin | Cambia el rol de un usuario |
| DELETE | `/users/:id` | Admin | Elimina usuarios sin pedidos y nunca al último admin |
| GET | `/health` | Público | Estado del servicio |

Los errores responden con un JSON como `{ "message": "..." }` y, en validaciones, incluyen
`errors: [{ field, message }]`.

## Ejemplos de uso con JWT

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hardstore.com","password":"admin123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

# Listado público
curl http://localhost:3001/api/products

# Crear un producto (solo admin)
curl -X POST http://localhost:3001/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Producto de prueba","description":"Descripción de prueba","price":10,"category":"Accesorios","stock":2,"image":"/images/placeholder.svg"}'

# Actualizar y eliminar
curl -X PATCH http://localhost:3001/api/products/19 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"stock":5}'
curl -X DELETE http://localhost:3001/api/products/19 \
  -H "Authorization: Bearer $TOKEN"
```

## Prueba sugerida del flujo completo

1. Iniciar sesión con `admin@hardstore.com` / `admin123`.
2. En `/admin`, crear un producto y verificar el Toast de confirmación.
3. Editar y eliminar el producto; el modal de confirmación se renderiza con React Portals.
4. En `/admin/categorias`, crear una categoría, editarla y eliminarla.
5. Recargar la página: la sesión sigue activa por el JWT guardado en LocalStorage.
6. Agregar productos al carrito, ajustar cantidades y confirmar una compra en `/checkout`.
7. Verificar que el pedido aparezca en `/perfil` y que el stock se haya descontado.
8. Publicar una reseña, votar opiniones y eliminar una reseña propia.
9. Como administrador, abrir un pedido y actualizar su estado.
10. Cerrar sesión e ingresar con `user@hardstore.com` / `user123`. Intentar abrir `/admin`: la app
    muestra la página de acceso denegado y la API también rechaza la operación con 403.
11. Cerrar sesión, entrar a `/registro`, crear una cuenta y comprobar que la sesión se inicia
    automáticamente con rol `user`.

---

## Tests unitarios

El proyecto incluye una suite de tests con **Vitest** y **Testing Library** que no necesita la API
ni la base de datos en ejecución.

```bash
npm test              # ejecuta la suite una vez
npm run test:watch    # modo interactivo
npm run test:coverage # reporte de cobertura en coverage/
```

**14 archivos y 192 tests** cubren:

- **Backend**: `slugify`, `parseId`, `HttpError`, serializadores y manejo de JSON, firma y
  expiración de JWT, `validate` con DTOs de Zod, `authenticate` (con Prisma mockeado),
  `authorize`, `errorHandler` (incluidos los códigos de Prisma), `notFound`, `requestLogger` y
  tests de endpoints con un servidor Express real y Prisma mockeado: autenticación, productos,
  categorías, reseñas, pedidos, usuarios y configuración, incluyendo permisos por rol, validaciones
  y códigos 200, 201, 204, 400, 401, 403, 404 y 409.
- **Frontend**: formato de moneda, números y fechas, iniciales y estado de stock, cálculos de
  carrito y envío, detección de marca de tarjeta, componentes `StarRating`, `QuantityControl`,
  `ErrorMessage`, `Loader` y `ConfirmModal` (incluido su montaje con React Portals), y los custom
  hooks `useProducts`, `useProduct`, `useReviews`, `useOrders` y `useOrder` con la API mockeada.

La cobertura actual es de **99 % de las sentencias** en las capas incluidas en `vitest.config.js`.

---

## Tecnologías

| Paquete | Uso |
| --- | --- |
| React 19 | Interfaz, contexto y componentes |
| Vite 8 | Bundler y servidor de desarrollo |
| Bootstrap 5.3 | Estilos, grilla responsive y modo oscuro |
| Bootstrap Icons | Iconografía |
| React Router DOM 7 | Navegación SPA |
| Express 4 | API REST modularizada |
| Prisma 6 | ORM, migraciones y acceso a datos |
| SQLite | Base de datos local del proyecto |
| JSON Web Token | Autenticación y sesión |
| bcryptjs | Hash de contraseñas |
| Zod | DTOs y validación de entrada |
| CORS | Control de orígenes permitidos |
| Vitest 5 | Tests unitarios y cobertura |
| Testing Library | Renderizado y consultas de componentes y hooks |
| jsdom | Entorno DOM para los tests del frontend |
| ESLint 10 | Calidad de código |

> Requiere Node.js 20 o superior.

## Estructura del proyecto

```text
hardstore/
├── db.json                       # Datos iniciales para la semilla de Prisma
├── docs/
│   └── ACT4AV - FINAL.pdf        # Consigna del trabajo
├── prisma/
│   ├── migrations/               # Migraciones aplicadas
│   ├── schema.prisma             # Modelos User, Category, Product, Review, Order y Settings
│   └── seed.js                   # Carga inicial desde db.json
├── public/
│   ├── images/                   # Imágenes SVG de respaldo
│   └── favicon.svg
├── server/
│   ├── config/
│   │   └── prisma.js             # Cliente Prisma
│   ├── controllers/              # Lógica de auth, productos, categorías, reseñas, pedidos y usuarios
│   ├── dtos/                     # Esquemas Zod de creación y actualización
│   ├── middlewares/              # JWT, roles, validación, errores, 404 y logger
│   ├── models/                   # Acceso a datos con Prisma
│   ├── routes/                   # Routers modulares de Express
│   ├── utils/                    # Serialización, tokens, slugs y errores HTTP
│   ├── app.js                    # Configuración de Express y CORS
│   └── index.js                  # Arranque del servidor
├── src/
│   ├── components/
│   │   ├── ConfirmModal.jsx      # Modal con createPortal
│   │   ├── EmptyState.jsx
│   │   ├── ErrorMessage.jsx
│   │   ├── Footer.jsx
│   │   ├── Layout.jsx
│   │   ├── Loader.jsx
│   │   ├── Navbar.jsx
│   │   ├── OrderStatusBadge.jsx
│   │   ├── ProductCard.jsx
│   │   ├── ProductForm.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── QuantityControl.jsx
│   │   ├── ReviewsSection.jsx
│   │   ├── SearchBar.jsx
│   │   ├── StarRating.jsx
│   │   ├── ThemeToggle.jsx
│   │   └── ToastItem.jsx
│   ├── context/                  # Auth, carrito, tienda, tema y notificaciones
│   ├── hooks/                    # useProducts, useProduct, useOrders, useOrder y useReviews
│   ├── pages/
│   │   ├── AccessDenied.jsx
│   │   ├── Admin.jsx
│   │   ├── AdminCategories.jsx  # Segundo CRUD completo
│   │   ├── Cart.jsx
│   │   ├── Checkout.jsx
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── NotFound.jsx
│   │   ├── OrderDetail.jsx
│   │   ├── ProductDetail.jsx
│   │   ├── Products.jsx
│   │   ├── Profile.jsx
│   │   └── Register.jsx
│   ├── services/
│   │   └── api.js                # Cliente fetch con JWT y manejo de errores
│   ├── utils/
│   │   ├── cart.js
│   │   ├── constants.js
│   │   ├── format.js
│   │   └── shop.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   ├── backend/                  # Utilidades, DTOs, middlewares y JWT
│   └── frontend/                 # Utilidades, componentes y custom hooks
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
├── vite.config.js
└── vitest.config.js
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en el puerto 5173 |
| `npm run server` | Inicia la API Express con recarga automática |
| `npm run start` | Inicia la API Express sin recarga |
| `npm run dev:full` | Inicia API y frontend juntos |
| `npm run prisma:generate` | Genera el cliente de Prisma |
| `npm run prisma:migrate` | Crea y aplica una migración en desarrollo |
| `npm run prisma:deploy` | Aplica migraciones existentes |
| `npm run db:seed` | Recarga los datos iniciales desde `db.json` |
| `npm run db:setup` | Aplica migraciones y ejecuta la semilla |
| `npm run build` | Genera la build de producción en `dist/` |
| `npm test` | Ejecuta los tests unitarios con Vitest |
| `npm run test:watch` | Ejecuta Vitest en modo interactivo |
| `npm run test:coverage` | Genera el reporte de cobertura |
| `npm run preview` | Previsualiza la build |
| `npm run lint` | Ejecuta ESLint |

## Variables de entorno

Copiá `.env.example` a `.env` y ajustá los valores:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="cambiar-por-un-secreto-largo-y-seguro"
JWT_EXPIRES_IN="7d"
PORT=3001
CORS_ORIGIN="http://localhost:5173,http://localhost:4173"
VITE_API_URL="http://localhost:3001/api"
```

- `DATABASE_URL`: ruta del archivo SQLite (relativa a `prisma/schema.prisma`).
- `JWT_SECRET`: clave usada para firmar los tokens. **Cambiala en producción.**
- `JWT_EXPIRES_IN`: vigencia del token.
- `PORT`: puerto del backend.
- `CORS_ORIGIN`: orígenes autorizados, separados por coma.
- `VITE_API_URL`: URL base que consume el frontend.

## Base de datos y datos iniciales

La base local se crea en `prisma/dev.db` y no se versiona. El esquema incluye:

- `User`: nombre, correo único, contraseña hasheada, rol y fecha de alta.
- `Category`: nombre y slug únicos, ícono y descripción.
- `Product`: datos comerciales, precio, existencias, categoría, imagen, destacados y ficha técnica.
- `Review`: producto, autor, calificación, comentario y votos.
- `Order`: comprador, ítems, totales, pago, estado y dirección de envío.
- `Settings`: envío, medios de pago, marcas de tarjeta, estados de pedido y provincias.

La semilla carga **18 productos**, **9 categorías**, **5 usuarios**, **9 reseñas**, **6 pedidos** y
**1 configuración**. `db.json` se conserva como fuente editable de la semilla: después de modificarlo,
ejecutá `npm run db:seed`.

Para reiniciar la base desde cero:

```bash
npx prisma migrate reset
```

> Este comando elimina los datos actuales y vuelve a ejecutar la semilla.

## Pagos y stock

- El checkout simula la pasarela de pago y **no procesa dinero real**.
- El backend valida las existencias, calcula subtotal, envío y total, y descuenta el stock dentro de
  una transacción de Prisma.
- Si se cancela un pedido desde el panel de administración, el stock se repone.
- Nunca se persiste el número completo de tarjeta ni el CVV; solo se guarda una etiqueta como
  `Visa •••• 4242 · 3 cuotas`.

## Imágenes

Las fotografías de los productos son URLs remotas de Unsplash. Ante un error de carga se usa
`/images/placeholder.svg`, por lo que el catálogo sigue siendo funcional sin conexión. El formulario
de administración permite indicar otra ruta local (`/images/...`) o una URL externa.

## Entrega

Comprimir el proyecto como `ACT4AV-APELLIDO-FINAL.zip`, incluyendo el código fuente, `prisma/`,
`db.json`, `README.md` y la carpeta `docs/`. Excluir `node_modules`, `dist` y el archivo `.env`
(la configuración se replica desde `.env.example`).
