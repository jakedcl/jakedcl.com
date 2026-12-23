import {expect, test} from '@playwright/test'

test('hovering the sidebar menu draws only over the sidebar', async ({page, isMobile}) => {
  test.skip(isMobile, 'The sidebar and its cursor trail are for wide screens with a mouse.')
  await page.goto('/about')
  const link = page.locator('.portfolio-sidebar .sidebar-bar-nav a').first()
  await link.hover()

  // A layer over the whole page that redraws on every frame makes the page flicker.
  const trail = page.locator('.signal-cursor-trail')
  const sidebar = (await page.locator('.portfolio-sidebar').boundingBox())!
  await expect.poll(async () => (await trail.boundingBox())!.width).toBeLessThanOrEqual(Math.ceil(sidebar.width))
  await expect(page.locator('.portfolio-film-grain')).toHaveCSS('mix-blend-mode', 'normal')

  const painted = () => trail.evaluate((canvas: HTMLCanvasElement) =>
    canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0))
  await expect.poll(painted).toBe(true)
})
