export async function sendTelegramMessage(chatId: string, message: string, replyMarkup?: object) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token || !chatId) throw new Error('Telegram credentials are missing')
  const result = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      reply_markup: replyMarkup,
      link_preview_options: { is_disabled: true },
    }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => {
    throw new Error('Telegram request failed')
  })
  const body = await result.json().catch(() => null)
  if (!result.ok || body?.ok !== true)
    throw new Error('Telegram sendMessage failed (' + result.status + ')')
}
