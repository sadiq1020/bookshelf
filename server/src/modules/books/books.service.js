import { ObjectId } from 'mongodb';
import { getDB } from '../../db.js';

// Selects the "books" collection from the connected database (no network call yet).
function getBooksCollection() {
  return getDB().collection('books');
}

// In MongoDB, _id is stored as a special ObjectId binary type, NOT a plain string.
// A URL parameter like req.params.id is always a string, so we convert it using
// new ObjectId(id) for database queries to match.
function toObjectId(id) {
  return new ObjectId(id);
}

// What an index is:
// An index is a small, sorted lookup structure (like the index at the back of a textbook)
// that lets MongoDB jump straight to matching documents instead of scanning the whole collection.
// createIndex() is safe to call on every startup: if the index already exists, MongoDB skips it.
export async function createBookIndexes() {
  const collection = getBooksCollection();

  // Creates a unique compound index on (title, author).
  // Why unique indexes matter: It enforces uniqueness at the database level so two books
  // with the same title AND author can never be saved (MongoDB rejects duplicates with code 11000).
  // Returns a Promise that resolves to the created index name string (e.g. "title_1_author_1").
  await collection.createIndex({ title: 1, author: 1 }, { unique: true });

  // Creates a normal compound index on (genre, price).
  // What this compound index speeds up: Queries that filter by genre and/or filter or sort
  // by price (for example: GET /api/books?genre=Programming&minPrice=20&sortBy=price).
  // Returns a Promise that resolves to the created index name string (e.g. "genre_1_price_1").
  await collection.createIndex({ genre: 1, price: 1 });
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

// create a new book in MongoDB
export async function insertBook(body) {
  const newBook = buildBookDocument(body);
  const collection = getBooksCollection();

  // Inserts a single document into the "books" collection.
  // Returns { acknowledged, insertedId } where insertedId is the new document's ObjectId.
  const result = await collection.insertOne(newBook);

  return { ...newBook, _id: result.insertedId };
}

// create multiple books in MongoDB at once
export async function insertManyBooks(bodies) {
  const booksToInsert = bodies.map(buildBookDocument);
  const collection = getBooksCollection();

  // Inserts an array of documents into the "books" collection in one operation.
  // Returns { acknowledged, insertedCount, insertedIds } where insertedIds maps each
  // array index (0, 1, ...) to its newly generated ObjectId.
  const result = await collection.insertMany(booksToInsert);

  return result.insertedCount;
}

// get a list of books with filtering, sorting, and pagination
export async function findBooks(options) {
  const { genre, inStock, minPrice, maxPrice, search, sortBy, order, page, limit } = options;

  const filter = {};

  if (genre !== undefined) {
    filter.genre = genre;
  }

  if (inStock !== undefined) {
    filter.inStock = inStock;
  }

  // $gte (greater than or equal) and $lte (less than or equal) filter numeric ranges
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) {
      filter.price.$gte = minPrice;
    }
    if (maxPrice !== undefined) {
      filter.price.$lte = maxPrice;
    }
  }

  // $regex performs a pattern match on a string field; $options: 'i' makes it case-insensitive.
  // We escape special regex characters so inputs like "C++" don't break the pattern.
  if (search !== undefined) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: escapedSearch, $options: 'i' };
  }

  const sortDirection = order === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortDirection };

  // skip tells MongoDB how many matching documents to jump over before returning results.
  // For example, page 2 with limit 10 skips (2 - 1) * 10 = 10 documents and returns items 11-20.
  const skip = (page - 1) * limit;

  const collection = getBooksCollection();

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

  return {
    data,
    meta: { total, page, limit, totalPages },
  };
}

// get a single book by id
export async function findBookById(id) {
  const collection = getBooksCollection();

  // Finds the first document matching { _id: new ObjectId(id) }.
  // Returns a Promise that resolves to the book document object, or null if not found.
  return collection.findOne({ _id: toObjectId(id) });
}

// partially update a book by id
export async function updateBookById(id, updates) {
  const collection = getBooksCollection();
  const fieldsToSet = { ...updates, updatedAt: new Date() };

  // Why updateOne needs an operator like $set:
  // Passing a plain object like updateOne(filter, { title: 'New' }) throws an error in MongoDB
  // because updateOne expects update operators ($set, $inc, $push, etc.) to know HOW to modify
  // the document. $set updates only the listed fields and leaves all other fields untouched.
  //
  // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
  // matchedCount = how many documents matched the filter (0 means book not found).
  // modifiedCount = how many documents actually changed (can be 0 if new values equal old values).
  const result = await collection.updateOne(
    { _id: toObjectId(id) },
    { $set: fieldsToSet }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  // Fetches the updated book document so we can return the latest state.
  // Returns a Promise that resolves to the updated document object, or null.
  return collection.findOne({ _id: toObjectId(id) });
}

// fully replace a book by id (keeping original _id and createdAt)
export async function replaceBookById(id, body) {
  const collection = getBooksCollection();

  // Fetches the existing book so we can preserve its original _id and createdAt.
  // Returns a Promise that resolves to the book document, or null if not found.
  const existingBook = await collection.findOne({ _id: toObjectId(id) });
  if (!existingBook) {
    return null;
  }

  const replacement = buildBookDocument(body);
  replacement.createdAt = existingBook.createdAt;
  replacement.updatedAt = new Date();

  // How replaceOne differs from $set:
  // replaceOne overwrites the ENTIRE document (keeping only _id), so any optional fields
  // omitted from the PUT body (like genre or price) are removed from the document.
  // In contrast, updateOne with $set only changes the specified fields and keeps the rest.
  //
  // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
  await collection.replaceOne({ _id: toObjectId(id) }, replacement);

  // Fetches the replaced book document to return the saved state.
  // Returns a Promise that resolves to the document object, or null.
  return collection.findOne({ _id: toObjectId(id) });
}

// increase a book's view count by 1
export async function incrementViewsById(id) {
  const collection = getBooksCollection();

  // Atomically increments "views" by 1 using $inc and updates updatedAt with $set.
  // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
  const result = await collection.updateOne(
    { _id: toObjectId(id) },
    { $inc: { views: 1 }, $set: { updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  // Fetches the updated book document after incrementing views.
  // Returns a Promise that resolves to the document object, or null.
  return collection.findOne({ _id: toObjectId(id) });
}

// add a tag to a book (without duplicates)
export async function addTagById(id, tag) {
  const collection = getBooksCollection();

  // Difference between $push and $addToSet:
  // $push always appends the value to the array, even if it is already there (allowing duplicates).
  // $addToSet only adds the value if it does NOT already exist in the array (like a Set).
  //
  // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
  const result = await collection.updateOne(
    { _id: toObjectId(id) },
    { $addToSet: { tags: tag }, $set: { updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  // Fetches the updated book document to return the current tags array.
  // Returns a Promise that resolves to the document object, or null.
  return collection.findOne({ _id: toObjectId(id) });
}

// remove a tag from a book
export async function removeTagById(id, tag) {
  const collection = getBooksCollection();

  // Removes all instances of "tag" from the tags array using $pull, and updates updatedAt.
  // Returns { acknowledged, matchedCount, modifiedCount, upsertedCount, upsertedId }.
  const result = await collection.updateOne(
    { _id: toObjectId(id) },
    { $pull: { tags: tag }, $set: { updatedAt: new Date() } }
  );

  if (result.matchedCount === 0) {
    return null;
  }

  // Fetches the updated book document to return the current tags array.
  // Returns a Promise that resolves to the document object, or null.
  return collection.findOne({ _id: toObjectId(id) });
}

// delete a single book by id
export async function deleteBookById(id) {
  const collection = getBooksCollection();

  // Deletes the first document matching { _id: new ObjectId(id) }.
  // Returns { acknowledged, deletedCount } where deletedCount is 1 if deleted or 0 if not found.
  const result = await collection.deleteOne({ _id: toObjectId(id) });

  return result.deletedCount;
}

// delete multiple books matching a filter
export async function deleteBooksByFilter(filter) {
  // Second safety layer: refuse to run with an empty filter.
  // Danger of deleteMany({}): An empty filter object {} matches EVERY document in the
  // collection and permanently wipes all data in a single command with no undo.
  if (!filter || Object.keys(filter).length === 0) {
    throw new Error('Refusing to run deleteMany with an empty filter.');
  }

  const collection = getBooksCollection();

  // Deletes all documents that match the filter.
  // Returns { acknowledged, deletedCount } where deletedCount is the number of removed documents.
  const result = await collection.deleteMany(filter);

  return result.deletedCount;
}
