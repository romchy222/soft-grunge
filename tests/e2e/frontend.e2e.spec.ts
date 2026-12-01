import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 412, height: 844 }, isMobile: true, hasTouch: true })

test('shows the Soft Grunge storefront and opens the catalogue', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Soft Grunge.*Семее/)
  await expect(page.getByRole('heading', { name: 'Категории', exact: true })).toBeVisible()

  const categories = page.getByRole('region', { name: 'Категории' })
  const accessories = categories.getByRole('link', { name: 'Аксессуары' })
  await expect(accessories).toBeVisible()
  const box = await accessories.boundingBox()
  expect(box!.x + box!.width).toBeLessThanOrEqual(412)
  const slide = page.getByRole('button', { name: /^Слайд 1 из/ })
  const touchTarget = await slide.boundingBox()
  expect(touchTarget!.width).toBeGreaterThanOrEqual(44)
  expect(touchTarget!.height).toBeGreaterThanOrEqual(44)
  await slide.click()
  await expect(page.getByRole('button', { name: /^Слайд 2 из/ })).toBeVisible()

  const catalogue = page
    .getByRole('navigation', { name: 'Полезное' })
    .getByRole('link', { name: 'Каталог', exact: true })
  await expect(catalogue).toHaveAttribute('href', '/catalog')
  await catalogue.click()
  await expect(page).toHaveURL(/\/catalog(?:\?.*)?$/)
})

test('shows recovery actions for an empty cart and favourites on mobile', async ({ page }) => {
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Корзина пуста', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Перейти в каталог' })).toHaveAttribute(
    'href',
    '/catalog',
  )

  await page.goto('/favorites')
  await expect(page.getByText(/Здесь пока ничего нет/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Смотреть товары' })).toHaveAttribute(
    'href',
    '/catalog',
  )
})

test('the removed resale page cannot be opened directly', async ({ page }) => {
  await page.goto('/resale')
  await expect(page.getByText('Такой страницы больше нет или ссылка неверная')).toBeVisible()
})
