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
