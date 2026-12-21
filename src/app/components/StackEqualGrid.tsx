import StackIcon from '@/app/components/StackIcon'
import type {StackIconRef} from '@/lib/content'

export default function StackEqualGrid({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  return (
    <ul className="stack-page-grid">
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          <StackIcon slug={item.iconSlug} name={item.name} size={28} />
          <b>{item.name}</b>
        </li>
      ))}
    </ul>
  )
}