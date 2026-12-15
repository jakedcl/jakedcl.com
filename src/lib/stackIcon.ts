/** Stack icon files live in /public/stack-icons/{slug}.svg (site chrome path, not CMS copy). */

const STACK_ICON_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function stackIconSrc(slug: string): string | null {
  const id = slug.trim().toLowerCase()
  if (!STACK_ICON_SLUG.test(id)) return null
  return `/stack-icons/${id}.svg`
}