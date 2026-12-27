export default function Pagination({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
}) {
  const totalPages = Math.ceil(totalItems / pageSize)

  if (totalPages < 2) {
    return null
  }

  const firstItem = (currentPage - 1) * pageSize + 1
  const lastItem = Math.min(currentPage * pageSize, totalItems)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
    >
      <p className="text-sm text-muted">
        Showing {firstItem}–{lastItem} of {totalItems}
      </p>
      <div className="flex gap-2">
        <button
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          type="button"
        >
          Previous
        </button>
        <button
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </nav>
  )
}
