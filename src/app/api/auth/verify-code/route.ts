import { verifyPhoneCode } from '@/app/(frontend)/_shop/otp'

export async function POST(request: Request) {
  try {
    return await verifyPhoneCode(request)
  } catch {
    return Response.json({ error: 'Не удалось войти. Запроси новый код.' }, { status: 503 })
  }
}
