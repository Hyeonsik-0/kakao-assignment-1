import Link from 'next/link'

type Props = {
  icon: React.ReactNode
  title: string
  description?: string
  ctaLabel?: string
  ctaHref?: string
}

export default function EmptyState({ icon, title, description, ctaLabel, ctaHref }: Props) {
  return (
    <div className="text-center py-12 space-y-3">
      <div className="text-text-muted mx-auto mb-1 w-10 h-10 flex items-center justify-center">
        {icon}
      </div>
      <p className="text-base font-medium text-text-primary">{title}</p>
      {description && (
        <p className="text-sm text-text-muted">{description}</p>
      )}
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="inline-flex items-center rounded px-4 py-2 text-sm text-text-on-accent bg-accent-primary hover:bg-accent-primary-hover transition-colors"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  )
}
