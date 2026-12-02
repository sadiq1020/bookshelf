import { Router } from 'express';
import {
  createBook,
  createManyBooks,
  getBooks,
  getBookById,
  patchBook,
  replaceBook,
  incrementBookViews,
  addBookTag,
  removeBookTag,
  deleteBook,
  deleteManyBooks,
} from './books.controller.js';

const router = Router();

// Fixed paths like /bulk must be defined BEFORE /:id routes so Express
// doesn't treat "bulk" as an :id parameter.

// create multiple books at once
router.post('/bulk', createManyBooks);
// create a new book
router.post('/', createBook);

// get a list of books (with filter, sort, and pagination)
router.get('/', getBooks);
// get a single book by id
router.get('/:id', getBookById);

// partially update a book by id
router.patch('/:id', patchBook);
// fully replace a book by id
router.put('/:id', replaceBook);
// increase a book's view count by 1
router.patch('/:id/views', incrementBookViews);
// add a tag to a book (no duplicates)
router.post('/:id/tags', addBookTag);
// remove a tag from a book
router.delete('/:id/tags/:tag', removeBookTag);

// delete a single book by id
router.delete('/:id', deleteBook);
// delete multiple books matching a filter
router.delete('/', deleteManyBooks);

export default router;
