import {expect, test} from '@playwright/test'

test('a map cluster shows its photos in a row that scrolls, opens photos and closes', async ({page}) => {
  await page.goto('/photos')
  await page.getByRole('button', {name: 'Map view'}).click()
  const map = page.getByRole('dialog', {name: 'Photo map'})
  const pins = map.locator('.leaflet-marker-icon')
  await expect(pins.first()).toBeVisible()

  // The largest cluster on screen, opened from the keyboard like a pin.
  const counts = await pins.evaluateAll((all) => all.map((pin) => parseInt(pin.getAttribute('aria-label') ?? '') || 0))
  const total = Math.max(...counts)
  await pins.nth(counts.indexOf(total)).press('Enter')

  const strip = map.getByRole('region', {name: `${total} photos here`})
  const heading = strip.getByRole('heading')
  await expect(heading).toBeFocused()
  await expect(strip.getByRole('listitem')).toHaveCount(total)
  await expect(heading).toHaveText(new RegExp(`^1–\\d+ of ${total}`))

  await strip.getByRole('button', {name: 'Next photos'}).click()
  await expect(heading).not.toHaveText(/^1–/)

  const card = strip.getByRole('listitem').first().getByRole('button')
  await card.click()
  const viewer = page.locator('dialog.photo-lightbox')
  await expect(viewer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
  await expect(strip).toBeVisible()
  await expect(card).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(strip).toHaveCount(0)
  await expect(map).toBeVisible()
  await expect(map.locator('.leaflet-marker-icon:focus, .leaflet-container:focus')).toHaveCount(1)
})


test('Back to grid takes the exact place of the Map view button', async ({page}) => {
  await page.goto('/photos')
  const open = page.getByRole('button', {name: 'Map view'})
  await expect(open).toBeInViewport()
  const place = await open.boundingBox()
  await open.click()
  const back = page.getByRole('button', {name: 'Back to grid'})
  await expect(back).toBeVisible()
  expect(await back.boundingBox()).toEqual(place)

  // The photo row opens above it.
  await page.locator('.leaflet-marker-icon[aria-label$=" photos"]').first().press('Enter')
  const strip = await page.getByRole('region', {name: /photos here$/}).boundingBox()
  expect(strip!.y + strip!.height).toBeLessThan(place!.y)
  expect(await back.boundingBox()).toEqual(place)

  await page.mouse.click(place!.x + place!.width / 2, place!.y + place!.height / 2)
  await expect(page.getByRole('dialog', {name: 'Photo map'})).toBeHidden()
  await expect(open).toBeFocused()
  expect(await open.boundingBox()).toEqual(place)
})

test('the map layer checkboxes show and hide the photos and the heatmap', async ({page}) => {
  await page.goto('/photos')
  await page.getByRole('button', {name: 'Map view'}).click()
  const map = page.getByRole('dialog', {name: 'Photo map'})
  const layers = map.getByRole('group', {name: 'Map layers'})
  const photos = layers.getByRole('checkbox', {name: 'Photos'})
  const heatmap = layers.getByRole('checkbox', {name: 'Heatmap'})
  const pins = map.locator('.leaflet-marker-icon')
  const heat = map.locator('.leaflet-photo-heatmap-pane canvas.leaflet-heatmap-layer')
  await expect(photos).toBeChecked()
  await expect(heatmap).toBeChecked()
  await expect(heat).toHaveCSS('opacity', '1', {timeout: 15_000})

  const strip = map.getByRole('region', {name: /photos here$/})
  await map.locator('.leaflet-marker-icon[aria-label$=" photos"]').first().press('Enter')
  await expect(strip).toBeVisible()
  await photos.click()
  await expect(strip).toHaveCount(0)
  await expect(photos).toBeFocused()
  await expect(pins.first()).toBeHidden()
  await expect(heat).toHaveCSS('opacity', '1')

  await page.keyboard.press('Space')
  await expect(pins.first()).toBeVisible()

  await heatmap.click()
  await expect(heat).toHaveCSS('opacity', '0')
  await expect(pins.first()).toBeVisible()
  await heatmap.click()
  await expect(heat).toHaveCSS('opacity', '1')
})
