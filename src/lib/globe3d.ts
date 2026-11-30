/* dcldev net globe: true-3D hollow wireframe, no libraries (ported from design lab globe3d.js). */

export const TAU = Math.PI * 2
const D2R = Math.PI / 180

export const PALETTE = {
  y: '#f5c518',
  b: '#0066ff',
  r: '#e10600',
  g: '#00a651',
  ink: '#0a0a0a',
  cream: '#f6f3ec',
} as const

export const UNLIT_RING = '#d8d3c4'

export type GlobeColors = { lat: string[]; lon: string[] }

export type GlobePresetName = 'full' | 'small' | 'tiny'

export type GlobePreset = {
  lats: number[]
  lons: number[]
  lw: number
  halo: number
  steps: number
}

export const PRESETS: Record<GlobePresetName, GlobePreset> = {
  full: { lats: [-60, -30, 0, 30, 60], lons: [0, 45, 90, 135], lw: 0.06, halo: 0, steps: 180 },
  small: { lats: [-45, 0, 45], lons: [0, 60, 120], lw: 0.15, halo: 0, steps: 96 },
  tiny: { lats: [-50, 0, 50], lons: [30, 120], lw: 0.22, halo: 0, steps: 72 },
}

export function presetFor(px: number): GlobePresetName {
  return px <= 20 ? 'tiny' : px <= 48 ? 'small' : 'full'
}

type Point3 = { x: number; y: number; z: number }

function ringPoints(
  kind: 'lat' | 'lon',
  angleDeg: number,
  spin: number,
  tilt: number,
  steps: number,
): Point3[] {
  const pts: Point3[] = []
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
    pts.push({ x: x1, y: -y2, z: z2 })
  }
  return pts
}

type Ring = {
  kind: 'lat' | 'lon'
  id: number
  color: string
  pts: Point3[]
}

function globeRings(
  cfg: { lats: number[]; lons: number[]; steps: number; colors?: GlobeColors },
  spin: number,
  tilt: number,
): Ring[] {
  const rings: Ring[] = []
  const c = cfg.colors || { lat: [], lon: [] }
  cfg.lats.forEach((d, i) => {
    rings.push({
      kind: 'lat',
      id: i,
      color: c.lat[i] || PALETTE.ink,
      pts: ringPoints('lat', d, spin, tilt, cfg.steps),
    })
  })
  cfg.lons.forEach((d, i) => {
    rings.push({
      kind: 'lon',
      id: i,
      color: c.lon[i] || PALETTE.ink,
      pts: ringPoints('lon', d, spin, tilt, cfg.steps),
    })
  })
  return rings
}

export type DrawGlobeOpts = {
  spin: number
  tilt: number
  bg: string
  colors: GlobeColors
  lats: number[]
  lons: number[]
  lw: number
  steps: number
}

function drawGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  opts: DrawGlobeOpts,
) {
  const rings = globeRings(
    { lats: opts.lats, lons: opts.lons, steps: opts.steps, colors: opts.colors },
    opts.spin,
    opts.tilt,
  )
  const lw = opts.lw * R
  const segs: {
    p: Point3
    q: Point3
    front: number
    ri: number
    i: number
    color: string
  }[] = []
  rings.forEach((rg, ri) => {
    const n = rg.pts.length
    for (let i = 0; i < n; i++) {
      const p = rg.pts[i]
      const q = rg.pts[(i + 1) % n]
      const d = (p.z + q.z) / 2
      segs.push({
        p,
        q,
        front: d >= 0 ? 1 : 0,
        ri,
        i,
        color: rg.color,
      })
    }
  })
  segs.sort((a, b) => a.front - b.front || a.ri - b.ri || a.i - b.i)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = lw
  for (const s of segs) {
    ctx.beginPath()
    ctx.moveTo(cx + s.p.x * R, cy + s.p.y * R)
    ctx.lineTo(cx + s.q.x * R, cy + s.q.y * R)
    ctx.strokeStyle = s.color
    ctx.stroke()
  }
}

function coverColors(c: GlobeColors, nLat: number, nLon: number): GlobeColors {
  const seen: Record<string, 1> = {}
  const all: string[] = []
  ;(c.lat || []).concat(c.lon || []).forEach((h) => {
    if (!seen[h]) {
      seen[h] = 1
      all.push(h)
    }
  })
  const lat: string[] = []
  const lon: string[] = []
  let i = 0
  for (let a = 0; a < nLat; a++) lat.push(all[i++ % all.length])
  for (let b = 0; b < nLon; b++) lon.push(all[i++ % all.length])
  return { lat, lon }
}

export type DrawFaviconOpts = Partial<DrawGlobeOpts> & { bg: string; spin: number; tilt: number; colors: GlobeColors }

export function drawFavicon(
  ctx: CanvasRenderingContext2D,
  size: number,
  opts: DrawFaviconOpts,
  preset?: GlobePresetName,
) {
  const name = preset ?? presetFor(size)
  const p = PRESETS[name]
  const o: DrawGlobeOpts = {
    lats: p.lats,
    lons: p.lons,
    steps: p.steps,
    lw: p.lw,
    bg: opts.bg,
    spin: opts.spin,
    tilt: opts.tilt,
    colors: opts.colors,
  }
  if (name !== 'full' && o.colors) {
    o.colors = coverColors(o.colors, p.lats.length, p.lons.length)
  }
  const fill = 0.94
  const R = (size * fill) / 2 / (1 + o.lw / 2)
  ctx.fillStyle = o.bg
  ctx.fillRect(0, 0, size, size)
  drawGlobe(ctx, size / 2, size / 2, R, o)
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomColors(rand: () => number, dark: boolean): GlobeColors {
  const neutral = dark ? PALETTE.cream : PALETTE.ink
  const pal = [PALETTE.y, PALETTE.b, PALETTE.r, PALETTE.g, neutral]
  let best: GlobeColors | null = null
  let bestScore = 1e9
  for (let t = 0; t < 400; t++) {
    const lat: string[] = []
    const lon: string[] = []
    let ok = true
    for (let i = 0; i < 5; i++) lat.push(pal[(rand() * 5) | 0])
    for (let i = 0; i < 4; i++) lon.push(pal[(rand() * 5) | 0])
    for (let i = 1; i < 5; i++) if (lat[i] === lat[i - 1]) ok = false
    for (let i = 0; i < 4; i++) if (lon[i] === lon[(i + 1) % 4]) ok = false
    if (!ok) continue
    const used: Record<string, 1> = {}
    lat.concat(lon).forEach((c) => {
      used[c] = 1
    })
    if (Object.keys(used).length < 4) continue
    let score = 0
    lat.forEach((a) => {
      lon.forEach((b) => {
        if (a === b) score++
      })
    })
    score += rand() * 0.5
    if (score < bestScore) {
      bestScore = score
      best = { lat, lon }
    }
  }
  return best!
}

function makeVariants(n: number, seed?: number, darkIdx: number[] = []) {
  const rand = rng(seed || 7)
  const out: { bg: string; dark: boolean; spin: number; tilt: number; colors: GlobeColors }[] = []
  for (let i = 0; i < n; i++) {
    const dark = darkIdx.indexOf(i) >= 0
    out.push({
      bg: dark ? PALETTE.ink : PALETTE.cream,
      dark,
      spin: rand() * TAU,
      tilt: (17 + rand() * 13) * D2R,
      colors: randomColors(rand, dark),
    })
  }
  return out
}

const _mv = makeVariants(8, 7, [2, 5])

export const MASTER = {
  bg: PALETTE.cream,
  colors: _mv[7].colors,
  spin: _mv[1].spin,
  tilt: _mv[0].tilt,
}

export const BRAND = {
  bg: MASTER.bg,
  tilt: MASTER.tilt,
  spin: MASTER.spin,
  colors: MASTER.colors,
}

/** Ring colors for scroll progress (nine full-net rings, lat then lon). */
export function scrollRingColors(prog: number): GlobeColors {
  const master = MASTER.colors
  const lat = master.lat.map((color, i) =>
    prog + 1e-9 >= (i + 1) / 9 ? color : UNLIT_RING,
  )
  const lon = master.lon.map((color, i) =>
    prog + 1e-9 >= (i + 6) / 9 ? color : UNLIT_RING,
  )
  return { lat, lon }
}