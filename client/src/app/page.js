import { Suspense } from "react";
import ShelfView from "@/components/ShelfView";
import Skeleton from "@/components/ui/Skeleton";

function ShelfFallback() {
  return (
    <div className="space-y-8">
      <div className="flex items-baseline justify-between border-b border-line pb-5">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="grid grid-cols-2 gap-x-0 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="border-b border-line px-4 pt-2 pb-4">
            <Skeleton className="aspect-[2/3] w-full rounded-[3px]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ShelfFallback />}>
      <ShelfView />
    </Suspense>
  );
}
