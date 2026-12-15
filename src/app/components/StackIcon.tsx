import Image from 'next/image'

import { stackIconSrc } from '@/lib/stackIcon'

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
  const src = stackIconSrc(slug)
  if (!src) return null
  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`stack-icon shrink-0 ${className}`}
    />
  )
}