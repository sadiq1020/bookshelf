"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export default function GlobalErrorPage({ reset }) {
  return (
    <div className="py-10">
      <EmptyState
        title="Something went wrong"
        description="An unexpected error interrupted this page."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => reset()}>
              Try again
            </Button>
            <Link
              href="/"
              className="inline-flex items-center rounded-[3px] border border-line px-4 py-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:border-brass-dim hover:text-text"
            >
              Return to shelf
            </Link>
          </div>
        }
      />
    </div>
  );
}
