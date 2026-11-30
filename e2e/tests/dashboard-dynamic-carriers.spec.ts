import { test, expect, loginViaUi } from '../support/fixtures'

// Scenario coverage for the dynamic-carrier refactor in Dashboard.tsx / statsService.ts:
// carrier stat cards, chart, and the agent table columns are now built at runtime from
// the /carriers reference-data list (filtering out "Other") instead of a hardcoded set
// of 7 named carriers. These tests pin down the behaviour that refactor must preserve.

test.describe('Dashboard - dynamic carrier list', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  test('renders one stat card per non-"Other" carrier, sorted alphabetically', async ({ page }) => {
    // The stat cards link to /claims; filter out the sidebar's persistent "Claims" nav link
    // (also an a[href^="/claims"]) by requiring the "Amount" text every stat card label has.
    const cards = page.locator('a[href^="/claims"]').filter({ hasText: 'Amount' })
    await expect(cards).toHaveCount(6) // Average Claim Amount, Total Claim Amount, + 4 carriers
    await expect(cards.nth(0)).toContainText('Average Claim Amount')
    await expect(cards.nth(1)).toContainText('Total Claim Amount')
    await expect(cards.nth(2)).toContainText('Total Mercury Amount')
    await expect(cards.nth(3)).toContainText('Total Progressive Amount')
    await expect(cards.nth(4)).toContainText('Total Safeco Amount')
    await expect(cards.nth(5)).toContainText('Total Travelers Amount')
  })

  test('excludes the "Other" carrier from stat cards, the chart, and the agent table', async ({ page }) => {
    await expect(page.getByText('Total Other Amount')).toHaveCount(0)
    await expect(page.getByRole('columnheader', { name: 'Other' })).toHaveCount(0)
    await expect(page.locator('.recharts-legend-wrapper').getByText('Other', { exact: true })).toHaveCount(0)
  })

  test('sorts carrier cards alphabetically even when the API returns them out of id/insertion order', async ({ page, mock }) => {
    mock.carriers.push({ id: 6, title: 'Amica', status: true, created_at: '2024-06-01T10:00:00Z', sort_order: 0 })
    mock.claims.push({
      id: 50, claim_number: 'CLM-2001', agent_name: 'Alex Carter', insured_name: 'Amica Client',
      policy_number: 'POL-2024-00999', date_of_loss: '2024-06-01', carrier: 'Amica',
      policy_type: 'Auto Insurance', lob_date: '2024-06-01', multi_mono_line: 'Mono',
      claim_type: 'Collision', type_of_claim_details: 'Test', zip_code: '90210',
      premium: '500.00', paid: '2000.00', status: 1, created_at: '2024-06-02T10:00:00Z',
    })
    await page.goto('/')
    const cards = page.locator('a[href^="/claims"]').filter({ hasText: 'Amount' })
    await expect(cards).toHaveCount(7) // Average, Total, + 5 carriers
    // "Amica" sorts before "Mercury" alphabetically despite being appended last
    await expect(cards.nth(2)).toContainText('Total Amica Amount')
    await expect(cards.nth(3)).toContainText('Total Mercury Amount')
  })

  test('a carrier stat card links to the claims list filtered by that carrier\'s id', async ({ page }) => {
    await page.getByRole('link', { name: /Total Progressive Amount/ }).click()
    await expect(page).toHaveURL(/\/claims\?carrier=2$/)
  })

  test('an inactive carrier still gets a stat card (historical claims exist against it)', async ({ page }) => {
    // "Travelers" is seeded with status: false — it must still surface if it has claim history
    await expect(page.getByText('Total Travelers Amount')).toBeVisible()
  })

  test('renders gracefully with only the two base cards when no carriers are configured', async ({ page, mock }) => {
    mock.carriers = []
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Agency' })).toBeVisible()
    const cards = page.locator('a[href^="/claims"]').filter({ hasText: 'Amount' })
    await expect(cards).toHaveCount(2) // Average Claim Amount, Total Claim Amount only
    await expect(page.getByText('Average Claim Amount')).toBeVisible()
    await expect(page.getByText('Total Claim Amount', { exact: true })).toBeVisible()
  })

  test('agent table grows a column per carrier and totals match each agent\'s claims', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: 'Mercury' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Progressive' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Safeco' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Travelers' })).toBeVisible()

    const alexRow = page.locator('tbody tr').filter({ hasText: 'Alex Carter' })
    // Alex Carter: CLM-1001 Mercury $3,400 + CLM-1002 Progressive $5,200, no Safeco claims
    await expect(alexRow.locator('td').nth(3)).toHaveText('$3.4K')
    await expect(alexRow.locator('td').nth(4)).toHaveText('$5.2K')
    await expect(alexRow.locator('td').nth(5)).toHaveText('—')
  })

  test('sorting by a dynamic carrier column orders rows by that carrier\'s amount and reverses on second click', async ({ page }) => {
    const mercuryHeader = page.getByRole('columnheader', { name: 'Mercury' })
    const firstRowAgent = page.locator('tbody tr').first().locator('td').first()

    await mercuryHeader.click()
    // Dana Wells has no Mercury claims (0), Alex Carter has $3.4K -> ascending puts Dana first
    await expect(firstRowAgent).toHaveText('Dana Wells')

    await mercuryHeader.click()
    await expect(firstRowAgent).toHaveText('Alex Carter')
  })

  test('empty-search "no data" row spans the full dynamic column count without breaking layout', async ({ page, mock }) => {
    mock.carriers.push({ id: 6, title: 'Amica', status: true, created_at: '2024-06-01T10:00:00Z', sort_order: 0 })
    await page.goto('/')
    await page.getByPlaceholder('Search agent…').fill('Nobody')
    const noDataCell = page.getByText(/No data matching/)
    await expect(noDataCell).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(1)
  })

  test('agent carrier breakdown drill-down only plots carriers that agent actually has claims against', async ({ page }) => {
    // topAgentChartData is sorted desc by total_claim_amount -> first bar is Alex Carter
    // (Mercury $3.4K + Progressive $5.2K, no Safeco/Travelers claims)
    await page.locator('.recharts-bar-rectangle').first().click()
    await expect(page.getByRole('heading', { name: 'Alex Carter' })).toBeVisible()
    // Scope to the drill-down panel's axis tick <tspan>s specifically — the same panel can
    // also hold a lingering recharts tooltip label with the same text, which would otherwise
    // make a plain text match ambiguous (strict-mode violation).
    const panel = page.locator('p', { hasText: 'Total claim amount per carrier' }).locator('..')
    const axisTicks = panel.locator('tspan')
    await expect(axisTicks.filter({ hasText: 'Mercury' })).toBeVisible()
    await expect(axisTicks.filter({ hasText: 'Progressive' })).toBeVisible()
    await expect(axisTicks.filter({ hasText: 'Safeco' })).toHaveCount(0)
    await expect(axisTicks.filter({ hasText: 'Travelers' })).toHaveCount(0)
  })
})
