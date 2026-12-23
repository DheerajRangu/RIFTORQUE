const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 810 },
      offline: true,
    })
    await page.goto(pathToFileURL(path.resolve('WORLD-GUIDE.html')).href)
    assert(
      await page.evaluate(
        () =>
          document.images.length === 15 &&
          [...document.images].every((i) => i.naturalWidth > 900) &&
          document.body.scrollWidth <= innerWidth,
      ),
    )
    for (const [label, n] of [
      ['Free', 5],
      ['Origins', 3],
      ['Wilds', 3],
      ['Rift', 3],
      ['Orbit', 3],
      ['Dreams', 3],
      ['All', 15],
    ]) {
      await page.getByRole('button', { name: label, exact: true }).tap()
      assert.equal(await page.locator('article:visible').count(), n)
    }
    console.log('15 screenshots, all seven filters and phone width passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
