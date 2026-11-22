import { MongoClient } from "mongodb";

/**
 * Abre una conexión a MongoDB y devuelve el cliente y la base de datos.
 * Quien la llama es responsable de cerrar el cliente con `client.close()`.
 */
export async function connectToDatabase(url, dbName) {
  const client = new MongoClient(url);
  await client.connect();
  return { client, db: client.db(dbName) };
}
