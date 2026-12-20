import { expect, test, type Page } from '@playwright/test'

const go = (page: Page, tab: string) => page.getByRole('navigation').getByRole('link', { name: tab }).click()

let errors: string[]
test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto('/')
})
test.afterEach(() => expect(errors).toEqual([]))

test('student orders, restaurant hands over, impact updates', async ({ page }) => {
  await page.getByRole('button', { name: 'Veg', exact: true }).click()
  await expect(page.getByTestId('lot-croissant')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add Veg dum biryani' }).click()
  await page.getByRole('button', { name: 'Add one Veg dum biryani', exact: true }).click()
  await page.getByRole('button', { name: 'Reserve food' }).click()
  await expect(page.getByText('Show this code at the counter')).toBeVisible()
  await expect(page.getByTestId('lot-veg-biryani')).toContainText('17 left')

  await go(page, 'Impact')
  await expect(page.getByTestId('rescued')).toHaveText('0.0 kg')

  await go(page, 'Restaurants')
  await page.getByLabel('Restaurant', { exact: true }).selectOption('dum')
  await page.getByRole('button', { name: 'Mark ready' }).click()
  await page.getByRole('button', { name: 'Code matches, hand over' }).click()
  await go(page, 'Impact')
  await expect(page.getByTestId('rescued')).toHaveText('0.9 kg')
})

test('restaurant logs surplus, applies a plan, NGO receives and serves it', async ({ page }) => {
  await go(page, 'Restaurants')
  await page.getByRole('button', { name: 'Log surplus' }).click()
  await page.getByLabel('Food', { exact: true }).fill('Rajma chawal bowl')
  await page.getByLabel('Portions', { exact: true }).fill('40')
  await page.getByRole('button', { name: 'Save and plan recovery' }).click()
  await expect(page.getByRole('heading', { name: 'Recovery plan: Rajma chawal bowl' })).toBeVisible()
  await page.getByRole('button', { name: 'Donate all' }).click()
  await page.getByRole('button', { name: 'Apply plan' }).click()

  await go(page, 'NGOs')
  await page.getByLabel('NGO', { exact: true }).selectOption('night-shelter')
  const offer = page.getByRole('listitem').filter({ hasText: 'Rajma chawal bowl' })
  await offer.getByRole('button', { name: 'Accept' }).click()
  await offer.getByRole('button', { name: 'Start safety check' }).click()
  const collect = page.getByRole('button', { name: 'Passed, collect food' })
  await expect(collect).toBeDisabled()
  for (const box of await page.getByRole('dialog').getByRole('checkbox').all()) await box.check()
  await collect.click()
  await page.getByLabel('People served').fill('30')
  await page.getByRole('button', { name: 'Mark served' }).click()
  await expect(page.getByText('Served to 30 people')).toBeVisible()
})

test('NGO declines and the offer moves to the next NGO', async ({ page }) => {
  await go(page, 'NGOs')
  await page.getByRole('button', { name: 'Decline' }).click()
  await expect(page.getByRole('status')).toContainText('Re-offered to')
})

test('Instamart releases at-risk stock and students can buy it', async ({ page }) => {
  await go(page, 'Instamart')
  await page.getByRole('row').filter({ hasText: 'Toned milk' }).getByRole('button', { name: /Release/ }).click()
  await page.getByRole('button', { name: 'Sell all' }).click()
  await page.getByRole('button', { name: 'Apply plan' }).click()
  await go(page, 'Students')
  await expect(page.getByRole('heading', { name: 'Toned milk pouch, 500 ml' })).toBeVisible()
})

test('state survives reload, syncs across tabs, and resets', async ({ page, context }) => {
  const other = await context.newPage()
  await other.goto('/')
  await page.getByRole('button', { name: /forward 1 hour/ }).click()
  await expect(other.getByTestId('clock')).toHaveText('8:30 PM')
  await page.reload()
  await expect(page.getByTestId('clock')).toHaveText('8:30 PM')
  await page.getByRole('button', { name: 'Restart the demo' }).click()
  await expect(page.getByTestId('clock')).toHaveText('7:30 PM')
})

test('recovery plan fits a 1440 x 900 screen without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await go(page, 'Restaurants')
  await page.getByRole('button', { name: 'Plan recovery' }).click()
  await expect(page.getByTestId('split')).toContainText('10')
  await expect(page.getByTestId('split')).toContainText('32')
  const dialog = page.getByRole('dialog')
  const box = await dialog.evaluate((d) => ({ content: d.scrollHeight, visible: d.clientHeight }))
  expect(box.content).toBeLessThanOrEqual(box.visible)
  await expect(page.getByRole('button', { name: 'Apply plan' })).toBeInViewport({ ratio: 1 })
})

test('every food on sale has its own illustration', async ({ page }) => {
  const shown = await page.locator('main li [data-food]').evaluateAll((els) => els.map((e) => e.getAttribute('data-food')))
  expect(shown).toHaveLength(7)
  expect(new Set(shown).size).toBe(7)
  await expect(page.getByTestId('lot-sourdough').locator('[data-food=sourdough] svg')).toBeVisible()
})

test('no page overflows on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  for (const tab of ['Students', 'Restaurants', 'Instamart', 'NGOs', 'Impact']) {
    await go(page, tab)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tab).toBeLessThanOrEqual(375)
  }
})

test('no page overflows at 1920 x 1080', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  for (const tab of ['Students', 'Restaurants', 'Instamart', 'NGOs', 'Impact']) {
    await go(page, tab)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tab).toBeLessThanOrEqual(1920)
  }
})
