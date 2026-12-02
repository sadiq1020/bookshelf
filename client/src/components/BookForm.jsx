"use client";

import { useState } from "react";
import { X } from "lucide-react";
import BookCover from "@/components/BookCover";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";
import Tag from "@/components/ui/Tag";

function FieldError({ message }) {
  if (!message) return null;
  return <p className="font-mono text-[11px] text-danger">{message}</p>;
}

export default function BookForm({
  initialValues = {},
  onSubmit,
  submitLabel = "Save book",
  extraActions = null,
}) {
  const [title, setTitle] = useState(initialValues.title || "");
  const [author, setAuthor] = useState(initialValues.author || "");
  const [genre, setGenre] = useState(initialValues.genre || "");
  const [price, setPrice] = useState(
    initialValues.price !== undefined && initialValues.price !== null
      ? String(initialValues.price)
      : ""
  );
  const [rating, setRating] = useState(
    initialValues.rating !== undefined && initialValues.rating !== null
      ? String(initialValues.rating)
      : "0"
  );
  const [inStock, setInStock] = useState(
    initialValues.inStock !== undefined ? Boolean(initialValues.inStock) : true
  );
  const [tags, setTags] = useState(
    Array.isArray(initialValues.tags) ? initialValues.tags : []
  );
  const [tagInput, setTagInput] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [summaryErrors, setSummaryErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Mirrors server validation rules in server/src/modules/books/books.validation.js
  function validateClientFields() {
    const errors = {};

    if (title.trim() === "") {
      errors.title = "title is required and must be a non-empty string.";
    }

    if (author.trim() === "") {
      errors.author = "author is required and must be a non-empty string.";
    }

    if (price.trim() !== "") {
      const parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        errors.price = "price must be a number of 0 or more.";
      }
    }

    if (rating.trim() !== "") {
      const parsedRating = Number(rating);
      if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
        errors.rating = "rating must be a number between 0 and 5.";
      }
    }

    return errors;
  }

  function addTagChip(raw) {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput("");
  }

  function handleTagKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTagChip(tagInput);
    } else if (e.key === "Backspace" && tagInput === "" && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function removeTagChip(tagToRemove) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  function mapServerErrors(errorList) {
    const nextFieldErrors = {};
    const unmapped = [];
    const knownFields = ["title", "author", "genre", "price", "rating", "tags", "inStock"];

    for (const msg of errorList) {
      const matchedField = knownFields.find((field) =>
        msg.toLowerCase().startsWith(field.toLowerCase())
      );
      if (matchedField && !nextFieldErrors[matchedField]) {
        nextFieldErrors[matchedField] = msg;
      } else {
        unmapped.push(msg);
      }
    }

    setFieldErrors(nextFieldErrors);
    setSummaryErrors(unmapped);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSummaryErrors([]);

    const clientErrors = validateClientFields();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    // Build payload; omit empty optional genre/price so server stores clean fields
    const payload = {
      title: title.trim(),
      author: author.trim(),
      inStock,
      tags,
      rating: rating.trim() === "" ? 0 : Number(rating),
    };

    if (genre.trim() !== "") {
      payload.genre = genre.trim();
    }

    if (price.trim() !== "") {
      payload.price = Number(price);
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      // 409 Conflict comes from the unique compound index on { title: 1, author: 1 } in MongoDB
      if (err.status === 409) {
        setFieldErrors({
          title: err.message || "A book with this title and author already exists.",
        });
      } else if (err.status === 400 && Array.isArray(err.details)) {
        mapServerErrors(err.details);
      } else {
        setSummaryErrors([err.message || "Something went wrong."]);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const previewBook = {
    _id: "preview",
    title: title.trim() || "Untitled Volume",
    author: author.trim() || "Author Name",
    genre: genre.trim() || "Genre",
    price: price.trim() === "" ? undefined : Number(price),
    rating: rating.trim() === "" ? 0 : Number(rating),
    inStock,
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_240px] lg:items-start">
      {/* Left: Controlled Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {summaryErrors.length > 0 && (
          <div className="rounded-[3px] border border-danger bg-surface p-4">
            <p className="font-mono text-[11px] uppercase tracking-widest text-danger">
              Please fix the following
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-text">
              {summaryErrors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Input
              id="book-title"
              label="Title *"
              placeholder="e.g. Clean Code"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.title} />
          </div>

          <div className="space-y-1.5">
            <Input
              id="book-author"
              label="Author *"
              placeholder="e.g. Robert C. Martin"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.author} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Input
              id="book-genre"
              label="Genre"
              placeholder="e.g. Programming"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.genre} />
          </div>

          <div className="space-y-1.5">
            <Input
              id="book-price"
              label="Price ($)"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 32.50"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.price} />
          </div>

          <div className="space-y-1.5">
            <Input
              id="book-rating"
              label="Rating (0–5)"
              type="number"
              min="0"
              max="5"
              step="0.1"
              placeholder="0"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              disabled={submitting}
            />
            <FieldError message={fieldErrors.rating} />
          </div>
        </div>

        {/* Tags chip input */}
        <div className="space-y-2">
          <label
            htmlFor="book-tags-input"
            className="block font-mono text-[11px] uppercase tracking-widest text-muted"
          >
            Tags (Enter or comma to add, Backspace to remove)
          </label>
          <div className="flex flex-wrap items-center gap-2 rounded-[3px] border border-line bg-surface px-3 py-2 focus-within:border-brass">
            {tags.map((tag) => (
              <Tag key={tag}>
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTagChip(tag)}
                  disabled={submitting}
                  aria-label={`Remove tag ${tag}`}
                  className="text-faint transition-colors hover:text-danger"
                >
                  <X className="h-3 w-3" />
                </button>
              </Tag>
            ))}
            <input
              id="book-tags-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => addTagChip(tagInput)}
              placeholder={tags.length === 0 ? "software, classic..." : ""}
              disabled={submitting}
              className="min-w-[140px] flex-1 bg-transparent text-sm text-text placeholder:text-faint focus:outline-none"
            />
          </div>
          <FieldError message={fieldErrors.tags} />
        </div>

        {/* In stock toggle */}
        <div className="space-y-1.5">
          <label className="inline-flex cursor-pointer items-center gap-2.5 font-mono text-xs uppercase tracking-wider text-text">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              disabled={submitting}
              className="h-4 w-4 accent-brass"
            />
            In stock
          </label>
          <FieldError message={fieldErrors.inStock} />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting && <Spinner className="h-3.5 w-3.5" />}
            {submitLabel}
          </Button>
          {extraActions}
        </div>
      </form>

      {/* Right: Live BookCover Preview */}
      <div className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-widest text-faint">
          Cover Preview
        </p>
        <div className="max-w-[240px]">
          <BookCover book={previewBook} interactive={false} />
        </div>
      </div>
    </div>
  );
}
