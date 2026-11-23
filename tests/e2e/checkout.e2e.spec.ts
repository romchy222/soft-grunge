import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'
import config from '../../src/payload.config'
import { moyQueue } from '../../src/jobs/storefront'

test('keeps one guest order on retry and protects the last available unit', async ({
  page,
  request,
}) => {
  test.skip(process.env.MOCK_MOYSKLAD !== 'true', 'Requires the local MoySklad mock')
  const payload = await getPayload({ config })
  const variant = randomUUID()
  const product = await payload.create({
    collection: 'products',
    data: {
      moyskladId: randomUUID(),
      originalName: 'Checkout test product',
      price: 1000,
      sizes: [
        { sizeName: 'M', stock: 1, moyskladVariantId: variant },
        { sizeName: 'L', stock: 0, moyskladVariantId: randomUUID() },
      ],
    },
  })
  const idempotencyKey = randomUUID()
  const otherKey = randomUUID()
  const testOrderKeys = [idempotencyKey, otherKey]
  const phone = '+7700' + randomInt(1000000, 10000000)
  const customer = await payload.create({
    collection: 'users',
    data: {
      role: 'customer',
      phone,
      username: 'checkout-' + idempotencyKey,
      password: randomUUID(),
    },
  })
  const order = {
    lines: [{ productId: product.id, variant, quantity: 1 }],
    name: 'Тестовый покупатель',
    phone,
    comment: '',
    type: 'order',
    idempotencyKey,
  }

  try {
    await page.setViewportSize({ width: 412, height: 844 })
    await page.goto('/catalog/' + product.id)
    await expect(page.getByRole('button', { name: 'Выберите размер' })).toBeDisabled()
    await page.getByRole('button', { name: 'L, нет в наличии' }).click()
    await expect(page.getByText('Этот размер сейчас недоступен')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Запросить размер' })).toBeVisible()
    await expect(page.locator('.sg-product-action:visible')).toHaveCSS('position', 'fixed')
    await page.getByRole('button', { name: 'Запросить размер' }).click()
    const preorderDialog = page.getByRole('dialog')
    await page.route('**/api/orders/create', (route) =>
      route.fulfill({ json: { number: 'SG-TEST-PREORDER', orderId: 1 } }),
    )
    await preorderDialog.getByRole('textbox', { name: 'Имя и фамилия' }).fill(order.name)
    await preorderDialog.getByRole('textbox', { name: 'Телефон' }).fill(order.phone)
    await preorderDialog.getByRole('button', { name: 'Отправить заявку' }).click()
    await expect(preorderDialog.getByText('SG-TEST-PREORDER')).toBeVisible()
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await preorderDialog.getByRole('button', { name: 'Скопировать' }).click()
    await expect(preorderDialog.getByRole('status')).toHaveText('Номер скопирован')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('SG-TEST-PREORDER')
    const telegram = process.env.NEXT_PUBLIC_SOFT_GRUNGE_TELEGRAM
    const contact = preorderDialog.getByRole('link', { name: 'Написать в Telegram' })
    if (telegram) {
      await expect(contact).toHaveAttribute('href', telegram)
    } else {
      await expect(contact).toHaveCount(0)
      await expect(preorderDialog.getByText(/Сохрани номер заявки/)).toBeVisible()
    }
    await page.unroute('**/api/orders/create')
    await preorderDialog.getByRole('button', { name: 'Закрыть' }).click()
    await page.getByRole('button', { name: 'M', exact: true }).click()
    await expect(page.getByRole('button', { name: 'В корзину', exact: true })).toBeEnabled()

    const [first, retry] = await Promise.all(
      [order, order].map((data) => request.post('/api/orders/create', { data })),
    )
    expect(first.status()).toBe(200)
    expect(retry.status()).toBe(200)
    const accepted = await first.json()
    expect(accepted.number).toMatch(/^SG-/)
    expect(await retry.json()).toEqual(accepted)

    const competingOrder = await request.post('/api/orders/create', {
      data: { ...order, idempotencyKey: otherKey },
    })
    expect(competingOrder.status()).toBe(409)
    expect(await competingOrder.json()).toMatchObject({ code: 'OUT_OF_STOCK' })

    const matching = await payload.find({
      collection: 'orders',
      where: { idempotencyKey: { in: testOrderKeys } },
    })
    expect(matching.totalDocs).toBe(1)

    await payload.jobs.run({
      queue: moyQueue,
      where: { 'input.orderId': { equals: accepted.orderId } },
      limit: 1,
    })
    const synchronized = await payload.findByID({ collection: 'orders', id: accepted.orderId })
    expect(synchronized.syncStatus).toBe('synced')
    expect(synchronized.user).toBeFalsy()

    const afterSync = await request.post('/api/orders/create', { data: order })
    expect(afterSync.status()).toBe(200)
    expect(await afterSync.json()).toEqual(accepted)

    await payload.update({
      collection: 'products',
      id: product.id,
      data: { sizes: [{ sizeName: '140', stock: 1, moyskladVariantId: variant }] },
    })
    await page.reload()
    const size = page.getByRole('button', { name: '140', exact: true })
    const action = page.locator('.sg-product-action:visible')
    await expect(size).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'В корзину', exact: true })).toBeEnabled()
    const sizeBox = await size.boundingBox()
    const actionBox = await action.boundingBox()
    expect(sizeBox!.y + sizeBox!.height).toBeLessThanOrEqual(actionBox!.y)

    await page.getByRole('button', { name: 'В корзину', exact: true }).click()
    await page.getByRole('link', { name: 'Перейти в корзину' }).click()
    await page.getByRole('link', { name: 'Оформить заказ' }).click()
    const summary = page.getByRole('complementary', { name: 'Твой заказ' })
    await expect(summary.getByText('Размер 140 · 1 шт.')).toBeVisible()
    await expect(summary.getByText('Итого')).toBeVisible()

    await page.getByRole('textbox', { name: 'Имя и фамилия' }).fill(order.name)
    await page.getByRole('textbox', { name: 'Телефон' }).fill(order.phone)
    page.on('request', (outgoing) => {
      if (outgoing.method() === 'POST' && new URL(outgoing.url()).pathname === '/api/orders/create')
        testOrderKeys.push(outgoing.postDataJSON().idempotencyKey)
    })
    await page.getByRole('button', { name: 'Подтвердить заказ' }).click()
    await expect(page.getByRole('heading', { name: 'Заказ принят!' })).toBeVisible()
    await expect(summary).toHaveCount(0)
    await page.goto('/cart')
    await expect(page.getByRole('heading', { name: 'Корзина пуста' })).toBeVisible()
  } finally {
    const orders = await payload.find({
      collection: 'orders',
      where: { idempotencyKey: { in: testOrderKeys } },
    })
    for (const { id } of orders.docs) {
      await payload.delete({
        collection: 'payload-jobs',
        where: { 'input.orderId': { equals: id } },
      })
      await payload.delete({ collection: 'orders', id })
    }
    await payload.delete({
      collection: 'payload-jobs',
      where: { 'input.userId': { equals: customer.id } },
    })
    await payload.delete({ collection: 'users', id: customer.id })
    await payload.delete({ collection: 'products', id: product.id })
  }
})
