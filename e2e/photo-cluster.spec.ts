import {expect, test} from '@playwright/test'

test('the strip follows the map, loads nearby thumbnails, and opens photos at their best fit', async ({page}) => {
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  await expect(map).toBeVisible()
  const strip = map.getByRole('region', {name: 'Photos in view'})
  const heading = strip.getByRole('heading')
  const items = strip.getByRole('listitem')
  await expect(strip).toBeVisible()
  const initial = await items.count()
  expect(initial).toBeGreaterThan(30)
  expect(await strip.locator('img').count()).toBeLessThan(30)

  // Zooming into a cluster updates the same strip to the new map bounds.
  const pins = map.locator('.leaflet-marker-icon')
  await expect(pins.first()).toBeVisible()
  const counts = await pins.evaluateAll((all) => all.map((pin) => parseInt(pin.getAttribute('aria-label') ?? '') || 0))
  await pins.nth(counts.indexOf(Math.max(...counts))).press('Enter')
  await expect.poll(() => items.count()).toBeLessThan(initial)
  const total = await items.count()
  await expect(heading).toBeFocused()

  await strip.getByRole('button', {name: 'Next photos'}).click()
  await expect(heading).not.toHaveText(/^1–/)

  // The first press on a photo moves the map to it; the second opens it.
  const name = (await items.first().getByRole('button').getAttribute('aria-label'))!
  const card = strip.getByRole('button', {name, exact: true}).first()
  const viewer = page.locator('dialog.photo-lightbox')
  await card.click()
  await expect.poll(() => items.count()).not.toBe(total)
  await expect(viewer).toBeHidden()
  const moved = await items.count()
  const position = await items.locator('button').evaluateAll(
    (buttons, label) => buttons.findIndex((button) => button.getAttribute('aria-label') === label),
    name,
  )
  expect(position).toBeGreaterThanOrEqual(0)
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

  // Grid view is sized to its label, under the layer checkboxes and flush with their right edge.
  const backBounds = (await gridView.boundingBox())!
  const layers = map.getByRole('group', {name: 'Map layers'})
  const layerBounds = (await layers.boundingBox())!
  const right = layerBounds.x + layerBounds.width
  expect(backBounds.x + backBounds.width).toBeCloseTo(right, 0)
  expect(backBounds.width).toBeLessThan(layerBounds.width)
  expect(backBounds.y).toBeGreaterThan(layerBounds.y + layerBounds.height)

  // The photo row stays clear of the controls.
  const photosInView = map.getByRole('region', {name: 'Photos in view'})
  await expect(photosInView).toBeVisible()
  const strip = await photosInView.boundingBox()
  expect(strip!.y).toBeGreaterThan(backBounds.y + backBounds.height)

  await gridView.click()
  await expect(map).toBeHidden()
  const mapView = page.getByRole('button', {name: 'Map view'})
  await expect(mapView).toBeFocused()
  // Map view takes the top right corner, where the layer checkboxes are on the map.
  const mapViewBounds = (await mapView.boundingBox())!
  expect(mapViewBounds.x + mapViewBounds.width).toBeCloseTo(right, 0)
  expect(mapViewBounds.y).toBeCloseTo(layerBounds.y, 0)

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
  const pins = map.locator('.leaflet-marker-icon')
  const heat = map.locator('.leaflet-photo-heatmap-pane canvas.leaflet-heatmap-layer')
  await expect(photos).toBeChecked()
  await expect(heatmap).toBeChecked()
  await expect(heat).toHaveCSS('opacity', '1', {timeout: 15_000})

  const strip = map.getByRole('region', {name: 'Photos in view'})
  await expect(strip).toBeVisible()
  await photos.click()
  await expect(strip).toHaveCount(0)
  await expect(photos).toBeFocused()
  await expect(pins.first()).toBeHidden()
  await expect(heat).toHaveCSS('opacity', '1')

  await page.keyboard.press('Space')
  await expect(pins.first()).toBeVisible()
  await expect(strip).toBeVisible()

  await heatmap.click()
  await expect(heat).toHaveCSS('opacity', '0')
  await expect(pins.first()).toBeVisible()
  await heatmap.click()
  await expect(heat).toHaveCSS('opacity', '1')
})

test('leaving the map or the viewer while a map is moving throws nothing', async ({page}) => {
  test.slow() // Builds the map and the whole grid several times over.
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await page.goto('/photos')
  const map = page.getByRole('region', {name: 'Photo map', exact: true})
  const gridView = page.getByRole('button', {name: 'Grid view'})
  const mapView = page.getByRole('button', {name: 'Map view'})
  const clusters = map.locator('.leaflet-marker-icon[aria-label$=" photos"]')

  // Press clusters and leave mid-zoom. A cluster too far to animate to does not count.
  let leftMidZoom = 0
  for (let i = 0; i < 12 && leftMidZoom < 4; i++) {
    await expect(clusters.first()).toBeVisible()
    const animated = await clusters.evaluateAll(async (pins, {i}) => {
      pins[i % pins.length].dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
      for (let frame = 0; frame < 10 && !document.querySelector('.leaflet-zoom-anim'); frame++) {
        await new Promise(requestAnimationFrame)
      }
      return Boolean(document.querySelector('.leaflet-zoom-anim'))
    }, {i})
    await gridView.click()
    if (animated) leftMidZoom += 1
    await page.waitForTimeout(400) // Leaflet ends a zoom on a 250ms timer.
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
  await expect(viewer.locator('.leaflet-container')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
  await tile.click()
  await viewer.locator('.leaflet-container + button').click()
  await gridView.click()
  await page.waitForTimeout(400)
  expect(pageErrors).toEqual([])
})
