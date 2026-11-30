import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  test('renders the dashboard header and key charts with seeded data', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Agency' })).toBeVisible()
    await expect(page.getByText('Carrier Distribution')).toBeVisible()
    await expect(page.getByText('Top Agents by Claim Amount')).toBeVisible()
    await expect(page.getByText('Total Claim Amount', { exact: true })).toBeVisible()
  })

  test('toggles the claims trend chart between Year and Month', async ({ page }) => {
    await page.getByRole('button', { name: 'Month' }).click()
    await expect(page.getByText('Claims by Month')).toBeVisible()
    await page.getByRole('button', { name: 'Year' }).click()
    await expect(page.getByText('Claims by Year')).toBeVisible()
  })

  test('stat cards link through to the claims list', async ({ page }) => {
    await page.getByRole('link', { name: /Total Claim Amount/ }).click()
    await expect(page).toHaveURL('/claims')
  })

  test('renders an empty dashboard gracefully with no claims data', async ({ page, mock }) => {
    mock.claims = []
    mock.agents = []
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Agency' })).toBeVisible()
    await expect(page.getByText('No data').first()).toBeVisible()
  })

  test('searches the agent details table', async ({ page }) => {
    await page.getByPlaceholder('Search agent…').fill('Dana')
    await expect(page.getByRole('cell', { name: 'Dana Wells' })).toBeVisible()
  })

  test('shows a "no data matching" message for a non-matching agent search', async ({ page }) => {
    await page.getByPlaceholder('Search agent…').fill('Nobody')
    await expect(page.getByText(/No data matching/)).toBeVisible()
  })

  test('triggers a PDF export in a new tab', async ({ page, context }) => {
    const popupPromise = context.waitForEvent('page')
    await page.getByRole('button', { name: 'Export PDF' }).click()
    const popup = await popupPromise
    await popup.close()
  })

  test('triggers an Excel export download', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export Excel' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('dashboard-report.xlsx')
  })

  test('drills into an agent\'s carrier breakdown and returns to the overview', async ({ page }) => {
    await page.locator('.recharts-bar-rectangle').first().click()
    await expect(page.getByText('Carrier Breakdown')).toBeVisible()
    await expect(page.getByText('Total claim amount per carrier')).toBeVisible()
    await page.getByTitle('Back to all agents').click()
    await expect(page.getByText('Top Agents by Claim Amount')).toBeVisible()
  })

  test('expands the advanced filter panel and shows an active-filter badge', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    const yearSelect = page.locator('label:text-is("Year") + select')
    await expect(yearSelect).toBeVisible()
    await yearSelect.selectOption('2024')
    await expect(page.getByRole('button', { name: 'Filters' })).toContainText('1')
  })

  test('clears active filters', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.locator('label:text("Year") + select').selectOption('2024')
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible()
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(page.getByRole('button', { name: 'Filters' })).not.toContainText('1')
  })

  test('sorts the agent details table by column, and reverses direction on a second click', async ({ page }) => {
    const firstRowAgent = page.locator('tbody tr').first().locator('td').first()
    await expect(firstRowAgent).toHaveText('Alex Carter')
    await page.getByRole('columnheader', { name: /Agent Name/ }).click()
    await expect(firstRowAgent).toHaveText('Dana Wells')
    await page.getByRole('columnheader', { name: /Agent Name/ }).click()
    await expect(firstRowAgent).toHaveText('Alex Carter')
  })

  test('shows a warning banner when reference data fails to load', async ({ page, mock }) => {
    await page.route('**/carriers*', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }))
    await page.goto('/')
    await page.getByRole('button', { name: 'Filters' }).click()
    await expect(page.getByText('Could not load filter options. Some dropdowns may be empty.')).toBeVisible()
  })

  test('shows an error message when claim statistics fail to load', async ({ page, mock }) => {
    await page.route('**/stats/claim-summary*', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }))
    await page.goto('/')
    await expect(page.getByText('Could not load claim statistics.')).toBeVisible()
  })

  test('shows an error message when agent details fail to load', async ({ page, mock }) => {
    await page.route('**/stats/carrier-by-agent*', route => {
      const pathname = new URL(route.request().url()).pathname
      if (pathname.endsWith('/stats/carrier-by-agent') && route.request().method() === 'GET') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
      }
      return route.fallback()
    })
    await page.goto('/')
    await expect(page.getByText('Could not load agent details.')).toBeVisible()
  })
})
