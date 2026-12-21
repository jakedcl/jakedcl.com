import {expect, type Locator, test} from '@playwright/test'

async function isHeroLetterRevealed(letter: Locator) {
  return letter.evaluate((el) => {
    const style = getComputedStyle(el)
    const opacity = Number(style.opacity)
    if (style.maxWidth === 'none') return opacity > 0.99
    const maxWidthPx = parseFloat(style.maxWidth)
    return opacity > 0.99 && Number.isFinite(maxWidthPx) && maxWidthPx > 0
  })
}

test.describe('homepage hero typewriter', () => {
  test.beforeEach(async ({page}) => {
    await page.emulateMedia({reducedMotion: 'no-preference'})
  })

  test('reveals D, C, and DeCore r before intro-name--ready', async ({page}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timing-sensitive; desktop Chromium only')

    await page.goto('/')
    const title = page.locator('.opt1-hero__title-wrap h1.intro-name')
    await expect(title).toBeVisible()
    await expect(title).not.toHaveClass(/intro-name--ready/)

    const letters = page.locator('.opt1-hero__title-wrap .hero-letter')
    await expect(letters).toHaveCount(17)

    const expectedTitle = await title.getAttribute('aria-label')
    expect(expectedTitle).toBeTruthy()

    const letterMeta = await letters.evaluateAll((nodes) =>
      nodes.map((el) => ({
        char: el.textContent ?? '',
        delaySec: Number.parseFloat(getComputedStyle(el).animationDelay) || 0,
      })),
    )

    expect(letterMeta.map((l) => l.char).join('')).toBe(expectedTitle!.replace(/\s/g, ''))

    // DeCore "r" is ~1.97s; Lurker "r" letters are later.
    const dLetter = letterMeta.find((l) => l.char === 'D')
    const cLetter = letterMeta.find((l) => l.char === 'C')
    const deCoreRLetter = letterMeta.find((l) => l.char === 'r' && l.delaySec > 1.9 && l.delaySec < 2.05)
    expect(dLetter?.delaySec).toBeCloseTo(1.47, 2)
    expect(cLetter?.delaySec).toBeCloseTo(1.72, 2)
    expect(deCoreRLetter?.delaySec).toBeCloseTo(1.97, 2)

    const pollUntil = 2.15
    const start = Date.now()

    while ((Date.now() - start) / 1000 < pollUntil) {
      await page.waitForTimeout(40)
    }

    await expect(title).not.toHaveClass(/intro-name--ready/)

    for (const meta of [dLetter!, cLetter!, deCoreRLetter!]) {
      const index = letterMeta.indexOf(meta)
      const loc = letters.nth(index)
      await expect.poll(() => isHeroLetterRevealed(loc), {timeout: 500}).toBe(true)
    }

    const revealedCount = await letters.evaluateAll(async (nodes) =>
      nodes.filter((el) => {
        const style = getComputedStyle(el)
        const opacity = Number(style.opacity)
        const mw = style.maxWidth
        if (mw === 'none') return opacity > 0.99
        const px = parseFloat(mw)
        return opacity > 0.99 && px > 0
      }).length,
    )

    expect(revealedCount).toBeGreaterThanOrEqual(10)
  })

  test('reduced motion shows the full title immediately', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'})
    await page.goto('/')

    const title = page.locator('.opt1-hero__title-wrap h1.intro-name')
    await expect(title).toBeVisible()

    const letters = page.locator('.opt1-hero__title-wrap .hero-letter')
    const count = await letters.count()
    expect(count).toBeGreaterThan(0)

    for (let i = 0; i < count; i++) {
      await expect.poll(() => isHeroLetterRevealed(letters.nth(i))).toBe(true)
    }
  })
})