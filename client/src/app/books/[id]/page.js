"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, X } from "lucide-react";
import { toast } from "sonner";
import {
  addTag,
  deleteBook,
  getBookById,
  incrementViews,
  removeTag,
  updateBook,
} from "@/lib/booksApi";
import { coverColorFor, formatDate, formatPrice } from "@/lib/format";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Tag from "@/components/ui/Tag";
import Skeleton from "@/components/ui/Skeleton";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";

function CatalogRow({ label, value, valueClassName = "text-text" }) {
  return (
    <div className="flex items-baseline gap-3 py-1.5">
      <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-muted">
        {label}
      </span>
      <span className="flex-1 border-b border-dotted border-line" />
      <span className={`shrink-0 font-mono text-xs ${valueClassName}`}>
        {value}
      </span>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-4 w-28" />
      <div className="grid gap-10 md:grid-cols-[260px_1fr]">
        <Skeleton className="aspect-[2/3] w-full rounded-[3px]" />
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="space-y-3 border-y border-line py-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const [newTag, setNewTag] = useState("");
  const [tagBusy, setTagBusy] = useState(false);
  const [stockBusy, setStockBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // React Strict Mode runs effects twice in development. Guard with a ref so
  // opening this page once only triggers a single PATCH /views ($inc) request.
  const hasIncrementedViewsRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadBook() {
      try {
        // READ: fetches a single book using MongoDB findOne({ _id: ObjectId(id) })
        const data = await getBookById(id);
        if (!active) return;
        setBook(data);
        setError(null);
        setLoading(false);

        // UPDATE: increments views by 1 on the server using MongoDB $inc
        if (!hasIncrementedViewsRef.current) {
          hasIncrementedViewsRef.current = true;
          try {
            const updated = await incrementViews(id);
            if (active && updated) {
              setBook(updated);
            }
          } catch {
            // Non-blocking: keep showing the book even if view count update fails
          }
        }
      } catch (err) {
        if (!active) return;
        setError({
          status: err.status || 0,
          message: err.message || "Failed to load book.",
        });
        setLoading(false);
      }
    }

    loadBook();
    return () => {
      active = false;
    };
  }, [id, retryCount]);

  async function handleAddTag(e) {
    e.preventDefault();
    const trimmed = newTag.trim();
    if (!trimmed || !book) return;

    const alreadyExists = (book.tags || []).includes(trimmed);
    setTagBusy(true);

    try {
      // UPDATE: calls POST /api/books/:id/tags (MongoDB $addToSet prevents duplicates)
      const updated = await addTag(id, trimmed);
      setBook(updated);
      setNewTag("");

      if (alreadyExists) {
        toast.info(`"${trimmed}" is already on this book ($addToSet skips duplicates).`);
      } else {
        toast.success(`Added tag "${trimmed}".`);
      }
    } catch (err) {
      toast.error(err.message || "Could not add tag.");
    } finally {
      setTagBusy(false);
    }
  }

  async function handleRemoveTag(tagToRemove) {
    if (!book) return;
    setTagBusy(true);

    try {
      // UPDATE: calls DELETE /api/books/:id/tags/:tag (MongoDB $pull removes the tag)
      const updated = await removeTag(id, tagToRemove);
      setBook(updated);
      toast.success(`Removed tag "${tagToRemove}".`);
    } catch (err) {
      toast.error(err.message || "Could not remove tag.");
    } finally {
      setTagBusy(false);
    }
  }

  async function handleToggleStock() {
    if (!book || stockBusy) return;
    const previousInStock = book.inStock;
    const nextInStock = !previousInStock;

    // Optimistic UI update: flip the status immediately before the network call
    setBook((prev) => ({ ...prev, inStock: nextInStock }));
    setStockBusy(true);

    try {
      // UPDATE: calls PATCH /api/books/:id (MongoDB updateOne with $set)
      const updated = await updateBook(id, { inStock: nextInStock });
      setBook(updated);
      toast.success(nextInStock ? "Marked as in stock." : "Marked as out of stock.");
    } catch (err) {
      // Roll back to previous state if the request fails
      setBook((prev) => ({ ...prev, inStock: previousInStock }));
      toast.error(err.message || "Could not update stock status.");
    } finally {
      setStockBusy(false);
    }
  }

  async function handleDeleteBook() {
    if (!book || deleteBusy) return;
    setDeleteBusy(true);

    try {
      // DELETE: sends DELETE /api/books/:id.
      // Server runs deleteOne({ _id }) and checks deletedCount (404 if deletedCount === 0).
      await deleteBook(id);
      toast.success("Book deleted");
      router.push("/");
    } catch (err) {
      if (err.status === 404) {
        toast.info("This book was already deleted.");
        router.push("/");
        return;
      }
      toast.error(err.message || "Could not delete book.");
      setDeleteBusy(false);
    }
  }

  if (loading) {
    return <DetailSkeleton />;
  }

  if (error) {
    const isInvalidId = error.status === 400;
    const isNotFound = error.status === 404;

    return (
      <div className="space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-brass"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to shelf
        </Link>

        <EmptyState
          title={
            isInvalidId
              ? "Invalid book ID"
              : isNotFound
                ? "Book not found"
                : "Could not load book"
          }
          description={
            isInvalidId
              ? "The ID in the URL is not a valid MongoDB ObjectId."
              : isNotFound
                ? "This volume may have been removed from the shelf."
                : error.message
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {!isInvalidId && !isNotFound && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    setRetryCount((c) => c + 1);
                  }}
                >
                  Retry
                </Button>
              )}
              <Link
                href="/"
                className="inline-flex items-center rounded-[3px] border border-brass px-4 py-2 font-mono text-xs uppercase tracking-wider text-brass transition-colors hover:bg-brass hover:text-bg"
              >
                Return to shelf
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const coverColor = coverColorFor(book.title);

  return (
    <div className="space-y-8">
      {/* Back navigation */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-brass"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to shelf
      </Link>

      {/* Two-column editorial layout */}
      <div className="grid gap-10 md:grid-cols-[260px_1fr] md:items-start">
        {/* Left: Large Book Cover */}
        <div
          className={`relative aspect-[2/3] w-full max-w-[260px] overflow-hidden rounded-[3px] border border-black/40 ${coverColor}`}
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[6px] border-r border-white/10 bg-black/35" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />
          <div className="relative flex h-full flex-col justify-between p-6 pl-7">
            <div className="pointer-events-none absolute inset-3 left-4 rounded-[2px] border border-brass-dim/60" />
            <div className="relative z-10 space-y-2 p-1.5">
              {book.genre && (
                <p className="font-mono text-[10px] uppercase tracking-widest text-text/75">
                  {book.genre}
                </p>
              )}
              <h2 className="font-serif text-2xl leading-snug text-text">
                {book.title}
              </h2>
            </div>
            <p className="relative z-10 p-1.5 font-mono text-[11px] uppercase tracking-wider text-text/75">
              {book.author}
            </p>
          </div>
        </div>

        {/* Right: Title, Author, Catalog Details, Tags, Actions */}
        <div className="space-y-8">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl tracking-tight text-text sm:text-4xl">
              {book.title}
            </h1>
            <p className="text-base text-muted">by {book.author}</p>
          </div>

          {/* Catalog-style details list with dotted leader lines */}
          <div className="border-y border-line py-4">
            <CatalogRow label="Genre" value={book.genre || "—"} />
            <CatalogRow label="Price" value={formatPrice(book.price)} />
            <CatalogRow
              label="Rating"
              value={`${Number(book.rating ?? 0).toFixed(1)} / 5`}
            />
            <CatalogRow
              label="Stock Status"
              value={book.inStock ? "In stock" : "Out of stock"}
              valueClassName={book.inStock ? "text-success" : "text-danger"}
            />
            <CatalogRow label="Views" value={book.views ?? 0} />
            <CatalogRow label="Added" value={formatDate(book.createdAt)} />
            <CatalogRow
              label="Last Updated"
              value={formatDate(book.updatedAt)}
            />
          </div>

          {/* Tags section */}
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted">
              Tags
            </p>

            <div className="flex flex-wrap gap-2">
              {book.tags && book.tags.length > 0 ? (
                book.tags.map((tag) => (
                  <Tag key={tag}>
                    <span>{tag}</span>
                    <button
                      type="button"
                      disabled={tagBusy}
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="text-faint transition-colors hover:text-danger disabled:opacity-50"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Tag>
                ))
              ) : (
                <span className="text-xs text-faint">No tags yet.</span>
              )}
            </div>

            <form
              onSubmit={handleAddTag}
              className="flex max-w-sm items-end gap-2 pt-1"
            >
              <div className="flex-1">
                <Input
                  id="new-tag"
                  aria-label="New tag"
                  placeholder="Add a tag..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  disabled={tagBusy}
                />
              </div>
              <Button
                type="submit"
                variant="ghost"
                disabled={tagBusy || newTag.trim() === ""}
              >
                <Plus className="h-3.5 w-3.5" />
                Add tag
              </Button>
            </form>
          </div>

          {/* Bottom actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <Link
              href={`/books/${book._id}/edit`}
              className="inline-flex items-center justify-center rounded-[3px] border border-brass px-4 py-2 font-mono text-xs uppercase tracking-wider text-brass transition-colors hover:bg-brass hover:text-bg"
            >
              Edit
            </Link>
            <Button
              variant="ghost"
              disabled={stockBusy}
              onClick={handleToggleStock}
            >
              {book.inStock ? "Mark out of stock" : "Mark in stock"}
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteBook}
        busy={deleteBusy}
        title="Delete this book?"
        description={`This will permanently remove "${book.title}" from the shelf.`}
        confirmLabel="Delete book"
      />
    </div>
  );
}
