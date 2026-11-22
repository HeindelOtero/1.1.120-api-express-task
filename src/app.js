import express from "express";
import { createTasksRouter } from "./routes/tasks.js";

/**
 * Crea la aplicación Express SIN arrancarla.
 * Así los tests pueden usarla con Supertest directamente en memoria,
 * y solo `index.js` llama a `app.listen()`.
 *
 * @param {import("mongodb").Db} db base de datos a usar
 */
export function createApp(db) {
  const app = express();

  app.use(express.json());

  // Health check: indica que la API está viva
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/tasks", createTasksRouter(db.collection("tasks")));

  // Rutas que no existen
  app.use((_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
  });

  // Manejador de errores: JSON mal formado y errores inesperados
  // (Express 4 necesita los 4 parámetros para reconocerlo como manejador de errores)
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "El cuerpo no es un JSON válido" });
    }
    console.error(err);
    res.status(500).json({ error: "Error interno del servidor" });
  });

  return app;
}
