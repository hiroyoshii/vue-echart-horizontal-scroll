import { expect, test } from '@playwright/test'

const readHeaderVisibleCount = async (page) => {
  return page.evaluate(() => {
    const text = document.body.innerText
    const matched = text.match(/表示中:\s*(\d+)\s*\/\s*200/)
    return matched ? Number(matched[1]) : null
  })
}

test('棒グラフは初期表示と遅延読み込みが動作する', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('表示中: 12 / 200')).toBeVisible()
  await expect(page.locator('canvas').first()).toBeVisible()

  await expect
    .poll(async () => page.evaluate(() => window.__lazyChartTestApi?.getVisibleBarCount?.() ?? null))
    .toBe(12)

  const triggered = await page.evaluate(() => {
    return window.__lazyChartTestApi?.triggerNearEndZoom?.() ?? false
  })

  expect(triggered).toBeTruthy()

  await page.waitForFunction(() => {
    return (window.__lazyChartTestApi?.getLoadedCount?.() ?? 0) >= 36
  })

  await expect(page.getByText('表示中: 12 / 200')).toBeVisible()

  const headerVisibleCount = await readHeaderVisibleCount(page)
  const apiVisibleCount = await page.evaluate(() => {
    return window.__lazyChartTestApi?.getVisibleBarCount?.() ?? null
  })

  expect(headerVisibleCount).toBe(apiVisibleCount)
})

test('ロード中表示が出ても表示本数が縮まない', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('表示中: 12 / 200')).toBeVisible()

  const triggerResult = await page.evaluate(() => {
    const desiredWindow = 19
    const triggered = window.__lazyChartTestApi?.triggerNearEndZoomWithWindow?.(desiredWindow) ?? false
    return {
      triggered,
      desiredWindow,
    }
  })

  expect(triggerResult.triggered).toBeTruthy()

  await expect
    .poll(async () => readHeaderVisibleCount(page))
    .toBe(19)

  await page.waitForFunction(() => {
    return (window.__lazyChartTestApi?.getLoadedCount?.() ?? 0) >= 36
  })

  const currentWindow = await page.evaluate(() => {
    return window.__lazyChartTestApi?.getCurrentZoomWindowSize?.() ?? null
  })

  expect(currentWindow).toBe(19)

  const headerVisibleCount = await readHeaderVisibleCount(page)
  const apiVisibleCount = await page.evaluate(() => {
    return window.__lazyChartTestApi?.getVisibleBarCount?.() ?? null
  })

  expect(headerVisibleCount).toBe(19)
  expect(headerVisibleCount).toBe(apiVisibleCount)
})