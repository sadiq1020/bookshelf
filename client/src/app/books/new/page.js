"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { createBook } from "@/lib/booksApi";
import BookForm from "@/components/BookForm";

export default function NewBookPage() {
  const router = useRouter();

  async function handleCreate(payload) {
    // CREATE: sends POST /api/books. The server adds defaults (rating, tags,
    // inStock, views) and createdAt/updatedAt timestamps, then runs insertOne().
    const created = await createBook(payload);
    toast.success("Book added");
    router.push(`/books/${created._id}`);
  }

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-brass"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to shelf
      </Link>

      <div className="border-b border-line pb-5">
        <h1 className="font-serif text-4xl tracking-tight text-text sm:text-5xl">
          Add a <span className="italic text-brass">book</span>
        </h1>
      </div>

      <BookForm onSubmit={handleCreate} submitLabel="Add to shelf" />
    </div>
  );
}
