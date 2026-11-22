import request from "supertest";
import { createApp } from "../app.js";
import { connectToDatabase } from "../db.js";

// Los tests usan una base de datos propia para no tocar los datos reales
const MONGO_URL = process.env.MONGO_URL ?? "mongodb://localhost:27017";
const TEST_DB = "api-express-task-test";

let client;
let db;
let app;

beforeAll(async () => {
  ({ client, db } = await connectToDatabase(MONGO_URL, TEST_DB));
  app = createApp(db);
});

beforeEach(async () => {
  await db.collection("tasks").deleteMany({});
});

afterAll(async () => {
  await db.dropDatabase();
  await client.close();
});

// Atajo para crear una tarea en los tests
const createTask = (body) => request(app).post("/tasks").send(body);

describe("GET /health", () => {
  test("responde 200 con status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("Ciclo completo del CRUD", () => {
  test("crear → listar → obtener → actualizar → borrar", async () => {
    // Crear
    const created = await createTask({
      title: "Aprender Express",
      description: "Rutas y middlewares",
    });
    expect(created.status).toBe(201);
    const id = created.body._id;

    // Listar
    const list = await request(app).get("/tasks");
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]._id).toBe(id);

    // Obtener
    const one = await request(app).get(`/tasks/${id}`);
    expect(one.status).toBe(200);
    expect(one.body.title).toBe("Aprender Express");

    // Actualizar
    const updated = await request(app)
      .put(`/tasks/${id}`)
      .send({ completed: true });
    expect(updated.status).toBe(200);
    expect(updated.body.completed).toBe(true);
    expect(updated.body.title).toBe("Aprender Express");

    // Borrar
    const deleted = await request(app).delete(`/tasks/${id}`);
    expect(deleted.status).toBe(204);

    // Ya no existe
    const gone = await request(app).get(`/tasks/${id}`);
    expect(gone.status).toBe(404);
  });
});

describe("POST /tasks", () => {
  test("crea la tarea con valores por defecto y fechas", async () => {
    const res = await createTask({ title: "  Tarea mínima  " });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Tarea mínima",
      description: "",
      completed: false,
    });
    expect(res.body._id).toMatch(/^[a-f\d]{24}$/);
    expect(new Date(res.body.createdAt).toString()).not.toBe("Invalid Date");
    expect(res.body.updatedAt).toBe(res.body.createdAt);
  });

  test("acepta description y completed", async () => {
    const res = await createTask({
      title: "Con todo",
      description: "Detalle",
      completed: true,
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ description: "Detalle", completed: true });
  });

  test("ignora campos que no son del esquema", async () => {
    const res = await createTask({ title: "Limpia", hacker: true });
    expect(res.status).toBe(201);
    expect(res.body).not.toHaveProperty("hacker");
  });

  test.each([
    ["sin título", {}],
    ["título vacío", { title: "   " }],
    ["título que no es texto", { title: 123 }],
    ["description que no es texto", { title: "Ok", description: 5 }],
    ["completed que no es booleano", { title: "Ok", completed: "sí" }],
  ])("responde 400 con %s", async (_caso, body) => {
    const res = await createTask(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  test("responde 400 si el JSON está mal formado", async () => {
    const res = await request(app)
      .post("/tasks")
      .set("Content-Type", "application/json")
      .send("{ title: mal");
    expect(res.status).toBe(400);
  });
});

describe("GET /tasks", () => {
  test("devuelve una lista vacía si no hay tareas", async () => {
    const res = await request(app).get("/tasks");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test("devuelve las tareas más recientes primero", async () => {
    await createTask({ title: "Primera" });
    await createTask({ title: "Segunda" });

    const res = await request(app).get("/tasks");
    expect(res.body.map((t) => t.title)).toEqual(["Segunda", "Primera"]);
  });
});

describe("PUT /tasks/:id", () => {
  test("actualiza solo los campos enviados y cambia updatedAt", async () => {
    const { body: task } = await createTask({
      title: "Original",
      description: "Se queda",
    });
    await new Promise((r) => setTimeout(r, 5)); // para que updatedAt cambie

    const res = await request(app)
      .put(`/tasks/${task._id}`)
      .send({ title: "Cambiado" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Cambiado");
    expect(res.body.description).toBe("Se queda");
    expect(res.body.createdAt).toBe(task.createdAt);
    expect(new Date(res.body.updatedAt) > new Date(task.updatedAt)).toBe(true);
  });

  test("responde 400 si no se envía ningún campo válido", async () => {
    const { body: task } = await createTask({ title: "X" });
    const res = await request(app).put(`/tasks/${task._id}`).send({});
    expect(res.status).toBe(400);
  });

  test("responde 400 si un campo no es válido", async () => {
    const { body: task } = await createTask({ title: "X" });
    const res = await request(app)
      .put(`/tasks/${task._id}`)
      .send({ title: "" });
    expect(res.status).toBe(400);
  });
});

describe("Ids inválidos e inexistentes", () => {
  const missingId = "64b000000000000000000000";

  test.each(["get", "put", "delete"])(
    "%s con id mal formado responde 400",
    async (method) => {
      const res = await request(app)[method]("/tasks/no-es-un-id").send({ title: "X" });
      expect(res.status).toBe(400);
    }
  );

  test.each(["get", "put", "delete"])(
    "%s con id que no existe responde 404",
    async (method) => {
      const res = await request(app)[method](`/tasks/${missingId}`).send({ title: "X" });
      expect(res.status).toBe(404);
    }
  );
});

describe("Rutas desconocidas", () => {
  test("responde 404", async () => {
    const res = await request(app).get("/no-existe");
    expect(res.status).toBe(404);
  });
});
