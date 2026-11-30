import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Policies list', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/policies')
  })

  test('lists seeded policy types with correct stat cards', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Policy Management' })).toBeVisible()
    await expect(page.getByText('Auto Insurance')).toBeVisible()
    await expect(page.getByText('Home Insurance')).toBeVisible()
    await expect(page.getByText('Total Policies')).toBeVisible()
    await expect(page.getByText('Showing 1–5 of 5')).toBeVisible()
  })

  test('searches by title', async ({ page }) => {
    await page.getByPlaceholder('Search by policy title…').fill('Auto')
    await expect(page.getByText('Auto Insurance')).toBeVisible()
    await expect(page.getByText('Home Insurance')).not.toBeVisible()
  })

  test('shows an empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search by policy title…').fill('Nonexistent Policy')
    await expect(page.getByText('No policies found')).toBeVisible()
  })

  test('filters by inactive status', async ({ page }) => {
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Umbrella Insurance')).toBeVisible()
    await expect(page.getByText('Auto Insurance')).not.toBeVisible()
  })

  test('combines search and status filter', async ({ page }) => {
    await page.getByPlaceholder('Search by policy title…').fill('Insurance')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Umbrella Insurance')).toBeVisible()
    await expect(page.getByText('Auto Insurance')).not.toBeVisible()
  })

  test('sorts by clicking a column header, and reverses direction on a second click', async ({ page }) => {
    const firstRowTitle = page.locator('tbody tr').first().locator('td').nth(1)
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Auto Insurance')
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Umbrella Insurance')
  })

  test('exports policies as CSV', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('policies.csv')
  })

  test('navigates to create policy form and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Policy' }).click()
    await expect(page).toHaveURL('/policies/create')
    await page.getByRole('link', { name: 'Back to Policies' }).click()
    await expect(page).toHaveURL('/policies')
  })

  test('opens and cancels the delete confirmation modal', async ({ page }) => {
    await page.getByTitle('Delete policy').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Delete Policy')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Auto Insurance')).toBeVisible()
  })

  test('deletes a policy after confirming', async ({ page }) => {
    await page.getByTitle('Delete policy').first().click()
    await expect(page.getByText('Delete Policy')).toBeVisible()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Auto Insurance')).not.toBeVisible()
  })

  test('surfaces a delete failure returned by the server', async ({ page, mock }) => {
    await page.route('**/policies/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Referenced elsewhere.' }) })
      }
      return route.fallback()
    })
    await page.getByTitle('Delete policy').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Could not delete this policy. It may be referenced by other records.')).toBeVisible()
    await expect(page.locator('tbody')).toContainText('Auto Insurance')
  })
})

test.describe('Policy create/edit', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  test('requires a title', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('Policy title is required.')).toBeVisible()
  })

  test('whitespace-only title is rejected by the required check', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('   ')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('Policy title is required.')).toBeVisible()
  })

  test('rejects a title with special characters', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Auto Insurance!!')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
  })

  test('a title with letters, numbers, spaces, dots, underscores and hyphens is accepted', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Auto-Plus_2.0 Insurance')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page).toHaveURL('/policies')
    await expect(page.getByText('Auto-Plus_2.0 Insurance')).toBeVisible()
  })

  test('rejects a duplicate title from the server', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Auto Insurance')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('rejects a duplicate title that differs only by surrounding whitespace', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('  Auto Insurance  ')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('creates a policy successfully', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Boat Insurance')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page).toHaveURL('/policies')
    await expect(page.getByText('Boat Insurance')).toBeVisible()
  })

  test('creates a policy with inactive status selected', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Pet Insurance')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page).toHaveURL('/policies')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Pet Insurance')).toBeVisible()
  })

  test('a title with an angle-bracket script payload is blocked client-side by the special-character validator', async ({ page }) => {
    let alertFired = false
    page.on('dialog', async d => { alertFired = true; await d.dismiss() })

    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('<script>alert(1)</script>')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
    // Never left the create page, i.e. no request could have been sent with the malicious value.
    await expect(page).toHaveURL('/policies/create')
    expect(alertFired).toBe(false)
  })

  test('a generic 500 error from the server shows a fallback banner instead of field errors', async ({ page }) => {
    await page.route('**/policies', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Internal server error.' }) })
      }
      return route.fallback()
    })
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Cyber Insurance')
    await page.getByRole('button', { name: 'Create Policy' }).click()
    await expect(page.getByText('Internal server error.')).toBeVisible()
    await expect(page).toHaveURL('/policies/create')
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.goto('/policies/create')
    await page.getByPlaceholder('Title').fill('Abandoned Policy')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/policies')
    await expect(page.getByText('Abandoned Policy')).not.toBeVisible()
  })

  test('prefills and updates an existing policy', async ({ page }) => {
    await page.goto('/policies')
    await page.getByTitle('Edit policy').first().click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Auto Insurance')
    await page.getByPlaceholder('Title').fill('Auto Insurance Plus')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/policies')
    await expect(page.getByText('Auto Insurance Plus')).toBeVisible()
  })

  test('toggles status from active to inactive on an existing policy', async ({ page }) => {
    await page.goto('/policies')
    await page.getByTitle('Edit policy').first().click()
    await expect(page.getByRole('combobox')).toHaveValue('1')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/policies')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Auto Insurance')).toBeVisible()
  })

  test('rejects a duplicate title when editing to match another policy', async ({ page }) => {
    await page.goto('/policies')
    await page.getByTitle('Edit policy').nth(1).click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Home Insurance')
    await page.getByPlaceholder('Title').fill('Auto Insurance')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
    await expect(page).toHaveURL(/\/policies\/2\/edit/)
  })

  test('a nonexistent policy id shows a load error', async ({ page }) => {
    await page.goto('/policies/999999/edit')
    await expect(page.getByText('Failed to load policy. It may have been deleted.')).toBeVisible()
  })

  test('an invalid (non-numeric) policy id shows a load error', async ({ page }) => {
    await page.goto('/policies/not-a-number/edit')
    await expect(page.getByText('Failed to load policy. It may have been deleted.')).toBeVisible()
  })
})
