import { expect, test } from '@playwright/test'

test('protects the admin dashboard and exposes the staff login form', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/(login|create-first-user)(?:\?.*)?$/)

  await page.goto('/admin/login')
  const setup = page.getByRole('heading', { name: 'Первый администратор' })
  const login = page.getByRole('heading', { name: 'Вход в Soft Grunge' })
  await expect(login.or(setup)).toBeVisible()
  if (await setup.isVisible()) {
    await expect(page).toHaveURL(/\/admin\/create-first-user(?:\?.*)?$/)
    return
  }

  await expect(page.getByLabel('Email или логин')).toBeVisible()
  await expect(page.getByLabel('Пароль')).toHaveAttribute('type', 'password')
  await expect(page.getByRole('button', { name: 'Получить код' })).toBeVisible()
})
