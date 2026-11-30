import { test as base, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { MockServer, VALID_USERNAME, VALID_PASSWORD } from './mockServer'

export async function loginViaUi(page: Page) {
  await page.goto('/login')
  await page.getByPlaceholder('Enter your username').fill(VALID_USERNAME)
  await page.getByPlaceholder('••••••••').fill(VALID_PASSWORD)
  await page.getByRole('button', { name: 'Sign In' }).click()
  await expect(page).toHaveURL('/')
}

interface Fixtures {
  mock: MockServer
}

export const test = base.extend<Fixtures>({
  mock: async ({ page }, use) => {
    const server = new MockServer()
    await server.install(page)
    await use(server)
  },
})

export { expect }
