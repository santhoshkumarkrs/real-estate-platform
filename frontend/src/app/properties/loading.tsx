import { PropertyGridSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Skeleton className="mb-6 h-9 w-72" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="mt-8">
        <PropertyGridSkeleton />
      </div>
    </div>
  );
}
