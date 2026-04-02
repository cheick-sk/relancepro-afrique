import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { db } from '@/lib/db';
import { PRICING_PLANS } from '@/lib/pricing-plans';
import { generateReference, calculateSubscriptionEnd } from '@/lib/services/paystack';
import { logger } from '@/lib/logger';

// Configuration Paystack
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

interface CheckoutRequest {
  planId: string;
  interval: 'monthly' | 'yearly';
  callbackUrl?: string;
}

interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

// Créer un client Paystack
async function createPaystackCustomer(email: string, name: string): Promise<string | null> {
  if (!PAYSTACK_SECRET_KEY) {
    logger.warn('PAYSTACK', 'Paystack not configured - using demo mode');
    return null;
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/customer`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        first_name: name.split(' ')[0] || name,
        last_name: name.split(' ').slice(1).join(' ') || '',
      }),
    });

    const data = await response.json();
    
    if (data.status) {
      return data.data.customer_code;
    }
    
    return null;
  } catch (error) {
    logger.error('PAYSTACK', 'Error creating Paystack customer', error);
    return null;
  }
}

// Initialiser une transaction Paystack
async function initializePaystackTransaction(params: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
  customerCode?: string | null;
}): Promise<PaystackInitializeResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    // Mode démo - retourner une URL fictive
    return {
      status: true,
      message: 'Demo mode',
      data: {
        authorization_url: `${params.callbackUrl}?reference=${params.reference}&demo=true`,
        access_code: params.reference,
        reference: params.reference,
      },
    };
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amount * 100, // Paystack utilise les centimes
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
      customer: params.customerCode ? { customer_code: params.customerCode } : undefined,
    }),
  });

  return response.json();
}

// Créer un plan d'abonnement Paystack
async function createPaystackPlan(params: {
  name: string;
  amount: number;
  interval: 'monthly' | 'yearly';
}): Promise<number | null> {
  if (!PAYSTACK_SECRET_KEY) {
    return null;
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/plan`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: params.name,
        amount: params.amount * 100,
        interval: params.interval === 'yearly' ? 'annually' : 'monthly',
        currency: 'XOF', // FCFA
      }),
    });

    const data = await response.json();
    
    if (data.status) {
      return data.data.id;
    }
    
    return null;
  } catch (error) {
    logger.error('PAYSTACK', 'Error creating Paystack plan', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier l'authentification
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      );
    }

    // Parser le corps de la requête
    const body: CheckoutRequest = await request.json();
    const { planId, interval, callbackUrl } = body;

    // Valider le plan
    const plan = PRICING_PLANS[planId];
    if (!plan) {
      return NextResponse.json(
        { error: 'Plan invalide' },
        { status: 400 }
      );
    }

    // Valider l'intervalle
    if (!['monthly', 'yearly'].includes(interval)) {
      return NextResponse.json(
        { error: 'Intervalle invalide' },
        { status: 400 }
      );
    }

    // Récupérer l'utilisateur
    const user = await db.profile.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        paystackCustomerId: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      );
    }

    // Calculer le montant
    const amount = interval === 'yearly' ? plan.price.yearly : plan.price.monthly;

    // Générer une référence unique
    const reference = generateReference();

    // Créer ou récupérer le client Paystack
    let customerCode = user.paystackCustomerId;
    if (!customerCode && PAYSTACK_SECRET_KEY) {
      customerCode = await createPaystackCustomer(
        user.email,
        user.name || 'Client'
      );
      
      if (customerCode) {
        // Sauvegarder le customer ID
        await db.profile.update({
          where: { id: user.id },
          data: { paystackCustomerId: customerCode },
        });
      }
    }

    // URL de callback
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.headers.get('origin') || 'http://localhost:3000';
    const finalCallbackUrl = callbackUrl || `${baseUrl}/dashboard/subscription?success=true`;

    // Métadonnées pour la transaction
    const metadata = {
      userId: user.id,
      planId,
      interval,
      planName: plan.name,
      custom_fields: [
        {
          display_name: 'Plan',
          variable_name: 'plan',
          value: plan.name,
        },
        {
          display_name: 'Intervalle',
          variable_name: 'interval',
          value: interval === 'yearly' ? 'Annuel' : 'Mensuel',
        },
      ],
    };

    // Initialiser la transaction
    const transaction = await initializePaystackTransaction({
      email: user.email,
      amount,
      reference,
      callbackUrl: finalCallbackUrl,
      metadata,
      customerCode,
    });

    if (!transaction.status) {
      return NextResponse.json(
        { error: transaction.message || 'Erreur lors de l\'initialisation du paiement' },
        { status: 500 }
      );
    }

    // Enregistrer la transaction en base
    await db.payment.create({
      data: {
        profileId: user.id,
        paystackRef: reference,
        amount,
        currency: 'FCFA',
        status: 'pending',
        plan: planId,
        metadata: JSON.stringify(metadata),
      },
    });

    // Journal d'audit
    await db.auditLog.create({
      data: {
        profileId: user.id,
        action: 'subscription.checkout_initiated',
        entityType: 'subscription',
        details: JSON.stringify({
          planId,
          interval,
          amount,
          reference,
        }),
        status: 'success',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        authorizationUrl: transaction.data.authorization_url,
        reference: transaction.data.reference,
        accessCode: transaction.data.access_code,
        amount,
        currency: 'FCFA',
        plan: plan.name,
        interval,
      },
    });
  } catch (error) {
    logger.error('PAYSTACK', 'Checkout error', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// Endpoint pour obtenir les détails d'un plan
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const planId = searchParams.get('planId');

  if (planId) {
    const plan = PRICING_PLANS[planId];
    if (!plan) {
      return NextResponse.json(
        { error: 'Plan non trouvé' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      plan: {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        monthlyPrice: plan.price.monthly,
        yearlyPrice: plan.price.yearly,
        currency: plan.currency,
        features: plan.features,
        limits: plan.limits,
      },
    });
  }

  // Retourner tous les plans
  return NextResponse.json({
    plans: Object.values(PRICING_PLANS).map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      monthlyPrice: plan.price.monthly,
      yearlyPrice: plan.price.yearly,
      currency: plan.currency,
      features: plan.features,
      limits: plan.limits,
      popular: plan.popular,
    })),
  });
}
