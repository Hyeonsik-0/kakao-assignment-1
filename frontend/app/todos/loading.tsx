export default function Loading() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 w-24 rounded bg-surface-muted animate-pulse" />
        <div className="h-8 w-28 rounded bg-surface-muted animate-pulse" />
      </div>
      <ul className="space-y-3">
        {[1, 2, 3].map((i) => (
          <li
            key={i}
            className="flex items-center gap-3 rounded border border-border-default px-4 py-3"
          >
            <div className="h-4 w-4 rounded bg-surface-muted animate-pulse" />
            <div className="h-4 flex-1 rounded bg-surface-muted animate-pulse" />
            <div className="h-4 w-20 rounded bg-surface-muted animate-pulse" />
          </li>
        ))}
      </ul>
    </div>
  )
}
