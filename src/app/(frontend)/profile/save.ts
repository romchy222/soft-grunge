'use server'

import { revalidatePath } from 'next/cache'
import { shopCustomer, shopPayload } from '../_shop/data'
import { syncCounterpartyProfile } from '@/lib/moysklad'

export async function saveProfile(_previous: string, form: FormData) {
  const user = await shopCustomer()
  if (!user) return 'Войди в личный кабинет.'
  const text = (field: string) => String(form.get(field) ?? '').trim()
  try {
    const payload = await shopPayload()
    if (text('section') === 'params') {
      const number = (field: string, max: number) => {
        const value = text(field)
        if (!value) return null
        const parsed = Number(value)
        if (!Number.isFinite(parsed) || parsed <= 0 || parsed > max)
          throw new Error('Некорректное значение')
        return parsed
      }
      await payload.update({
        collection: 'users',
        id: user.id,
        user,
        overrideAccess: false,
        data: {
          bodyParams: {
            height: number('height', 300),
            weight: number('weight', 700),
            shoesSize: text('shoesSize').slice(0, 20) || null,
            clothesSize: text('clothesSize').slice(0, 20) || null,
            bottomSize: text('bottomSize').slice(0, 20) || null,
          },
        },
      })
    } else if (text('section') === 'personal') {
      const firstName = text('firstName').slice(0, 80) || null
      const lastName = text('lastName').slice(0, 80) || null
      await payload.update({
        collection: 'users',
        id: user.id,
        user,
        overrideAccess: false,
        data: {
          firstName,
          lastName,
        },
      })
      const fullName = [firstName, lastName].filter(Boolean).join(' ')
      if (user.moyskladCounterpartyId && (fullName || user.phone)) {
        await syncCounterpartyProfile(user.moyskladCounterpartyId, fullName, user.phone)
      }
    } else return 'Не удалось сохранить изменения.'
    revalidatePath('/profile')
    return 'Изменения сохранены.'
  } catch {
    return 'Не удалось сохранить изменения. Проверь значения и попробуй ещё раз.'
  }
}
