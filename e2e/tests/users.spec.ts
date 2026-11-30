import { test, expect, loginViaUi } from '../support/fixtures'

test.describe('Users', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/users')
  })

  test('lists seeded users with correct stat cards', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'User Management' })).toBeVisible()
    await expect(page.getByText('jane.admin@alphaomega.com')).toBeVisible()
    await expect(page.getByText('Total Users')).toBeVisible()
    await expect(page.getByText('Showing 1–3 of 3')).toBeVisible()
  })

  test('searches users by name/username/email', async ({ page }) => {
    await page.getByPlaceholder('Search by name, username or email…').fill('priya')
    await expect(page.getByText('priya.nair@alphaomega.com')).toBeVisible()
    await expect(page.getByText('jane.admin@alphaomega.com')).not.toBeVisible()
  })

  test('shows an empty state when search matches nothing', async ({ page }) => {
    await page.getByPlaceholder('Search by name, username or email…').fill('nonexistentuser')
    await expect(page.getByText('No users found')).toBeVisible()
  })

  test('filters by status', async ({ page }) => {
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('priya.nair@alphaomega.com')).toBeVisible()
    await expect(page.getByText('jane.admin@alphaomega.com')).not.toBeVisible()
  })

  test('combines search and status filter', async ({ page }) => {
    await page.getByPlaceholder('Search by name, username or email…').fill('nair')
    await page.getByRole('combobox').selectOption('0')
    await expect(page.getByText('priya.nair@alphaomega.com')).toBeVisible()
    await page.getByPlaceholder('Search by name, username or email…').fill('mreyes')
    await expect(page.getByText('No users found')).toBeVisible()
  })

  test('sorts by clicking a column header, and reverses direction on a second click', async ({ page }) => {
    const firstRowUsername = page.locator('tbody tr').first().locator('td').nth(2)
    await page.getByRole('columnheader', { name: /Username/ }).click()
    await expect(firstRowUsername).toHaveText('jane.admin')
    await page.getByRole('columnheader', { name: /Username/ }).click()
    await expect(firstRowUsername).toHaveText('pnair')
  })

  test('navigates to create user form and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Add User' }).click()
    await expect(page).toHaveURL('/users/create')
    await page.getByRole('link', { name: 'Back to Users' }).click()
    await expect(page).toHaveURL('/users')
  })

  test('triggers a CSV export download', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('users.csv')
  })

  test('opens and cancels the delete confirmation modal', async ({ page }) => {
    await page.getByTitle('Delete user').first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Delete User')).toBeVisible()
    await expect(dialog.getByText('Jane Admin')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).not.toBeVisible()
  })

  test('deletes a user successfully', async ({ page }) => {
    await page.getByTitle('Delete user').nth(2).click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('priya.nair@alphaomega.com')).not.toBeVisible()
  })

  test('surfaces a delete failure returned by the server', async ({ page, mock }) => {
    await page.route('**/users/1', route => {
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Referenced elsewhere.' }) })
      }
      return route.fallback()
    })
    await page.getByTitle('Delete user').first().click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Could not delete this user. They may be referenced by other records.')).toBeVisible()
  })
})

test.describe('User create', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/users/create')
  })

  test('validates required fields on empty submit', async ({ page }) => {
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('First name is required.')).toBeVisible()
    await expect(page.getByText('Last name is required.')).toBeVisible()
    await expect(page.getByText('Username is required.')).toBeVisible()
    await expect(page.getByText('Email address is required.')).toBeVisible()
    await expect(page.getByText('Password is required.')).toBeVisible()
    await expect(page.getByText('Please confirm your password.')).toBeVisible()
  })

  test('rejects an invalid username format', async ({ page }) => {
    await page.getByPlaceholder('janesmith').fill('bad username!')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Username can only contain letters, numbers, dots, hyphens, and underscores.')).toBeVisible()
  })

  test('rejects an invalid email format', async ({ page }) => {
    // "invalid@nodot" passes the input's native type=email constraint (which doesn't require
    // a TLD) but fails the app's stricter EMAIL_RE, so the custom validator actually runs.
    await page.getByPlaceholder('jane@example.com').fill('invalid@nodot')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Enter a valid email address.')).toBeVisible()
  })

  test('rejects a weak password', async ({ page }) => {
    await page.getByPlaceholder('••••••••').first().fill('weak')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Password does not meet the requirements.')).toBeVisible()
  })

  test('rejects mismatched password confirmation', async ({ page }) => {
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('StrongPass123!')
    await confirm.fill('Different123!')
    await expect(page.getByText('Passwords do not match')).toBeVisible()
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Passwords do not match.')).toBeVisible()
  })

  test('shows the live password strength meter', async ({ page }) => {
    await page.getByPlaceholder('••••••••').first().fill('StrongPass123!')
    await expect(page.getByText('Strong')).toBeVisible()
  })

  test('creates a user successfully and returns to the list', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('New')
    await page.getByPlaceholder('Smith', { exact: true }).fill('Employee')
    await page.getByPlaceholder('janesmith').fill('new.employee')
    await page.getByPlaceholder('jane@example.com').fill('new.employee@alphaomega.com')
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('StrongPass123!')
    await confirm.fill('StrongPass123!')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page).toHaveURL('/users')
    await expect(page.getByText('new.employee@alphaomega.com')).toBeVisible()
  })

  test('surfaces a duplicate-username error from the server', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('New')
    await page.getByPlaceholder('Smith', { exact: true }).fill('Employee')
    await page.getByPlaceholder('janesmith').fill('jane.admin')
    await page.getByPlaceholder('jane@example.com').fill('someone.else@alphaomega.com')
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('StrongPass123!')
    await confirm.fill('StrongPass123!')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('This username is already taken.')).toBeVisible()
    await expect(page).toHaveURL('/users/create')
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('Abandoned')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/users')
    await expect(page.getByText('Abandoned')).not.toBeVisible()
  })
})

test.describe('User create — edge cases & security', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/users/create')
  })

  const fillValidBaseForm = async (page: import('@playwright/test').Page) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('New')
    await page.getByPlaceholder('Smith', { exact: true }).fill('Employee')
    await page.getByPlaceholder('janesmith').fill('new.employee2')
    await page.getByPlaceholder('jane@example.com').fill('new.employee2@alphaomega.com')
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('StrongPass123!')
    await confirm.fill('StrongPass123!')
  }

  test('whitespace-only first name is rejected by the required check', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('   ')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('First name is required.')).toBeVisible()
  })

  test('a password one character short of the minimum length is rejected', async ({ page }) => {
    await fillValidBaseForm(page)
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('Short1234!a') // 11 chars — one under the 12-char minimum
    await confirm.fill('Short1234!a')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Password does not meet the requirements.')).toBeVisible()
  })

  test('a password meeting exactly the minimum requirements is accepted', async ({ page }) => {
    await fillValidBaseForm(page)
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('Exactly12ch!') // exactly 12 chars, one of each required class
    await confirm.fill('Exactly12ch!')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page).toHaveURL('/users')
  })

  test('a username containing SQL/script-style characters is blocked client-side before it ever reaches the server', async ({ page }) => {
    await fillValidBaseForm(page)
    await page.getByPlaceholder('janesmith').fill("admin'--")
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Username can only contain letters, numbers, dots, hyphens, and underscores.')).toBeVisible()
    // Never left the create page, i.e. no request could have been sent with the malicious value.
    await expect(page).toHaveURL('/users/create')
  })

  test('a first name containing an HTML/script payload is stored and rendered as inert text, not executed', async ({ page }) => {
    let alertFired = false
    page.on('dialog', async d => { alertFired = true; await d.dismiss() })

    await fillValidBaseForm(page)
    await page.getByPlaceholder('Jane', { exact: true }).fill('<script>alert(1)</script>')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page).toHaveURL('/users')

    // React escapes text content, so the payload must show up as literal text in the row, not run as script.
    await expect(page.getByText('<script>alert(1)</script>', { exact: false })).toBeVisible()
    expect(alertFired).toBe(false)
  })

  test('surfaces a duplicate-email error from the server', async ({ page }) => {
    await fillValidBaseForm(page)
    await page.getByPlaceholder('jane@example.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('This email is already registered.')).toBeVisible()
    await expect(page).toHaveURL('/users/create')
  })

  test('a generic 500 error from the server shows a fallback banner instead of field errors', async ({ page }) => {
    await page.route('**/users', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Internal server error.' }) })
      }
      return route.fallback()
    })
    await fillValidBaseForm(page)
    await page.getByRole('button', { name: 'Create User' }).click()
    await expect(page.getByText('Internal server error.')).toBeVisible()
    await expect(page).toHaveURL('/users/create')
  })
})

test.describe('User edit', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/users')
  })

  test('prefills the form with existing user data', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await expect(page).toHaveURL(/\/users\/1\/edit/)
    await expect(page.getByPlaceholder('Jane', { exact: true })).toHaveValue('Jane')
    await expect(page.getByPlaceholder('jane@example.com')).toHaveValue('jane.admin@alphaomega.com')
  })

  test('updates a user and returns to the list', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await page.getByPlaceholder('Jane', { exact: true }).fill('Janet')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/users')
    await expect(page.getByText('Janet')).toBeVisible()
  })

  test('editing a nonexistent user shows a load error', async ({ page }) => {
    await page.goto('/users/999999/edit')
    await expect(page.getByText(/Failed to load user|not found/i)).toBeVisible()
  })

  test('an invalid (non-numeric) user id shows a load error', async ({ page }) => {
    await page.goto('/users/not-a-number/edit')
    await expect(page.getByText(/Failed to load user|not found/i)).toBeVisible()
  })

  test('leaving the password fields blank keeps the current password unchanged', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await page.getByPlaceholder('Jane', { exact: true }).fill('Janet')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Password does not meet the requirements.')).not.toBeVisible()
    await expect(page).toHaveURL('/users')
  })

  test('changes the password successfully when both fields are filled and match', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await expect(page.getByPlaceholder('Jane', { exact: true })).toBeVisible()
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('NewStrongPass123!')
    await confirm.fill('NewStrongPass123!')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page).toHaveURL('/users')
  })

  test('rejects a weak new password on edit', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await expect(page.getByPlaceholder('Jane', { exact: true })).toBeVisible()
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('weak')
    await confirm.fill('weak')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Password does not meet the requirements.')).toBeVisible()
  })

  test('rejects a mismatched password confirmation on edit', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await expect(page.getByPlaceholder('Jane', { exact: true })).toBeVisible()
    const [pw, confirm] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('NewStrongPass123!')
    await confirm.fill('Different123!')
    await expect(page.getByText('Passwords do not match')).toBeVisible()
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Passwords do not match.')).toBeVisible()
  })

  test('requires confirmation when a new password is entered', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await expect(page.getByPlaceholder('Jane', { exact: true })).toBeVisible()
    const [pw] = await page.getByPlaceholder('••••••••').all()
    await pw.fill('NewStrongPass123!')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Please confirm the new password.')).toBeVisible()
  })

  test('surfaces a duplicate-username error when editing to match another user', async ({ page }) => {
    await page.getByTitle('Edit user').nth(1).click()
    await expect(page.getByPlaceholder('janesmith')).toHaveValue('mreyes')
    await page.getByPlaceholder('janesmith').fill('jane.admin')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This username is already taken.')).toBeVisible()
    await expect(page).toHaveURL(/\/users\/2\/edit/)
  })

  test('surfaces a duplicate-email error when editing to match another user', async ({ page }) => {
    await page.getByTitle('Edit user').nth(1).click()
    await page.getByPlaceholder('jane@example.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This email is already registered.')).toBeVisible()
    await expect(page).toHaveURL(/\/users\/2\/edit/)
  })

  test('cancel link returns to the list without saving', async ({ page }) => {
    await page.getByTitle('Edit user').first().click()
    await page.getByPlaceholder('Jane', { exact: true }).fill('Abandoned Edit')
    await page.getByRole('link', { name: 'Cancel' }).click()
    await expect(page).toHaveURL('/users')
    await expect(page.getByText('Abandoned Edit')).not.toBeVisible()
  })
})
