import {expect, test} from '@playwright/test'

test('the small map sits in the bottom right corner, clear of the viewer controls', async ({page}) => {
  test.slow() // Test machines draw the large map behind the viewer without a graphics card, once per size.
  await page.goto('/photos')
  const card = page.getByRole('region', {name: 'Photos in view'}).getByRole('listitem').first().getByRole('button')
  // The first press centers the photo's pin, the second opens the photo.
  await card.click()
  await card.click()
  const viewer = page.locator('dialog.photo-lightbox')
  const miniMap = viewer.locator('.photo-lightbox__footer')
  await expect(miniMap).toBeVisible()

  const windows = [[320, 640], [390, 844], [844, 390], [768, 1024], [1000, 635], [1440, 900]]
  for (const [width, height] of windows) {
    await page.setViewportSize({width, height})
    const size = `${width}x${height}`
    const map = (await miniMap.boundingBox())!
    for (const gap of [width - (map.x + map.width), height - (map.y + map.height)]) {
      expect(gap, size).toBeGreaterThan(0)
      expect(gap, size).toBeLessThan(20)
    }
    const desktop = width >= 1000
    expect(map.width, size).toBeGreaterThanOrEqual(desktop ? 240 : 150)
    expect(map.height, size).toBeGreaterThanOrEqual(desktop ? 180 : 110)

    const controls = [
      viewer.locator('.photo-lightbox__counter'),
      viewer.getByRole('button', {name: /^close/i}),
      viewer.getByRole('button', {name: /^previous/i}),
      viewer.getByRole('button', {name: /^next/i}),
    ]
    for (const control of controls) {
      const box = (await control.boundingBox())!
      const apart =
        box.x + box.width <= map.x || map.x + map.width <= box.x ||
        box.y + box.height <= map.y || map.y + map.height <= box.y
      expect(apart, `${size}: ${await control.getAttribute('class')}`).toBe(true)
    }
  }

  await miniMap.getByRole('button').click()
  await expect(viewer).toBeHidden()
  await expect(page.getByRole('region', {name: 'Photo map', exact: true})).toBeVisible()
})
