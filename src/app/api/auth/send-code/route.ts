import { sendPhoneCode } from '@/app/(frontend)/_shop/otp'

export async function POST(request: Request) {
  try {
    return await sendPhoneCode(request)
  } catch {
    return Response.json({ error: 'Не удалось отправить код.' }, { status: 503 })
  }
}
