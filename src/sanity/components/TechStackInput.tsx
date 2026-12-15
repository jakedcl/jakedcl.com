'use client'

import {useEffect, useState} from 'react'
import {PatchEvent, set, unset, type ArrayOfPrimitivesInputProps} from 'sanity'
import {useClient} from 'sanity'

import {apiVersion} from '@/sanity/env'

type StackRow = {_key: string; name: string; iconSlug?: string | null}

const STACK_QUERY = `*[_id == "skillsPage"][0].stackItems[]{_key, name, iconSlug}`

export default function TechStackInput(props: ArrayOfPrimitivesInputProps) {
  const client = useClient({apiVersion})
  const [catalog, setCatalog] = useState<StackRow[]>([])
  const [loadError, setLoadError] = useState(false)
  const selected = Array.isArray(props.value)
    ? props.value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : []

  useEffect(() => {
    let cancelled = false
    client
      .fetch<StackRow[]>(STACK_QUERY)
      .then((rows) => {
        if (!cancelled) {
          setCatalog(rows.filter((row) => row._key && row.name))
          setLoadError(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
    return () => {
      cancelled = true
    }
  }, [client])

  const commit = (next: string[]) => {
    props.onChange(PatchEvent.from(next.length > 0 ? set(next) : unset()))
  }

  const toggle = (key: string) => {
    const next = selected.includes(key) ? selected.filter((k: string) => k !== key) : [...selected, key]
    commit(next)
  }

  return (
    <div className="tech-stack-input">
      <p style={{fontSize: '0.8125rem', opacity: 0.75, marginBottom: '0.75rem'}}>
        Pick from the Stack list on the Stack page. Names and icons stay in sync with that section.
      </p>
      {loadError ? (
        <p style={{fontSize: '0.8125rem'}}>Could not load Stack items. Open the Stack page in Studio and try again.</p>
      ) : (
        <ul style={{listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem'}}>
          {catalog.map((row) => (
            <li key={row._key}>
              <label style={{display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer'}}>
                <input
                  type="checkbox"
                  checked={selected.includes(row._key)}
                  onChange={() => toggle(row._key)}
                />
                <span style={{fontSize: '0.8125rem'}}>{row.name}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}