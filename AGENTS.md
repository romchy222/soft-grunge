# AGENTS.md — Архитектура и правила проекта Soft Grunge

## 1. О проекте и стек
- **Проект:** Интернет-магазин одежды и обуви **Soft Grunge** (г. Семей, Казахстан).
- **Стек:** Next.js (App Router), TypeScript, Tailwind CSS, Payload CMS 3.x (единый монолит), PostgreSQL (хостинг в РК по закону о локализации ПДн).
- **Приоритет разработки:** Mobile First (95% трафика с мобильных устройств). Целевые метрики: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1.
- **Источник истины:** «МойСклад» (МС) является главным источником цен, размеров, остатков и бонусов. Сайт не дублирует складской учёт.

---

## 2. Дизайн-система и UI-ограничения
- **Стиль:** Индустриальный минимализм. Палитра: матовый серый (фактура бетона), графит, чёрный (`#000000`), белый (`#FFFFFF`). Никаких лишних ярких цветов (включая цветные иконки соцсетей — только монохром).
- **Типографика:** Фирменный шрифт Soft Grunge, заголовки и акценты в верхнем регистре (`CAPS`).
- **Сетка:** На мобильных устройствах строго **2 карточки товара в ряд**.
- **Бейджи в каталоге:** Разрешены ТОЛЬКО `NEW`, `-20%` (или актуальный процент скидки из МС) и `Нет в наличии`. **ЗАПРЕЩЕНО** выводить постоянную зелёную плашку «В наличии» на карточках.
- **Строгие запреты в UI:**
  - **НЕ добавлять QR-код** в личный кабинет.
  - **НЕ добавлять выбор способа оплаты и доставки** при оформлении заказа (менеджер согласовывает всё вручную в WhatsApp).
  - **НЕ добавлять кнопку «Добавить все в корзину»** в разделе «Избранное» (добавление только поштучно через модалку выбора размера).
  - **НЕ добавлять ИИ-примерочную, колесо фортуны или раздел Resale.**

---

## 3. Архитектура данных (Payload CMS 3 Collections)

Создавать коллекции строго по синтаксису Payload CMS 3 (`CollectionConfig`):

1. **`products` (Товары):**
   - `moyskladId` (string, unique, required, readOnly в админке) — ID из МС.
   - `article` (string, index, readOnly в админке) — оригинальный артикул из МС (нельзя перезаписывать или удалять).
   - `originalName` (string, readOnly) — название из МС.
   - `displayName` (string, optional) — редактируемое красивое название для витрины (если пустое — выводится `originalName`).
   - `searchSynonyms` (text, optional) — поисковые синонимы для улучшения поиска.
   - `description` (richText/textarea) — редактируемое описание (только проверенные факты).
   - `category` (select: `shoes`, `clothes`, `accessories`).
   - `subCategory` (select: `top`, `bottom`, `shoes`, `accessories` — для Конструктора сетов).
   - `price` (number, readOnly — синхронизируется из МС).
   - `oldPrice` (number, optional, readOnly — для расчёта плашки скидки).
   - `isNew` (checkbox).
   - `images` (upload -> `media`, hasMany: true) — фото товара.
   - `transparentImage` (upload -> `media`, optional) — PNG без фона для Конструктора сетов.
   - `sizes` (array, readOnly — синхронизируется из МС): `{ sizeName: string, stock: number, moyskladVariantId: string }`.
   - `totalStock` (number, readOnly — сумма остатков всех размеров).

2. **`media` (Медиафайлы):**
   - Настроить `upload` на базе `sharp`: авто-конвертация в `webp`, генерация `imageSizes`: `thumbnail` (400px, для сеток 2 в ряд), `card` (800px, для карточки товара), `banner` (1440px).

3. **`orders` (Заказы и предзаказы):**
   - `orderNumber` (string, unique).
   - `idempotencyKey` (string, unique, required) — защита от дублей при двойном клике.
   - `type` (select: `order` — обычный заказ, `preorder` — заявка на отсутствующий размер).
   - `customerName` (string, required — фамилия не обязательна).
   - `customerPhone` (string, required).
   - `comment` (text, optional).
   - `user` (relationship -> `users`, optional — заказ может оформить гость).
   - `items` (array): `{ product: rel, moyskladId: string, moyskladVariantId: string, sizeName: string, quantity: number, price: number }`.
   - `totalAmount` (number).
   - `status` (select: `new`, `confirmed`, `paid`, `shipped`, `completed`, `cancelled`).
   - `syncStatus` (select: `pending`, `synced`, `failed`) — статус передачи в МС.
   - `moyskladOrderId` (string, optional).
   - `syncAttempts` (number, default: 0).

4. **`users` (Покупатели и сотрудники):**
   - Авторизация по телефону (покупатели) или email/логину (сотрудники).
   - `role` (select: `customer`, `content_manager`, `admin`).
   - `firstName`, `lastName` (optional), `phone` (unique), `nickname` (optional).
   - `moyskladCounterpartyId` (string, optional — заполняется ТОЛЬКО если клиент уже найден в МС по телефону).
   - `bonusBalance` (number, default: 0, readOnly — синхронизируется из МС).
   - `ratingTotalSpent` (number, default: 0, readOnly — сумма наличных покупок из МС за вычетом возвратов и списанных бонусов).
   - `bodyParams` (group): `{ height: number, weight: number, clothesSize: string, shoesSize: string }`.
   - `telegramId` (string, optional — для 2FA администраторов и уведомлений).

5. **`banners` (Баннеры и акции):**
   - `title`, `image` (upload -> `media`), `link`, `isActive` (checkbox), `startDate`, `endDate`, `sortOrder`.

6. **`visits` (Лёгкая аналитика для дашборда):**
   - `sessionId` (string, index), `source` (select: `instagram`, `tiktok`, `telegram`, `search`, `direct`), `lastActiveAt` (date, index).

7. **`audit-logs` (Журнал действий админов):**
   - Заполняется через `afterChange` / `afterDelete` хуки коллекций `products`, `banners`, `users`. Хранит: `actor` (user), `action`, `collection`, `documentId`, `timestamp`.

---

## 4. Права доступа (Access Control)
- **`admin`:** Полный доступ ко всем коллекциям, настройкам и логам. Обязательна 2FA через одноразовый код в Telegram-бот при входе.
- **`content_manager`:** Может читать и редактировать ТОЛЬКО `products` (кроме readOnly полей МС), `media` и `banners`. **СТРОГО ЗАПРЕЩЕНО** чтение/запись коллекций `users` (база телефонов), `orders` и системных настроек.
- **`customer`:** Видит и редактирует только свой профиль (`id === req.user.id`) и свои заказы (`user === req.user.id`).

---

## 5. Бизнес-логика и интеграция с «МоимСкладом»

### Синхронизация каталога (Jobs Queue / Cron)
- Витрина НИКОГДА не делает прямых запросов в МС при открытии страниц пользователями — данные читаются только из PostgreSQL.
- Фоновая задача (раз в 5–10 минут) подтягивает товары, цены и остатки из МС.
- **Логика перезаписи:** При обновлении товара из МС обновляются только `originalName`, `price`, `oldPrice`, `sizes` и `totalStock`. Поля `displayName`, `searchSynonyms`, `description` и `images` **НЕ затираются**.

### Оформление заказа и защита от гонок (Race Condition)
1. При нажатии «Оформить заказ» фронтенд отправляет уникальный `idempotencyKey` (UUID v4).
2. Бэкенд проверяет остаток выбранного `moyskladVariantId` в МС в реальном времени.
   - Если остаток == 0: возвращаем ошибку `OUT_OF_STOCK`, обновляем локальную БД, не создаём заказ, предлагаем изменить корзину.
3. Заказ мгновенно сохраняется в локальную БД (`syncStatus: 'pending'`) — заявка не потеряется, даже если МС упадёт.
4. Фоновая задача (`Jobs Queue` с exponential backoff) создаёт «Заказ покупателя» в МС с временным резервом и отправляет карточку заказа в Telegram-бот сотрудников (с кликабельной ссылкой `https://wa.me/...`).
5. Для заявок на отсутствующий размер (`type: 'preorder'`) проверка остатка не блокирует отправку, заявка уходит в МС с пометкой «Предзаказ / Запрос размера».

### Программа лояльности (Кэшбэк 5%) и ТОП покупателей
- Сайт **НЕ начисляет и НЕ списывает бонусы сам** — он только отображает баланс и историю операций из МС.
- Правило расчёта в МС (для справки и отображения в UI): 5% начисляется ТОЛЬКО на сумму, фактически оплаченную **наличными** (на списанные бонусы и оплаты через Kaspi QR/Red/Рассрочку бонусы не начисляются, но старые бонусы списать можно).
- **Регистрация:** При входе по телефону ищем контрагента в МС. Если найден — привязываем `moyskladCounterpartyId`. Если не найден — создаём пользователя только на сайте (`bonusBalance: 0`), **НЕ создавая контрагента в МС**.
- **Рейтинг ТОП:** Сортировка по `ratingTotalSpent` (сумма наличных покупок за вычетом возвратов и бонусов). Публично выводить только Имя и первую букву фамилии (например, «Алексей К.»).

---

## 6. Специфичные экраны и компоненты
1. **Каталог:** Фильтр «В наличии» включен по умолчанию. Умный фильтр размеров: при выборе категории `shoes` показывать только размеры `36–46`, при выборе `clothes` — только `XS–XXL`.
2. **Конструктор сетов 2.0:** 4 категории (`Верх`, `Низ`, `Обувь`, `Аксессуары`). Сборка на бетонном фоне, авто-раскладка, перетаскивание/масштабирование, замена одной вещи без сброса сета, сохранение в ЛК/localStorage. При нажатии «Купить сет» открывается модалка выбора размеров по каждой вещи (с проверкой остатков); в корзину товары добавляются **как отдельные позиции**, а не единый товар «Сет».
3. **Универсальный компонент `<EmptyState />`:** Обязательно реализовать единый минималистичный компонент для всех 8 состояний:
   - Пустая корзина («Корзина пуста. Добавь товары, которые тебе понравились» -> «Перейти в каталог»)
   - Пустое избранное («Здесь пока ничего нет. Сохраняй понравившиеся вещи» -> «Смотреть товары»)
   - Ничего не найдено («По вашему запросу ничего не найдено» -> «Сбросить фильтры»)
   - Нет истории заказов («Ты ещё не оформлял заказы» -> «Перейти в каталог»)
   - Товар/размер закончился («Этот размер сейчас недоступен» -> «Запросить размер»)
   - Ошибка загрузки («Не удалось загрузить данные. Попробуйте ещё раз» -> «Повторить»)
   - 404 («Такой страницы больше нет или ссылка неверная» -> «На главную»)
   - 500/503 («Возникла техническая проблема. Попробуйте немного позже» -> «Повторить»)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
