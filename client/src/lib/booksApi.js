import { apiFetch } from "./api";

// GET /api/books — READ (list with filter, search, sort, pagination)
// Server runs MongoDB: countDocuments(filter) and find(filter).sort().skip().limit().toArray()
export function getBooks(params = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return apiFetch(`/api/books${query ? `?${query}` : ""}`, {
    mongoMethod: "find + countDocuments",
  });
}

// GET /api/books/:id — READ (single book)
// Server runs MongoDB: findOne({ _id: ObjectId(id) })
export function getBookById(id) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}`, {
    mongoMethod: "findOne",
  });
}

// POST /api/books — CREATE (single book)
// Server runs MongoDB: insertOne(book)
export function createBook(data) {
  return apiFetch("/api/books", {
    method: "POST",
    body: data,
    mongoMethod: "insertOne",
  });
}

// POST /api/books/bulk — CREATE (multiple books)
// Server runs MongoDB: insertMany(books)
export function createManyBooks(list) {
  return apiFetch("/api/books/bulk", {
    method: "POST",
    body: list,
    mongoMethod: "insertMany",
  });
}

// PATCH /api/books/:id — UPDATE (partial update)
// Server runs MongoDB: updateOne({ _id }, { $set: updates }) then findOne
export function updateBook(id, changes) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: changes,
    mongoMethod: "updateOne ($set)",
  });
}

// PUT /api/books/:id — UPDATE (full replacement)
// Server runs MongoDB: findOne then replaceOne({ _id }, replacement)
export function replaceBook(id, data) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: data,
    mongoMethod: "replaceOne",
  });
}

// PATCH /api/books/:id/views — UPDATE (increment counter)
// Server runs MongoDB: updateOne({ _id }, { $inc: { views: 1 }, $set: { updatedAt } })
export function incrementViews(id) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}/views`, {
    method: "PATCH",
    mongoMethod: "updateOne ($inc)",
  });
}

// POST /api/books/:id/tags — UPDATE (add unique tag)
// Server runs MongoDB: updateOne({ _id }, { $addToSet: { tags: tag }, $set: { updatedAt } })
export function addTag(id, tag) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}/tags`, {
    method: "POST",
    body: { tag },
    mongoMethod: "updateOne ($addToSet)",
  });
}

// DELETE /api/books/:id/tags/:tag — UPDATE (remove tag)
// Server runs MongoDB: updateOne({ _id }, { $pull: { tags: tag }, $set: { updatedAt } })
export function removeTag(id, tag) {
  return apiFetch(
    `/api/books/${encodeURIComponent(id)}/tags/${encodeURIComponent(tag)}`,
    {
      method: "DELETE",
      mongoMethod: "updateOne ($pull)",
    }
  );
}

// DELETE /api/books/:id — DELETE (single book)
// Server runs MongoDB: deleteOne({ _id })
export function deleteBook(id) {
  return apiFetch(`/api/books/${encodeURIComponent(id)}`, {
    method: "DELETE",
    mongoMethod: "deleteOne",
  });
}

// DELETE /api/books?genre=...&inStock=... — DELETE (bulk delete by filter)
// Server runs MongoDB: deleteMany(filter)
export function deleteBooks(filters = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return apiFetch(`/api/books${query ? `?${query}` : ""}`, {
    method: "DELETE",
    mongoMethod: "deleteMany",
  });
}
