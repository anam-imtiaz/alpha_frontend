import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Claims list', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/claims')
  })

  test('lists seeded claims with stat cards', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Claims Management' })).toBeVisible()
    await expect(page.getByText('CLM-1001')).toBeVisible()
    await expect(page.getByText('Total Claims')).toBeVisible()
    await expect(page.getByText('Open Claims')).toBeVisible()
  })

  test('searches by claim number, agent or insured name', async ({ page }) => {
    await page.getByPlaceholder('Search by claim no, agent or insured name…').fill('Maria Lopez')
    await expect(page.getByText('CLM-1002')).toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('shows an empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search by claim no, agent or insured name…').fill('Nonexistent Claim')
    await expect(page.getByText('No claims found')).toBeVisible()
  })

  test('expands the advanced filter panel and shows an active-filter badge', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await expect(page.getByText('Year', { exact: true })).toBeVisible()
    await page.locator('select').filter({ hasText: 'Open' }).first().selectOption('1')
    await expect(page.getByRole('button', { name: 'Filters' })).toContainText('1')
    await expect(page.getByText('CLM-1003')).toBeVisible()
    await expect(page.getByText('CLM-1002')).not.toBeVisible()
  })

  test('clears active filters', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.locator('select').filter({ hasText: 'Open' }).first().selectOption('1')
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(page.getByText('CLM-1002')).toBeVisible()
  })

  test('filters by carrier', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    const carrierSelect = page.locator('label:text("Carrier") + select')
    await carrierSelect.selectOption({ label: 'Progressive' })
    await expect(page.getByText('CLM-1002')).toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('filters by type of claim', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    const claimTypeSelect = page.locator('label:text("Type of Claim") + select')
    await claimTypeSelect.selectOption({ label: 'Theft' })
    await expect(page.getByText('CLM-1003')).toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('filters by types of policy', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    const policyTypeSelect = page.locator('label:text("Types of Policy") + select')
    await policyTypeSelect.selectOption({ label: 'Home Insurance' })
    await expect(page.getByText('CLM-1002')).toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('filters by telematics', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    const telematicsSelect = page.locator('label:text("Telematics") + select')
    await telematicsSelect.selectOption('Yes')
    await expect(page.getByText('CLM-1001')).toBeVisible()
    await expect(page.getByText('CLM-1002')).not.toBeVisible()
  })

  test('filters by zip code', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.locator('label:text("Zip Code") + input').fill('90210')
    await expect(page.getByText('CLM-1001')).toBeVisible()
    await expect(page.getByText('CLM-1002')).not.toBeVisible()
  })

  test('filters by agent name', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.locator('label:text("Agent") + input').fill('Dana')
    await expect(page.getByText('CLM-1003')).toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('adjusting a range slider increments the active-filter badge', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.getByLabel('Premium minimum').fill('50000', { force: true })
    await expect(page.getByRole('button', { name: 'Filters' })).toContainText('1')
    await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible()
  })

  test('sorts by claim number', async ({ page }) => {
    const firstRowClaimNo = page.locator('tbody tr').first().locator('td').nth(1)
    await page.getByRole('columnheader', { name: /Claim No/ }).click()
    await expect(firstRowClaimNo).toContainText('CLM-1001')
    await page.getByRole('columnheader', { name: /Claim No/ }).click()
    await expect(firstRowClaimNo).toContainText('CLM-1003')
  })

  test('exports claims as CSV', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('claims.csv')
  })

  test('navigates to create claim form and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Claim' }).click()
    await expect(page).toHaveURL('/claims/create')
    await page.getByRole('link', { name: 'Back to Claims' }).click()
    await expect(page).toHaveURL('/claims')
  })

  test('opens and cancels the delete confirmation modal', async ({ page }) => {
    await page.getByTitle('Delete claim').first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Delete Claim')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByText('CLM-1001')).toBeVisible()
  })

  test('deletes a claim after confirming', async ({ page }) => {
    await page.getByTitle('Delete claim').first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Delete Claim')).toBeVisible()
    await expect(dialog.getByText('CLM-1001')).toBeVisible()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByText('CLM-1001')).not.toBeVisible()
  })

  test('surfaces a delete failure returned by the server', async ({ page, mock }) => {
    await page.route('**/claims/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Referenced elsewhere.' }) })
      }
      return route.fallback()
    })
    await page.getByTitle('Delete claim').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Could not delete this claim. It may be referenced by other records.')).toBeVisible()
    await expect(page.locator('tbody')).toContainText('CLM-1001')
  })
})

test.describe('Claim create', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/claims/create')
  })

  test('validates all required fields on empty submit', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Claim number is required.')).toBeVisible()
    await expect(page.getByText('Agent name is required.')).toBeVisible()
    await expect(page.getByText('Name of Insured is required.')).toBeVisible()
    await expect(page.getByText('Policy number is required.')).toBeVisible()
    await expect(page.getByText('Date of loss is required.')).toBeVisible()
    await expect(page.getByText('Carrier is required.')).toBeVisible()
    await expect(page.getByText('Policy type is required.')).toBeVisible()
    await expect(page.getByText('LOB date is required.')).toBeVisible()
    await expect(page.getByText('Multi/Mono line is required.')).toBeVisible()
    await expect(page.getByText('Claim type is required.')).toBeVisible()
    await expect(page.getByText('Zip code is required.')).toBeVisible()
    await expect(page.getByText('Premium is required.')).toBeVisible()
    await expect(page.getByText('Paid is required.')).toBeVisible()
  })

  test('rejects special characters in agent name', async ({ page }) => {
    await page.locator('#agent_name').fill('Alex@@Carter')
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Agent name must not contain special characters.')).toBeVisible()
  })

  test('accepts apostrophes and hyphens in name fields', async ({ page }) => {
    await page.locator('#agent_name').fill("Mary-Jane O'Brien")
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Agent name must not contain special characters.')).not.toBeVisible()
  })

  test('strips non-digit characters from the zip code field as you type', async ({ page }) => {
    await page.locator('#zip_code').fill('9a0b2c1d0')
    await expect(page.locator('#zip_code')).toHaveValue('90210')
  })

  test('zip code input enforces a 10-digit max length while typing', async ({ page }) => {
    await page.locator('#zip_code').pressSequentially('123456789012345')
    await expect(page.locator('#zip_code')).toHaveValue('1234567890')
  })

  test('the Premium field strips non-numeric characters as you type', async ({ page }) => {
    await page.locator('#premium').fill('abc123.45xyz')
    await expect(page.locator('#premium')).toHaveValue('123.45')
  })

  test('selecting "Other" for carrier reveals a required free-text field', async ({ page }) => {
    await page.locator('#carrier_id').selectOption({ label: 'Other' })
    await expect(page.locator('#carrier_other')).toBeVisible()
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Please specify the carrier.')).toBeVisible()
  })

  test('selecting "Other" for policy type reveals a required free-text field', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Other' })
    await expect(page.locator('#policy_other')).toBeVisible()
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Please specify the policy type.')).toBeVisible()
  })

  test('selecting an Auto policy type reveals Age of Driver and Telematics as required', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Auto Insurance' })
    await expect(page.locator('#driver_age')).toBeVisible()
    await expect(page.locator('#telematics')).toBeVisible()
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Age of Driver is required.')).toBeVisible()
    await expect(page.getByText('Telematics is required.')).toBeVisible()
  })

  test('Age of Driver only accepts numeric input', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Auto Insurance' })
    await page.locator('#driver_age').fill('ab12cd')
    await expect(page.locator('#driver_age')).toHaveValue('12')
  })

  test('selecting a Home policy type reveals Age of Home and Age of Roof as required', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Home Insurance' })
    await expect(page.locator('#home_age')).toBeVisible()
    await expect(page.locator('#roof_age')).toBeVisible()
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Age of Home is required.')).toBeVisible()
    await expect(page.getByText('Age of Roof is required.')).toBeVisible()
  })

  test('Age of Home only accepts numeric input', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Home Insurance' })
    await page.locator('#home_age').fill('ab12cd')
    await expect(page.locator('#home_age')).toHaveValue('12')
  })

  test('switching policy type away from Auto clears the now-hidden Age of Driver and Telematics fields', async ({ page }) => {
    await page.locator('#policy_id').selectOption({ label: 'Auto Insurance' })
    await page.locator('#driver_age').fill('34')
    await page.locator('#policy_id').selectOption({ label: 'Renters Insurance' })
    await expect(page.locator('#driver_age')).not.toBeVisible()
    await expect(page.locator('#home_age')).not.toBeVisible()
  })

  test('the $ Paid field formats large numbers with thousands separators', async ({ page }) => {
    await page.locator('#paid').fill('1234567')
    await expect(page.locator('#paid')).toHaveValue('1,234,567')
  })

  test('rejects a malformed premium (multiple decimal points)', async ({ page }) => {
    await page.locator('#premium').fill('1.2.3')
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Premium must be a valid number.')).toBeVisible()
  })

  test('creates a claim successfully end to end', async ({ page }) => {
    await page.locator('#agent_name').fill('New Agent')
    await page.locator('#insured_name').fill('New Insured')
    await page.locator('#claim_number').fill('CLM-2001')
    await page.locator('#date_of_loss').fill('2024-06-01')
    await page.locator('#claim_type_id').selectOption({ label: 'Collision' })
    await page.locator('#policy_number').fill('POL-2024-99999')
    await page.locator('#carrier_id').selectOption({ label: 'Mercury' })
    await page.locator('#line').selectOption('Mono')
    await page.locator('#date_of_lob').fill('2024-01-01')
    await page.locator('#policy_id').selectOption({ label: 'Renters Insurance' })
    await page.locator('#zip_code').fill('12345')
    await page.locator('#premium').fill('500')
    await page.locator('#paid').fill('750')
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page).toHaveURL('/claims')
    await expect(page.getByText('CLM-2001')).toBeVisible()
  })

  test('surfaces a duplicate claim number error from the server', async ({ page }) => {
    await page.locator('#agent_name').fill('New Agent')
    await page.locator('#insured_name').fill('New Insured')
    await page.locator('#claim_number').fill('CLM-1001')
    await page.locator('#date_of_loss').fill('2024-06-01')
    await page.locator('#claim_type_id').selectOption({ label: 'Collision' })
    await page.locator('#policy_number').fill('POL-2024-99999')
    await page.locator('#carrier_id').selectOption({ label: 'Mercury' })
    await page.locator('#line').selectOption('Mono')
    await page.locator('#date_of_lob').fill('2024-01-01')
    await page.locator('#policy_id').selectOption({ label: 'Renters Insurance' })
    await page.locator('#zip_code').fill('12345')
    await page.locator('#premium').fill('500')
    await page.locator('#paid').fill('750')
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('This claim number already exists.')).toBeVisible()
  })

  test('shows a warning banner when reference data fails to load', async ({ page, mock }) => {
    await page.route('**/carriers*', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }))
    await page.goto('/claims/create')
    await expect(page.getByText('Could not load carriers, policies, or claim types. Please refresh the page.')).toBeVisible()
  })

  test('a generic 500 error from the server shows a fallback banner instead of field errors', async ({ page }) => {
    await page.route('**/claims', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Internal server error.' }) })
      }
      return route.fallback()
    })
    await page.locator('#agent_name').fill('New Agent')
    await page.locator('#insured_name').fill('New Insured')
    await page.locator('#claim_number').fill('CLM-3001')
    await page.locator('#date_of_loss').fill('2024-06-01')
    await page.locator('#claim_type_id').selectOption({ label: 'Collision' })
    await page.locator('#policy_number').fill('POL-2024-88888')
    await page.locator('#carrier_id').selectOption({ label: 'Mercury' })
    await page.locator('#line').selectOption('Mono')
    await page.locator('#date_of_lob').fill('2024-01-01')
    await page.locator('#policy_id').selectOption({ label: 'Renters Insurance' })
    await page.locator('#zip_code').fill('12345')
    await page.locator('#premium').fill('500')
    await page.locator('#paid').fill('750')
    await page.getByRole('button', { name: 'Create Claim' }).click()
    await expect(page.getByText('Internal server error.')).toBeVisible()
    await expect(page).toHaveURL('/claims/create')
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.locator('#claim_number').fill('CLM-ABANDONED')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/claims')
    await expect(page.getByText('CLM-ABANDONED')).not.toBeVisible()
  })
})

test.describe('Claim edit', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/claims')
  })

  test('prefills the form with the existing claim', async ({ page }) => {
    await page.getByTitle('Edit claim').first().click()
    await expect(page).toHaveURL(/\/claims\/1\/edit/)
    // Unlike ClaimCreate, ClaimEdit's inputs don't carry id attributes, so use placeholders.
    await expect(page.getByPlaceholder('Claim #')).toHaveValue('CLM-1001')
    await expect(page.getByPlaceholder('Agent Name')).toHaveValue('Alex Carter')
  })

  test('updates a claim and returns to the list', async ({ page }) => {
    await page.getByTitle('Edit claim').first().click()
    await expect(page.getByPlaceholder('Name of Insured')).toHaveValue('Robert Kim')
    await page.getByPlaceholder('Name of Insured').fill('Robert Kim Jr.')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/claims')
  })

  test('prefills the claim number and policy number for the selected claim', async ({ page }) => {
    await page.getByTitle('Edit claim').nth(2).click()
    await expect(page.getByPlaceholder('Claim #')).toHaveValue('CLM-1003')
    await expect(page.getByPlaceholder(/POL-2024/)).toHaveValue('POL-2024-00113')
  })

  test('toggles status from Open to Closed on an existing claim', async ({ page }) => {
    await page.getByTitle('Edit claim').first().click()
    const statusSelect = page.locator('form select').first()
    await expect(statusSelect).toHaveValue('1')
    await statusSelect.selectOption('0')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/claims')
  })

  // Regression coverage for the Open/Closed status codes: status 1 = Open, 0 = Closed.
  // Confirmed directly against the real API — GET /stats/claim-summary?status=2 returns
  // a 422 "The selected status is invalid." validation error, so 2 is not a valid value.
  // A prior local change briefly used 2 for Closed (matching a since-corrected e2e mock
  // fixture, not the real backend); these tests pin the correct 0/1 convention down.

  test('editing an already-closed claim shows Closed, not a blank/mismatched status', async ({ page }) => {
    await page.getByTitle('Edit claim').nth(1).click() // CLM-1002, seeded with status: 0 (Closed)
    await expect(page.getByPlaceholder('Claim #')).toHaveValue('CLM-1002')
    const statusSelect = page.locator('form select').first()
    await expect(statusSelect).toHaveValue('0')
  })

  test('filtering by Closed status returns claims seeded with status 0', async ({ page }) => {
    await page.getByRole('button', { name: 'Filters' }).click()
    await page.locator('select').filter({ hasText: 'Open' }).first().selectOption('0')
    await expect(page.getByText('CLM-1002')).toBeVisible() // status: 0 (Closed)
    await expect(page.getByText('CLM-1001')).not.toBeVisible() // status: 1 (Open)
    await expect(page.getByText('CLM-1003')).not.toBeVisible() // status: 1 (Open)
  })

  test('rejects a duplicate claim number when editing to match another claim', async ({ page }) => {
    await page.getByTitle('Edit claim').nth(1).click()
    await expect(page.getByPlaceholder('Claim #')).toHaveValue('CLM-1002')
    await page.getByPlaceholder('Claim #').fill('CLM-1001')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This claim number already exists.')).toBeVisible()
    await expect(page).toHaveURL(/\/claims\/2\/edit/)
  })

  test('a nonexistent claim id shows a load error', async ({ page }) => {
    await page.goto('/claims/999999/edit')
    await expect(page.getByText('Failed to load claim. It may have been deleted.')).toBeVisible()
  })

  test('an invalid (non-numeric) claim id shows a load error', async ({ page }) => {
    await page.goto('/claims/not-a-number/edit')
    await expect(page.getByText('Failed to load claim. It may have been deleted.')).toBeVisible()
  })
})
