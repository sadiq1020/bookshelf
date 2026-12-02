import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || 'bookshelf';

if (!uri) {
  throw new Error('MONGODB_URI is missing in environment variables');
}

// Why we create ONE MongoClient and connect once at startup (not inside each request):
// Opening a new database connection takes time (network handshake + authentication).
// MongoClient manages an internal "connection pool" that reuses open connections
// across all incoming HTTP requests. Connecting per request would slow down every
// API call and could quickly exhaust the database's maximum connection limit.
const client = new MongoClient(uri);

let db;

export async function connectDB() {
  if (db) {
    return db;
  }

  // Opens the connection pool to the MongoDB server.
  // Returns a Promise that resolves to the connected MongoClient instance.
  await client.connect();

  // Selects the target database by name (does not make a network call).
  // Returns a Db instance used to access collections and run commands.
  const database = client.db(dbName);

  // Sends a lightweight { ping: 1 } command to confirm the database server is reachable.
  // Returns a Promise that resolves to a document like { ok: 1 }.
  await database.command({ ping: 1 });

  db = database;
  console.log(`Connected to MongoDB database: "${dbName}"`);
  return db;
}

export function getDB() {
  if (!db) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return db;
}

export async function closeDB() {
  // Closes all connections in the MongoClient pool.
  // Returns a Promise that resolves (to undefined) once all connections are closed.
  await client.close();
  db = undefined;
  console.log('MongoDB connection closed.');
}
