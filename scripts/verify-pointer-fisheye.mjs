import { chromium, devices } from 'playwright'

const base = process.env.FISHEYE_URL || 'http://localhost:3000/'

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function readDebug(page) {
  return page.evaluate(() => {
    const d = globalThis.__pointerFisheyeDebug?.()
    if (!d) return null
    return {
      waveRadii: (d.waves || []).map((w) => Math.round(w.t * 10) / 10),
      gridResizes: d.gridResizeCount ?? -1,
      presence: d.presence ?? null,
      filter: document.querySelector('.portfolio-fisheye-filter-target')?.style.filter ?? '',
    }
  })
}

async function captureClickRipple(page) {
  await page.mouse.move(640, 200)
  await sleep(400)
  const before = await readDebug(page)
  const baseResizes = before?.gridResizes ?? 0

  await page.mouse.down()
  const tClick = Date.now()
  const clickSamples = []
  for (const offsetMs of [50, 150, 300, 500]) {
    while (Date.now() - tClick < offsetMs) {
      await sleep(8)
    }
    const dbg = await readDebug(page)
    clickSamples.push({ ms: offsetMs, ...dbg })
  }
  await page.mouse.up()

  const resizeValues = clickSamples.map((s) => s.gridResizes)
  const resizeDelta =
    resizeValues.length > 1
      ? Math.max(...resizeValues) - Math.min(...resizeValues)
      : 0

  const radii = clickSamples.map((s) => s.waveRadii?.[0] ?? null)
  const radiiGrow =
    radii.every((r, i) => i === 0 || r === null || radii[i - 1] === null || r >= radii[i - 1]) &&
    radii[0] !== null &&
    radii[radii.length - 1] !== null &&
    radii[0] < 80 &&
    radii[radii.length - 1] < 400

  await page.mouse.move(500, 200)
  await sleep(400)
  const pauseMid = await readDebug(page)
  await page.mouse.move(520, 210)
  await sleep(150)
  const pauseAfter = await readDebug(page)

  const pauseOk =
    pauseMid?.presence > 0.5 && pauseAfter?.presence > 0.5 && !!pauseMid?.filter

  return {
    clickSamples,
    resizeDelta,
    resizeDeltaFromBaseline:
      resizeValues.length > 0 ? Math.max(...resizeValues) - baseResizes : 0,
    radii,
    radiiGrowOk: radiiGrow,
    pauseOk,
  }
}

async function captureMobile(page) {
  await page.goto(base, { waitUntil: 'networkidle' })
  await sleep(400)
  await page.touchscreen.tap(200, 300)
  await sleep(500)
  const tap = await readDebug(page)
  await page.mouse.move(200, 300)
  await page.mouse.down()
  await sleep(80)
  await page.mouse.move(220, 350, { steps: 8 })
  await sleep(400)
  const swipe = await readDebug(page)
  return { tap, swipe }
}

const browser = await chromium.launch()

const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await desktop.goto(base, { waitUntil: 'networkidle' })
const desktopResult = await captureClickRipple(desktop)
await desktop.close()

const iphone = devices['iPhone 13']
const mobile = await browser.newPage({ ...iphone })
const mobileResult = await captureMobile(mobile)
await mobile.close()

await browser.close()

const ok =
  desktopResult.resizeDelta === 0 &&
  desktopResult.radiiGrowOk &&
  desktopResult.pauseOk &&
  (mobileResult.tap?.waveRadii?.length > 0 || mobileResult.swipe?.waveRadii?.length > 0)

console.log(
  JSON.stringify({ ok, desktop: desktopResult, mobile: mobileResult }, null, 2),
)
process.exit(ok ? 0 : 1)