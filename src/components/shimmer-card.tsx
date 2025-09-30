export default async function ShimmerCard() {
    return (
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="aspect-video animate-pulse bg-gray-200"></div>
        <div className="p-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="h-6 w-3/4 animate-pulse rounded bg-gray-200"></div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200"></div>
            <div className="h-8 w-24 animate-pulse rounded bg-gray-200"></div>
          </div>
        </div>
      </div>
    );
  }