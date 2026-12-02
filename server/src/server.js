import app from './app.js';
import { connectDB, closeDB } from './db.js';
import { createBookIndexes } from './modules/books/books.service.js';

const port = process.env.PORT || 5000;

let server;

async function startServer() {
  try {
    // Connect to MongoDB first so no requests arrive before the database is ready.
    await connectDB();

    // Ensure required indexes exist before accepting requests.
    await createBookIndexes();

    server = app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close();
  }
  try {
    await closeDB();
    process.exit(0);
  } catch (error) {
    console.error('Error closing MongoDB connection:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
