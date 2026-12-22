import {expect, test} from '@playwright/test'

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
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.sidebar-drawer--open')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('.sidebar-drawer--open')).toHaveCount(0)
  })

  test('closing the menu gives focus back to the button that opened it', async ({page}) => {
    await page.goto('/about')
    const button = page.locator('.mobile-topbar .globe-menu-btn')
    await button.click()
    await page.locator('.sidebar-drawer .mobile-menu-btn').click()
    await expect(button).toBeFocused()
    await expect(page.locator('.sidebar-drawer')).toHaveAttribute('inert', '')
  })

  test('menu navigates to a page that keeps its bar and button', async ({page}) => {
    await page.goto('/')
    await page.locator('.globe-menu-btn').click()
    await page.locator('.sidebar-drawer a[href="/about"]').click()
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.locator('.sidebar-drawer--open')).toHaveCount(0)

    await page.locator('.mobile-topbar .globe-menu-btn').click()
    await expect(page.locator('.sidebar-drawer--open')).toBeVisible()
  })
})
