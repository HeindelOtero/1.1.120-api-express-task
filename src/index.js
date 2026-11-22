import { createApp } from "./app.js";
import { connectToDatabase } from "./db.js";

const PORT = process.env.PORT ?? 3001;
const MONGO_URL = process.env.MONGO_URL ?? "mongodb://localhost:27017";
const MONGO_DB = process.env.MONGO_DB ?? "api-express-task";

// Punto de entrada: conecta a MongoDB y arranca el servidor HTTP
const { client, db } = await connectToDatabase(MONGO_URL, MONGO_DB);
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}`);
});

// Cierre ordenado con Ctrl + C
process.on("SIGINT", async () => {
  server.close();
  await client.close();
  process.exit(0);
});
