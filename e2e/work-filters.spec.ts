import {expect, test} from '@playwright/test'

const fixturePath = '/work/e2e-fixture'

/**
 * The fixture's list. Lists are portalled out of the page markup, and the Work layout adds its own
 * list of real projects beside it, so it is picked by its fixture project links.
 */
function fixtureRoot(page: import('@playwright/test').Page) {
  return page.locator('.work-list-fisheye-slot').filter({has: page.locator('a[href^="/work/e2e-"]')})
}

test.describe('Work trait filters', () => {
  test('syncs trait filter with URL and updates the list', async ({page}) => {
    await page.goto(fixturePath)
    const root = fixtureRoot(page)
    await expect(root.getByRole('button', {name: 'Maps', pressed: false})).toBeVisible()

    await root.getByRole('button', {name: 'Maps'}).click()
    await expect(page).toHaveURL(/\?trait=maps$/)
    await expect(root.getByRole('button', {name: 'Maps', pressed: true})).toBeVisible()
    await expect(root.getByRole('link', {name: /Metro Maps Demo/i})).toBeVisible()
    await expect(root.getByRole('link', {name: /Creative Piece/i})).toHaveCount(0)

    await root.getByRole('button', {name: 'All'}).click()
    await expect(page).toHaveURL(new RegExp(`${fixturePath.replace(/\//g, '\\/')}$`))
  })

  test('client toggle and browser history', async ({page}) => {
    await page.goto(fixturePath)
    const root = fixtureRoot(page)
    await root.getByRole('checkbox', {name: 'Client work'}).click()
    await expect(page).toHaveURL(/\?client=1/)
    await expect(root.getByRole('checkbox', {name: 'Client work'})).toBeChecked()

    await root.getByRole('button', {name: 'Business'}).click()
    await expect(page).toHaveURL(/\?trait=business&client=1/)
    await expect(root.getByRole('link', {name: /America's Clean Team/i})).toBeVisible()
    await expect(root.getByText('1 project')).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(/\?client=1/)
    await expect(root.getByRole('checkbox', {name: 'Client work'})).toBeChecked()
  })

  test('screenshots for desktop and mobile', async ({page}, testInfo) => {
    await page.goto(`${fixturePath}?trait=business`)
    const root = fixtureRoot(page)
    await expect(root.getByRole('button', {name: 'Business', pressed: true})).toBeVisible()
    await root.screenshot({path: testInfo.outputPath('work-filters.png')})
    await expect(root.locator('.work-trait-pills')).toHaveCount(0)
    await expect(root.getByRole('link', {name: /America's Clean Team/i})).toBeVisible()
  })
})