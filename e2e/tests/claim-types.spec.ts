import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Claim types list', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/claim-types')
  })

  test('lists seeded claim types with correct stat cards', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Claim Type Management' })).toBeVisible()
    await expect(page.getByText('Collision')).toBeVisible()
    await expect(page.getByText('Theft')).toBeVisible()
    await expect(page.getByText('Total Claim Types')).toBeVisible()
    await expect(page.getByText('Showing 1–4 of 4')).toBeVisible()
  })

  test('searches by title', async ({ page }) => {
    await page.getByPlaceholder('Search by claim type name…').fill('Theft')
    await expect(page.getByText('Theft')).toBeVisible()
    await expect(page.getByText('Collision')).not.toBeVisible()
  })

  test('shows an empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search by claim type name…').fill('Nonexistent Claim Type')
    await expect(page.getByText('No claim types found')).toBeVisible()
  })

  test('filters by inactive status', async ({ page }) => {
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Water Damage')).toBeVisible()
    await expect(page.getByText('Collision')).not.toBeVisible()
  })

  test('combines search and status filter', async ({ page }) => {
    await page.getByPlaceholder('Search by claim type name…').fill('a')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Water Damage')).toBeVisible()
    await expect(page.getByText('Collision')).not.toBeVisible()
  })

  test('sorts by clicking a column header, and reverses direction on a second click', async ({ page }) => {
    const firstRowTitle = page.locator('tbody tr').first().locator('td').nth(1)
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Collision')
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Water Damage')
  })

  test('exports claim types as CSV', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('claim-types.csv')
  })

  test('navigates to create claim type form and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Claim Type' }).click()
    await expect(page).toHaveURL('/claim-types/create')
    await page.getByRole('link', { name: 'Back to Claim Types' }).click()
    await expect(page).toHaveURL('/claim-types')
  })

  test('opens and cancels the delete confirmation modal', async ({ page }) => {
    await page.getByTitle('Delete claim type').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Delete Claim Type')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Collision')).toBeVisible()
  })

  test('deletes a claim type after confirming', async ({ page }) => {
    await page.getByTitle('Delete claim type').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Collision')).not.toBeVisible()
  })

  test('surfaces a delete failure returned by the server', async ({ page, mock }) => {
    await page.route('**/claim-types/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Referenced elsewhere.' }) })
      }
      return route.fallback()
    })
    await page.getByTitle('Delete claim type').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Could not delete this claim type. It may be referenced by other records.')).toBeVisible()
    await expect(page.locator('tbody')).toContainText('Collision')
  })
})

test.describe('Claim type create/edit', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  test('requires a title', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('Claim type title is required.')).toBeVisible()
  })

  test('whitespace-only title is rejected by the required check', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('   ')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('Claim type title is required.')).toBeVisible()
  })

  test('rejects a title with special characters', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Collision!!')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
  })

  test('a title with letters, numbers, spaces, dots, underscores and hyphens is accepted', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Fire-Damage_2.0 Claim')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page).toHaveURL('/claim-types')
    await expect(page.getByText('Fire-Damage_2.0 Claim')).toBeVisible()
  })

  test('a title with an angle-bracket script payload is blocked client-side by the special-character validator', async ({ page }) => {
    let alertFired = false
    page.on('dialog', async d => { alertFired = true; await d.dismiss() })

    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('<script>alert(1)</script>')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
    await expect(page).toHaveURL('/claim-types/create')
    expect(alertFired).toBe(false)
  })

  test('rejects a duplicate title from the server', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Collision')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('rejects a duplicate title that differs only by surrounding whitespace', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('  Collision  ')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('creates a claim type successfully', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Fire Damage')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page).toHaveURL('/claim-types')
    await expect(page.getByText('Fire Damage')).toBeVisible()
  })

  test('creates a claim type with inactive status selected', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Vandalism')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page).toHaveURL('/claim-types')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Vandalism')).toBeVisible()
  })

  test('a generic 500 error from the server shows a fallback banner instead of field errors', async ({ page }) => {
    await page.route('**/claim-types', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Internal server error.' }) })
      }
      return route.fallback()
    })
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Hail Damage')
    await page.getByRole('button', { name: 'Create Claim Type' }).click()
    await expect(page.getByText('Internal server error.')).toBeVisible()
    await expect(page).toHaveURL('/claim-types/create')
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.goto('/claim-types/create')
    await page.getByPlaceholder('Title').fill('Abandoned Claim Type')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/claim-types')
    await expect(page.getByText('Abandoned Claim Type')).not.toBeVisible()
  })

  test('prefills and updates an existing claim type', async ({ page }) => {
    await page.goto('/claim-types')
    await page.getByTitle('Edit claim type').first().click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Collision')
    await page.getByPlaceholder('Title').fill('Collision Damage')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/claim-types')
    await expect(page.getByText('Collision Damage')).toBeVisible()
  })

  test('toggles status from active to inactive on an existing claim type', async ({ page }) => {
    await page.goto('/claim-types')
    await page.getByTitle('Edit claim type').first().click()
    await expect(page.getByRole('combobox')).toHaveValue('1')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/claim-types')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Collision')).toBeVisible()
  })

  test('rejects a duplicate title when editing to match another claim type', async ({ page }) => {
    await page.goto('/claim-types')
    await page.getByTitle('Edit claim type').nth(1).click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Theft')
    await page.getByPlaceholder('Title').fill('Collision')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
    await expect(page).toHaveURL(/\/claim-types\/2\/edit/)
  })

  test('a nonexistent claim type id shows a load error', async ({ page }) => {
    await page.goto('/claim-types/999999/edit')
    await expect(page.getByText('Failed to load claim type. It may have been deleted.')).toBeVisible()
  })

  test('an invalid (non-numeric) claim type id shows a load error', async ({ page }) => {
    await page.goto('/claim-types/not-a-number/edit')
    await expect(page.getByText('Failed to load claim type. It may have been deleted.')).toBeVisible()
  })
})
