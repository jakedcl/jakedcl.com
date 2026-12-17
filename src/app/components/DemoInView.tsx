'use client'

import {useEffect, useRef, useState, type ReactNode} from 'react'

type Props = {
  children: ReactNode
  rootMargin?: string
}

export default function DemoInView({children, rootMargin = '120px'}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true)
        observer.disconnect()
      }
    }, {rootMargin})
    observer.observe(el)
    return () => observer.disconnect()
  }, [rootMargin])

  return <div ref={ref}>{visible ? children : null}</div>
}