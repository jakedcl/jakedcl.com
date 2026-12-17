import {expect, test} from '@playwright/test'

test.describe('homepage contact modal', () => {
  test.beforeEach(async ({page}) => {
    await page.goto('/')
  })

  test('opens and closes via button, Esc, close control, and backdrop', async ({page}) => {
    const trigger = page.locator('.opt1-hero__actions .opt1-btn--solid').first()
    await expect(trigger).toBeVisible()
    await trigger.click()

    const dialog = page.locator('dialog.contact-modal')
    await expect(dialog).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await trigger.click()
    await expect(dialog).toBeVisible()

    await page.locator('.contact-modal__close').click()
    await expect(dialog).toBeHidden()

    await trigger.click()
    await page.locator('dialog.contact-modal').click({position: {x: 8, y: 8}})
    await expect(dialog).not.toHaveAttribute('open', '')
  })

  test('shows server validation errors for empty submit', async ({page}) => {
    await page.locator('.opt1-hero__actions .opt1-btn--solid').first().click()
    await page.locator('.contact-modal__form button[type="submit"]').click()
    await expect(page.locator('.contact-modal__field-error').first()).toBeVisible()
  })

  test('submits successfully when API is mocked', async ({page}) => {
    await page.route('**/api/contact', async (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ok: true}),
      })
    })

    await page.locator('.opt1-hero__actions .opt1-btn--solid').first().click()
    await page.locator('#contact-modal-title').waitFor()
    await page.getByLabel(/^name$/i).fill('Test User')
    await page.getByLabel(/^email$/i).fill('test@example.com')
    await page.getByLabel(/^message$/i).fill('Hello — this is a Playwright test message.')
    await page.locator('.contact-modal__form button[type="submit"]').click()
    await expect(page.locator('.contact-modal__success')).toBeVisible()
  })
})