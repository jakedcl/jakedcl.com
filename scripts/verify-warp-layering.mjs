import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const base = process.env.FISHEYE_URL || 'http://localhost:3000/'
const artifacts = '/opt/cursor/artifacts'

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function fisheyeDebug(page) {
  return page.evaluate(() => globalThis.__pointerFisheyeDebug?.() ?? null)
}

async function mobileTouchDrag(page, surfaceBox) {
  const startX = surfaceBox.x + surfaceBox.width * 0.45
  const startY = surfaceBox.y + 280
  const endX = startX + 50
  const endY = startY + 70
  await page.evaluate(
    async ({ startX, startY, endX, endY }) => {
      const target = document.querySelector('.portfolio-fisheye-surface')
      if (!target) throw new Error('no surface')
      const touch = (type, x, y, touches) => {
        const list =
          touches ??
          (type === 'touchend'
            ? []
            : [
                new Touch({
                  identifier: 1,
                  target,
                  clientX: x,
                  clientY: y,
                }),
              ])
        const changed =
          type === 'touchend'
            ? [
                new Touch({
                  identifier: 1,
                  target,
                  clientX: x,
                  clientY: y,
                }),
              ]
            : []
        target.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: true,
            touches: list,
            targetTouches: list,
            changedTouches: changed.length ? changed : list,
          }),
        )
      }
      touch('touchstart', startX, startY)
      await new Promise((r) => setTimeout(r, 80))
      touch('touchmove', endX, endY)
      await new Promise((r) => setTimeout(r, 350))
      touch('touchend', endX, endY)
    },
    { startX, startY, endX, endY },
  )
}

const browser = await chromium.launch()
const errors = []

// Desktop layering screenshot
const desktopCtx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
})
await desktopCtx.addInitScript(() => {
  const native = window.matchMedia.bind(window)
  window.matchMedia = (query) => {
    const result = native(query)
    if (query === '(hover: hover) and (pointer: fine)') {
      return {
        ...result,
        matches: true,
        media: query,
        addEventListener: (...a) => result.addEventListener(...a),
        removeEventListener: (...a) => result.removeEventListener(...a),
        dispatchEvent: (...a) => result.dispatchEvent(...a),
      }
    }
    return result
  }
})
const desktop = await desktopCtx.newPage()
desktop.on('pageerror', (e) => errors.push(String(e)))
await desktop.goto(base, { waitUntil: 'networkidle' })
await desktop.waitForFunction(
  () => typeof globalThis.__pointerFisheyeDebug === 'function',
)
const main = await desktop.locator('.portfolio-fisheye-filter-target').boundingBox()
if (main) {
  await desktop.mouse.click(main.x + 180, main.y + 200)
  await sleep(250)
}
await mkdir(artifacts, { recursive: true })
await desktop.screenshot({
  path: `${artifacts}/warp-behind-content.png`,
  fullPage: false,
})
const gridZ = await desktop.evaluate(() => {
  const grid = document.querySelector('.pointer-fisheye-grid')
  const content = document.querySelector('.portfolio-fisheye-filter-target')
  if (!grid || !content) return null
  return {
    gridZ: getComputedStyle(grid).zIndex,
    contentZ: getComputedStyle(content).zIndex,
  }
})
await desktop.close()

// Mobile fade + no white flash
const mobileCtx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
})
const mobile = await mobileCtx.newPage()
mobile.on('pageerror', (e) => errors.push(String(e)))
await mobile.goto(base, { waitUntil: 'networkidle' })
await mobile.waitForFunction(
  () => typeof globalThis.__pointerFisheyeDebug === 'function',
)
const surface = await mobile.locator('.portfolio-fisheye-surface').boundingBox()
if (!surface) throw new Error('no surface box')
await mobileTouchDrag(mobile, surface)
await sleep(450)
const midFade = await fisheyeDebug(mobile)
const midStyles = await mobile.evaluate(() => {
  const el = document.querySelector('.portfolio-fisheye-filter-target')
  if (!el) return null
  const s = getComputedStyle(el)
  return { opacity: s.opacity, filter: s.filter, backgroundColor: s.backgroundColor }
})
await sleep(1300)
const afterFade = await fisheyeDebug(mobile)
const afterStyles = await mobile.evaluate(() => {
  const el = document.querySelector('.portfolio-fisheye-filter-target')
  const title = document.querySelector('.opt1-hero__title')
  if (!el || !title) return null
  const s = getComputedStyle(el)
  const titleVisible = getComputedStyle(title).opacity !== '0'
  return {
    opacity: s.opacity,
    filter: s.filter,
    titleVisible,
    presence: globalThis.__pointerFisheyeDebug?.().presence,
  }
})
await mobile.close()
await browser.close()

const ok =
  errors.length === 0 &&
  gridZ &&
  gridZ.gridZ === '0' &&
  gridZ.contentZ === '1' &&
  midFade &&
  midFade.presence > 0.15 &&
  midFade.presence < 1 &&
  midStyles &&
  midStyles.opacity === '1' &&
  afterFade &&
  afterFade.presence < 0.05 &&
  afterStyles &&
  afterStyles.opacity === '1' &&
  afterStyles.titleVisible

console.log(
  JSON.stringify(
    { ok, errors, gridZ, midFade, midStyles, afterFade, afterStyles },
    null,
    2,
  ),
)
process.exit(ok ? 0 : 1)