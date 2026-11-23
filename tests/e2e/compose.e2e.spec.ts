import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'
import config from '../../src/payload.config'

test('builds, restores and adds a set to the cart on mobile', async ({ page }) => {
  const payload = await getPayload({ config })
  const testProducts: number[] = []
  let lookId: number | undefined
  const create = async (name: string, price: number) => {
    const product = await payload.create({
      collection: 'products',
      data: {
        moyskladId: randomUUID(),
        originalName: name,
        category: 'clothes',
        price,
        sizes: [{ sizeName: 'M', stock: 2, moyskladVariantId: randomUUID() }],
      },
    })
    testProducts.push(product.id)
  }

  try {
    await create('Тестовый худи', 1000)
    await create('Тестовые брюки', 2000)
    await page.setViewportSize({ width: 412, height: 844 })
    await page.goto('/compose')
    const canvas = page.getByLabel('Холст образа')
    const initialWidth = (await canvas.boundingBox())!.width
    const sheet = page.getByRole('dialog')

    await page.getByRole('button', { name: 'Добавить верх' }).click()
    await expect(sheet.getByRole('button', { name: /Тестовый худи/ })).toBeVisible()
    await expect(sheet.getByRole('button', { name: /Тестовые брюки/ })).toHaveCount(0)
    await sheet.getByRole('button', { name: /Тестовый худи/ }).click()
    const top = canvas.getByRole('button', { name: 'Тестовый худи' })
    const before = (await top.boundingBox())!.x
    await top.press('ArrowRight')
    expect((await top.boundingBox())!.x).toBeGreaterThan(before)
    expect((await canvas.boundingBox())!.width).toBe(initialWidth)
    await page.getByRole('button', { name: 'Вернуть вещь на место' }).click()
    expect((await top.boundingBox())!.x).toBeCloseTo(before, 0)

    await page.getByRole('button', { name: 'Добавить низ' }).click()
    await sheet.getByRole('button', { name: /Тестовые брюки/ }).click()
    await page.getByRole('button', { name: 'Сохранить образ' }).click()
    await expect(page.getByRole('status')).toHaveText('Образ сохранён.')
    await page.reload()
    await page.getByRole('button', { name: 'Мои образы' }).click()
    await page.getByRole('button', { name: /Мой образ/ }).click()
    await expect(top).toBeVisible()

    await page.getByRole('button', { name: 'Купить сет' }).click()
    const purchase = page.getByRole('dialog', { name: 'Выбери размеры' })
    const add = purchase.getByRole('button', { name: 'Добавить вещи в корзину' })
    await expect(add).toBeEnabled()
    await add.click()
    await page.getByRole('link', { name: 'Открыть корзину' }).click()
    await expect(
      page.getByRole('link', { name: 'Тестовый худи', exact: true }).first(),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Тестовые брюки', exact: true }).first(),
    ).toBeVisible()

    const look = await payload.create({
      collection: 'outfits',
      data: {
        title: 'Тестовый образ магазина',
        published: true,
        pieces: [
          { product: testProducts[0], slot: 'top', x: 40, y: 25, scale: 1 },
          { product: testProducts[1], slot: 'bottom', x: 41, y: 56, scale: 1 },
        ],
      },
    })
    lookId = look.id
    await page.goto('/')
    const featured = page.getByRole('region', { name: 'Готовые образы' })
    const card = featured.getByRole('link', { name: /Тестовый образ магазина/ })
    await expect(card).toBeVisible()
    await expect(card.getByText('Тестовый худи', { exact: true })).toBeVisible()
    await expect(card.getByText('Тестовые брюки', { exact: true })).toBeVisible()
    await expect(card.getByText(/3\s000 ₸/)).toBeVisible()
    await page.goto('/catalog/' + testProducts[0])
    const complete = page.getByRole('region', { name: 'Дополни образ' })
    await complete.getByRole('link', { name: /Тестовый образ магазина/ }).click()
    await page.waitForURL('**/compose?look=' + look.id)
    await expect(canvas.getByRole('button', { name: 'Тестовый худи' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Тестовые брюки' })).toBeVisible()
    const share = page.getByRole('complementary', { name: 'Поделиться образом' })
    await expect(share.getByText(/Вещей: 2/)).toBeVisible()
    const telegramHref = await share.getByRole('link', { name: 'В Telegram' }).getAttribute('href')
    const shareURL = new URL(telegramHref!).searchParams.get('url')!
    expect(new URL(shareURL).searchParams.get('look')).toBe(String(look.id))

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await share.getByRole('button', { name: 'Скопировать ссылку' }).click()
    await expect(share.getByRole('status')).toHaveText('Ссылка скопирована')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shareURL)

    const recipient = await page.context().newPage()
    await recipient.goto(shareURL)
    await expect(
      recipient.getByLabel('Холст образа').getByRole('button', { name: 'Тестовый худи' }),
    ).toBeVisible()
    await recipient.close()
  } finally {
    if (lookId !== undefined) await payload.delete({ collection: 'outfits', id: lookId })
    for (const id of testProducts) await payload.delete({ collection: 'products', id })
  }
})
