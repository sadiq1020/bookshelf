import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="py-10">
      <EmptyState
        title="Page not found"
        description="This shelf or volume does not exist in the catalog."
        action={
          <Link
            href="/"
            className="inline-flex items-center rounded-[3px] border border-brass px-4 py-2 font-mono text-xs uppercase tracking-wider text-brass transition-colors hover:bg-brass hover:text-bg"
          >
            Return to shelf
          </Link>
        }
      />
    </div>
  );
}
