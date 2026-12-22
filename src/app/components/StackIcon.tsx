import { stackIconData } from '@/lib/stackIconFile'

export default function StackIcon({
  slug,
  name,
  size = 20,
  className = '',
}: {
  slug: string
  name: string
  size?: number
  className?: string
}) {
  const src = stackIconData(slug)
  if (!src) {
    return (
      <span
        className={`stack-icon stack-icon--empty shrink-0 ${className}`}
        style={{width: size, height: size}}
        aria-hidden
      />
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`stack-icon shrink-0 ${className}`}
    />
  )
}