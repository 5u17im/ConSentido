import 'node:process'
import { config as loadDotenv } from 'dotenv'

loadDotenv()

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback
}

function buildConfig() {
  return {
    env: optional('NODE_ENV', 'development'),
  port: Number(optional('PORT', '3000')),
  dbUrl: optional('DB_URL', 'sqlite://./data/app.db'),

  ai: {
    apiKey: required('AI_API_KEY', ''),
    model: optional('AI_MODEL', 'meta/llama-3.1-8b-instruct'),
    baseUrl: optional('AI_BASE_URL', 'https://integrate.api.nvidia.com/v1'),
    maxInputChars: Number(optional('AI_MAX_INPUT_CHARS', '8000')),
  },

  stripe: {
    secretKey: required('STRIPE_SECRET_KEY', ''),
    webhookSecret: required('STRIPE_WEBHOOK_SECRET', ''),
    priceId: optional('STRIPE_PRICE_ID', ''),
    successUrl: optional('STRIPE_SUCCESS_URL', 'http://localhost:3000/result'),
    cancelUrl: optional('STRIPE_CANCEL_URL', 'http://localhost:3000/'),
  },

  email: {
    from: optional('EMAIL_FROM', 'no-reply@decodifica.tu'),
    smtpHost: optional('SMTP_HOST', ''),
    smtpPort: Number(optional('SMTP_PORT', '587')),
    smtpUser: optional('SMTP_USER', ''),
    smtpPass: optional('SMTP_PASS', ''),
  },

  auth: {
    otpTtlSeconds: Number(optional('OTP_TTL_SECONDS', '600')),
    sessionSecret: required('SESSION_SECRET', ''),
    sessionTtlSeconds: Number(optional('SESSION_TTL_SECONDS', '2592000')),
  },

  rateLimit: {
    windowMs: Number(optional('RATE_LIMIT_WINDOW_MS', '60000')),
    maxPerIp: Number(optional('RATE_LIMIT_MAX_PER_IP', '30')),
    maxPerUser: Number(optional('RATE_LIMIT_MAX_PER_USER', '20')),
  },

  freeLimit: Number(optional('FREE_LIMIT', '3')),
  alertWindowDays: Number(optional('ALERT_WINDOW_DAYS', '14')),
  subscription: {
    amount: Number(optional('SUBSCRIPTION_AMOUNT', '17000')),
    currency: optional('SUBSCRIPTION_CURRENCY', 'ars'),
    priceId: optional('SUBSCRIPTION_PRICE_ID', ''),
  },
  }
}

export type AppConfig = ReturnType<typeof buildConfig>

let _config: AppConfig | null = null

export function getConfig(): AppConfig {
  if (!_config) _config = buildConfig()
  return _config
}

export const config = new Proxy({} as AppConfig, {
  get(_t, prop) {
    return getConfig()[prop as keyof AppConfig]
  },
})
