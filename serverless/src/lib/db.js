import { MongoClient } from 'mongodb';

// La promesa vive fuera del handler para reutilizar la conexion entre invocaciones.
let clientPromise;

export function getClient() {
  if (!clientPromise) {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI no esta configurada');
    clientPromise = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 })
      .connect()
      .catch((err) => { clientPromise = undefined; throw err; });
  }
  return clientPromise;
}

export async function getDb() {
  return (await getClient()).db(process.env.DB_NAME || undefined);
}
