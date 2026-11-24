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
  const paramPills = [
    body?.height ? 'Рост: ' + body.height + ' см' : null,
    body?.weight ? 'Вес: ' + body.weight + ' кг' : null,
    body?.shoesSize ? 'Обувь: ' + body.shoesSize : null,
    body?.clothesSize ? 'Верх: ' + body.clothesSize : null,
    body?.bottomSize ? 'Низ (W): ' + body.bottomSize : null,
  ].filter((item): item is string => Boolean(item))

  return (
    <Screen
      title="Личный кабинет"
      subtitle="Управляйте профилем, бонусами и заказами"
      className="sg-profile-screen"
    >
      <div className="sg-profile">
        <a href="#personal" className="sg-panel sg-profile-person">
          <Image src="/soft-grunge/avatar.webp" alt="" width={64} height={64} />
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
          <ChevronRight size={20} className="sg-profile-chevron" aria-hidden />
        </a>
        <div className="sg-profile-stats">
          <article className="sg-panel sg-stat">
            <div className="sg-stat-head">
              <Coins size={20} aria-hidden />
              <h2>Бонусный баланс</h2>
              <BonusRules bonusHistory={bonusHistory} signedIn={Boolean(user)} />
            </div>
            <strong>{user ? money(user.bonusBalance ?? 0) : '—'}</strong>
            <small>Бонусы начисляются только при оплате наличными</small>
          </article>
          <Link href="/rating" className="sg-panel sg-stat sg-stat-rank">
            <Crown className="sg-crown" aria-hidden />
            <div className="sg-stat-head">
              <Trophy size={20} aria-hidden />
              <h2>
                Моё место
                <br />в рейтинге
              </h2>
            </div>
            <strong className={!position ? 'sg-no-rank' : undefined}>
              {position ? '№ ' + position : user ? 'Не в рейтинге' : '—'}
            </strong>
            <small className="sg-stat-month">
              <span>Сумма покупок за месяц</span>
              <b>{user ? (monthSpent === null ? '—' : money(monthSpent)) : '—'}</b>
            </small>
            <ChevronRight size={18} className="sg-stat-arrow" aria-hidden />
          </Link>
        </div>
        <article className="sg-panel sg-cashback" id="cashback">
          <div>
            <span className="sg-cashback-badge" aria-hidden>
              <Percent size={20} />
            </span>
            <div>
              <h2>Кэшбэк 5%</h2>
              <p>Возвращаем 5% от суммы покупки на ваш бонусный баланс.</p>
            </div>
          </div>
          <ul>
            <li>
              <Percent size={15} aria-hidden />
              <span>Начисляется за покупки наличными</span>
            </li>
            <li>
              <Layers size={15} aria-hidden />
              <span>Можно потратить на следующую покупку</span>
            </li>
            <li>
              <Zap size={15} aria-hidden />
              <span>Доступна оплата Kaspi Red и рассрочка</span>
            </li>
          </ul>
        </article>
        <div className="sg-profile-actions">
          <ProfilePanel
            id="parameters"
            title="Мои параметры"
            subtitle="Рост, вес, размер обуви и одежды"
            icon={<Ruler size={18} />}
            preview={
              user && paramPills.length ? (
                <span className="sg-profile-param-pills">
                  {paramPills.map((pill) => (
                    <span key={pill}>{pill}</span>
                  ))}
                </span>
              ) : undefined
            }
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
          <Link className="sg-panel sg-profile-shortcut" href="/orders">
            <span className="sg-profile-icon" aria-hidden>
              <Box size={18} />
            </span>
            <span className="sg-profile-row-copy">
              <strong>Мои заказы</strong>
              <small>История заказов с сайта</small>
            </span>
            <ChevronRight size={18} className="sg-profile-chevron" aria-hidden />
          </Link>
          <ProfilePanel
            id="personal"
            explicitClose={!user}
            title={user ? 'Личные данные' : 'Вход в профиль'}
            subtitle={user ? 'Имя, фамилия, номер телефона' : 'Вход через Telegram'}
            icon={<UserRound size={18} />}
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
            <span className="sg-profile-icon" aria-hidden>
              <Trophy size={18} />
            </span>
            <span className="sg-profile-row-copy">
              <strong>Топ покупателей</strong>
              <small>Общий рейтинг и результаты прошлых месяцев</small>
            </span>
            <ChevronRight size={18} className="sg-profile-chevron" aria-hidden />
          </Link>
        </div>
      </div>
    </Screen>
  )
}
