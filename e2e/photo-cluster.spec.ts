import {expect, test, type Locator} from '@playwright/test'

/** Map pins are buttons with a size; the strip and the controls have none. */
const PIN = 'button[data-size]'

/** Counts the pink, red and orange heatmap pixels that are really drawn on the map. */
async function glowPixels(canvas: Locator) {
  const png = (await canvas.screenshot()).toString('base64')
  return canvas.evaluate(async (_, data) => {
    const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
    const context = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!
    context.drawImage(picture, 0, 0)
    const {data: pixels} = context.getImageData(0, 0, picture.width, picture.height)
    let glowing = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 190 && pixels[i + 1] < 130 && pixels[i + 2] < 150) glowing += 1
    }
    return glowing
  }, png)
}

/** How many photos the strip has. It builds only the cards near the visible ones. */
async function photoCount(strip: Locator) {
  return Number(await strip.getByRole('listitem').first().getAttribute('aria-setsize'))
}

test('the strip follows the map, loads nearby thumbnails, and opens photos at their best fit', async ({page}) => {
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  await expect(map).toBeVisible()
  const strip = map.getByRole('region', {name: 'Photos in view'})
  const heading = strip.getByRole('heading')
  const items = strip.getByRole('listitem')
  await expect(strip).toBeVisible()
  const initial = await photoCount(strip)
  expect(initial).toBeGreaterThan(30)
  await expect(heading).toHaveText(new RegExp(`^1–\\d+ of ${initial} photos$`))
  expect(await strip.locator('img').count()).toBeLessThan(30)

  // Zooming into a cluster updates the same strip to the new map bounds.
  const pins = map.locator(PIN)
  await expect(pins.first()).toBeVisible()
  const counts = await pins.evaluateAll((all) => all.map((pin) => parseInt(pin.getAttribute('aria-label') ?? '') || 0))
  await pins.nth(counts.indexOf(Math.max(...counts))).press('Enter')
  await expect.poll(() => photoCount(strip)).toBeLessThan(initial)
  const total = await photoCount(strip)
  await expect(heading).toBeFocused()

  await strip.getByRole('button', {name: 'Next photos'}).click()
  await expect(heading).not.toHaveText(/^1–/)

  // The first press on a photo moves the map to it; the second opens it.
  const name = (await items.first().getByRole('button').getAttribute('aria-label'))!
  const card = strip.getByRole('button', {name, exact: true}).first()
  const viewer = page.locator('dialog.photo-lightbox')
  await card.click()
  await expect.poll(() => photoCount(strip)).not.toBe(total)
  await expect(viewer).toBeHidden()
  const moved = await photoCount(strip)
  const position = Number(await card.locator('xpath=..').getAttribute('aria-posinset')) - 1
  expect(position).toBeGreaterThanOrEqual(0)
  // The photo stays in the row, marked, ready for the second press.
  await expect(card).toHaveAttribute('aria-current', 'true')
  await expect(card).toBeInViewport({ratio: 0.9})
  await card.click()
  await expect(viewer).toBeVisible()
  await expect(viewer.locator('.photo-lightbox__counter')).toHaveText(`${position + 1} / ${moved}`)
  const photo = viewer.locator('.photo-lightbox__image')
  await expect(photo).toBeVisible()
  const {actualWidth, bestFit} = await photo.evaluate((image) => {
    const fit = image.parentElement!.getBoundingClientRect()
    const width = Number(image.getAttribute('width'))
    const height = Number(image.getAttribute('height'))
    return {actualWidth: image.clientWidth, bestFit: Math.min(width, fit.width, fit.height * width / height)}
  })
  expect(Math.abs(actualWidth - bestFit)).toBeLessThan(4)
  await viewer.getByRole('button', {name: 'Next', exact: true}).click()
  await expect(viewer.locator('.photo-lightbox__counter')).toHaveText(`${position + 2} / ${moved}`)
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
  await expect(strip).toBeVisible()
  await expect(card).toBeFocused()
})

test('the strip builds only nearby cards, and every photo can still be reached', async ({page}) => {
  await page.goto('/photos')
  const strip = page.getByRole('region', {name: 'Photos in view'})
  const items = strip.getByRole('listitem')
  const heading = strip.getByRole('heading')
  await expect(items.first()).toBeVisible()
  const total = await photoCount(strip)
  expect(total).toBeGreaterThan(100)
  expect(await items.count()).toBeLessThan(50)

  // The arrow keys go on to cards that were not built at first.
  const focusedPosition = () => page.evaluate(
    () => Number(document.activeElement?.closest('li')?.getAttribute('aria-posinset')),
  )
  await items.first().getByRole('button').focus()
  for (let position = 2; position <= 45; position++) {
    await page.keyboard.press('ArrowRight')
    expect(await focusedPosition()).toBe(position)
  }
  // The card peeking in at the edge counts as in view: focusing it does not scroll the row.
  await expect(page.locator(':focus')).toBeInViewport({ratio: 0.3})
  expect(await items.count()).toBeLessThan(50)

  // Scrolling far away keeps the focus, and the arrow keys go on from there.
  const row = strip.locator('ul').locator('..')
  await row.evaluate((element) => element.scrollTo({left: element.scrollWidth, behavior: 'instant'}))
  await expect(heading).toHaveText(new RegExp(`–${total} of ${total} photos$`))
  await expect(items.last()).toHaveAttribute('aria-posinset', String(total))
  await expect(items.last()).toBeInViewport({ratio: 0.9})
  expect(await items.count()).toBeLessThan(50)
  expect(await focusedPosition()).toBe(45)
  await page.keyboard.press('ArrowLeft')
  expect(await focusedPosition()).toBe(44)
  await expect(page.locator(':focus')).toBeInViewport({ratio: 0.3})
})

test('the map fits beside the navigation and keeps the view switches on the right', async ({page}) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  await expect(map).toBeVisible()
  const gridView = page.getByRole('button', {name: 'Grid view'})
  await expect(gridView).toBeInViewport()
  const canvas = map.getByRole('region', {name: 'Photo locations'})
  await expect(canvas).toBeVisible()
  const mapBounds = (await canvas.boundingBox())!
  const {width, height} = page.viewportSize()!
  const sidebar = page.locator('.portfolio-sidebar')
  if (width >= 900) {
    await expect(sidebar).toBeVisible()
    const rail = (await sidebar.boundingBox())!
    expect(mapBounds.x).toBeCloseTo(rail.x + rail.width, 0)
  } else {
    const topbar = page.locator('.mobile-topbar')
    await expect(topbar).toBeVisible()
    const bar = (await topbar.boundingBox())!
    expect(mapBounds.y).toBeCloseTo(bar.y + bar.height, 0)
  }
  expect(mapBounds.y + mapBounds.height).toBeCloseTo(height, 0)

  // One column of controls: Grid view on top, the layer checkboxes under it, equally wide.
  const backBounds = (await gridView.boundingBox())!
  const layers = map.getByRole('group', {name: 'Map layers'})
  const layerBounds = (await layers.boundingBox())!
  expect(backBounds.x).toBeCloseTo(layerBounds.x, 0)
  expect(backBounds.width).toBeCloseTo(layerBounds.width, 0)
  expect(layerBounds.y).toBeGreaterThan(backBounds.y + backBounds.height)

  // The photo row stays clear of the controls.
  const photosInView = map.getByRole('region', {name: 'Photos in view'})
  await expect(photosInView).toBeVisible()
  const strip = await photosInView.boundingBox()
  expect(strip!.y).toBeGreaterThan(layerBounds.y + layerBounds.height)

  await gridView.click()
  await expect(map).toBeHidden()
  const mapView = page.getByRole('button', {name: 'Map view'})
  await expect(mapView).toBeFocused()
  // The two switches share one spot, so the same place opens and closes the map.
  expect(await mapView.boundingBox()).toEqual(backBounds)

  if (width >= 900) {
    await mapView.click()
    await expect(map).toBeVisible()
    await sidebar.getByRole('link', {name: 'About'}).click()
    await expect(page).toHaveURL(/\/about$/)
  }
  expect(pageErrors).toEqual([])
})

test('the map layer checkboxes show and hide the photos and the heatmap', async ({page}) => {
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map'})
  const layers = map.getByRole('group', {name: 'Map layers'})
  const photos = layers.getByRole('checkbox', {name: 'Photos'})
  const heatmap = layers.getByRole('checkbox', {name: 'Heatmap'})
  const pins = map.locator(PIN)
  const panel = map.locator('[data-heatmap]')
  const canvas = map.getByRole('region', {name: 'Photo locations'})
  await expect(photos).toBeChecked()
  await expect(heatmap).toBeChecked()
  await expect(panel).toHaveAttribute('data-heatmap', 'on', {timeout: 15_000})

  const strip = map.getByRole('region', {name: 'Photos in view'})
  await expect(strip).toBeVisible()
  await photos.click()
  await expect(strip).toHaveCount(0)
  await expect(photos).toBeFocused()
  await expect(pins.first()).toBeHidden()
  await expect(panel).toHaveAttribute('data-heatmap', 'on')
  // With the photos off, only the heatmap can draw these colors.
  await expect.poll(() => glowPixels(canvas), {timeout: 15_000}).toBeGreaterThan(300)
  await heatmap.click()
  await expect.poll(() => glowPixels(canvas), {timeout: 15_000}).toBeLessThan(30)
  await heatmap.click()
  await expect.poll(() => glowPixels(canvas), {timeout: 15_000}).toBeGreaterThan(300)
  await photos.focus()

  await page.keyboard.press('Space')
  await expect(pins.first()).toBeVisible()
  await expect(strip).toBeVisible()

  await heatmap.click()
  await expect(panel).toHaveAttribute('data-heatmap', 'off')
  await expect(pins.first()).toBeVisible()
  await heatmap.click()
  await expect(panel).toHaveAttribute('data-heatmap', 'on')
})

test('the heatmap still glows softly at street level', async ({page}) => {
  test.slow() // Several flights, drawn in software.
  let tileLevel = 0
  page.on('request', (request) => {
    tileLevel = Math.max(tileLevel, Number(request.url().match(/World_Imagery\/MapServer\/tile\/(\d+)/)?.[1] ?? 0))
  })
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  const canvas = map.getByRole('region', {name: 'Photo locations'})
  await expect(map.locator('[data-heatmap=on]')).toBeVisible({timeout: 15_000})

  // Into the biggest group again and again, down to its streets.
  const pins = map.locator(`${PIN}:not([aria-hidden])`)
  await expect(async () => {
    await pins.evaluateAll((all) => {
      const size = (pin: Element) => parseInt(pin.getAttribute('aria-label') ?? '') || 0
      const biggest = all.reduce((a, b) => (size(b) > size(a) ? b : a))
      if (size(biggest) > 1) (biggest as HTMLElement).click()
    })
    await page.waitForTimeout(1500)
    expect(tileLevel).toBeGreaterThanOrEqual(16)
  }).toPass({timeout: 60_000, intervals: [100]})

  await map.getByRole('checkbox', {name: 'Photos'}).click()
  const warmth = async () => {
    const png = (await canvas.screenshot()).toString('base64')
    return canvas.evaluate(async (_, data) => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
      const context = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!
      context.drawImage(picture, 0, 0)
      const {data: pixels} = context.getImageData(0, 0, picture.width, picture.height)
      let sum = 0
      for (let i = 0; i < pixels.length; i += 4) sum += pixels[i] - pixels[i + 1]
      return sum / (pixels.length / 4)
    }, png)
  }
  const heatmap = map.getByRole('checkbox', {name: 'Heatmap'})
  await expect.poll(warmth, {timeout: 20_000}).toBeGreaterThan(25)
  await heatmap.click()
  await expect.poll(warmth, {timeout: 20_000}).toBeLessThan(10)
})

test('leaving the map or the viewer while a map is moving throws nothing', async ({page}) => {
  test.slow() // Builds the map and the whole grid several times over.
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  const gridView = page.getByRole('button', {name: 'Grid view'})
  const mapView = page.getByRole('button', {name: 'Map view'})
  const clusters = map.locator(`${PIN}[aria-label$=" photos"]`)

  // Press clusters and leave mid-zoom. A press that moves nothing does not count.
  let leftMidZoom = 0
  for (let i = 0; i < 12 && leftMidZoom < 4; i++) {
    await expect(clusters.first()).toBeVisible()
    const animated = await clusters.evaluateAll(async (pins, {i}) => {
      const pin = pins[i % pins.length] as HTMLElement
      const start = pin.style.transform
      pin.click()
      for (let frame = 0; frame < 10 && pin.style.transform === start; frame++) {
        await new Promise(requestAnimationFrame)
      }
      return pin.style.transform !== start
    }, {i})
    await gridView.click()
    if (animated) leftMidZoom += 1
    await page.waitForTimeout(400) // Past the end of most of the move.
    await mapView.click()
  }
  expect(leftMidZoom).toBe(4)

  // The same while the map flies to a photo from the strip.
  await expect(clusters.first()).toBeVisible()
  await map.getByRole('region', {name: 'Photos in view'}).getByRole('listitem').first().getByRole('button').click()
  await gridView.click()
  await page.waitForTimeout(400)

  // The viewer's small map: closed as it appears, then used to open the large map and left at once.
  const tile = page.getByRole('region', {name: 'Photo gallery'}).getByRole('listitem').first().getByRole('button')
  const viewer = page.locator('dialog.photo-lightbox')
  await tile.click()
  const smallMap = viewer.locator('.photo-lightbox__footer')
  await expect(smallMap).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
  await tile.click()
  await smallMap.getByRole('button').click()
  await gridView.click()
  await page.waitForTimeout(400)
  expect(pageErrors).toEqual([])
})

test('the map zooms out to a turning globe that rests when it is used', async ({page}) => {
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  const pin = map.locator(PIN).first()
  await expect(pin).toBeVisible()
  const spot = () => pin.evaluate((element) => element.style.transform)

  // The opening view never turns by itself.
  await expect(map.locator('[data-heatmap=on]')).toBeVisible({timeout: 15_000})
  const opening = await spot()
  await page.waitForTimeout(4500)
  expect(await spot()).toBe(opening)

  const zoomOut = map.getByRole('button', {name: 'Zoom out'})
  await expect(async () => {
    if (await zoomOut.getAttribute('aria-disabled') !== 'true') await zoomOut.dispatchEvent('click')
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true', {timeout: 700})
  }).toPass()
  await page.mouse.move(0, 0)
  const still = await spot()
  await expect.poll(spot, {timeout: 10_000}).not.toBe(still)

  // Keyboard focus on a control stops it for as long as the focus is there.
  await page.keyboard.press('Tab')
  await zoomOut.focus()
  await page.waitForTimeout(200)
  const stopped = await spot()
  await page.waitForTimeout(4500)
  expect(await spot()).toBe(stopped)
})

test('without WebGL the page shows the grid and says why', async ({page}) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type === 'webgl2' ? null : getContext.call(this, type as '2d', ...rest as [])
    } as typeof getContext
  })
  await page.goto('/photos')
  await expect(page.getByRole('region', {name: 'Photo gallery'})).toBeVisible()
  await expect(page.getByRole('status').filter({hasText: 'WebGL'})).toBeVisible()
  await expect(page.getByRole('button', {name: 'Map view'})).toHaveCount(0)
  expect(pageErrors).toEqual([])
})
