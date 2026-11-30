import { test, expect, loginViaUi } from '../support/fixtures'
import { VALID_USERNAME, VALID_PASSWORD } from '../support/mockServer'

test.describe('Login', () => {
  test('unauthenticated user visiting a protected route is redirected to /login', async ({ page, mock }) => {
    await page.goto('/users')
    await expect(page).toHaveURL('/login')
  })

  test('shows a client-side error when username or password is empty', async ({ page, mock }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page.getByText('Please enter your username and password.')).toBeVisible()
    await expect(page).toHaveURL('/login')
  })

  test('shows an error for invalid credentials', async ({ page, mock }) => {
    await page.goto('/login')
    await page.getByPlaceholder('Enter your username').fill('wrong.user')
    await page.getByPlaceholder('••••••••').fill('wrongpass')
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page.getByText('Invalid username or password.')).toBeVisible()
    await expect(page).toHaveURL('/login')
  })

  test('logs in successfully with valid credentials and lands on the dashboard', async ({ page, mock }) => {
    await loginViaUi(page)
    await expect(page.getByRole('heading', { name: 'Agency' })).toBeVisible()
  })

  test('toggles password visibility', async ({ page, mock }) => {
    await page.goto('/login')
    const passwordInput = page.getByPlaceholder('••••••••')
    await passwordInput.fill('secret123')
    await expect(passwordInput).toHaveAttribute('type', 'password')
    await page.locator('button[type="button"]').first().click()
    await expect(passwordInput).toHaveAttribute('type', 'text')
  })

  test('an already-authenticated user visiting /login is redirected to the dashboard', async ({ page, mock }) => {
    await loginViaUi(page)
    await page.goto('/login')
    await expect(page).toHaveURL('/')
  })

  test('remember me persists the session in localStorage instead of sessionStorage', async ({ page, mock }) => {
    await page.goto('/login')
    await page.getByPlaceholder('Enter your username').fill(VALID_USERNAME)
    await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD)
    await page.getByText('Remember me').click()
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page).toHaveURL('/')
    const local = await page.evaluate(() => localStorage.getItem('ao_token'))
    const session = await page.evaluate(() => sessionStorage.getItem('ao_token'))
    expect(local).toBeTruthy()
    expect(session).toBeNull()
  })

  test('without remember me, the session is stored in sessionStorage only', async ({ page, mock }) => {
    await loginViaUi(page)
    const local = await page.evaluate(() => localStorage.getItem('ao_token'))
    const session = await page.evaluate(() => sessionStorage.getItem('ao_token'))
    expect(session).toBeTruthy()
    expect(local).toBeNull()
  })
})

test.describe('Logout', () => {
  test('signing out from the sidebar clears the session and redirects to /login', async ({ page, mock }) => {
    await loginViaUi(page)
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('/login')
    await page.goto('/users')
    await expect(page).toHaveURL('/login')
  })

  test('signing out from the header dropdown works', async ({ page, mock }) => {
    await loginViaUi(page)
    await page.locator('header button').first().click()
    await page.locator('header').getByRole('button', { name: 'Sign Out' }).click()
    await expect(page).toHaveURL('/login')
  })

  test('a 401 response on an authenticated request forces logout', async ({ page, mock }) => {
    await loginViaUi(page)
    mock.forcedListError = { pathIncludes: '/users', status: 401, body: { message: 'Unauthenticated.' } }
    await page.goto('/users')
    await expect(page).toHaveURL('/login')
  })
})

test.describe('Forgot / reset password', () => {
  test('requests a reset code and moves to the OTP step', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await expect(page.getByText('Enter your code')).toBeVisible()
  })

  test('rejects an incomplete OTP', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Please enter the complete 6-digit code.')).toBeVisible()
  })

  test('rejects an incorrect OTP', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    const otpInputs = page.locator('input[inputmode="numeric"]')
    await otpInputs.nth(0).type('000000')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Invalid or expired code.')).toBeVisible()
  })

  test('a correct OTP advances to the reset-password screen', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    const otpInputs = page.locator('input[inputmode="numeric"]')
    await otpInputs.nth(0).type('123456')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()
  })

  test('navigating directly to /reset-password without a token redirects to /forgot-password', async ({ page, mock }) => {
    await page.goto('/reset-password')
    await expect(page).toHaveURL('/forgot-password')
  })

  test('reset-password form validates password requirements and match', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.locator('input[inputmode="numeric"]').nth(0).type('123456')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()

    await page.getByRole('button', { name: 'Reset Password' }).click()
    await expect(page.getByText('Please enter a new password.')).toBeVisible()

    const [newPw, confirmPw] = await page.getByPlaceholder('••••••••').all()
    await newPw.fill('weak')
    await page.getByRole('button', { name: 'Reset Password' }).click()
    await expect(page.getByText('Password does not meet the requirements shown below.')).toBeVisible()

    await newPw.fill('StrongPass123!')
    await confirmPw.fill('Mismatch123!')
    await page.getByRole('button', { name: 'Reset Password' }).click()
    await expect(page.getByText('Passwords do not match.')).toBeVisible()
  })

  test('successfully resetting the password shows a success screen with a link back to sign in', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.locator('input[inputmode="numeric"]').nth(0).type('123456')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()

    const [newPw, confirmPw] = await page.getByPlaceholder('••••••••').all()
    await newPw.fill('StrongPass123!')
    await confirmPw.fill('StrongPass123!')
    await page.getByRole('button', { name: 'Reset Password' }).click()

    await expect(page.getByText('Password reset!')).toBeVisible()
    await page.getByRole('link', { name: 'Back to Sign In' }).click()
    await expect(page).toHaveURL('/login')
  })

  test('resend code is disabled during cooldown', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await expect(page.getByRole('button', { name: /Resend in \d+s/ })).toBeDisabled()
  })

  test('pasting a 6-digit code fills all OTP boxes at once', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()

    const otpInputs = page.locator('input[inputmode="numeric"]')
    await otpInputs.first().click()
    await page.evaluate(() => {
      const input = document.activeElement as HTMLInputElement
      const clipboardData = new DataTransfer()
      clipboardData.setData('text', '123456')
      input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    })
    const digits = '123456'.split('')
    for (let i = 0; i < digits.length; i++) {
      await expect(otpInputs.nth(i)).toHaveValue(digits[i])
    }
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()
  })

  test('OTP boxes strip non-digit characters', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    const otpInputs = page.locator('input[inputmode="numeric"]')
    await otpInputs.nth(0).type('a')
    await expect(otpInputs.nth(0)).toHaveValue('')
    await otpInputs.nth(0).type('5')
    await expect(otpInputs.nth(0)).toHaveValue('5')
  })

  test('backspace on a filled OTP box clears it without advancing', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    const otpInputs = page.locator('input[inputmode="numeric"]')
    await otpInputs.nth(0).type('7')
    await expect(otpInputs.nth(0)).toHaveValue('7')
    await otpInputs.nth(0).press('Backspace')
    await expect(otpInputs.nth(0)).toHaveValue('')
  })

  test('"Change email" returns to the email step and clears the entered code', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.locator('input[inputmode="numeric"]').nth(0).type('9')
    await page.getByRole('button', { name: 'Change email' }).click()
    await expect(page.getByText('Forgot password?')).toBeVisible()
    await expect(page.getByPlaceholder('admin@alphaomega.com')).toBeVisible()
  })

  test('a new password meeting exactly the minimum requirements is accepted', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.locator('input[inputmode="numeric"]').nth(0).type('123456')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()

    const [newPw, confirmPw] = await page.getByPlaceholder('••••••••').all()
    await newPw.fill('Exactly12ch!') // exactly 12 chars, one of each required class
    await confirmPw.fill('Exactly12ch!')
    await page.getByRole('button', { name: 'Reset Password' }).click()
    await expect(page.getByText('Password reset!')).toBeVisible()
  })

  test('a generic server error on reset falls back to a default message', async ({ page, mock }) => {
    await page.goto('/forgot-password')
    await page.getByPlaceholder('admin@alphaomega.com').fill('jane.admin@alphaomega.com')
    await page.getByRole('button', { name: 'Send Code' }).click()
    await page.locator('input[inputmode="numeric"]').nth(0).type('123456')
    await page.getByRole('button', { name: 'Verify Code' }).click()
    await expect(page.getByText('Set new password')).toBeVisible()

    await page.route('**/reset-password', route => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }))
    const [newPw, confirmPw] = await page.getByPlaceholder('••••••••').all()
    await newPw.fill('StrongPass123!')
    await confirmPw.fill('StrongPass123!')
    await page.getByRole('button', { name: 'Reset Password' }).click()
    await expect(page.getByText('Something went wrong. Please try again.')).toBeVisible()
  })
})
