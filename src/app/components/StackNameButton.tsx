'use client'

export default function StackNameButton({name}: {name: string}) {
  return (
    <button
      type="button"
      className="stack-page-grid__reveal"
      aria-label={name}
      // iOS does not focus a tapped button by itself.
      onClick={(event) => event.currentTarget.focus()}
    />
  )
}
