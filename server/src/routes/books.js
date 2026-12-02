import { Router } from 'express';
import { getDB } from '../db.js';

const router = Router();

// Manual validation helper using plain if-statements
function validateBook(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    errors.push('Book must be a JSON object.');
    return errors;
  }

  if (typeof body.title !== 'string' || body.title.trim() === '') {
    errors.push('title is required and must be a non-empty string.');
  }

  if (typeof body.author !== 'string' || body.author.trim() === '') {
    errors.push('author is required and must be a non-empty string.');
  }

  if (body.genre !== undefined && typeof body.genre !== 'string') {
    errors.push('genre must be a string.');
  }

  if (
    body.price !== undefined &&
    (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0)
  ) {
    errors.push('price must be a number of 0 or more.');
  }

  if (
    body.rating !== undefined &&
    (typeof body.rating !== 'number' ||
      Number.isNaN(body.rating) ||
      body.rating < 0 ||
      body.rating > 5)
  ) {
    errors.push('rating must be a number between 0 and 5.');
  }

  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || body.tags.some((tag) => typeof tag !== 'string')) {
      errors.push('tags must be an array of strings.');
    }
  }

  if (body.inStock !== undefined && typeof body.inStock !== 'boolean') {
    errors.push('inStock must be a boolean.');
  }

  if (
    body.views !== undefined &&
    (typeof body.views !== 'number' || Number.isNaN(body.views) || body.views < 0)
  ) {
    errors.push('views must be a number of 0 or more.');
  }

  return errors;
}

// Helper to build a clean book document with defaults and server-generated timestamps.
// Why we add timestamps ourselves: Unlike Mongoose (which has { timestamps: true }),
// the native MongoDB driver sends plain JS objects straight to the database without
// altering them, so our server code is responsible for setting createdAt and updatedAt.
function buildBookDocument(body) {
  const now = new Date();

  const book = {
    title: body.title.trim(),
    author: body.author.trim(),
    rating: body.rating ?? 0,
    tags: body.tags ?? [],
    inStock: body.inStock ?? true,
    views: body.views ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  if (body.genre !== undefined) {
    book.genre = body.genre.trim();
  }

  if (body.price !== undefined) {
    book.price = body.price;
  }

  return book;
}

// POST /api/books/bulk — insert multiple books at once
// Note: Defined BEFORE any /:id routes so Express doesn't treat "bulk" as an :id parameter.
router.post('/bulk', async (req, res, next) => {
  try {
    // In Express 5, req.body is undefined when no body is sent
    if (!Array.isArray(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: 'Request body must be a non-empty array of books.' });
    }

    const validationErrors = [];
    for (let i = 0; i < req.body.length; i++) {
      const errors = validateBook(req.body[i]);
      if (errors.length > 0) {
        validationErrors.push({ index: i, errors });
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({ error: 'Validation failed.', details: validationErrors });
    }

    const booksToInsert = req.body.map(buildBookDocument);

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Inserts an array of documents into the "books" collection in one operation.
    // Returns { acknowledged, insertedCount, insertedIds } where insertedIds maps each
    // array index (0, 1, ...) to its newly generated ObjectId.
    const result = await collection.insertMany(booksToInsert);

    res.status(201).json({ insertedCount: result.insertedCount });
  } catch (error) {
    next(error);
  }
});

// POST /api/books — create a single book
router.post('/', async (req, res, next) => {
  try {
    // In Express 5, req.body is undefined when no body is sent
    if (req.body === undefined) {
      return res.status(400).json({ error: 'Request body is required.' });
    }

    const errors = validateBook(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const newBook = buildBookDocument(req.body);

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Inserts a single document into the "books" collection.
    // Returns { acknowledged, insertedId } where insertedId is the new document's ObjectId.
    const result = await collection.insertOne(newBook);

    res.status(201).json({ ...newBook, _id: result.insertedId });
  } catch (error) {
    next(error);
  }
});

export default router;
