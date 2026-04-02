#!/bin/bash
# =====================================================
# RelancePro Africa - Déploiement Vercel + Neon (GRATUIT)
# =====================================================

set -e

echo "🚀 Déploiement RelancePro Africa - Stack Gratuite"
echo "=================================================="

# Couleurs pour le terminal
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonction pour afficher les étapes
step() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}▶ $1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

# Étape 1: Vérifier les prérequis
step "1. Vérification des prérequis"

echo ""
echo "Vérification de Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "  ${GREEN}✓ Node.js installé: $NODE_VERSION${NC}"
else
    echo -e "  ${RED}✗ Node.js non installé. Installez-le depuis https://nodejs.org${NC}"
    exit 1
fi

echo "Vérification de npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo -e "  ${GREEN}✓ npm installé: $NPM_VERSION${NC}"
else
    echo -e "  ${RED}✗ npm non installé${NC}"
    exit 1
fi

echo "Vérification de Vercel CLI..."
if command -n vercel &> /dev/null; then
    VERCEL_VERSION=$(vercel -v 2>/dev/null || echo "installé")
    echo -e "  ${GREEN}✓ Vercel CLI installé${NC}"
else
    echo -e "  ${YELLOW}! Vercel CLI non installé. Installation...${NC}"
    npm install -g vercel
    echo -e "  ${GREEN}✓ Vercel CLI installé${NC}"
fi

# Étape 2: Configuration Neon (PostgreSQL gratuit)
step "2. Configuration de la base de données Neon (GRATUIT)"

echo ""
echo -e "${YELLOW}ℹ Neon offre 0.5 GB de PostgreSQL gratuit${NC}"
echo ""
echo "📋 Étapes pour créer votre base Neon:"
echo "   1. Allez sur https://neon.tech"
echo "   2. Créez un compte gratuit"
echo "   3. Créez un nouveau projet: 'relancepro-africa'"
echo "   4. Copiez l'URL de connexion fournie"
echo ""
echo "   Format: postgresql://username:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
echo ""

read -p "Collez votre URL Neon DATABASE_URL: " DATABASE_URL

if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}✗ URL de base de données requise${NC}"
    exit 1
fi

# Étape 3: Créer le fichier .env.production
step "3. Configuration des variables d'environnement"

ENV_FILE=".env.production"

cat > $ENV_FILE << EOF
# =====================================================
# RelancePro Africa - Configuration Production
# =====================================================

# Base de données Neon (PostgreSQL gratuit)
DATABASE_URL="${DATABASE_URL}"
DIRECT_DATABASE_URL="${DATABASE_URL}"

# NextAuth (générez une clé secrète aléatoire)
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="https://VOTRE-DOMAIN-VERCEL.vercel.app"

# Paystack (créez un compte sur https://paystack.com)
PAYSTACK_SECRET_KEY="sk_live_VOTRE_CLE_SECRETE"
PAYSTACK_PUBLIC_KEY="pk_live_VOTRE_CLE_PUBLIQUE"

# Resend pour les emails (gratuit: 3000 emails/mois)
RESEND_API_KEY="re_VOTRE_CLE_RESEND"

# WhatsApp Business API (via Whapi.cloud)
WHAPI_API_KEY="VOTRE_CLE_WHAPI"
WHAPI_WEBHOOK_SECRET="VOTRE_SECRET_WEBHOOK"

# Twilio pour SMS (optionnel - pay per use)
TWILIO_ACCOUNT_SID="VOTRE_ACCOUNT_SID"
TWILIO_AUTH_TOKEN="VOTRE_AUTH_TOKEN"
TWILIO_PHONE_NUMBER="VOTRE_NUMERO"

# Sentry pour le monitoring (gratuit: 5000 événements/mois)
NEXT_PUBLIC_SENTRY_DSN="VOTRE_SENTRY_DSN"
SENTRY_ORG="votre-org"
SENTRY_PROJECT="relancepro-africa"

# Application
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://VOTRE-DOMAIN-VERCEL.vercel.app"
NEXT_PUBLIC_APP_NAME="RelancePro Africa"

# Limites du plan gratuit
MAX_CLIENTS_FREE=50
MAX_REMINDERS_FREE=100
EOF

echo -e "${GREEN}✓ Fichier .env.production créé${NC}"
echo ""
echo -e "${YELLOW}⚠ IMPORTANT: Éditez .env.production avec vos vraies clés API${NC}"

# Étape 4: Déploiement sur Vercel
step "4. Déploiement sur Vercel (GRATUIT)"

echo ""
echo "📋 Étapes de déploiement Vercel:"
echo ""
echo "   Option A - Via GitHub (recommandé):"
echo "   1. Poussez le code sur GitHub"
echo "   2. Allez sur https://vercel.com"
echo "   3. Importez votre repository"
echo "   4. Configurez les variables d'environnement"
echo "   5. Déployez!"
echo ""
echo "   Option B - Via CLI:"
echo "   1. Exécutez: vercel login"
echo "   2. Exécutez: vercel --prod"
echo ""

read -p "Voulez-vous déployer maintenant via CLI? (y/n): " DEPLOY_CHOICE

if [ "$DEPLOY_CHOICE" = "y" ] || [ "$DEPLOY_CHOICE" = "Y" ]; then
    echo ""
    echo "Connexion à Vercel..."
    vercel login
    
    echo ""
    echo "Déploiement en production..."
    vercel --prod
fi

# Étape 5: Migration de la base de données
step "5. Migration de la base de données Neon"

echo ""
echo "Génération du client Prisma..."
npx prisma generate

echo ""
echo "Création des tables dans Neon..."
echo -e "${YELLOW}⚠ Cela va créer toutes les tables dans votre base Neon${NC}"
read -p "Continuer? (y/n): " MIGRATE_CHOICE

if [ "$MIGRATE_CHOICE" = "y" ] || [ "$MIGRATE_CHOICE" = "Y" ]; then
    npx prisma db push
    echo -e "${GREEN}✓ Base de données créée avec succès!${NC}"
fi

# Résumé final
step "✅ Déploiement terminé!"

echo ""
echo -e "${GREEN}🎉 RelancePro Africa est maintenant déployé!${NC}"
echo ""
echo "📊 Résumé des services gratuits configurés:"
echo ""
echo "   ┌─────────────────┬──────────────────────────────────────┐"
echo "   │ Service         │ Plan Gratuit                          │"
echo "   ├─────────────────┼──────────────────────────────────────┤"
echo "   │ Vercel          │ Déploiement illimité                  │"
echo "   │ Neon (PostgreSQL)│ 0.5 GB stockage                      │"
echo "   │ Resend          │ 3 000 emails/mois                     │"
echo "   │ Sentry          │ 5 000 événements/mois                 │"
echo "   │ Paystack        │ Transactions (frais par transaction) │"
echo "   └─────────────────┴──────────────────────────────────────┘"
echo ""
echo "🔗 Prochaines étapes:"
echo "   1. Configurez vos webhooks Paystack dans le dashboard"
echo "   2. Testez les inscriptions utilisateurs"
echo "   3. Configurez les emails Resend"
echo ""
echo "📚 Documentation: /docs/DEPLOYMENT.md"
echo ""
