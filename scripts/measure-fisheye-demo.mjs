/**
 * Measures pointer-move frame times on a work page with demo fixtures enabled.
 * Run with dev server: DEMO_DEV_FIXTURES=1 npm run dev
 * Then: node scripts/measure-fisheye-demo.mjs [before|after]
 */
import {chromium} from 'playwright'

const label = process.argv[2] ?? 'run'
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

async function measure(path) {
  const browser = await chromium.launch({headless: true})
  const page = await browser.newPage({viewport: {width: 1280, height: 900}})
  await page.goto(`${base}${path}`, {waitUntil: 'networkidle', timeout: 120_000})

  const samples = await page.evaluate(async () => {
    const demo = document.querySelector('.work-demo')
    if (demo) demo.scrollIntoView({block: 'center'})
    await new Promise((r) => setTimeout(r, 800))

    const frames = []
    let last = performance.now()
    let resolveDone
    const done = new Promise((r) => {
      resolveDone = r
    })

    const run = (now) => {
      frames.push(now - last)
      last = now
      if (frames.length < 90) {
        requestAnimationFrame(run)
      } else {
        resolveDone()
      }
    }

    const surface = document.querySelector('.portfolio-fisheye-surface')
    const rect = surface?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width * 0.55 : 640
    const cy = rect ? rect.top + rect.height * 0.45 : 420

    requestAnimationFrame(run)
    for (let i = 0; i < 24; i++) {
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: cx + i * 12,
          clientY: cy + Math.sin(i / 3) * 18,
          bubbles: true,
          pointerType: 'mouse',
        }),
      )
      await new Promise((r) => setTimeout(r, 16))
    }
    await done

    const sorted = [...frames].sort((a, b) => a - b)
    const p95 = sorted[Math.floor(sorted.length * 0.95)]
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length
    return {avg, p95, max: sorted[sorted.length - 1]}
  })

  await browser.close()
  return samples
}

const stats = await measure('/work/statentransit')
console.log(JSON.stringify({label, path: '/work/statentransit', ...stats}, null, 2))