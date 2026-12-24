import {expect, test, type Locator, type Page} from '@playwright/test'

async function menuOpener(page: Page) {
  return page.locator(
    '.mobile-topbar .mobile-menu-btn, .opt1-hero .globe-menu-btn',
  )
}

/** Opens the menu and checks the close control lines up with the opener on narrow screens. */
async function openAndCheckClose(page: Page, opener: Locator) {
  const before = await opener.boundingBox()
  await opener.click()

  const fixedClose = page.locator('.globe-menu-btn--close')
  const close =
    (await fixedClose.count()) > 0
      ? fixedClose
      : page.locator('.mobile-topbar .mobile-menu-btn')
  await expect(close).toBeVisible()
  await expect(close).toHaveAccessibleName('Close')
  if ((await fixedClose.count()) > 0) {
    expect(await close.boundingBox()).toEqual(before)
  } else {
    expect(await close.boundingBox()).toEqual(before)
  }

  const drawer = page.locator('.sidebar-drawer--open')
  await expect.poll(async () => (await drawer.boundingBox())!.x).toBe(0)
  const panel = (await drawer.boundingBox())!
  expect(panel.x + panel.width).toBeLessThanOrEqual(before!.x)
  await expect(page.getByRole('button', {name: 'Close', exact: true})).toHaveCount(1)
  return before!
}

test.describe('mobile globe menu', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'narrow screens only')
  })

  test('homepage has no top bar and opens the menu from the hero globe', async ({page}) => {
    await page.goto('/')
    await expect(page.locator('.mobile-topbar')).toHaveCount(0)

    const button = page.locator('.opt1-hero .globe-menu-btn')
    await expect(button).toBeVisible()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toHaveAccessibleName('Menu')
    await expect(button.locator('svg.mobile-menu-btn__lines')).toHaveCount(0)
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.sidebar-drawer--open')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('.sidebar-drawer--open')).toHaveCount(0)
  })

  test('open menu clears the sticky top bar before the first nav item', async ({page}) => {
    await page.goto('/about')
    const bar = page.locator('.mobile-topbar')
    await page.locator('.mobile-topbar .mobile-menu-btn').click()
    await expect(page.locator('.sidebar-drawer--open')).toBeVisible()
    await page.waitForTimeout(250)

    const barBox = (await bar.boundingBox())!
    const firstNav = page.locator('.sidebar-drawer--open .sidebar-bar-nav__item').first()
    await expect(firstNav).toBeVisible()
    const navBox = (await firstNav.boundingBox())!
    expect(navBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height - 1)
  })

  test('inner pages show the globe beside the name and a hamburger on the right', async ({
    page,
  }) => {
    await page.goto('/about')
    await expect(page.locator('.mobile-topbar .mobile-menu-btn')).toBeVisible()
    await expect(page.locator('.mobile-topbar .globe-menu-btn')).toHaveCount(0)
    const brand = page.locator('.mobile-topbar__brand')
    const title = brand.locator('.font-display')
    const globe = brand.locator('.intro-globe')
    await expect(title).toBeVisible()
    await expect(globe).toBeVisible()
    const titleBox = await title.boundingBox()
    const globeBox = await globe.boundingBox()
    expect(globeBox!.x).toBeGreaterThan(titleBox!.x)
  })

  test('closing the menu gives focus back to the button that opened it', async ({page}) => {
    await page.goto('/about')
    const button = page.locator('.mobile-topbar .mobile-menu-btn')
    await button.click()
    await button.click()
    await expect(button).toBeFocused()
    await expect(page.locator('.sidebar-menu')).toHaveAttribute('inert', '')
  })

  test('the menu closes from the scrim and from the menu button itself', async ({page}) => {
    await page.goto('/about')
    const button = page.locator('.mobile-topbar .mobile-menu-btn')
    const openDrawer = page.locator('.sidebar-drawer--open')

    await button.click()
    await expect(openDrawer).toBeVisible()
    const {width, height} = page.viewportSize()!
    await page.mouse.click(width - 8, height - 30)
    await expect(openDrawer).toHaveCount(0)

    await button.press('Enter')
    await expect(openDrawer).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(openDrawer).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  for (const path of ['/', '/about', '/photos', '/work']) {
    for (const width of [320, 390, 768]) {
      test(`one spot opens and closes the menu: ${path} at ${width}px`, async ({page}) => {
        await page.setViewportSize({width, height: 760})
        await page.goto(path)
        await page.evaluate(() => window.scrollTo({top: 12, behavior: 'instant'}))
        const opener = await menuOpener(page)
        const box = await openAndCheckClose(page, opener)
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        await expect(page.locator('.sidebar-drawer--open')).toHaveCount(0)
        await expect(opener).toBeVisible()
        expect(await opener.boundingBox()).toEqual(box)
      })
    }
  }

  for (const path of ['/about', '/photos', 'project page']) {
    test(`the top bar stays on top while scrolling: ${path}`, async ({page}) => {
      if (path === 'project page') {
        await page.goto('/work')
        const href = await page.locator('a[href^="/work/"]').first().getAttribute('href')
        await page.goto(href!)
      } else {
        await page.goto(path)
      }
      if (path === '/photos') {
        await expect(page.locator('.maplibregl-canvas')).toBeVisible()
        await page.getByRole('button', {name: 'Grid view'}).click()
        await expect(page.getByRole('button', {name: 'Map view'})).toBeVisible()
      }
      const bar = page.locator('.mobile-topbar')
      const before = await bar.boundingBox()
      expect(before!.y).toBe(0)

      await page.evaluate(() => window.scrollTo({top: 400, behavior: 'instant'}))
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50)
      expect(await bar.boundingBox()).toEqual(before)

      await page.locator('.mobile-topbar__brand').first().focus()
      await page.keyboard.press('Tab')
      const menuBtn = page.locator('.mobile-topbar .mobile-menu-btn')
      await expect(menuBtn).toBeFocused()
      await menuBtn.click()
      await expect(page.locator('.sidebar-drawer--open')).toBeVisible()
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(50)
    })
  }

  test('the Stack anchor stops below the bar', async ({page}) => {
    await page.goto('/about#stack')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50)
    const bar = (await page.locator('.mobile-topbar').boundingBox())!
    await expect
      .poll(async () => (await page.locator('#stack').boundingBox())!.y)
      .toBeGreaterThanOrEqual(bar.y + bar.height)
  })

  test('menu navigates to a page that keeps its bar and button', async ({page}) => {
    await page.goto('/')
    await page.locator('.globe-menu-btn').click()
    await page.locator('.sidebar-drawer a[href="/about"]').click()
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.locator('.sidebar-drawer--open')).toHaveCount(0)

    await page.locator('.mobile-topbar .mobile-menu-btn').click()
    await expect(page.locator('.sidebar-drawer--open')).toBeVisible()
  })
})