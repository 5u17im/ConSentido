import { getConfig } from '../config.js'

export async function sendOtpEmail(to: string, code: string): Promise<void> {
  const { email, env } = getConfig()
  const subject = 'Tu codigo de acceso a ConSentido'
  const body =
    `Tu codigo de acceso a ConSentido es: ${code}\n` +
    `Expira en 10 minutos.\n\n` +
    `ConSentido - lo que tus documentos no te dicen.\n` +
    `Un producto de Nothing Sense.`

  if (env !== 'production' || !email.smtpHost) {
    console.log(`[dev] OTP for ${to}: ${code}`)
    return
  }

  const auth = email.smtpUser
    ? `Basic ${Buffer.from(`${email.smtpUser}:${email.smtpPass}`).toString('base64')}`
    : undefined

  const request = [
    `From: ${email.from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\n')

  const res = await fetch(`https://${email.smtpHost}:${email.smtpPort}`, {
    method: 'POST',
    headers: auth ? { Authorization: auth } : {},
    body: request,
  })
  if (!res.ok) {
    console.error(`Failed to send OTP email to ${to}: ${res.status}`)
  }
}
