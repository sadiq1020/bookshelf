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

// Error-handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

export default app;
