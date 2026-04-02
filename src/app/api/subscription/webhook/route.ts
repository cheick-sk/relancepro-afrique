import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { calculateSubscriptionEnd } from '@/lib/services/paystack';
import { logger } from '@/lib/logger';

// Configuration Paystack
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

// Types pour les événements Paystack
interface PaystackWebhookEvent {
  event: string;
  data: {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    message: string | null;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    channel: string;
    currency: string;
    ip_address: string;
    metadata: {
      userId: string;
      planId: string;
      interval: 'monthly' | 'yearly';
      planName: string;
    };
    customer: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
      customer_code: string;
    };
    subscription?: {
      id: number;
      subscription_code: string;
      email_token: string;
      amount: number;
      currency: string;
      plan: {
        id: number;
        name: string;
        amount: number;
      };
      next_payment_date: string;
    };
  };
}

// Vérifier la signature du webhook
function verifyWebhookSignature(payload: string, signature: string): boolean {
  if (!PAYSTACK_SECRET_KEY) {
    logger.warn('PAYSTACK', 'Paystack not configured - skipping signature verification');
    return true; // Mode démo
  }

  const expectedSignature = crypto
    .createHmac('sha512', PAYSTACK_SECRET_KEY)
    .update(payload)
    .digest('hex');

  return signature === expectedSignature;
}

// Activer l'abonnement d'un utilisateur
async function activateSubscription(
  userId: string,
  planId: string,
  interval: 'monthly' | 'yearly',
  subscriptionCode?: string,
  paystackCustomerId?: string
) {
  const startDate = new Date();
  const endDate = calculateSubscriptionEnd(startDate, interval);

  // Mettre à jour le profil utilisateur
  const profile = await db.profile.update({
    where: { id: userId },
    data: {
      subscriptionStatus: 'active',
      subscriptionPlan: planId,
      subscriptionEnd: endDate,
      paystackSubId: subscriptionCode,
      paystackCustomerId: paystackCustomerId,
      // Mettre à jour les limites selon le plan
      clientsLimit: interval === 'yearly' ? 10000 : 5000, // Bonus annuel
      remindersLimit: 10000,
    },
  });

  // Créer une notification
  await db.notification.create({
    data: {
      profileId: userId,
      type: 'success',
      title: 'Abonnement activé',
      message: `Votre abonnement ${planId} a été activé avec succès. Il expire le ${endDate.toLocaleDateString('fr-FR')}.`,
    },
  });

  return profile;
}

// Désactiver l'abonnement
async function deactivateSubscription(userId: string, reason: string) {
  await db.profile.update({
    where: { id: userId },
    data: {
      subscriptionStatus: 'expired',
      subscriptionEnd: new Date(),
    },
  });

  // Créer une notification
  await db.notification.create({
    data: {
      profileId: userId,
      type: 'warning',
      title: 'Abonnement expiré',
      message: `Votre abonnement a été désactivé: ${reason}`,
    },
  });
}

// Notifier l'utilisateur d'un échec de paiement
async function notifyPaymentFailure(userId: string, amount: number, reason: string) {
  await db.notification.create({
    data: {
      profileId: userId,
      type: 'error',
      title: 'Échec de paiement',
      message: `Le paiement de ${amount / 100} FCFA a échoué: ${reason}`,
      actionUrl: '/dashboard/subscription',
      actionLabel: 'Réessayer',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    // Récupérer le corps de la requête
    const payload = await request.text();
    const signature = request.headers.get('x-paystack-signature') || '';

    // Vérifier la signature
    if (!verifyWebhookSignature(payload, signature)) {
      logger.error('PAYSTACK', 'Invalid webhook signature');
      return NextResponse.json(
        { error: 'Signature invalide' },
        { status: 401 }
      );
    }

    // Parser l'événement
    const event: PaystackWebhookEvent = JSON.parse(payload);
    logger.webhook('paystack', `Received event: ${event.event}`);

    // Traiter selon le type d'événement
    switch (event.event) {
      case 'charge.success':
        await handleChargeSuccess(event);
        break;

      case 'invoice.paid':
        await handleInvoicePaid(event);
        break;

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event);
        break;

      case 'subscription.create':
        await handleSubscriptionCreated(event);
        break;

      case 'subscription.cancelled':
        await handleSubscriptionCancelled(event);
        break;

      case 'subscription.disable':
        await handleSubscriptionDisabled(event);
        break;

      case 'subscription.expiring_cards':
        await handleSubscriptionExpiringCards(event);
        break;

      default:
        logger.debug('PAYSTACK', `Unhandled event: ${event.event}`);
    }

    // Toujours retourner 200 pour confirmer la réception
    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error('PAYSTACK', 'Webhook processing error', error);
    // Retourner 200 même en cas d'erreur pour éviter les retries
    return NextResponse.json({ received: true, error: 'Processing error' });
  }
}

// Paiement réussi (one-time)
async function handleChargeSuccess(event: PaystackWebhookEvent) {
  const { data } = event;
  const { reference, amount, metadata, customer, paid_at } = data;

  if (!metadata?.userId || !metadata?.planId) {
    logger.error('PAYSTACK', 'Missing metadata in charge.success event');
    return;
  }

  // Vérifier si le paiement existe déjà
  const existingPayment = await db.payment.findUnique({
    where: { paystackRef: reference },
  });

  if (!existingPayment) {
    logger.warn('PAYSTACK', `Payment not found for reference: ${reference}`);
    return;
  }

  // Mettre à jour le statut du paiement
  await db.payment.update({
    where: { paystackRef: reference },
    data: {
      status: 'success',
      paystackTransId: String(data.id),
      paidAt: new Date(paid_at),
    },
  });

  // Activer l'abonnement
  await activateSubscription(
    metadata.userId,
    metadata.planId,
    metadata.interval || 'monthly',
    undefined,
    customer.customer_code
  );

  // Journal d'audit
  await db.auditLog.create({
    data: {
      profileId: metadata.userId,
      action: 'subscription.payment_success',
      entityType: 'payment',
      entityId: reference,
      details: JSON.stringify({
        amount: amount / 100,
        currency: data.currency,
        planId: metadata.planId,
        interval: metadata.interval,
      }),
      status: 'success',
    },
  });

  logger.info('PAYSTACK', `Subscription activated for user ${metadata.userId}, plan: ${metadata.planId}`);
}

// Facture payée (subscription renewal)
async function handleInvoicePaid(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata, subscription, amount, paid_at } = data;

  if (!metadata?.userId) {
    logger.error('PAYSTACK', 'Missing userId in invoice.paid event');
    return;
  }

  // Renouveler l'abonnement
  const interval = metadata.interval || 'monthly';
  const planId = metadata.planId || 'business';

  await activateSubscription(
    metadata.userId,
    planId,
    interval,
    subscription?.subscription_code,
    data.customer?.customer_code
  );

  // Créer une entrée de paiement pour le renouvellement
  await db.payment.create({
    data: {
      profileId: metadata.userId,
      paystackRef: `renewal_${Date.now()}_${metadata.userId}`,
      paystackTransId: String(data.id),
      amount: amount / 100,
      currency: data.currency || 'FCFA',
      status: 'success',
      plan: planId,
      paidAt: new Date(paid_at),
    },
  });

  // Journal d'audit
  await db.auditLog.create({
    data: {
      profileId: metadata.userId,
      action: 'subscription.renewed',
      entityType: 'subscription',
      details: JSON.stringify({
        amount: amount / 100,
        planId,
        interval,
        subscriptionCode: subscription?.subscription_code,
      }),
      status: 'success',
    },
  });

  logger.info('PAYSTACK', `Subscription renewed for user ${metadata.userId}`);
}

// Échec de paiement
async function handleInvoicePaymentFailed(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata, amount, gateway_response } = data;

  if (!metadata?.userId) {
    logger.error('PAYSTACK', 'Missing userId in invoice.payment_failed event');
    return;
  }

  // Notifier l'utilisateur
  await notifyPaymentFailure(
    metadata.userId,
    amount,
    gateway_response || 'Raison inconnue'
  );

  // Journal d'audit
  await db.auditLog.create({
    data: {
      profileId: metadata.userId,
      action: 'subscription.payment_failed',
      entityType: 'payment',
      details: JSON.stringify({
        amount: amount / 100,
        reason: gateway_response,
      }),
      status: 'failed',
    },
  });

  logger.warn('PAYSTACK', `Payment failed for user ${metadata.userId}: ${gateway_response}`);
}

// Abonnement créé
async function handleSubscriptionCreated(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata, subscription } = data;

  if (!metadata?.userId || !subscription) {
    return;
  }

  // Mettre à jour l'ID d'abonnement Paystack
  await db.profile.update({
    where: { id: metadata.userId },
    data: {
      paystackSubId: subscription.subscription_code,
    },
  });

  logger.info('PAYSTACK', `Paystack subscription created: ${subscription.subscription_code}`);
}

// Abonnement annulé
async function handleSubscriptionCancelled(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata } = data;

  if (!metadata?.userId) {
    logger.error('PAYSTACK', 'Missing userId in subscription.cancelled event');
    return;
  }

  // L'abonnement reste actif jusqu'à la fin de la période payée
  // On notifie juste l'utilisateur
  await db.notification.create({
    data: {
      profileId: metadata.userId,
      type: 'warning',
      title: 'Abonnement annulé',
      message: 'Votre abonnement a été annulé. Vous aurez accès jusqu\'à la fin de la période payée.',
    },
  });

  // Journal d'audit
  await db.auditLog.create({
    data: {
      profileId: metadata.userId,
      action: 'subscription.cancelled',
      entityType: 'subscription',
      status: 'success',
    },
  });

  logger.info('PAYSTACK', `Subscription cancelled for user ${metadata.userId}`);
}

// Abonnement désactivé (fin de période)
async function handleSubscriptionDisabled(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata } = data;

  if (!metadata?.userId) {
    logger.error('PAYSTACK', 'Missing userId in subscription.disable event');
    return;
  }

  // Désactiver l'abonnement
  await deactivateSubscription(
    metadata.userId,
    'Fin de la période d\'abonnement'
  );

  // Journal d'audit
  await db.auditLog.create({
    data: {
      profileId: metadata.userId,
      action: 'subscription.disabled',
      entityType: 'subscription',
      status: 'success',
    },
  });

  logger.info('PAYSTACK', `Subscription disabled for user ${metadata.userId}`);
}

// Carte qui expire bientôt
async function handleSubscriptionExpiringCards(event: PaystackWebhookEvent) {
  const { data } = event;
  const { metadata, customer } = data;

  if (!metadata?.userId) {
    return;
  }

  // Notifier l'utilisateur
  await db.notification.create({
    data: {
      profileId: metadata.userId,
      type: 'warning',
      title: 'Carte bientôt expirée',
      message: 'Votre carte de paiement expire bientôt. Mettez à jour vos informations de paiement pour éviter toute interruption.',
      actionUrl: '/dashboard/subscription',
      actionLabel: 'Mettre à jour',
    },
  });

  logger.info('PAYSTACK', `Expiring card notification sent for user ${metadata.userId}`);
}

// GET pour vérifier que le webhook est accessible
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Paystack webhook endpoint is active',
    timestamp: new Date().toISOString(),
  });
}
