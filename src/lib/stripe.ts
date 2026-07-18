import Stripe from 'stripe'
import { getConfig } from '../config.js'

let _stripe: Stripe | null = null

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(getConfig().stripe.secretKey)
  }
  return _stripe
}

export function setStripeForTest(instance: Stripe): void {
  _stripe = instance
}

export async function createCheckoutSession(analysisId: string, customerEmail: string) {
  const { stripe } = getConfig()
  return getStripe().checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: stripe.priceId
      ? [{ price: stripe.priceId, quantity: 1 }]
      : [{ price_data: {
          currency: 'usd',
          product_data: { name: 'Analisis de documento' },
          unit_amount: 700,
        }, quantity: 1 }],
    customer_email: customerEmail,
    metadata: { analysis_id: analysisId },
    success_url: `${stripe.successUrl}?analysis_id=${analysisId}`,
    cancel_url: stripe.cancelUrl,
  })
}

export async function createSubscriptionSession(customerEmail: string) {
  const { stripe, subscription } = getConfig()
  const session = await getStripe().checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: subscription.priceId
      ? [{ price: subscription.priceId, quantity: 1 }]
      : [{
          price_data: {
            currency: subscription.currency,
            product_data: { name: 'ConSentido - Suscripcion mensual' },
            unit_amount: subscription.amount,
            recurring: { interval: 'month' },
          },
          quantity: 1,
        }],
    customer_email: customerEmail,
    success_url: `${stripe.successUrl}?subscribed=1`,
    cancel_url: stripe.cancelUrl,
  })
  return session
}
