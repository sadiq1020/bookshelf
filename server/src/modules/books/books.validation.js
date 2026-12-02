import { ObjectId } from 'mongodb';

// check if a URL id is a valid MongoDB ObjectId
export function isValidId(id) {
  return ObjectId.isValid(id);
}

// Per-field validation helpers shared by validateBook (POST/PUT) and validateBookUpdate (PATCH)
// check that a string field (like title or author) is non-empty
function checkNonEmptyString(value, fieldName, isRequired) {
  if (typeof value !== 'string' || value.trim() === '') {
    return isRequired
      ? `${fieldName} is required and must be a non-empty string.`
      : `${fieldName} must be a non-empty string.`;
  }
  return null;
}

// check that genre is a string
function checkGenre(value) {
  if (typeof value !== 'string') {
    return 'genre must be a string.';
  }
  return null;
}

// check that a number field (like price or views) is 0 or more
function checkNonNegativeNumber(value, fieldName) {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    return `${fieldName} must be a number of 0 or more.`;
  }
  return null;
}

// check that rating is between 0 and 5
function checkRating(value) {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0 || value > 5) {
    return 'rating must be a number between 0 and 5.';
  }
  return null;
}

// check that tags is an array of strings
function checkTags(value) {
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== 'string')) {
    return 'tags must be an array of strings.';
  }
  return null;
}

// check that inStock is true or false
function checkInStock(value) {
  if (typeof value !== 'boolean') {
    return 'inStock must be a boolean.';
  }
  return null;
}

// Full book validation (used by POST /api/books, POST /api/books/bulk, and PUT /api/books/:id)
// validate a full book object (used when creating or replacing a book)
export function validateBook(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    errors.push('Book must be a JSON object.');
    return errors;
  }

  const titleError = checkNonEmptyString(body.title, 'title', true);
  if (titleError) errors.push(titleError);

  const authorError = checkNonEmptyString(body.author, 'author', true);
  if (authorError) errors.push(authorError);

  if (body.genre !== undefined) {
    const err = checkGenre(body.genre);
    if (err) errors.push(err);
  }

  if (body.price !== undefined) {
    const err = checkNonNegativeNumber(body.price, 'price');
    if (err) errors.push(err);
  }

  if (body.rating !== undefined) {
    const err = checkRating(body.rating);
    if (err) errors.push(err);
  }

  if (body.tags !== undefined) {
    const err = checkTags(body.tags);
    if (err) errors.push(err);
  }

  if (body.inStock !== undefined) {
    const err = checkInStock(body.inStock);
    if (err) errors.push(err);
  }

  if (body.views !== undefined) {
    const err = checkNonNegativeNumber(body.views, 'views');
    if (err) errors.push(err);
  }

  return errors;
}

// Partial book validation (used by PATCH /api/books/:id) — only validates fields that were sent
// validate only the fields sent in a partial update (PATCH)
export function validateBookUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object.'], updates: {} };
  }

  const errors = [];
  const updates = {};

  if (body.title !== undefined) {
    const err = checkNonEmptyString(body.title, 'title', false);
    if (err) errors.push(err);
    else updates.title = body.title.trim();
  }

  if (body.author !== undefined) {
    const err = checkNonEmptyString(body.author, 'author', false);
    if (err) errors.push(err);
    else updates.author = body.author.trim();
  }

  if (body.genre !== undefined) {
    const err = checkGenre(body.genre);
    if (err) errors.push(err);
    else updates.genre = body.genre.trim();
  }

  if (body.price !== undefined) {
    const err = checkNonNegativeNumber(body.price, 'price');
    if (err) errors.push(err);
    else updates.price = body.price;
  }

  if (body.rating !== undefined) {
    const err = checkRating(body.rating);
    if (err) errors.push(err);
    else updates.rating = body.rating;
  }

  if (body.tags !== undefined) {
    const err = checkTags(body.tags);
    if (err) errors.push(err);
    else updates.tags = body.tags;
  }

  if (body.inStock !== undefined) {
    const err = checkInStock(body.inStock);
    if (err) errors.push(err);
    else updates.inStock = body.inStock;
  }

  if (body.views !== undefined) {
    const err = checkNonNegativeNumber(body.views, 'views');
    if (err) errors.push(err);
    else updates.views = body.views;
  }

  return { errors, updates };
}

// Validates and converts GET /api/books query parameters into plain options
// validate and convert query params for listing/filtering/sorting/paginating books
export function parseBookQuery(query) {
  const { genre, inStock, minPrice, maxPrice, search, sortBy, order } = query;

  const options = {};

  if (typeof genre === 'string' && genre.trim() !== '') {
    options.genre = genre.trim();
  }

  if (inStock !== undefined) {
    if (inStock === 'true') {
      options.inStock = true;
    } else if (inStock === 'false') {
      options.inStock = false;
    } else {
      return { errors: ['inStock must be "true" or "false".'] };
    }
  }

  if (minPrice !== undefined) {
    const min = Number(minPrice);
    if (Number.isNaN(min) || min < 0) {
      return { errors: ['minPrice must be a non-negative number.'] };
    }
    options.minPrice = min;
  }

  if (maxPrice !== undefined) {
    const max = Number(maxPrice);
    if (Number.isNaN(max) || max < 0) {
      return { errors: ['maxPrice must be a non-negative number.'] };
    }
    options.maxPrice = max;
  }

  if (typeof search === 'string' && search.trim() !== '') {
    options.search = search.trim();
  }

  const allowedSortFields = ['price', 'rating', 'createdAt'];
  const sortField = sortBy ?? 'createdAt';
  if (!allowedSortFields.includes(sortField)) {
    return {
      errors: [`Invalid sortBy field. Allowed values: ${allowedSortFields.join(', ')}.`],
    };
  }
  options.sortBy = sortField;

  let sortOrder = 'desc';
  if (order !== undefined) {
    if (order === 'asc' || order === 'desc') {
      sortOrder = order;
    } else {
      return { errors: ['order must be "asc" or "desc".'] };
    }
  }
  options.order = sortOrder;

  let page = 1;
  if (query.page !== undefined) {
    page = Number.parseInt(query.page, 10);
    if (Number.isNaN(page) || page < 1) {
      return { errors: ['page must be a positive integer.'] };
    }
  }
  options.page = page;

  let limit = 10;
  if (query.limit !== undefined) {
    limit = Number.parseInt(query.limit, 10);
    if (Number.isNaN(limit) || limit < 1) {
      return { errors: ['limit must be a positive integer.'] };
    }
    if (limit > 50) {
      limit = 50;
    }
  }
  options.limit = limit;

  return { options };
}

// Validates DELETE /api/books query parameters and requires at least one filter
// validate query params for bulk deleting books (requires at least one filter)
export function parseDeleteQuery(query) {
  const { genre, inStock } = query;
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
      return { error: 'inStock must be "true" or "false".' };
    }
  }

  if (Object.keys(filter).length === 0) {
    return { error: 'At least one filter (genre or inStock) is required to delete books.' };
  }

  return { filter };
}
