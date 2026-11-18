export function whatsappOtpConfig() {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  const template = process.env.WHATSAPP_OTP_TEMPLATE?.trim()
  const language = process.env.WHATSAPP_OTP_LANGUAGE?.trim() || 'ru'
  const version = process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || 'v27.0'
  if (
    !token ||
    !phoneNumberId ||
    !/^\d+$/.test(phoneNumberId) ||
    !template ||
    !/^[a-z0-9_]+$/.test(template) ||
    !/^v\d+\.\d+$/.test(version)
  )
    return null
  return { token, phoneNumberId, template, language, version }
}

export async function sendWhatsAppCode(
  config: NonNullable<ReturnType<typeof whatsappOtpConfig>>,
  phone: string,
  code: string,
) {
  const response = await fetch(
    `https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone.slice(1),
        type: 'template',
        template: {
          name: config.template,
          language: { code: config.language },
          components: [
            { type: 'body', parameters: [{ type: 'text', text: code }] },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [{ type: 'text', text: code }],
            },
          ],
        },
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    },
  )
  if (!response.ok) throw new Error('WhatsApp Cloud API returned ' + response.status)
  const result = await response.json()
  if (!result.messages?.[0]?.id) throw new Error('WhatsApp Cloud API did not accept the message')
}
