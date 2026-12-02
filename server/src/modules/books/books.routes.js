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
router.post('/bulk', createManyBooks);
router.post('/', createBook);

router.get('/', getBooks);
router.get('/:id', getBookById);

router.patch('/:id', patchBook);
router.put('/:id', replaceBook);
router.patch('/:id/views', incrementBookViews);
router.post('/:id/tags', addBookTag);
router.delete('/:id/tags/:tag', removeBookTag);

router.delete('/:id', deleteBook);
router.delete('/', deleteManyBooks);

export default router;
