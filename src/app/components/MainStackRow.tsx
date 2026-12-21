import Link from 'next/link'

import type {StackIconRef} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'

import StackIcon from './StackIcon'

export default function MainStackRow({items}: {items: StackIconRef[]}) {
  if (items.length === 0) return null
  return (
    <ul className="main-stack-row">
      {items.map((item) => (
        <li key={item._key ?? item.name}>
          <Link href="/about#stack" className={contentLinkClass}>
            <StackIcon slug={item.iconSlug} name={item.name} size={18} />
            <span>{item.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}