import { cn } from '@/lib/utils'

interface SectionContainerProps extends React.HTMLAttributes<HTMLElement> {
  as?: React.ElementType
  containerClass?: string
  fullWidth?: boolean
}

function SectionContainer({
  as: Tag = 'section',
  containerClass,
  fullWidth = false,
  className,
  children,
  ...props
}: SectionContainerProps) {
  return (
    <Tag className={cn('py-20 lg:py-28', className)} {...props}>
      <div
        className={cn(
          !fullWidth && 'mx-auto max-w-7xl px-6 lg:px-8',
          containerClass
        )}
      >
        {children}
      </div>
    </Tag>
  )
}

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  description?: string
  centered?: boolean
  className?: string
}

function SectionHeading({ eyebrow, title, description, centered = true, className }: SectionHeadingProps) {
  return (
    <div className={cn('mb-16 lg:mb-20', centered && 'mx-auto max-w-2xl text-center', className)}>
      {eyebrow && (
        <p className="mb-3 text-detail font-semibold uppercase tracking-widest text-indigo-400">
          {eyebrow}
        </p>
      )}
      <h2 className="text-heading font-bold tracking-tight text-neutral-100 sm:text-display-sm">
        {title}
      </h2>
      {description && (
        <p className="mt-5 text-body-lg leading-relaxed text-neutral-400">{description}</p>
      )}
    </div>
  )
}

export { SectionContainer, SectionHeading }
