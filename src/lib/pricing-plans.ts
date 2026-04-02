// RelancePro Africa - Plans d'abonnement pour le marché africain
// Tarification en FCFA/GNF

export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  price: {
    monthly: number;
    yearly: number;
  };
  currency: string;
  features: string[];
  popular?: boolean;
  limits: {
    clients: number; // -1 = illimité
    reminders: number; // -1 = illimité
    teamMembers: number; // -1 = illimité
    sms: number; // -1 = illimité
  };
  channels: string[];
  support: string;
  cta: string;
  ctaLink: string;
}

export const PRICING_PLANS: Record<string, PricingPlan> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    description: 'Pour les freelances et petites entreprises qui débutent',
    price: {
      monthly: 15000, // FCFA
      yearly: 150000, // 2 mois gratuits
    },
    currency: 'FCFA',
    features: [
      '50 clients maximum',
      '100 relances/mois',
      'Email uniquement',
      'Rapports basiques',
      'Support email',
      'Historique 30 jours',
    ],
    limits: {
      clients: 50,
      reminders: 100,
      teamMembers: 1,
      sms: 0,
    },
    channels: ['email'],
    support: 'Email (48h)',
    cta: 'Commencer',
    ctaLink: '/register?plan=starter',
  },
  business: {
    id: 'business',
    name: 'Business',
    description: 'Pour les PME en croissance qui veulent se développer',
    price: {
      monthly: 45000,
      yearly: 450000, // 2 mois gratuits
    },
    currency: 'FCFA',
    features: [
      '500 clients',
      '1000 relances/mois',
      'Email + SMS + WhatsApp',
      'Rapports avancés',
      'Portal client',
      'Équipe (5 membres)',
      'Support prioritaire',
      'Prédictions IA',
      'Historique 1 an',
    ],
    popular: true,
    limits: {
      clients: 500,
      reminders: 1000,
      teamMembers: 5,
      sms: 500,
    },
    channels: ['email', 'sms', 'whatsapp'],
    support: 'Prioritaire (4h)',
    cta: 'Essai gratuit 14 jours',
    ctaLink: '/register?plan=business',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Pour les grandes entreprises avec des besoins avancés',
    price: {
      monthly: 150000,
      yearly: 1500000, // 2 mois gratuits
    },
    currency: 'FCFA',
    features: [
      'Clients illimités',
      'Relances illimitées',
      'Tous canaux + Voix',
      'API complète',
      'Intégrations comptables',
      'Équipe illimitée',
      'Account manager dédié',
      'SLA 99.9%',
      'Historique illimité',
      'Formation personnalisée',
    ],
    limits: {
      clients: -1, // illimité
      reminders: -1,
      teamMembers: -1,
      sms: -1,
    },
    channels: ['email', 'sms', 'whatsapp', 'voice'],
    support: 'Dédié (1h)',
    cta: 'Nous contacter',
    ctaLink: '/register?plan=enterprise',
  },
};

// Fonction utilitaire pour formater le prix
export function formatPrice(price: number, currency: string = 'FCFA'): string {
  return new Intl.NumberFormat('fr-FR').format(price) + ' ' + currency;
}

// Fonction pour calculer l'économie annuelle
export function calculateSavings(monthlyPrice: number, yearlyPrice: number): {
  amount: number;
  percentage: number;
  monthsFree: number;
} {
  const monthlyTotal = monthlyPrice * 12;
  const savings = monthlyTotal - yearlyPrice;
  const percentage = Math.round((savings / monthlyTotal) * 100);
  const monthsFree = Math.round(savings / monthlyPrice);

  return {
    amount: savings,
    percentage,
    monthsFree,
  };
}

// Fonction pour obtenir les limites d'un plan
export function getPlanLimits(planId: string) {
  const plan = PRICING_PLANS[planId];
  if (!plan) return null;
  return plan.limits;
}

// Fonction pour vérifier si une fonctionnalité est disponible dans un plan
export function hasFeature(planId: string, feature: string): boolean {
  const plan = PRICING_PLANS[planId];
  if (!plan) return false;

  switch (feature) {
    case 'sms':
      return plan.limits.sms !== 0;
    case 'whatsapp':
      return plan.channels.includes('whatsapp');
    case 'voice':
      return plan.channels.includes('voice');
    case 'api':
      return planId === 'enterprise';
    case 'integrations':
      return planId === 'enterprise';
    case 'team':
      return plan.limits.teamMembers > 1;
    case 'portal':
      return planId !== 'starter';
    case 'predictions':
      return planId !== 'starter';
    default:
      return false;
  }
}

// Données de comparaison pour le tableau
export const COMPARISON_FEATURES = [
  {
    category: 'Clients & Relances',
    features: [
      { name: 'Clients', starter: '50', business: '500', enterprise: 'Illimité' },
      { name: 'Relances/mois', starter: '100', business: '1 000', enterprise: 'Illimité' },
      { name: 'Historique', starter: '30 jours', business: '1 an', enterprise: 'Illimité' },
    ],
  },
  {
    category: 'Canaux de communication',
    features: [
      { name: 'Email', starter: true, business: true, enterprise: true },
      { name: 'SMS', starter: false, business: '500 inclus', enterprise: 'Illimité' },
      { name: 'WhatsApp', starter: false, business: true, enterprise: true },
      { name: 'Appels vocaux', starter: false, business: false, enterprise: true },
    ],
  },
  {
    category: 'Fonctionnalités',
    features: [
      { name: 'Rapports basiques', starter: true, business: true, enterprise: true },
      { name: 'Rapports avancés', starter: false, business: true, enterprise: true },
      { name: 'Prédictions IA', starter: false, business: true, enterprise: true },
      { name: 'Portal client', starter: false, business: true, enterprise: true },
      { name: 'API', starter: false, business: false, enterprise: true },
      { name: 'Intégrations comptables', starter: false, business: false, enterprise: true },
    ],
  },
  {
    category: 'Équipe & Support',
    features: [
      { name: 'Membres équipe', starter: '1', business: '5', enterprise: 'Illimité' },
      { name: 'Support email', starter: true, business: true, enterprise: true },
      { name: 'Support prioritaire', starter: false, business: true, enterprise: true },
      { name: 'Account manager', starter: false, business: false, enterprise: true },
      { name: 'SLA garanti', starter: false, business: false, enterprise: '99.9%' },
      { name: 'Formation personnalisée', starter: false, business: false, enterprise: true },
    ],
  },
];

// FAQ sur les abonnements
export const PRICING_FAQ = [
  {
    question: 'Puis-je changer de plan à tout moment ?',
    answer: 'Oui, vous pouvez upgrader ou downgrader votre abonnement à tout moment. En cas d\'upgrade, la différence est calculée au prorata. En cas de downgrade, le nouveau tarif s\'applique à la prochaine période de facturation.',
  },
  {
    question: 'Quels modes de paiement acceptez-vous ?',
    answer: 'Nous acceptons les paiements par carte bancaire, Mobile Money (Orange Money, MTN, Wave), et virement bancaire via Paystack. Tous les paiements sont sécurisés.',
  },
  {
    question: 'Y a-t-il un engagement ?',
    answer: 'Non, tous nos abonnements sont sans engagement. Vous pouvez annuler à tout moment. L\'accès reste actif jusqu\'à la fin de la période payée.',
  },
  {
    question: 'Comment fonctionne l\'essai gratuit ?',
    answer: 'L\'essai gratuit de 14 jours vous donne accès à toutes les fonctionnalités du plan Business, sans carte bancaire. À la fin de l\'essai, vous pouvez choisir un plan ou continuer avec le plan gratuit limité.',
  },
  {
    question: 'Que se passe-t-il si je dépasse les limites de mon plan ?',
    answer: 'Nous vous notifions lorsque vous approchez des limites. Une fois atteintes, vous pouvez upgrader votre plan ou acheter des crédits supplémentaires pour les relances.',
  },
  {
    question: 'Les prix sont-ils en FCFA ou GNF ?',
    answer: 'Les prix sont affichés en FCFA (Franc CFA) pour l\'Afrique de l\'Ouest et en GNF (Franc Guinéen) pour la Guinée. Le taux de conversion est automatiquement appliqué selon votre localisation.',
  },
  {
    question: 'Proposez-vous des remises pour les ONG ou associations ?',
    answer: 'Oui, nous offrons 20% de réduction pour les ONG, associations à but non lucratif et entreprises sociales. Contactez-nous pour en bénéficier.',
  },
  {
    question: 'Mes données sont-elles sécurisées ?',
    answer: 'Absolument. Toutes les données sont chiffrées en transit et au repos. Nous respectons les normes RGPD et les réglementations locales de protection des données.',
  },
];
