import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { DISCOVER_PAGE_LIMIT } from "@/common/constants/discover.constant";

function buildPageList(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  return [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
}

function DiscoverPagination({
  currentPage = 1,
  totalCount = 0,
  shownCount = 0,
  hasNext = false,
  isBusy = false,
  pageSize = DISCOVER_PAGE_LIMIT,
  onPageChange,
}) {
  const knownPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const totalPages = hasNext ? Math.max(knownPages, currentPage + 1) : Math.max(knownPages, currentPage);
  if (totalPages <= 1 && !hasNext) return null;

  const rangeStart = shownCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = (currentPage - 1) * pageSize + shownCount;
  const pages = buildPageList(currentPage, totalPages);

  return (
    <div className="mt-3 flex flex-col items-center justify-between gap-2 border-t border-gray-100 pt-3 sm:flex-row">
      <p className="text-xs text-gray-500">
        Showing {rangeStart}–{rangeEnd}
        {totalCount > 0 ? ` of ${totalCount}` : ""}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange?.(currentPage - 1)}
          disabled={isBusy || currentPage <= 1}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          Previous
        </button>
        {pages.map((page, index) => {
          const previousPage = pages[index - 1];
          const showGap = previousPage && page - previousPage > 1;
          const isCurrent = page === currentPage;
          return (
            <span key={page} className="inline-flex items-center gap-1">
              {showGap ? <span className="px-1 text-xs text-gray-400">…</span> : null}
              <button
                type="button"
                onClick={() => onPageChange?.(page)}
                disabled={isBusy || isCurrent}
                aria-current={isCurrent ? "page" : undefined}
                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium ${
                  isCurrent
                    ? "bg-primary text-white"
                    : "border border-gray-200 bg-white text-gray-700"
                } disabled:cursor-default disabled:opacity-100`}
              >
                {page}
              </button>
            </span>
          );
        })}
        <button
          type="button"
          onClick={() => onPageChange?.(currentPage + 1)}
          disabled={isBusy || (!hasNext && currentPage >= totalPages)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

export default DiscoverPagination;
