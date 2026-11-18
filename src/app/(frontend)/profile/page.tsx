import {
  Box,
  ChevronRight,
  Coins,
  Crown,
  Layers,
  Percent,
  Ruler,
  Trophy,
  UserRound,
  Zap,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { shopCustomer, shopPayload, customerRating } from '../_shop/data'
import { money } from '../_shop/model'
import { Screen } from '../_shop/ui'
import { AccountSession } from '../_shop/account-session'
import { ProfileEditor } from './editor'
import { BonusRules } from './bonus-rules'
import { ProfilePanel } from './panel'
import './profile.css'
import { isMockMoySklad } from '@/lib/mock-moysklad'

export const metadata = { title: 'Личный кабинет' }

export default async function ProfilePage() {
  const user = await shopCustomer()
  const total = user?.ratingTotalSpent ?? 0
  const position =
    user && total > 0
      ? (
          await (
            await shopPayload()
          ).count({
            collection: 'users',
            overrideAccess: true,
            where: {
              and: [
                customerRating,
                {
                  or: [
                    { ratingTotalSpent: { greater_than: total } },
                    {
                      and: [
                        { ratingTotalSpent: { equals: total } },
                        { id: { less_than: user.id } },
                      ],
                    },
                  ],
                },
              ],
            },
          })
        ).totalDocs + 1
      : null
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    'Клиент Soft Grunge'
  const body = user?.bodyParams
  const month = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Almaty',
  }).format(new Date())
  const monthSpent =
    user?.ratingMonth === month
      ? (user.ratingMonthSpent ?? 0)
      : user?.moyskladCounterpartyId
        ? null
        : 0
  const bonusHistory =
    user?.bonusHistory?.slice().sort((a, b) => b.date.localeCompare(a.date)) ?? []

  return (
    <Screen
      title="Личный кабинет"
      subtitle="Профиль, бонусы и заказы"
      className="sg-profile-screen"
    >
      <div className="sg-profile">
        <a href="#personal" className="sg-panel sg-profile-person">
          <Image src="/soft-grunge/avatar.webp" alt="" width={76} height={76} />
          <div>
            <h2>{user ? fullName : 'Гость'}</h2>
            <p>
              {user
                ? isMockMoySklad() && !user.moyskladCounterpartyId
                  ? 'Новый клиент без карты'
                  : 'Клиент Soft Grunge'
                : 'Войти в личный кабинет'}
            </p>
          </div>
          <ChevronRight size={20} />
        </a>
        <div className="sg-profile-stats">
          <article className="sg-panel sg-stat">
            <div>
              <Coins size={22} />
              <h2>Бонусный баланс</h2>
              <BonusRules />
            </div>
            <strong>{user ? money(user.bonusBalance ?? 0) : '—'}</strong>
            <small>Начисляется за покупки наличными</small>
          </article>
          <Link href="/rating" className="sg-panel sg-stat sg-stat-rank">
            <Crown className="sg-crown" aria-hidden />
            <div>
              <Trophy size={22} />
              <h2>Моё место в рейтинге</h2>
            </div>
            <strong className={!position ? 'sg-no-rank' : undefined}>
              {position ? '№ ' + position : user ? 'Не в рейтинге' : '—'}
            </strong>
            <small>
              {user
                ? 'За месяц · ' + (monthSpent === null ? '—' : money(monthSpent))
                : 'Топ покупателей'}
            </small>
          </Link>
        </div>
        <article className="sg-panel sg-cashback" id="cashback">
          <div>
            <Percent size={30} />
            <div>
              <h2>Кэшбэк 5%</h2>
              <p>Возвращаем 5% от суммы, оплаченной наличными, на бонусный баланс.</p>
            </div>
          </div>
          <ul>
            <li>
              <Coins size={19} /> За покупки наличными
            </li>
            <li>
              <Layers size={19} /> Можно потратить на следующую покупку
            </li>
            <li>
              <Zap size={19} /> Доступны Kaspi Red и рассрочка
            </li>
          </ul>
        </article>
        <div className="sg-profile-actions">
          <ProfilePanel
            id="parameters"
            title="Мои параметры"
            subtitle="Рост, вес, размер обуви и одежды"
            icon={<Ruler />}
          >
            {user ? (
              <ProfileEditor
                section="params"
                fields={[
                  { name: 'height', label: 'Рост, см', value: body?.height, max: 300 },
                  { name: 'weight', label: 'Вес, кг', value: body?.weight, max: 700 },
                  { name: 'shoesSize', label: 'Обувь EU', value: body?.shoesSize },
                  { name: 'clothesSize', label: 'Верх', value: body?.clothesSize },
                  { name: 'bottomSize', label: 'Низ W', value: body?.bottomSize },
                ]}
              />
            ) : (
              <p>Войди, чтобы сохранить свои параметры.</p>
            )}
          </ProfilePanel>
          <ProfilePanel
            id="bonus-history"
            title="История бонусов"
            subtitle="Начисления и списания"
            icon={<Coins />}
          >
            {bonusHistory.length ? (
              <ul className="sg-bonus-history">
                {bonusHistory.map((operation) => (
                  <li key={operation.operationId}>
                    <span>
                      {operation.type === 'earned' ? 'Начисление' : 'Списание'}{' '}
                      <small>
                        {new Intl.DateTimeFormat('ru-KZ', { timeZone: 'Asia/Almaty' }).format(
                          new Date(operation.date),
                        )}
                      </small>
                    </span>
                    <strong>
                      {operation.type === 'earned' ? '+' : '−'}
                      {money(operation.amount)}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{user ? 'История пока пуста.' : 'Войди, чтобы посмотреть историю.'}</p>
            )}
          </ProfilePanel>
          <Link className="sg-panel sg-profile-shortcut" href="/orders">
            <Box />
            <span>
              Мои заказы<small>История заказов с сайта</small>
            </span>
          </Link>
          <ProfilePanel
            id="personal"
            title={user ? 'Личные данные' : 'Вход в профиль'}
            subtitle={user ? 'Имя, фамилия, номер телефона' : 'WhatsApp или Telegram'}
            icon={<UserRound />}
          >
            {user && (
              <>
                <p>Телефон · {user.phone || '—'}</p>
                <ProfileEditor
                  section="personal"
                  fields={[
                    { name: 'firstName', label: 'Имя', value: user.firstName },
                    { name: 'lastName', label: 'Фамилия', value: user.lastName },
                  ]}
                />
              </>
            )}
            <AccountSession signedIn={Boolean(user)} />
          </ProfilePanel>
          <Link className="sg-panel sg-profile-shortcut" href="/rating">
            <Trophy />
            <span>
              Топ покупателей<small>Общий рейтинг покупателей</small>
            </span>
          </Link>
        </div>
      </div>
    </Screen>
  )
}
