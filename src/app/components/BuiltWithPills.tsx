import type {StackIconRef} from '@/lib/content'

import StackIcon from './StackIcon'

export default function BuiltWithPills({
  items,
  compact = false,
  className = '',
}: {
  items: StackIconRef[]
  compact?: boolean
  className?: string
}) {
  if (items.length === 0) return null
  const listClass = `built-with-pills${compact ? ' built-with-pills--compact' : ''}${
    className ? ` ${className}` : ''
  }`
  const iconSize = compact ? 13 : 16
  return (
    <ul className={listClass}>
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          {item.iconSlug ? <StackIcon slug={item.iconSlug} name={item.name} size={iconSize} /> : null}
          <span>{item.name}</span>
        </li>
      ))}
    </ul>
  )
}