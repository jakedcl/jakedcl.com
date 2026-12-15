import type {StackIconRef} from '@/lib/content'

import StackIcon from './StackIcon'

export default function BuiltWithPills({
  names,
  stackIndex,
}: {
  names: string[]
  stackIndex: StackIconRef[]
}) {
  if (names.length === 0) return null
  const byName = new Map(stackIndex.map((item) => [item.name.toLowerCase(), item]))
  return (
    <ul className="built-with-pills">
      {names.map((name) => {
        const item = byName.get(name.toLowerCase())
        return (
          <li key={name}>
            {item ? <StackIcon slug={item.iconSlug} name={name} size={16} /> : null}
            <span>{name}</span>
          </li>
        )
      })}
    </ul>
  )
}