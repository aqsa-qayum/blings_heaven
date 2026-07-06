import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  console.warn('STRIPE_SECRET_KEY is not set. Stripe payments will not work.');
}

export const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export interface CreatePaymentIntentData {
  amount: number;
  currency?: string;
  customerEmail: string;
  orderNumber: string;
  metadata?: Record<string, string>;
}

// Your Stripe account is configured for Poland (PLN)
// Minimum charge: 200 grosz (2.00 PLN)
// PKR to PLN conversion rate: approximately 1 PLN = 70 PKR

export async function createPaymentIntent(data: CreatePaymentIntentData): Promise<{
  clientSecret: string;
  paymentIntentId: string;
} | null> {
  if (!stripe) {
    console.error('Stripe is not configured');
    return null;
  }

  try {
    // Convert PKR to PLN grosz (smallest unit)
    // Rate: 1 PLN ≈ 70 PKR, so PKR / 70 = PLN, then * 100 for grosz
    // For PKR amount, divide by 0.70 to get grosz
    let amountInGrosze = Math.round(data.amount / 0.70);
    
    // Ensure minimum of 200 grosz (2.00 PLN) is met
    if (amountInGrosze < 200) {
      amountInGrosze = 200;
    }
    
    console.log(`Creating payment intent: PKR ${data.amount} -> ${amountInGrosze} grosz (${amountInGrosze / 100} PLN)`);
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInGrosze,
      currency: 'pln', // Use PLN since your Stripe account is configured for Poland
      metadata: {
        orderNumber: data.orderNumber,
        customerEmail: data.customerEmail,
        originalAmountPKR: data.amount.toString(),
        ...data.metadata,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret!,
      paymentIntentId: paymentIntent.id,
    };
  } catch (error) {
    console.error('Failed to create payment intent:', error);
    return null;
  }
}

export async function confirmPaymentIntent(paymentIntentId: string): Promise<boolean> {
  if (!stripe) {
    return false;
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return paymentIntent.status === 'succeeded';
  } catch (error) {
    console.error('Failed to confirm payment intent:', error);
    return false;
  }
}

export async function getPaymentIntentStatus(paymentIntentId: string): Promise<string | null> {
  if (!stripe) {
    return null;
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return paymentIntent.status;
  } catch (error) {
    console.error('Failed to get payment intent status:', error);
    return null;
  }
}
