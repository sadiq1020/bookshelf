"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { deleteBooks, getBooks } from "@/lib/booksApi";
import { toast } from "sonner";
import BookCover from "@/components/BookCover";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";

const GENRES = [
  "Programming",
  "Databases",
  "JavaScript",
  "Computer Science",
  "Networking",
  "Sci-Fi",
  "Self-Help",
];

function ShelfSkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-x-0 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="border-b border-line px-4 pt-2 pb-4">
          <Skeleton className="aspect-[2/3] w-full rounded-[3px]" />
          <div className="mt-3 flex justify-between">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ShelfView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read current filter/sort/pagination state from the URL query string
  const urlSearch = searchParams.get("search") || "";
  const genre = searchParams.get("genre") || "";
  const inStockOnly = searchParams.get("inStock") === "true";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const order = searchParams.get("order") || "desc";
  const page = Number.parseInt(searchParams.get("page") || "1", 10) || 1;

  // Local input state for debounced search (synced when URL changes externally)
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [outOfStockTotal, setOutOfStockTotal] = useState(0);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [clearCount, setClearCount] = useState(0);
  const [clearing, setClearing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Helper to update URL query parameters; resets to page 1 unless page is explicitly passed
  const updateParams = useCallback(
    (changes) => {
      const next = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === null || value === "" || value === false) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }

      if (!("page" in changes)) {
        next.delete("page");
      } else if (next.get("page") === "1") {
        next.delete("page");
      }

      setLoading(true);
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounce title search (~350ms)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;

    const timer = setTimeout(() => {
      updateParams({ search: trimmed });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  // Note: These query params map directly to MongoDB operations on the server:
  // search -> $regex (case-insensitive on title), minPrice/maxPrice -> $gte/$lte,
  // sortBy/order -> .sort(), and page/limit -> .skip() and .limit().
  useEffect(() => {
    let active = true;

    async function loadShelf() {
      try {
        const [result, outOfStockRes] = await Promise.all([
          getBooks({
            search: urlSearch,
            genre,
            inStock: inStockOnly ? "true" : undefined,
            minPrice,
            maxPrice,
            sortBy,
            order,
            page,
            limit: 10,
          }),
          getBooks({ inStock: "false", limit: 1 }).catch(() => null),
        ]);

        if (!active) return;
        setBooks(result.data || []);
        setMeta(result.meta || { total: 0, page: 1, limit: 10, totalPages: 0 });
        if (outOfStockRes?.meta) {
          setOutOfStockTotal(outOfStockRes.meta.total);
        }
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err.message || "Failed to load books.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadShelf();
    return () => {
      active = false;
    };
  }, [urlSearch, genre, inStockOnly, minPrice, maxPrice, sortBy, order, page, retryCount]);

  function handleRetry() {
    setLoading(true);
    setError("");
    setRetryCount((c) => c + 1);
  }

  async function handleOpenClearDialog() {
    try {
      // Fetch exact count of out-of-stock books before asking for confirmation
      const res = await getBooks({ inStock: "false", limit: 1 });
      const count = res?.meta?.total ?? 0;
      setOutOfStockTotal(count);
      if (count === 0) {
        toast.info("There are no out-of-stock books to clear.");
        return;
      }
      setClearCount(count);
      setClearDialogOpen(true);
    } catch (err) {
      toast.error(err.message || "Could not check out-of-stock books.");
    }
  }

  async function handleConfirmClearOutOfStock() {
    setClearing(true);
    try {
      // DELETE (bulk): sends DELETE /api/books?inStock=false.
      // The server requires at least one filter for deleteMany() so an empty filter
      // deleteMany({}) can never accidentally wipe the entire collection.
      const res = await deleteBooks({ inStock: false });
      toast.success(
        `Deleted ${res.deletedCount} out-of-stock ${
          res.deletedCount === 1 ? "book" : "books"
        }.`
      );
      setClearDialogOpen(false);
      setLoading(true);
      setRetryCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not clear out-of-stock books.");
    } finally {
      setClearing(false);
    }
  }

  const hasActiveFilters =
    Boolean(urlSearch) ||
    Boolean(genre) ||
    inStockOnly ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  function clearFilters() {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  }

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-5">
        <h1 className="font-serif text-4xl tracking-tight text-text sm:text-5xl">
          The <span className="italic text-brass">Shelf</span>
        </h1>
        <div className="flex items-center gap-4">
          {outOfStockTotal > 0 && (
            <Button
              variant="ghost"
              className="px-3 py-1.5 text-[11px]"
              onClick={handleOpenClearDialog}
            >
              Clear out-of-stock books
            </Button>
          )}
          <p className="font-mono text-xs uppercase tracking-widest text-muted">
            {meta.total} {meta.total === 1 ? "BOOK" : "BOOKS"}
          </p>
        </div>
      </div>

      {/* Slim Filter & Sort Toolbar (collapsible filters on mobile) */}
      <div className="space-y-3 border-b border-line pb-6">
        <div className="flex items-end gap-2 lg:hidden">
          <div className="flex-1">
            <label
              htmlFor="shelf-search-mobile"
              className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-muted"
            >
              Search Title
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-faint" />
              <input
                id="shelf-search-mobile"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. Clean Code"
                className="w-full rounded-[3px] border border-line bg-surface py-2 pr-3 pl-8 text-sm text-text placeholder:text-faint transition-colors focus:border-brass"
              />
            </div>
          </div>
          <Button
            variant="ghost"
            aria-expanded={filtersOpen}
            aria-controls="shelf-filters-panel"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </Button>
        </div>

        <div
          id="shelf-filters-panel"
          className={`${
            filtersOpen ? "grid" : "hidden"
          } grid-cols-1 gap-3 sm:grid-cols-2 lg:grid lg:grid-cols-12 lg:items-end`}
        >
          {/* Search (desktop) */}
          <div className="hidden lg:col-span-3 lg:block">
            <label
              htmlFor="shelf-search"
              className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-muted"
            >
              Search Title
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-faint" />
              <input
                id="shelf-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. Clean Code"
                className="w-full rounded-[3px] border border-line bg-surface py-2 pr-3 pl-8 text-sm text-text placeholder:text-faint transition-colors focus:border-brass"
              />
            </div>
          </div>

        {/* Genre */}
        <div className="lg:col-span-2">
          <Select
            id="shelf-genre"
            label="Genre"
            value={genre}
            onChange={(e) => updateParams({ genre: e.target.value })}
          >
            <option value="">All genres</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>

        {/* Min / Max Price */}
        <div className="grid grid-cols-2 gap-2 lg:col-span-3">
          <Input
            id="shelf-min-price"
            label="Min $"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={minPrice}
            onChange={(e) => updateParams({ minPrice: e.target.value })}
          />
          <Input
            id="shelf-max-price"
            label="Max $"
            type="number"
            min="0"
            step="0.01"
            placeholder="Any"
            value={maxPrice}
            onChange={(e) => updateParams({ maxPrice: e.target.value })}
          />
        </div>

        {/* Sort + Order */}
        <div className="flex items-end gap-2 lg:col-span-2">
          <div className="flex-1">
            <Select
              id="shelf-sort"
              label="Sort"
              value={sortBy}
              onChange={(e) => updateParams({ sortBy: e.target.value })}
            >
              <option value="createdAt">Newest</option>
              <option value="price">Price</option>
              <option value="rating">Rating</option>
            </Select>
          </div>
          <Button
            variant="ghost"
            className="px-2.5 py-2"
            title={`Sort ${order === "asc" ? "ascending" : "descending"}`}
            aria-label="Toggle sort direction"
            onClick={() =>
              updateParams({ order: order === "asc" ? "desc" : "asc" })
            }
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            <span className="text-[10px]">{order}</span>
          </Button>
        </div>

        {/* In stock toggle */}
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:col-span-2 lg:justify-end">
          <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-text">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) =>
                updateParams({ inStock: e.target.checked ? "true" : false })
              }
              className="h-3.5 w-3.5 accent-brass"
            />
            In stock only
          </label>
        </div>
        </div>
      </div>

      {/* Content Area */}
      {error ? (
        <EmptyState
          title="Could not load the shelf"
          description={error}
          action={
            <Button variant="primary" onClick={handleRetry}>
              Retry
            </Button>
          }
        />
      ) : loading && books.length === 0 ? (
        <ShelfSkeletonGrid />
      ) : books.length === 0 ? (
        <EmptyState
          title="No books match these shelves"
          description={
            hasActiveFilters
              ? "Try adjusting or clearing your filters to see more volumes."
              : "Your reading room is empty. Add your first book to get started."
          }
          action={
            hasActiveFilters ? (
              <Button variant="primary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div
          className={`transition-opacity duration-200 ${
            loading ? "pointer-events-none opacity-55" : "opacity-100"
          }`}
        >
          {/* Shelf Grid: no column gap, padding inside cells, continuous ledge line */}
          <div className="grid grid-cols-2 gap-x-0 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {books.map((book, index) => (
              <BookCover key={book._id} book={book} index={index} />
            ))}
          </div>
        </div>
      )}

      {/* Pagination */}
      {!error && meta.totalPages > 0 && (
        <div className="flex items-center justify-between border-t border-line pt-6">
          <Button
            variant="ghost"
            disabled={page <= 1 || loading}
            onClick={() => updateParams({ page: page - 1 })}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>

          <p className="font-mono text-xs uppercase tracking-widest text-muted">
            PAGE {meta.page} OF {meta.totalPages}
          </p>

          <Button
            variant="ghost"
            disabled={page >= meta.totalPages || loading}
            onClick={() => updateParams({ page: page + 1 })}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={clearDialogOpen}
        onClose={() => setClearDialogOpen(false)}
        onConfirm={handleConfirmClearOutOfStock}
        busy={clearing}
        title="Clear out-of-stock books?"
        description={`This will permanently delete ${clearCount} ${
          clearCount === 1 ? "book" : "books"
        }.`}
        confirmLabel="Delete all"
      />
    </div>
  );
}
