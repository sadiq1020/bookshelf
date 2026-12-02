"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { getBookById, replaceBook, updateBook } from "@/lib/booksApi";
import BookForm from "@/components/BookForm";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";

function getChangedFields(original, nextPayload) {
  const changes = {};

  if (nextPayload.title !== (original.title || "")) {
    changes.title = nextPayload.title;
  }

  if (nextPayload.author !== (original.author || "")) {
    changes.author = nextPayload.author;
  }

  if ((nextPayload.genre || "") !== (original.genre || "")) {
    if (nextPayload.genre !== undefined) {
      changes.genre = nextPayload.genre;
    }
  }

  const origPrice =
    original.price !== undefined && original.price !== null
      ? Number(original.price)
      : undefined;
  if (nextPayload.price !== origPrice && nextPayload.price !== undefined) {
    changes.price = nextPayload.price;
  }

  const origRating =
    original.rating !== undefined && original.rating !== null
      ? Number(original.rating)
      : 0;
  if (nextPayload.rating !== origRating) {
    changes.rating = nextPayload.rating;
  }

  if (nextPayload.inStock !== Boolean(original.inStock)) {
    changes.inStock = nextPayload.inStock;
  }

  const origTags = Array.isArray(original.tags) ? original.tags : [];
  if (JSON.stringify(nextPayload.tags) !== JSON.stringify(origTags)) {
    changes.tags = nextPayload.tags;
  }

  return changes;
}

export default function EditBookPage() {
  const { id } = useParams();
  const router = useRouter();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [usePut, setUsePut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadBook() {
      try {
        // READ: fetches current book via GET /api/books/:id (MongoDB findOne)
        const data = await getBookById(id);
        if (!active) return;
        setBook(data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError({
          status: err.status || 0,
          message: err.message || "Failed to load book.",
        });
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBook();
    return () => {
      active = false;
    };
  }, [id, retryCount]);

  async function handleSave(payload) {
    if (usePut) {
      // UPDATE (full replacement): sends PUT /api/books/:id.
      // The server runs replaceOne(), overwriting the entire document while keeping _id and createdAt.
      await replaceBook(id, payload);
      toast.success("Book replaced");
      router.push(`/books/${id}`);
      router.refresh();
      return;
    }

    const changes = getChangedFields(book, payload);
    if (Object.keys(changes).length === 0) {
      toast.info("Nothing to update");
      return;
    }

    // UPDATE (partial): sends PATCH /api/books/:id with ONLY the changed fields.
    // The server uses updateOne with $set and always sets updatedAt.
    await updateBook(id, changes);
    toast.success("Book updated");
    router.push(`/books/${id}`);
    router.refresh();
  }

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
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

  return (
    <div className="space-y-8">
      <Link
        href={`/books/${id}`}
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-brass"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to book
      </Link>

      <div className="border-b border-line pb-5">
        <h1 className="font-serif text-4xl tracking-tight text-text sm:text-5xl">
          Edit <span className="italic text-brass">book</span>
        </h1>
      </div>

      <BookForm
        initialValues={book}
        onSubmit={handleSave}
        submitLabel={usePut ? "Replace book (PUT)" : "Save changes"}
        extraActions={
          <Link
            href={`/books/${id}`}
            className="inline-flex items-center rounded-[3px] border border-line px-4 py-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:border-brass-dim hover:text-text"
          >
            Cancel
          </Link>
        }
      />

      {/* Collapsible Advanced section for PUT vs PATCH */}
      <details className="rounded-[3px] border border-line bg-surface p-4">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-widest text-muted hover:text-text">
          Advanced
        </summary>
        <div className="mt-4 space-y-2 border-t border-line pt-4">
          <label className="inline-flex cursor-pointer items-center gap-2.5 font-mono text-xs uppercase tracking-wider text-text">
            <input
              type="checkbox"
              checked={usePut}
              onChange={(e) => setUsePut(e.target.checked)}
              className="h-4 w-4 accent-brass"
            />
            Replace the whole record (PUT)
          </label>
          <p className="text-xs leading-relaxed text-muted">
            PATCH changes only the fields you send. PUT replaces the whole
            document, so any field you leave out is lost.
          </p>
        </div>
      </details>
    </div>
  );
}
