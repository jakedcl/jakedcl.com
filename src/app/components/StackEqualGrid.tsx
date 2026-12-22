'use client'

import type {CSSProperties} from 'react'

import StackIcon from '@/app/components/StackIcon'
import type {StackIconRef} from '@/lib/content'

const MIN_COLUMNS = 8
const MAX_COLUMNS = 12

/**
 * Two rows for up to 24 items. Wide: icon with its name under it. Narrow: icons only, and the
 * button over each icon shows the name on hover, keyboard focus, or tap (globals.css).
 */
export default function StackEqualGrid({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  const columns = Math.min(MAX_COLUMNS, Math.max(MIN_COLUMNS, Math.ceil(items.length / 2)))
  return (
    <div className="stack-page-grid-wrap">
      <ul className="stack-page-grid" style={{'--stack-columns': columns} as CSSProperties}>
        {items.map((item, index) => (
          <li
            key={item._key ?? item.name}
            // 0 to 1 across the row: keeps the name bubble inside the grid at both edges.
            style={{'--stack-x': (index % columns) / (columns - 1)} as CSSProperties}
          >
            <button
              type="button"
              className="stack-page-grid__reveal"
              aria-label={item.name}
              // iOS does not focus a tapped button by itself.
              onClick={(event) => event.currentTarget.focus()}
            />
            <StackIcon slug={item.iconSlug} name="" size={24} />
            <b>{item.name}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
