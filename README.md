# 🔧 API de Tareas — Express + MongoDB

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
