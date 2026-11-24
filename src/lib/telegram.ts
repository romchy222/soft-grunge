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
  }).catch((error: unknown) => {
    const reason = error instanceof Error ? error.message.slice(0, 200) : 'network error'
    throw new Error('Telegram request failed: ' + reason)
  })
  const body = (await result.json().catch(() => null)) as
    | { ok?: boolean; description?: string; error_code?: number; parameters?: { retry_after?: number } }
    | null
  if (!result.ok || body?.ok !== true) {
    const reason = body?.description?.slice(0, 240) || 'Telegram вернул пустой ответ'
    const retryAfter = body?.parameters?.retry_after
    throw new Error(
      `Telegram sendMessage failed (${body?.error_code ?? result.status}): ${reason}${retryAfter ? `; retry after ${retryAfter}s` : ''}`,
    )
  }
}
