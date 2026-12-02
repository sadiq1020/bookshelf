import { Router } from 'express';
import { ObjectId } from 'mongodb';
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

// GET /api/books — list books with filtering, sorting, and pagination
router.get('/', async (req, res, next) => {
  try {
    // Note: in Express 5, req.query is read-only, so we read values into new variables.
    const { genre, inStock, minPrice, maxPrice, search, sortBy, order } = req.query;

    // Build the MongoDB filter object step by step
    const filter = {};

    if (typeof genre === 'string' && genre.trim() !== '') {
      filter.genre = genre.trim();
    }

    if (inStock !== undefined) {
      if (inStock === 'true') {
        filter.inStock = true;
      } else if (inStock === 'false') {
        filter.inStock = false;
      } else {
        return res.status(400).json({ error: 'inStock must be "true" or "false".' });
      }
    }

    // $gte (greater than or equal) and $lte (less than or equal) filter numeric ranges
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        const min = Number(minPrice);
        if (Number.isNaN(min) || min < 0) {
          return res.status(400).json({ error: 'minPrice must be a non-negative number.' });
        }
        filter.price.$gte = min;
      }

      if (maxPrice !== undefined) {
        const max = Number(maxPrice);
        if (Number.isNaN(max) || max < 0) {
          return res.status(400).json({ error: 'maxPrice must be a non-negative number.' });
        }
        filter.price.$lte = max;
      }
    }

    // $regex performs a pattern match on a string field; $options: 'i' makes it case-insensitive.
    // We escape special regex characters so inputs like "C++" don't break the pattern.
    if (typeof search === 'string' && search.trim() !== '') {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = { $regex: escapedSearch, $options: 'i' };
    }

    // Only allow sorting by these safe, expected fields
    const allowedSortFields = ['price', 'rating', 'createdAt'];
    const sortField = sortBy ?? 'createdAt';
    if (!allowedSortFields.includes(sortField)) {
      return res.status(400).json({
        error: `Invalid sortBy field. Allowed values: ${allowedSortFields.join(', ')}.`,
      });
    }

    let sortDirection = -1; // default: descending (newest / highest first)
    if (order !== undefined) {
      if (order === 'asc') {
        sortDirection = 1;
      } else if (order === 'desc') {
        sortDirection = -1;
      } else {
        return res.status(400).json({ error: 'order must be "asc" or "desc".' });
      }
    }
    const sort = { [sortField]: sortDirection };

    // Pagination: page defaults to 1; limit defaults to 10 and is capped at 50
    let page = 1;
    if (req.query.page !== undefined) {
      page = Number.parseInt(req.query.page, 10);
      if (Number.isNaN(page) || page < 1) {
        return res.status(400).json({ error: 'page must be a positive integer.' });
      }
    }

    let limit = 10;
    if (req.query.limit !== undefined) {
      limit = Number.parseInt(req.query.limit, 10);
      if (Number.isNaN(limit) || limit < 1) {
        return res.status(400).json({ error: 'limit must be a positive integer.' });
      }
      if (limit > 50) {
        limit = 50;
      }
    }

    // skip tells MongoDB how many matching documents to jump over before returning results.
    // For example, page 2 with limit 10 skips (2 - 1) * 10 = 10 documents and returns items 11-20.
    const skip = (page - 1) * limit;

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Counts how many documents match the filter (ignores skip and limit).
    // Returns a Promise that resolves to a number.
    const total = await collection.countDocuments(filter);

    // find() does NOT fetch documents immediately—it returns a Cursor (a pointer to the
    // query results) so we can chain .sort(), .skip(), and .limit() before executing.
    // Calling .toArray() actually runs the query on MongoDB and returns a Promise
    // resolving to an array of matching book documents.
    const data = await collection
      .find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .toArray();

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      data,
      meta: { total, page, limit, totalPages },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/books/:id — fetch a single book by its _id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // In MongoDB, _id is stored as a special ObjectId binary type, NOT a plain string.
    // A URL parameter like req.params.id is always a string, so we must validate it with
    // ObjectId.isValid() and convert it using new ObjectId(id) for the query to match.
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Finds the first document matching { _id: new ObjectId(id) }.
    // Returns a Promise that resolves to the book document object, or null if not found.
    const book = await collection.findOne({ _id: new ObjectId(id) });

    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/books/:id — partial update of specific fields using $set
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    // In Express 5, req.body is undefined when no body is sent
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const errors = [];
    const updates = {};

    // Validate only the fields that were actually sent
    if (req.body.title !== undefined) {
      if (typeof req.body.title !== 'string' || req.body.title.trim() === '') {
        errors.push('title must be a non-empty string.');
      } else {
        updates.title = req.body.title.trim();
      }
    }

    if (req.body.author !== undefined) {
      if (typeof req.body.author !== 'string' || req.body.author.trim() === '') {
        errors.push('author must be a non-empty string.');
      } else {
        updates.author = req.body.author.trim();
      }
    }

    if (req.body.genre !== undefined) {
      if (typeof req.body.genre !== 'string') {
        errors.push('genre must be a string.');
      } else {
        updates.genre = req.body.genre.trim();
      }
    }

    if (req.body.price !== undefined) {
      if (
        typeof req.body.price !== 'number' ||
        Number.isNaN(req.body.price) ||
        req.body.price < 0
      ) {
        errors.push('price must be a number of 0 or more.');
      } else {
        updates.price = req.body.price;
      }
    }

    if (req.body.rating !== undefined) {
      if (
        typeof req.body.rating !== 'number' ||
        Number.isNaN(req.body.rating) ||
        req.body.rating < 0 ||
        req.body.rating > 5
      ) {
        errors.push('rating must be a number between 0 and 5.');
      } else {
        updates.rating = req.body.rating;
      }
    }

    if (req.body.tags !== undefined) {
      if (!Array.isArray(req.body.tags) || req.body.tags.some((tag) => typeof tag !== 'string')) {
        errors.push('tags must be an array of strings.');
      } else {
        updates.tags = req.body.tags;
      }
    }

    if (req.body.inStock !== undefined) {
      if (typeof req.body.inStock !== 'boolean') {
        errors.push('inStock must be a boolean.');
      } else {
        updates.inStock = req.body.inStock;
      }
    }

    if (req.body.views !== undefined) {
      if (
        typeof req.body.views !== 'number' ||
        Number.isNaN(req.body.views) ||
        req.body.views < 0
      ) {
        errors.push('views must be a number of 0 or more.');
      } else {
        updates.views = req.body.views;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'At least one valid field to update is required.' });
    }

    updates.updatedAt = new Date();

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Why updateOne needs an operator like $set:
    // Passing a plain object like updateOne(filter, { title: 'New' }) throws an error in MongoDB
    // because updateOne expects update operators ($set, $inc, $push, etc.) to know HOW to modify
    // the document. $set updates only the listed fields and leaves all other fields untouched.
    //
    // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
    // matchedCount = how many documents matched the filter (0 means book not found).
    // modifiedCount = how many documents actually changed (can be 0 if new values equal old values).
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updates }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    // Fetches the updated book document so we can return the latest state to the client.
    // Returns a Promise that resolves to the updated document object, or null.
    const updatedBook = await collection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
});

// PUT /api/books/:id — full replacement of a book document using replaceOne
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    if (req.body === undefined) {
      return res.status(400).json({ error: 'Request body is required.' });
    }

    const errors = validateBook(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Fetches the existing book so we can preserve its original _id and createdAt.
    // Returns a Promise that resolves to the book document, or null if not found.
    const existingBook = await collection.findOne({ _id: new ObjectId(id) });
    if (!existingBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const replacement = buildBookDocument(req.body);
    replacement.createdAt = existingBook.createdAt;
    replacement.updatedAt = new Date();

    // How replaceOne differs from $set:
    // replaceOne overwrites the ENTIRE document (keeping only _id), so any optional fields
    // omitted from the PUT body (like genre or price) are removed from the document.
    // In contrast, updateOne with $set only changes the specified fields and keeps the rest.
    //
    // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
    await collection.replaceOne({ _id: new ObjectId(id) }, replacement);

    // Fetches the replaced book document to return the saved state.
    // Returns a Promise that resolves to the document object, or null.
    const updatedBook = await collection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/books/:id/views — increment views by 1 using $inc
router.patch('/:id/views', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Atomically increments "views" by 1 using $inc and updates updatedAt with $set.
    // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $inc: { views: 1 }, $set: { updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    // Fetches the updated book document after incrementing views.
    // Returns a Promise that resolves to the document object, or null.
    const updatedBook = await collection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
});

// POST /api/books/:id/tags — add a tag without duplicates using $addToSet
router.post('/:id/tags', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    if (!req.body || typeof req.body.tag !== 'string' || req.body.tag.trim() === '') {
      return res.status(400).json({ error: 'tag is required and must be a non-empty string.' });
    }

    const tag = req.body.tag.trim();

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Difference between $push and $addToSet:
    // $push always appends the value to the array, even if it is already there (allowing duplicates).
    // $addToSet only adds the value if it does NOT already exist in the array (like a Set).
    //
    // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $addToSet: { tags: tag }, $set: { updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    // Fetches the updated book document to return the current tags array.
    // Returns a Promise that resolves to the document object, or null.
    const updatedBook = await collection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/books/:id/tags/:tag — remove a tag from the tags array using $pull
router.delete('/:id/tags/:tag', async (req, res, next) => {
  try {
    const { id, tag } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Removes all instances of "tag" from the tags array using $pull, and updates updatedAt.
    // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $pull: { tags: tag }, $set: { updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    // Fetches the updated book document to return the current tags array.
    // Returns a Promise that resolves to the document object, or null.
    const updatedBook = await collection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/books/:id — delete a single book by _id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Deletes the first document matching { _id: new ObjectId(id) }.
    // Returns { acknowledged, deletedCount } where deletedCount is 1 if deleted or 0 if not found.
    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json({ message: 'Book deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/books?inStock=false&genre=... — delete multiple books matching a required filter
router.delete('/', async (req, res, next) => {
  try {
    const { genre, inStock } = req.query;
    const filter = {};

    if (typeof genre === 'string' && genre.trim() !== '') {
      filter.genre = genre.trim();
    }

    if (inStock !== undefined) {
      if (inStock === 'true') {
        filter.inStock = true;
      } else if (inStock === 'false') {
        filter.inStock = false;
      } else {
        return res.status(400).json({ error: 'inStock must be "true" or "false".' });
      }
    }

    // Safety check: require at least one filter before calling deleteMany.
    // Danger of deleteMany({}): An empty filter object {} matches EVERY document in the
    // collection and permanently wipes all data in a single command with no undo.
    if (Object.keys(filter).length === 0) {
      return res.status(400).json({
        error: 'At least one filter (genre or inStock) is required to delete books.',
      });
    }

    // Selects the "books" collection from the connected database (no network call yet).
    const collection = getDB().collection('books');

    // Deletes all documents that match the filter.
    // Returns { acknowledged, deletedCount } where deletedCount is the number of removed documents.
    const result = await collection.deleteMany(filter);

    res.status(200).json({ deletedCount: result.deletedCount });
  } catch (error) {
    next(error);
  }
});

export default router;
