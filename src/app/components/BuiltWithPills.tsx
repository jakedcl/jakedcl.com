import type {StackIconRef} from '@/lib/content'

import StackIcon from './StackIcon'

export default function BuiltWithPills({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  return (
    <ul className="built-with-pills">
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          {item.iconSlug ? <StackIcon slug={item.iconSlug} name={item.name} size={16} /> : null}
          <span>{item.name}</span>
        </li>
      ))}
    </ul>
  )
}