import { GLOBE, TAU, preset, type Preset } from './engine'

/**
 * The net globe taken apart: every ring is its own piece that can drift away, tumble, and
 * come back to its place. Same rings, colors, tilt and spin as the header globe
 * (src/lib/globe/config.json). Pieces overlap freely, so segments are depth-sorted.
 */

const D2R = Math.PI / 180

type Vec = [number, number, number]

type Piece = {
  color: string
  radius: number
  /** Home center and the two directions of the ring's plane. */
  center: Vec
  u: Vec
  v: Vec
  drift: Vec
  tumble: Vec
  angle: Vec
  /** 0 = home, 1 = fully drifted. */
  away: number
}

export type Scatter = {
  pieces: Piece[]
  preset: Preset
  broken: boolean
}

const rand = (seed: number) => {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createScatter(seed = 4): Scatter {
  const p = preset('full')
  const r = rand(seed)
  const spread = (k: number): Vec => [(r() - 0.5) * 2 * k, (r() - 0.5) * 2 * k * 0.7, (r() - 0.5) * 2 * k * 0.5]
  const pieces: Piece[] = []
  const add = (color: string, radius: number, center: Vec, u: Vec, v: Vec) =>
    pieces.push({
      color,
      radius,
      center,
      u,
      v,
      drift: spread(1.25),
      tumble: [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9],
      angle: [r() * TAU, r() * TAU, r() * TAU],
      away: 1,
    })
  p.lats.forEach((deg, i) => {
    const a = deg * D2R
    add(p.colors.lat[i], Math.cos(a), [0, Math.sin(a), 0], [1, 0, 0], [0, 0, 1])
  })
  p.lons.forEach((deg, i) => {
    const a = deg * D2R
    add(p.colors.lon[i], 1, [0, 0, 0], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0])
  })
  return { pieces, preset: p, broken: true }
}

function wrap(a: number) {
  return a - TAU * Math.round(a / TAU)
}

/** Move the pieces forward by dt seconds (instant = jump to the end of the move). */
export function stepScatter(s: Scatter, dt: number, instant = false) {
  const k = instant ? 1 : 1 - Math.exp(-dt * 3.2)
  for (const pc of s.pieces) {
    const target = s.broken ? 1 : 0
    pc.away += (target - pc.away) * k
    for (let i = 0; i < 3; i++) {
      if (s.broken) pc.angle[i] += pc.tumble[i] * dt * (instant ? 0 : 1)
      else pc.angle[i] = wrap(pc.angle[i]) * (instant ? 0 : 1 - k)
    }
  }
}

/** Flip between broken and put-back-together. Angles are wrapped so the pose does not jump. */
export function toggleScatter(s: Scatter) {
  s.broken = !s.broken
  for (const pc of s.pieces) for (let i = 0; i < 3; i++) pc.angle[i] = wrap(pc.angle[i])
}

function rotate(v: Vec, [ax, ay, az]: Vec): Vec {
  let [x, y, z] = v
  let c = Math.cos(az)
  let sn = Math.sin(az)
  ;[x, y] = [x * c - y * sn, x * sn + y * c]
  c = Math.cos(ay)
  sn = Math.sin(ay)
  ;[x, z] = [x * c + z * sn, -x * sn + z * c]
  c = Math.cos(ax)
  sn = Math.sin(ax)
  ;[y, z] = [y * c - z * sn, y * sn + z * c]
  return [x, y, z]
}

/** Draw every piece, far segments first. R is the globe radius in pixels. */
export function drawScatter(
  ctx: CanvasRenderingContext2D,
  s: Scatter,
  cx: number,
  cy: number,
  R: number,
  spin: number,
  tilt: number = GLOBE.tilt,
) {
  const steps = 72
  const cs = Math.cos(spin)
  const sn = Math.sin(spin)
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  type Seg = { x1: number; y1: number; x2: number; y2: number; z: number; color: string }
  const segs: Seg[] = []
  for (const pc of s.pieces) {
    const pts: Array<[number, number, number]> = []
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU
      const ca = Math.cos(a) * pc.radius
      const sa = Math.sin(a) * pc.radius
      const local: Vec = [
        pc.u[0] * ca + pc.v[0] * sa,
        pc.u[1] * ca + pc.v[1] * sa,
        pc.u[2] * ca + pc.v[2] * sa,
      ]
      const q = rotate(local, pc.angle)
      const x = pc.center[0] + q[0] + pc.drift[0] * pc.away
      const y = pc.center[1] + q[1] + pc.drift[1] * pc.away
      const z = pc.center[2] + q[2] + pc.drift[2] * pc.away
      const x1 = x * cs + z * sn
      const z1 = -x * sn + z * cs
      const y2 = y * ct - z1 * st
      const z2 = y * st + z1 * ct
      pts.push([cx + x1 * R, cy - y2 * R, z2])
    }
    for (let i = 0; i < steps; i++) {
      const p = pts[i]
      const q = pts[(i + 1) % steps]
      segs.push({ x1: p[0], y1: p[1], x2: q[0], y2: q[1], z: (p[2] + q[2]) / 2, color: pc.color })
    }
  }
  segs.sort((a, b) => a.z - b.z)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = s.preset.lw * R
  for (const g of segs) {
    ctx.beginPath()
    ctx.moveTo(g.x1, g.y1)
    ctx.lineTo(g.x2, g.y2)
    ctx.strokeStyle = g.color
    ctx.stroke()
  }
}
