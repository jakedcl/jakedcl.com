import {expect, type Page, test} from '@playwright/test'

const LINKS = '.work-list-fisheye-slot .work-project-list__link'

/** A clipped element still counts as "visible" in the DOM, so ask the browser what is painted there. */
async function expectEveryProjectOnScreen(page: Page) {
  await expect(page.locator(LINKS).first()).toBeVisible()
  await expect
    .poll(() =>
      page.locator(LINKS).evaluateAll((links) =>
        links
          .filter((link) => {
            const slot = link.closest('.work-list-fisheye-slot')
            if (slot instanceof HTMLElement) {
              const overflowY = getComputedStyle(slot).overflowY
              if (overflowY === 'auto' || overflowY === 'scroll') {
                const linkTop =
                  link.getBoundingClientRect().top -
                  slot.getBoundingClientRect().top +
                  slot.scrollTop
                slot.scrollTop = linkTop - slot.clientHeight / 2
              } else {
                const pageTop = link.getBoundingClientRect().top + window.scrollY
                window.scrollTo({top: pageTop - window.innerHeight / 2, behavior: 'instant'})
              }
            } else {
              const pageTop = link.getBoundingClientRect().top + window.scrollY
              window.scrollTo({top: pageTop - window.innerHeight / 2, behavior: 'instant'})
            }
            const {left, top, width, height} = link.getBoundingClientRect()
            const hit = document.elementFromPoint(left + width / 2, top + height / 2)
            return !hit || !link.contains(hit)
          })
          .map((link) => link.textContent),
      ),
    )
    .toEqual([])
}

test.describe('Work list on narrow screens', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'narrow screens only')
  })

  test('direct load shows every project', async ({page}) => {
    await page.goto('/work')
    await expectEveryProjectOnScreen(page)
  })

  test('opening Work from the homepage menu shows every project', async ({page}) => {
    await page.goto('/')
    await page.locator('.globe-menu-btn').click()
    await page.locator('.sidebar-drawer a[href="/work"]').click()
    await expect(page).toHaveURL(/\/work$/)
    await expectEveryProjectOnScreen(page)
  })

  test('filtering shrinks the page and clearing it brings every project back', async ({page}) => {
    await page.goto('/work')
    await expectEveryProjectOnScreen(page)
    const spacerHeight = () =>
      page.locator('.work-project-list-spacer').evaluate((el) => el.getBoundingClientRect().height)
    const full = await spacerHeight()

    await page.getByRole('button', {name: 'Maps'}).click()
    await expect.poll(spacerHeight).toBeLessThan(full)
    await expectEveryProjectOnScreen(page)

    await page.getByRole('button', {name: 'All', exact: true}).click()
    await expect.poll(spacerHeight).toBe(full)
    await expectEveryProjectOnScreen(page)
  })
})

test('desktop list shows every project beside a short window', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'wide screens only')
  await page.goto('/work')
  await expect(page).toHaveURL(/\/work\/.+/)
  await expectEveryProjectOnScreen(page)
})
