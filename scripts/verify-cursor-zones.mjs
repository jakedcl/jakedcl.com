import { chromium } from 'playwright'

const base = process.env.FISHEYE_URL || 'http://localhost:3000/'

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function trailDebug(page) {
  return page.evaluate(() => globalThis.__signalCursorTrailDebug?.() ?? null)
}

async function fisheyeDebug(page) {
  return page.evaluate(() => globalThis.__pointerFisheyeDebug?.() ?? null)
}

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
})
await context.addInitScript(() => {
  const native = window.matchMedia.bind(window)
  window.matchMedia = (query) => {
    const result = native(query)
    if (query === '(hover: hover) and (pointer: fine)') {
      return {
        ...result,
        matches: true,
        media: query,
        addEventListener: (...args) => result.addEventListener(...args),
        removeEventListener: (...args) => result.removeEventListener(...args),
        dispatchEvent: (...args) => result.dispatchEvent(...args),
      }
    }
    return result
  }
})
const page = await context.newPage()
const consoleErrors = []
page.on('pageerror', (err) => consoleErrors.push(String(err)))

await page.goto(base, { waitUntil: 'networkidle' })
await page.waitForFunction(
  () =>
    typeof globalThis.__signalCursorTrailDebug === 'function' &&
    typeof globalThis.__pointerFisheyeDebug === 'function',
)
await sleep(200)

const sidebar = await page.locator('.portfolio-sidebar').boundingBox()
if (!sidebar) throw new Error('No .portfolio-sidebar bounding box (need desktop width)')

const sx = sidebar.x + Math.min(48, sidebar.width * 0.35)
const sy = sidebar.y + 120
const mx = sidebar.x + sidebar.width + 180
const my = 360

for (let i = 0; i < 12; i++) {
  await page.mouse.move(sx + i * 4, sy + i * 3)
  await sleep(40)
}
const trailInSidebar = await trailDebug(page)
const histAfterSidebarMove = trailInSidebar?.histLen ?? 0

await page.mouse.move(mx, my)
await sleep(350)
const trailInMain = await trailDebug(page)

await page.mouse.move(sx + 20, sy + 40)
await sleep(150)
await page.mouse.move(mx, my + 30)
await sleep(150)
await page.mouse.move(sx, sy + 80)
await sleep(150)

await page.mouse.move(sx, sy + 60)
await sleep(80)
const burstsBeforeSidebarClick = (await trailDebug(page))?.burstSpawnTotal ?? 0
const wavesBeforeSidebarClick = (await fisheyeDebug(page))?.waves?.length ?? 0
await page.mouse.down()
await page.mouse.up()
await sleep(100)
const afterSidebarClick = await trailDebug(page)
const fisheyeAfterSidebarClick = await fisheyeDebug(page)

const burstsBeforeMainClick = afterSidebarClick?.burstSpawnTotal ?? 0
const mainSurface = await page
  .locator('.portfolio-fisheye-filter-target')
  .boundingBox()
if (!mainSurface) throw new Error('Missing main column for click')
const mainClickX = mainSurface.x + 120
const mainClickY = mainSurface.y + 220
await page.mouse.click(mainClickX, mainClickY)
await sleep(200)
const fisheyeAfterMainClick = await fisheyeDebug(page)
const trailAfterMainClick = await trailDebug(page)

const btn = page.locator('.opt1-btn').first()
const hasBtn = (await btn.count()) > 0
let buttonBurstOk = true
if (hasBtn) {
  const beforeBtn = (await trailDebug(page))?.burstSpawnTotal ?? 0
  await btn.click({ force: true })
  await sleep(150)
  const afterBtn = (await trailDebug(page))?.burstSpawnTotal ?? 0
  buttonBurstOk = afterBtn > beforeBtn
}

const results = {
  consoleErrors,
  trailInSidebar,
  trailInMain,
  histAfterSidebarMove,
  sidebarClickBurstDelta:
    (afterSidebarClick?.burstSpawnTotal ?? 0) - burstsBeforeSidebarClick,
  sidebarWaveDelta:
    (fisheyeAfterSidebarClick?.waves?.length ?? 0) - wavesBeforeSidebarClick,
  mainClickWaveT: fisheyeAfterMainClick?.waves?.[0]?.t ?? null,
  mainGenericBurstDelta:
    (trailAfterMainClick?.burstSpawnTotal ?? 0) - burstsBeforeMainClick,
  mainNoTrailBurst:
    (trailAfterMainClick?.burstSpawnTotal ?? 0) <= burstsBeforeMainClick &&
    (trailAfterMainClick?.activeBursts ?? 0) < 4,
  buttonBurstOk,
}

const ok =
  consoleErrors.length === 0 &&
  trailInSidebar?.trailZone === true &&
  histAfterSidebarMove >= 4 &&
  trailInMain?.trailZone === false &&
  (results.sidebarClickBurstDelta >= 1 ||
    (afterSidebarClick?.activeBursts ?? 0) >= 4) &&
  results.sidebarWaveDelta === 0 &&
  results.mainClickWaveT != null &&
  results.mainClickWaveT > 0 &&
  results.mainNoTrailBurst &&
  buttonBurstOk

console.log(JSON.stringify({ ok, ...results }, null, 2))
try {
  await browser.close()
} catch {
  /* playwright may already be torn down */
}
process.exit(ok ? 0 : 1)