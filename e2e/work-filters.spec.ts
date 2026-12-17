import {expect, test} from '@playwright/test'
import path from 'node:path'

const fixturePath = '/work/e2e-fixture'

test.describe('Work trait filters', () => {
  test('syncs trait filter with URL and updates the list', async ({page}) => {
    await page.goto(fixturePath)
    await expect(page.getByRole('button', {name: 'Maps', pressed: false})).toBeVisible()

    await page.getByRole('button', {name: 'Maps'}).click()
    await expect(page).toHaveURL(/\?trait=maps$/)
    await expect(page.getByRole('button', {name: 'Maps', pressed: true})).toBeVisible()
    await expect(page.getByRole('link', {name: /Metro Maps Demo/i})).toBeVisible()
    await expect(page.getByRole('link', {name: /Creative Piece/i})).toHaveCount(0)

    await page.getByRole('button', {name: 'All'}).click()
    await expect(page).toHaveURL(new RegExp(`${fixturePath.replace(/\//g, '\\/')}$`))
  })

  test('client toggle and browser history', async ({page}) => {
    await page.goto(fixturePath)
    await page.getByLabel('Client work').click()
    await expect(page).toHaveURL(/\?client=1/)
    await expect(page.locator('#work-filter-client')).toBeChecked()

    await page.getByRole('button', {name: 'Business'}).click()
    await expect(page).toHaveURL(/\?trait=business&client=1/)
    await expect(page.getByText('Charity')).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(/\?client=1/)
    await expect(page.getByLabel('Client work')).toBeChecked()
  })

  test('screenshots for desktop and mobile', async ({page}, testInfo) => {
    await page.goto(`${fixturePath}?trait=business`)
    const out = path.join('/opt/cursor/artifacts', `work-filters-${testInfo.project.name}.png`)
    await page.screenshot({path: out, fullPage: true})
    await expect(page.getByRole('link', {name: /America's Clean Team/i})).toBeVisible()
  })
})