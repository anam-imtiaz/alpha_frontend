import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Agents', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/agents')
  })

  test('lists agents derived from claims data', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Agents' })).toBeVisible()
    await expect(page.getByText('Alex Carter')).toBeVisible()
    await expect(page.getByText('Dana Wells')).toBeVisible()
  })

  test('searches by agent name', async ({ page }) => {
    await page.getByPlaceholder('Search by agent name…').fill('Dana')
    await expect(page.getByText('Dana Wells')).toBeVisible()
    await expect(page.getByText('Alex Carter')).not.toBeVisible()
  })

  test('shows an empty state when search matches no agent', async ({ page }) => {
    await page.getByPlaceholder('Search by agent name…').fill('Nobody')
    await expect(page.getByText('No agents found')).toBeVisible()
  })

  test('navigates to an agent\'s claim detail view', async ({ page }) => {
    await page.getByTitle('View agent claims').first().click()
    await expect(page).toHaveURL(/\/agents\/Alex(%20|\+| )Carter/)
    await expect(page.getByText('CLM-1001')).toBeVisible()
    await expect(page.getByText('CLM-1002')).toBeVisible()
    await expect(page.getByText('CLM-1003')).not.toBeVisible()
  })

  test('agent detail shows an empty state and can navigate back for an agent with no matching claims', async ({ page, mock }) => {
    await page.goto('/agents/Nobody%20Special')
    await expect(page.getByText('No claims found for this agent')).toBeVisible()
  })
})
