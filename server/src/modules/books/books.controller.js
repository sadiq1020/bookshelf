import {
  isValidId,
  validateBook,
  validateBookUpdate,
  parseBookQuery,
  parseDeleteQuery,
} from './books.validation.js';
import {
  insertBook,
  insertManyBooks,
  findBooks,
  findBookById,
  updateBookById,
  replaceBookById,
  incrementViewsById,
  addTagById,
  removeTagById,
  deleteBookById,
  deleteBooksByFilter,
} from './books.service.js';

// create a new book
export async function createBook(req, res, next) {
  try {
    // In Express 5, req.body is undefined when no body is sent
    if (req.body === undefined) {
      return res.status(400).json({ error: 'Request body is required.' });
    }

    const errors = validateBook(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const createdBook = await insertBook(req.body);
    res.status(201).json(createdBook);
  } catch (error) {
    next(error);
  }
}

// create multiple books at once
export async function createManyBooks(req, res, next) {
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

    const insertedCount = await insertManyBooks(req.body);
    res.status(201).json({ insertedCount });
  } catch (error) {
    next(error);
  }
}

// get a list of books (with filter, sort, and pagination)
export async function getBooks(req, res, next) {
  try {
    // Note: in Express 5, req.query is read-only, so parseBookQuery reads values into new variables.
    const parsed = parseBookQuery(req.query);
    if (parsed.errors) {
      return res.status(400).json({ error: parsed.errors[0] });
    }

    const result = await findBooks(parsed.options);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// get a single book by id
export async function getBookById(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const book = await findBookById(id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(book);
  } catch (error) {
    next(error);
  }
}

// partially update a book by id
export async function patchBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const { errors, updates } = validateBookUpdate(req.body);
    if (errors.length > 0) {
      if (errors.length === 1 && errors[0] === 'Request body must be a JSON object.') {
        return res.status(400).json({ error: errors[0] });
      }
      return res.status(400).json({ errors });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'At least one valid field to update is required.' });
    }

    const updatedBook = await updateBookById(id, updates);
    if (!updatedBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
}

// fully replace a book by id
export async function replaceBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    if (req.body === undefined) {
      return res.status(400).json({ error: 'Request body is required.' });
    }

    const errors = validateBook(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const updatedBook = await replaceBookById(id, req.body);
    if (!updatedBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
}

// increase a book's view count by 1
export async function incrementBookViews(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const updatedBook = await incrementViewsById(id);
    if (!updatedBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
}

// add a tag to a book
export async function addBookTag(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    if (!req.body || typeof req.body.tag !== 'string' || req.body.tag.trim() === '') {
      return res.status(400).json({ error: 'tag is required and must be a non-empty string.' });
    }

    const updatedBook = await addTagById(id, req.body.tag.trim());
    if (!updatedBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
}

// remove a tag from a book
export async function removeBookTag(req, res, next) {
  try {
    const { id, tag } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const updatedBook = await removeTagById(id, tag);
    if (!updatedBook) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json(updatedBook);
  } catch (error) {
    next(error);
  }
}

// delete a single book by id
export async function deleteBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const deletedCount = await deleteBookById(id);
    if (deletedCount === 0) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    res.status(200).json({ message: 'Book deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

// delete multiple books matching a filter
export async function deleteManyBooks(req, res, next) {
  try {
    const parsed = parseDeleteQuery(req.query);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const deletedCount = await deleteBooksByFilter(parsed.filter);
    res.status(200).json({ deletedCount });
  } catch (error) {
    next(error);
  }
}
