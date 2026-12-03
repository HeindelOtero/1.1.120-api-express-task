# 🔧 API de Tareas — Express + MongoDB

## 🎬 Vídeo de demostración

▶️ [Ver el vídeo en Google Drive](https://drive.google.com/file/d/1C8md5lOUgt2i-Da9Cr1Da2r_9LsAzx_3/view?usp=sharing)

## 🎯 Objetivo del proyecto

Construir un **API REST puro** (sin frontend) con Express.js y MongoDB, y aprender a **testearlo** con Jest y Supertest. Es el contrapunto al proyecto de lista de tareas en Next.js: aquí se ve cómo funciona un backend Node.js clásico e independiente.

Con este proyecto el alumno aprende:

- Cómo estructurar una aplicación **Express** separando la app del servidor (patrón necesario para testear).
- Cómo implementar un **CRUD REST** con el driver nativo de MongoDB.
- Cómo escribir **tests de integración** con Jest + Supertest sin levantar el servidor real.
- El uso de módulos ES (`"type": "module"`) en Node.js.

## 🏗️ Arquitectura

```
┌──────────┐   HTTP    ┌─────────────────┐   driver    ┌──────────┐
│  Cliente │ ────────► │  Express (app)  │ ──────────► │ MongoDB  │
│ (curl /  │           │  src/app.js     │             │  :27017  │
│  tests)  │           │  src/index.js   │             └──────────┘
└──────────┘           └─────────────────┘
```

| Capa | Tecnología |
|------|------------|
| Servidor | Express 4 |
| Base de datos | MongoDB (driver nativo 6.x) |
| Tests | Jest 30 + Supertest |

### Estructura de carpetas

```
src/
  app.js                  # Definición de la app Express y rutas (exportable)
  index.js                # Punto de entrada: conecta a Mongo y arranca el servidor
  __tests__/
    tasks.test.js         # Tests de integración del CRUD
jest.config.js
```

## ⚙️ Funcionalidades (endpoints)

| Método | Ruta | Acción |
|--------|------|--------|
| GET | `/tasks` | Listar todas las tareas |
| GET | `/tasks/:id` | Obtener una tarea por ID |
| POST | `/tasks` | Crear tarea `{ title, description?, completed? }` |
| PUT | `/tasks/:id` | Actualizar una tarea |
| DELETE | `/tasks/:id` | Eliminar una tarea |
| GET | `/health` | Health check |

### Esquema de la colección `tasks`

```javascript
{
  _id: ObjectId,
  title: String,        // obligatorio
  description: String,
  completed: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## 💡 Solución

1. **Separar `app.js` de `index.js`** es la decisión clave: `app.js` exporta la aplicación Express sin arrancarla, de modo que Supertest puede hacer peticiones contra ella directamente en memoria; `index.js` es el único que llama a `app.listen()`.
2. Las rutas validan la entrada (título obligatorio, `ObjectId` válido) y devuelven los códigos HTTP correctos: `201` al crear, `404` si no existe, `400` si el ID es inválido.
3. Los tests de integración cubren el ciclo completo: crear → listar → obtener → actualizar → borrar.

## 🚀 Cómo ejecutar

1. Arranca MongoDB en local.
2. (Opcional) Crea `.env`:

```env
PORT=3001
MONGO_URL=mongodb://localhost:27017
```

3. Instala y ejecuta:

```bash
npm install
npm start          # producción
npm run dev        # desarrollo con auto-reload (node --watch)
npm test           # ejecutar los tests
```

### Ejemplo de uso

```bash
curl -X POST http://localhost:3001/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Aprender Express"}'

curl http://localhost:3001/tasks
```

## 📝 Notas de la entrega

### Estructura implementada

```
src/
  app.js                  # createApp(db): crea la app Express sin arrancarla
  index.js                # Conecta a MongoDB y llama a app.listen()
  db.js                   # connectToDatabase(url, dbName)
  routes/tasks.js         # Router de /tasks: validación + CRUD
  __tests__/tasks.test.js # 23 tests de integración (Jest + Supertest)
jest.config.js
.env.example
```

### Configuración

El archivo `.env` es opcional; si no existe se usan estos valores (ver `.env.example`):

| Variable | Por defecto |
|----------|-------------|
| `PORT` | `3001` |
| `MONGO_URL` | `mongodb://localhost:27017` |
| `MONGO_DB` | `api-express-task` |

Se carga con la opción nativa de Node `--env-file-if-exists` (sin depender de `dotenv`).

### Respuestas de la API

| Método | Ruta | Éxito | Errores |
|--------|------|-------|---------|
| GET | `/health` | `200 { status: "ok" }` | — |
| GET | `/tasks` | `200` lista (más recientes primero) | — |
| GET | `/tasks/:id` | `200` tarea | `400` id inválido, `404` no existe |
| POST | `/tasks` | `201` tarea creada | `400` título ausente/vacío, tipos incorrectos o JSON mal formado |
| PUT | `/tasks/:id` | `200` tarea actualizada | `400` id inválido o sin campos válidos, `404` no existe |
| DELETE | `/tasks/:id` | `204` sin contenido | `400` id inválido, `404` no existe |

Los errores siempre devuelven `{ "error": "mensaje" }`.

### Decisiones

- **`createApp(db)` recibe la base de datos como parámetro** (inyección de dependencias). Así `index.js` le pasa la base real y los tests le pasan una base de pruebas, sin cambiar el código de la app.
- **Rutas en un router aparte** (`routes/tasks.js`) para que `app.js` solo monte middlewares y rutas.
- **Validación en una sola función** (`validateTask`) que sirve para crear (título obligatorio) y actualizar (actualización parcial, al menos un campo). Solo se guardan los campos del esquema; los demás se ignoran.
- **`PUT` es una actualización parcial**: solo cambia los campos enviados y siempre actualiza `updatedAt`.
- **`DELETE` responde `204`** (sin cuerpo), el código estándar cuando no hay nada que devolver.
- **Errores async en Express 4**: Express 4 no captura las promesas rechazadas, así que cada ruta usa `asyncHandler`, que envía el error al manejador central (`500`).
- **Tests contra MongoDB real** en una base de datos separada (`api-express-task-test`), que se vacía antes de cada test y se elimina al terminar. No tocan los datos de desarrollo.
- **Jest con módulos ES**: se ejecuta con `node --experimental-vm-modules` desde el script `npm test`, que funciona igual en Windows, macOS y Linux.

<!-- BEGIN cc:que-se-valora -->
¡Hola! Soy tu tutor y estoy aquí para ayudarte a entender qué es lo que buscamos cuando corregimos tu proyecto "Api Express Task". Es importante que sepas en qué nos fijamos para que puedas enfocar tus esfuerzos.

## 📋 Qué se valora

Cuando revisamos tu proyecto, **lo que más pesa** es que tu API funcione tal y como se pide en el enunciado, es decir, que cumpla con todas las funcionalidades requeridas.

También le damos un **peso importante** a la calidad de tu código y a cómo has estructurado tu proyecto, buscando que sea limpio, legible y bien organizado.

El vídeo demo tiene un **peso importante** porque nos permite ver tu API en acción y cómo interactúas con ella, demostrando que realmente funciona.

Finalmente, aunque con un **peso menor**, valoramos la documentación que incluyas y las decisiones que hayas tomado, explicando por qué hiciste las cosas de cierta manera.

Recuerda que el detalle del enunciado es lo que manda para saber qué tienes que hacer, y la evaluación no penaliza por cosas que el enunciado no te haya pedido.
<!-- END cc:que-se-valora -->
