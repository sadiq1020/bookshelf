import express from 'express';
import cors from 'cors';
import booksRouter from './modules/books/books.routes.js';

const app = express();

// Allow requests from the future frontend at http://localhost:3000
app.use(cors({ origin: 'http://localhost:3000' }));

// Parse incoming JSON request bodies (req.body is undefined if no body is sent in Express 5)
app.use(express.json());

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Book routes
app.use('/api/books', booksRouter);

// 404 handler for unmatched routes (Express 5 style, no "*" wildcard)
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error-handling middleware (never leaks stack traces)
app.use((err, req, res, next) => {
  console.error(err);

  // MongoDB duplicate key error (e.g. unique index on title + author violated)
  if (err.code === 11000) {
    return res.status(409).json({
      message: 'A book with this title and author already exists.',
    });
  }

  const status = err.status || 500;
  const message = status === 500 ? 'Internal server error' : err.message;

  res.status(status).json({ message });
});

export default app;
