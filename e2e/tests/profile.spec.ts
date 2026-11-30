import { test, expect, loginViaUi } from '../support/fixtures'
import { VALID_PASSWORD } from '../support/mockServer'

test.describe('Profile', () => {
  test.beforeEach(async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/profile')
  })

  test('loads and displays the current profile info', async ({ page }) => {
    await expect(page.getByPlaceholder('Jane', { exact: true })).toHaveValue('Jane')
    await expect(page.getByPlaceholder('jane@example.com')).toHaveValue('jane.admin@alphaomega.com')
    await expect(page.getByRole('main').getByText('Administrator')).toBeVisible()
  })

  test('requires a first name and email', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('First name is required.')).toBeVisible()
  })

  test('validates the email format', async ({ page }) => {
    // "invalid@nodot" passes the input's native type=email constraint (which doesn't require
    // a TLD) but fails the app's stricter EMAIL_RE, so the custom validator actually runs.
    await page.getByPlaceholder('jane@example.com').fill('invalid@nodot')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible()
  })

  test('updates personal information successfully', async ({ page }) => {
    await page.getByPlaceholder('Jane', { exact: true }).fill('Janet')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('Profile updated successfully.')).toBeVisible()
  })

  test('surfaces a server-side duplicate email error', async ({ page }) => {
    await page.getByPlaceholder('jane@example.com').fill('taken@alphaomega.com')
    await page.getByRole('button', { name: 'Save Changes' }).click()
    await expect(page.getByText('This email is already in use.')).toBeVisible()
  })

  test('requires current password to change password', async ({ page }) => {
    await page.getByRole('button', { name: 'Update Password' }).click()
    await expect(page.getByText('Current password is required.')).toBeVisible()
  })

  test('rejects a weak new password', async ({ page }) => {
    const pwFields = await page.getByPlaceholder('••••••••').all()
    await pwFields[0].fill(VALID_PASSWORD)
    await pwFields[1].fill('weak')
    await page.getByRole('button', { name: 'Update Password' }).click()
    await expect(page.getByText('Password does not meet the requirements below.')).toBeVisible()
  })

  test('rejects mismatched password confirmation', async ({ page }) => {
    const pwFields = await page.getByPlaceholder('••••••••').all()
    await pwFields[0].fill(VALID_PASSWORD)
    await pwFields[1].fill('NewStrongPass123!')
    await pwFields[2].fill('Different123!')
    await expect(page.getByText('Passwords do not match', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Update Password' }).click()
  })

  test('rejects an incorrect current password from the server', async ({ page }) => {
    const pwFields = await page.getByPlaceholder('••••••••').all()
    await pwFields[0].fill('WrongCurrentPass123!')
    await pwFields[1].fill('NewStrongPass123!')
    await pwFields[2].fill('NewStrongPass123!')
    await page.getByRole('button', { name: 'Update Password' }).click()
    await expect(page.getByText('Current password is incorrect.')).toBeVisible()
  })

  test('changes the password successfully and clears the form', async ({ page }) => {
    const pwFields = await page.getByPlaceholder('••••••••').all()
    await pwFields[0].fill(VALID_PASSWORD)
    await pwFields[1].fill('NewStrongPass123!')
    await pwFields[2].fill('NewStrongPass123!')
    await page.getByRole('button', { name: 'Update Password' }).click()
    await expect(page.getByText('Password changed successfully.')).toBeVisible()
    await expect(pwFields[0]).toHaveValue('')
  })

  test('disables save when the profile failed to load', async ({ page, mock }) => {
    await page.route('**/me', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }))
    await page.goto('/profile')
    await expect(page.getByText(/Could not load your profile/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeDisabled()
  })
})
