/**
 * Boundary loading global (M8): Server Component skeleton sederhana.
 */

import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <Skeleton className="h-8 w-52" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </main>
  );
}
