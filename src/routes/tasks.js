import { Router } from "express";
import { ObjectId } from "mongodb";

/**
 * Valida el cuerpo de una petición de tarea.
 * - En creación (`partial = false`) el título es obligatorio.
 * - En actualización (`partial = true`) todos los campos son opcionales,
 *   pero debe venir al menos uno.
 * Devuelve `{ error }` o `{ data }` con solo los campos permitidos.
 */
function validateTask(body, { partial }) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "El cuerpo debe ser un objeto JSON" };
  }

  const data = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      return { error: "El campo 'title' debe ser un texto no vacío" };
    }
    data.title = body.title.trim();
  } else if (!partial) {
    return { error: "El campo 'title' es obligatorio" };
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      return { error: "El campo 'description' debe ser un texto" };
    }
    data.description = body.description.trim();
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== "boolean") {
      return { error: "El campo 'completed' debe ser true o false" };
    }
    data.completed = body.completed;
  }

  if (partial && Object.keys(data).length === 0) {
    return {
      error: "Indica al menos un campo a actualizar: title, description o completed",
    };
  }

  return { data };
}

/**
 * Middleware: convierte `req.params.id` en un ObjectId.
 * Un ObjectId son 24 caracteres hexadecimales; si no lo es, responde 400.
 */
function parseObjectId(req, res, next) {
  const { id } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ error: "El id no es válido" });
  }
  req.taskId = new ObjectId(id);
  next();
}

/**
 * Express 4 no captura los errores de funciones async: si la promesa falla,
 * este envoltorio pasa el error a `next()` para que lo gestione el manejador
 * de errores de app.js (respuesta 500).
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Crea el router de /tasks usando la colección que se le pasa.
 * Recibir la colección como parámetro permite usar una base de datos
 * distinta en los tests.
 */
export function createTasksRouter(collection) {
  const router = Router();

  // GET /tasks -> lista todas las tareas (más recientes primero)
  router.get("/", asyncHandler(async (_req, res) => {
    const tasks = await collection.find().sort({ createdAt: -1 }).toArray();
    res.json(tasks);
  }));

  // GET /tasks/:id -> una tarea concreta
  router.get("/:id", parseObjectId, asyncHandler(async (req, res) => {
    const task = await collection.findOne({ _id: req.taskId });
    if (!task) return res.status(404).json({ error: "Tarea no encontrada" });
    res.json(task);
  }));

  // POST /tasks -> crea una tarea
  router.post("/", asyncHandler(async (req, res) => {
    const { error, data } = validateTask(req.body, { partial: false });
    if (error) return res.status(400).json({ error });

    const now = new Date();
    const task = {
      title: data.title,
      description: data.description ?? "",
      completed: data.completed ?? false,
      createdAt: now,
      updatedAt: now,
    };

    const { insertedId } = await collection.insertOne(task);
    res.status(201).json({ _id: insertedId, ...task });
  }));

  // PUT /tasks/:id -> actualiza los campos enviados
  router.put("/:id", parseObjectId, asyncHandler(async (req, res) => {
    const { error, data } = validateTask(req.body, { partial: true });
    if (error) return res.status(400).json({ error });

    const updated = await collection.findOneAndUpdate(
      { _id: req.taskId },
      { $set: { ...data, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!updated) return res.status(404).json({ error: "Tarea no encontrada" });
    res.json(updated);
  }));

  // DELETE /tasks/:id -> elimina la tarea
  router.delete("/:id", parseObjectId, asyncHandler(async (req, res) => {
    const { deletedCount } = await collection.deleteOne({ _id: req.taskId });
    if (deletedCount === 0) {
      return res.status(404).json({ error: "Tarea no encontrada" });
    }
    res.status(204).end();
  }));

  return router;
}
