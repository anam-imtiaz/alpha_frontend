import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Navigation & layout', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  const links: Array<[string, string]> = [
    ['Dashboard', '/'],
    ['Users', '/users'],
    ['Claims', '/claims'],
  ]

  for (const [label, path] of links) {
    test(`sidebar link "${label}" navigates to ${path}`, async ({ page }) => {
      await page.getByRole('link', { name: label }).click()
      await expect(page).toHaveURL(path)
    })
  }

  test('Settings submenu expands to reveal Policies, Carriers and Claim Types links', async ({ page }) => {
    await page.getByRole('button', { name: 'Settings' }).click()
    for (const label of ['Policies', 'Carriers', 'Claim Types']) {
      await expect(page.getByRole('link', { name: label })).toBeVisible()
    }
    await page.getByRole('link', { name: 'Carriers' }).click()
    await expect(page).toHaveURL('/carriers')
  })

  test('sidebar can be collapsed and expanded', async ({ page }) => {
    await expect(page.getByText('Main Menu')).toBeVisible()
    // The collapse toggle is the single button that is a direct child of <aside>
    const toggle = page.locator('aside > button')
    await toggle.click()
    await expect(page.getByText('Main Menu')).not.toBeVisible()
    await toggle.click()
    await expect(page.getByText('Main Menu')).toBeVisible()
  })

  test('header dropdown "My Profile" navigates to the profile page', async ({ page }) => {
    await page.locator('header button').first().click()
    await page.getByRole('button', { name: 'My Profile' }).click()
    await expect(page).toHaveURL('/profile')
  })

  test('unknown routes redirect authenticated users back to the dashboard', async ({ page }) => {
    await page.goto('/this-route-does-not-exist')
    await expect(page).toHaveURL('/')
  })

  test('the active nav link is visually highlighted', async ({ page }) => {
    await page.getByRole('link', { name: 'Users' }).click()
    await expect(page.getByRole('link', { name: 'Users' })).toHaveClass(/bg-white/)
  })
})
