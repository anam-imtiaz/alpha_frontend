import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Carriers list', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/carriers')
  })

  test('lists seeded carriers with correct stat cards', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Carrier Management' })).toBeVisible()
    await expect(page.getByText('Mercury')).toBeVisible()
    await expect(page.getByText('Progressive')).toBeVisible()
    await expect(page.getByText('Total Carriers')).toBeVisible()
    await expect(page.getByText('Showing 1–5 of 5')).toBeVisible()
  })

  test('searches by title', async ({ page }) => {
    await page.getByPlaceholder('Search by Carrier title…').fill('Mercury')
    await expect(page.getByText('Mercury')).toBeVisible()
    await expect(page.getByText('Progressive')).not.toBeVisible()
  })

  test('shows an empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search by Carrier title…').fill('Nonexistent Carrier')
    await expect(page.getByText('No carriers found')).toBeVisible()
  })

  test('filters by inactive status', async ({ page }) => {
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Travelers')).toBeVisible()
    await expect(page.getByText('Mercury')).not.toBeVisible()
  })

  test('combines search and status filter', async ({ page }) => {
    await page.getByPlaceholder('Search by Carrier title…').fill('e')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Travelers')).toBeVisible()
    await expect(page.getByText('Mercury')).not.toBeVisible()
  })

  test('sorts by clicking a column header, and reverses direction on a second click', async ({ page }) => {
    const firstRowTitle = page.locator('tbody tr').first().locator('td').nth(1)
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Mercury')
    await page.getByRole('columnheader', { name: /Title/ }).click()
    await expect(firstRowTitle).toContainText('Travelers')
  })

  test('exports carriers as CSV', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('carriers.csv')
  })

  test('navigates to create carrier form and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Add Carrier' }).click()
    await expect(page).toHaveURL('/carriers/create')
    await page.getByRole('link', { name: 'Back to Carriers' }).click()
    await expect(page).toHaveURL('/carriers')
  })

  test('opens and cancels the delete confirmation modal', async ({ page }) => {
    await page.getByTitle('Delete carrier').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Delete Carrier')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Mercury')).toBeVisible()
  })

  test('deletes a carrier after confirming', async ({ page }) => {
    await page.getByTitle('Delete carrier').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Mercury')).not.toBeVisible()
  })

  test('surfaces a delete failure returned by the server', async ({ page, mock }) => {
    await page.route('**/carriers/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Referenced elsewhere.' }) })
      }
      return route.fallback()
    })
    await page.getByTitle('Delete carrier').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Could not delete this carrier. It may be referenced by other records.')).toBeVisible()
    await expect(page.locator('tbody')).toContainText('Mercury')
  })
})

test.describe('Carrier create/edit', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
  })

  test('requires a title', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('Carrier title is required.')).toBeVisible()
  })

  test('whitespace-only title is rejected by the required check', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('   ')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('Carrier title is required.')).toBeVisible()
  })

  test('rejects a title with special characters', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Mercury!!')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
  })

  test('a title with an angle-bracket script payload is blocked client-side by the special-character validator', async ({ page }) => {
    let alertFired = false
    page.on('dialog', async d => { alertFired = true; await d.dismiss() })

    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('<script>alert(1)</script>')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('Title must not contain special characters.')).toBeVisible()
    await expect(page).toHaveURL('/carriers/create')
    expect(alertFired).toBe(false)
  })

  test('rejects a duplicate title from the server', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Mercury')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('rejects a duplicate title that differs only by surrounding whitespace', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('  Mercury  ')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
  })

  test('sort order accepts a blank value', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Esurance')
    await expect(page.getByPlaceholder('e.g. 1')).toHaveValue('')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page).toHaveURL('/carriers')
  })

  test('sort order rejects a negative number via the input\'s native min constraint', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Esurance')
    const sortInput = page.getByPlaceholder('e.g. 1')
    await sortInput.fill('-5')
    const isValid = await sortInput.evaluate((el: HTMLInputElement) => el.checkValidity())
    expect(isValid).toBe(false)
  })

  test('sort order accepts zero', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Esurance')
    await page.getByPlaceholder('e.g. 1').fill('0')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page).toHaveURL('/carriers')
    await expect(page.getByText('Esurance')).toBeVisible()
  })

  test('creates a carrier with a sort order', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Esurance')
    await page.getByPlaceholder('e.g. 1').fill('6')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page).toHaveURL('/carriers')
    await expect(page.getByText('Esurance')).toBeVisible()
  })

  test('creates a carrier with inactive status selected', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Nationwide')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page).toHaveURL('/carriers')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Nationwide')).toBeVisible()
  })

  test('a generic 500 error from the server shows a fallback banner instead of field errors', async ({ page }) => {
    await page.route('**/carriers', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Internal server error.' }) })
      }
      return route.fallback()
    })
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('GEICO')
    await page.getByRole('button', { name: 'Create Carrier' }).click()
    await expect(page.getByText('Internal server error.')).toBeVisible()
    await expect(page).toHaveURL('/carriers/create')
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.goto('/carriers/create')
    await page.getByPlaceholder('Title').fill('Abandoned Carrier')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/carriers')
    await expect(page.getByText('Abandoned Carrier')).not.toBeVisible()
  })

  test('prefills and updates an existing carrier', async ({ page }) => {
    await page.goto('/carriers')
    await page.getByTitle('Edit carrier').first().click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Mercury')
    await expect(page.getByPlaceholder('e.g. 1')).toHaveValue('1')
    await page.getByPlaceholder('Title').fill('Mercury Insurance Group')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/carriers')
    await expect(page.getByText('Mercury Insurance Group')).toBeVisible()
  })

  test('toggles status from active to inactive on an existing carrier', async ({ page }) => {
    await page.goto('/carriers')
    await page.getByTitle('Edit carrier').first().click()
    await expect(page.getByRole('combobox')).toHaveValue('1')
    await page.getByRole('combobox').selectOption('0')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/carriers')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('Mercury')).toBeVisible()
  })

  test('rejects a duplicate title when editing to match another carrier', async ({ page }) => {
    await page.goto('/carriers')
    await page.getByTitle('Edit carrier').nth(1).click()
    await expect(page.getByPlaceholder('Title')).toHaveValue('Progressive')
    await page.getByPlaceholder('Title').fill('Mercury')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This title already exists.')).toBeVisible()
    await expect(page).toHaveURL(/\/carriers\/2\/edit/)
  })

  test('a nonexistent carrier id shows a load error', async ({ page }) => {
    await page.goto('/carriers/999999/edit')
    await expect(page.getByText('Failed to load carrier. It may have been deleted.')).toBeVisible()
  })

  test('an invalid (non-numeric) carrier id shows a load error', async ({ page }) => {
    await page.goto('/carriers/not-a-number/edit')
    await expect(page.getByText('Failed to load carrier. It may have been deleted.')).toBeVisible()
  })
})
