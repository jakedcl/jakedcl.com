import config from './config.json'

/**
 * The net globe, drawn flat with no libraries. Every ring is a real circle on a sphere:
 * spin about the vertical axis first, then tilt toward the viewer, orthographic projection.
 * Rings are cut into arcs; the back half is painted first, then the front half, so crossings
 * stay clean. All colors, angles and presets come from ./config.json.
 */

export type Colors = { lat: string[]; lon: string[] }
export type Preset = {
  lats: number[]
  lons: number[]
  lw: number
  steps: number
  colors: Colors
}
export type PresetName = keyof typeof config.presets

export const GLOBE = config
export const TAU = Math.PI * 2
const D2R = Math.PI / 180

export function preset(name: PresetName): Preset {
  return config.presets[name]
}

/** Which simplified globe reads best at this pixel size. */
export function presetNameFor(px: number): PresetName {
  if (px <= config.iconSizes.tinyMax) return 'tiny'
  if (px <= config.iconSizes.smallMax) return 'small'
  return 'full'
}

type Point = { x: number; y: number; z: number }

function ringPoints(
  kind: 'lat' | 'lon',
  angleDeg: number,
  spin: number,
  tilt: number,
  steps: number,
): Point[] {
  const out: Point[] = []
  const cs = Math.cos(spin)
  const sn = Math.sin(spin)
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  const a0 = angleDeg * D2R
  const ca0 = Math.cos(a0)
  const sa0 = Math.sin(a0)
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    let x: number
    let y: number
    let z: number
    if (kind === 'lat') {
      x = ca0 * ca
      y = sa0
      z = ca0 * sa
    } else {
      x = ca * ca0
      y = sa
      z = ca * sa0
    }
    const x1 = x * cs + z * sn
    const z1 = -x * sn + z * cs
    const y2 = y * ct - z1 * st
    const z2 = y * st + z1 * ct
    out.push({ x: x1, y: -y2, z: z2 })
  }
  return out
}

export type Arc = {
  color: string
  closed: boolean
  front: boolean
  pts: Array<{ x: number; y: number }>
}

/** Every ring cut into runs that sit wholly on the back or front half, back runs first. */
export function globeArcs(p: Preset, spin: number, tilt: number): Arc[] {
  const arcs: Array<Arc & { ring: number }> = []
  const rings: Array<{ kind: 'lat' | 'lon'; angle: number; color: string }> = [
    ...p.lats.map((angle, i) => ({ kind: 'lat' as const, angle, color: p.colors.lat[i] })),
    ...p.lons.map((angle, i) => ({ kind: 'lon' as const, angle, color: p.colors.lon[i] })),
  ]
  rings.forEach((ring, ri) => {
    const pts = ringPoints(ring.kind, ring.angle, spin, tilt, p.steps)
    const n = pts.length
    const front = pts.map((q, i) => (q.z + pts[(i + 1) % n].z) / 2 >= 0)
    const start = front.findIndex((f, i) => f !== front[(i + n - 1) % n])
    if (start < 0) {
      arcs.push({ ring: ri, color: ring.color, closed: true, front: front[0], pts: pts })
      return
    }
    let run: Point[] = []
    let runFront = front[start]
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n
      if (front[i] !== runFront) {
        run.push(pts[i])
        arcs.push({ ring: ri, color: ring.color, closed: false, front: runFront, pts: run })
        run = []
        runFront = front[i]
      }
      run.push(pts[i])
    }
    run.push(pts[start])
    arcs.push({ ring: ri, color: ring.color, closed: false, front: runFront, pts: run })
  })
  arcs.sort((a, b) => Number(a.front) - Number(b.front) || a.ring - b.ring)
  return arcs
}

/** Draw the globe centred on (cx, cy). R is the radius of the ring centrelines. */
export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  p: Preset,
  spin: number,
  tilt: number = config.tilt,
) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = p.lw * R
  for (const arc of globeArcs(p, spin, tilt)) {
    ctx.beginPath()
    arc.pts.forEach((q, i) => {
      const x = cx + q.x * R
      const y = cy + q.y * R
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    if (arc.closed) ctx.closePath()
    ctx.strokeStyle = arc.color
    ctx.stroke()
  }
}

/** Radius that makes the outer edge of the strokes fill `fill` of a square of `size`. */
export function radiusFor(size: number, p: Preset, fill = 0.94) {
  return (size * fill) / 2 / (1 + p.lw / 2)
}

const r1 = (n: number) => Math.round(n * 100) / 100

/** The globe as a standalone SVG string on a solid background (icons, share images). */
export function globeIconSvg(
  size: number,
  name: PresetName = presetNameFor(size),
  options: { bg?: string; fill?: number; spin?: number } = {},
): string {
  const p = preset(name)
  const bg = options.bg ?? config.palette.cream
  const R = radiusFor(size, p, options.fill)
  const c = size / 2
  const paths = globeArcs(p, options.spin ?? config.spin, config.tilt)
    .map((arc) => {
      const d = arc.pts
        .map((q, i) => `${i ? 'L' : 'M'}${r1(c + q.x * R)} ${r1(c + q.y * R)}`)
        .join('')
      return `<path d="${d}${arc.closed ? 'Z' : ''}" stroke="${arc.color}"/>`
    })
    .join('')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" fill="${bg}"/>` +
    `<g fill="none" stroke-width="${r1(p.lw * R)}" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`
  )
}
