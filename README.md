# RelancePro Africa 🌍

Plateforme SaaS B2B d'automatisation de relances clients pour les entreprises africaines.

[![CI](https://github.com/cheick-sk/relancepro-afrique/actions/workflows/ci.yml/badge.svg)](https://github.com/cheick-sk/relancepro-afrique/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-533%20passed-brightgreen)](https://github.com/cheick-sk/relancepro-afrique)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.1-black)](https://nextjs.org/)
[![License](https://img.shields.io/badge/license-Proprietary-red)](LICENSE)

## 🚀 Fonctionnalités

### Core Features
- **Relances automatisées** par Email, SMS et WhatsApp
- **IA intelligente** pour personnaliser les messages de relance
- **Multi-devises** : 35+ devises africaines (GNF par défaut)
- **Multi-langues** : Français et Anglais
- **Export PDF/Excel** des rapports et données

### Gestion
- Gestion des clients et créances
- Tableau de bord analytique
- Prédiction de paiement par IA
- Analyse de risque client
- Gestion des litiges
- Portail client pour paiement

### Business
- Intégration Paystack pour les paiements africains
- Mode démo 7 jours (5 clients, 10 emails, 5 WhatsApp)
- 3 plans d'abonnement : Starter, Business, Enterprise
- API REST + Webhooks pour intégrations
- Authentification 2FA avec codes de récupération

## 📊 État du Projet

| Métrique | Valeur |
|----------|--------|
| Fichiers TypeScript | 439 |
| Pages | 42 |
| API Endpoints | 114 |
| Composants UI | 179 |
| Modèles DB | 38 |
| Tests | 533 ✅ |
| CI/CD | Configuré ✅ |

## 📦 Tech Stack

| Catégorie | Technologie |
|-----------|-------------|
| **Framework** | Next.js 16.1 avec App Router |
| **Language** | TypeScript 5.x |
| **Styling** | Tailwind CSS 4 + shadcn/ui |
| **Database** | PostgreSQL (production) / SQLite (dev) |
| **ORM** | Prisma 6.x |
| **Auth** | NextAuth.js avec 2FA |
| **Email** | Resend |
| **SMS** | Twilio, Africa's Talking |
| **WhatsApp** | Whapi.cloud |
| **Paiements** | Paystack |
| **IA** | z-ai-web-dev-sdk |
| **Monitoring** | Sentry |
| **Tests** | Jest + Testing Library |

## 🛠️ Installation

### Prérequis
- Node.js 20+ ou Bun
- PostgreSQL (Supabase, Neon, etc.)
- Comptes : Paystack, Resend, Whapi.cloud

### 1. Cloner le projet

```bash
git clone https://github.com/cheick-sk/relancepro-afrique.git
cd relancepro-afrique
npm install
```

### 2. Configuration environnement

```bash
cp .env.example .env.local
```

Éditer `.env.local` avec vos clés :

```env
# Base de données PostgreSQL
DATABASE_URL="postgresql://user:password@host:5432/relancepro?schema=public"

# NextAuth
NEXTAUTH_SECRET="votre-secret-tres-securise"
NEXTAUTH_URL="https://votre-domaine.com"

# Paystack
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY="pk_live_xxxxx"
PAYSTACK_SECRET_KEY="sk_live_xxxxx"

# Resend (Emails)
RESEND_API_KEY="re_xxxxx"
RESEND_FROM_EMAIL="noreply@votre-domaine.com"

# WhatsApp (Whapi.cloud)
WHAPI_API_KEY="votre-cle-whapi"

# Sentry (Monitoring optionnel)
NEXT_PUBLIC_SENTRY_DSN="https://xxx@sentry.io/xxx"
```

### 3. Initialiser la base de données

```bash
npm run db:generate
npm run db:push
```

### 4. Lancer en développement

```bash
npm run dev
```

Application disponible sur `http://localhost:3000`

## 🧪 Tests

### Exécuter les tests

```bash
# Tous les tests
npm test

# Tests avec couverture
npm run test:coverage

# Tests en mode watch
npm run test:watch
```

### Structure des tests

```
src/__tests__/
├── lib/                    # Tests des utilitaires
│   ├── utils.test.ts       # Tests cn(), formatters
│   ├── config.test.ts      # Tests configuration
│   ├── permissions.test.ts # Tests permissions
│   ├── roles.test.ts       # Tests rôles
│   └── encryption.test.ts  # Tests chiffrement
├── components/             # Tests des composants
│   └── ui-components.test.tsx
├── auth.test.ts            # Tests authentification
├── api-clients.test.ts     # Tests API clients
└── api-reminders.test.ts   # Tests API relances
```

## 🚀 Déploiement Production

### Render (Recommandé)

Le projet inclut un fichier `render.yaml` pour déploiement automatique.

1. Connecter le repo GitHub à Render
2. Créer un nouveau Blueprint
3. Render créera automatiquement :
   - Web Service (application)
   - PostgreSQL Database
   - Cron Jobs (relances, rapports, nettoyage)
4. Configurer les variables d'environnement dans le dashboard

### Docker

```bash
# Build
docker build -t relancepro-africa .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e NEXTAUTH_SECRET="..." \
  relancepro-africa
```

### Variables d'environnement requises

| Variable | Description | Requis |
|----------|-------------|--------|
| `DATABASE_URL` | URL PostgreSQL | ✅ |
| `NEXTAUTH_SECRET` | Secret JWT | ✅ |
| `NEXTAUTH_URL` | URL production | ✅ |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Clé publique Paystack | ✅ |
| `PAYSTACK_SECRET_KEY` | Clé secrète Paystack | ✅ |
| `RESEND_API_KEY` | Clé API Resend | ✅ |
| `RESEND_FROM_EMAIL` | Email expéditeur | ✅ |
| `WHAPI_API_KEY` | Clé API Whapi.cloud | ✅ |
| `NEXT_PUBLIC_SENTRY_DSN` | DSN Sentry | ❌ |
| `ENCRYPTION_KEY` | Clé chiffrement | ❌ |

## 🔄 CI/CD

### GitHub Actions Workflows

| Workflow | Description |
|----------|-------------|
| `ci.yml` | Tests, lint, build sur PR et push |
| `deploy.yml` | Déploiement sur release |
| `security.yml` | Audit de sécurité |
| `e2e-tests.yml` | Tests end-to-end |

### Pipeline CI

```
Push/PR → Lint → Type Check → Tests → Build → Security Scan
```

### Secrets GitHub requis

| Secret | Description |
|--------|-------------|
| `RENDER_DEPLOY_HOOK` | URL du hook de déploiement Render |

## 💰 Tarification

| Plan | Prix (GNF) | Clients | WhatsApp | Fonctionnalités |
|------|------------|---------|----------|-----------------|
| **Starter** | 50 000 FG/mois | 10 | 50/mois | Email illimité, PDF, IA basique |
| **Business** | 150 000 FG/mois | 100 | Illimité | + Excel, IA avancée, Rapports |
| **Enterprise** | 500 000 FG/mois | Illimité | Illimité | + API, Webhooks, Support 24/7 |

## 📁 Structure du projet

```
src/
├── app/
│   ├── (auth)/              # Pages auth (login, register, 2fa)
│   ├── (dashboard)/         # Dashboard et pages protégées
│   │   ├── clients/         # Gestion clients
│   │   ├── debts/           # Gestion créances
│   │   ├── reminders/       # Relances
│   │   ├── analytics/       # Tableaux de bord
│   │   ├── invoices/        # Factures
│   │   ├── litigation/      # Litiges
│   │   ├── settings/        # Paramètres
│   │   └── team/            # Équipe
│   ├── (legal)/             # CGV, Confidentialité
│   ├── (marketing)/         # Landing page
│   ├── portal/[token]/      # Portail client
│   └── api/                 # API Routes
│       ├── clients/         # CRUD clients
│       ├── debts/           # CRUD créances
│       ├── reminders/       # Envoi relances
│       ├── ai/              # Endpoints IA
│       ├── paystack/        # Webhooks paiement
│       └── v1/              # API publique v1
├── components/
│   ├── ui/                  # shadcn/ui (40+ composants)
│   ├── shared/              # Composants partagés
│   ├── chatbot/             # Chatbot IA
│   ├── demo/                # Composants mode démo
│   ├── notifications/       # Système de notifications
│   ├── analytics/           # Graphiques analytiques
│   ├── team/                # Gestion équipe
│   └── auth/                # Composants 2FA
├── lib/
│   ├── services/            # Services (email, whatsapp, ai, export)
│   ├── auth/                # Configuration NextAuth, permissions
│   ├── ai/                  # Services IA
│   ├── sms/                 # Services SMS
│   ├── i18n/                # Internationalisation
│   ├── cron/                # Jobs programmés
│   └── integrations/        # Intégrations externes
├── hooks/                   # Hooks React personnalisés
└── types/                   # Types TypeScript
```

## 🔧 Configuration des services

### Paystack (Paiements)

1. Créer un compte sur [paystack.com](https://paystack.com)
2. Obtenir les clés API dans Settings > API Keys
3. Configurer les webhooks pour `/api/paystack/webhook`

### Resend (Emails)

1. Créer un compte sur [resend.com](https://resend.com)
2. Vérifier votre domaine
3. Obtenir la clé API

### Whapi.cloud (WhatsApp)

1. Créer un compte sur [whapi.cloud](https://whapi.cloud)
2. Connecter votre numéro WhatsApp Business
3. Obtenir la clé API

### Sentry (Monitoring)

1. Créer un projet sur [sentry.io](https://sentry.io)
2. Copier le DSN dans `NEXT_PUBLIC_SENTRY_DSN`

## 🤖 Fonctionnalités IA

L'IA utilise `z-ai-web-dev-sdk` pour :

- **Génération de relances** : Messages personnalisés selon le client et le ton
- **Prédiction de paiement** : Probabilité de recouvrement (score 0-100)
- **Analyse de risque** : Score de risque par client
- **Stratégie de recouvrement** : Recommandations personnalisées
- **Chatbot support** : Aide et onboarding

## 🌐 Internationalisation

Langues supportées :
- 🇫🇷 Français (défaut)
- 🇬🇧 English

Devises supportées : GNF, XOF, XAF, NGN, GHS, KES, ZAR, EUR, USD, et 25+ autres.

## 📊 Monitoring & Logs

### Health Check

```
GET /api/health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:00:00Z",
  "database": "connected",
  "version": "0.2.0"
}
```

### Logging

Logs centralisés via `src/lib/logger.ts`:

```typescript
import { logger } from '@/lib/logger';

logger.info('Context', 'Message', { data });
logger.error('Context', 'Error occurred', error);
```

## 🔒 Sécurité

- ✅ Authentification NextAuth.js avec session JWT
- ✅ 2FA avec TOTP (Google Authenticator, Authy)
- ✅ Codes de récupération pour 2FA
- ✅ Rate limiting sur les API
- ✅ Validation Zod sur toutes les entrées
- ✅ CSRF protection
- ✅ Headers de sécurité configurés
- ✅ Chiffrement des données sensibles

## 📄 Licence

Propriétaire - Tous droits réservés

## 👥 Contact

- **Email** : contact@relancepro.africa
- **Téléphone** : +224 620 00 00 00
- **Site** : https://relancepro.africa
