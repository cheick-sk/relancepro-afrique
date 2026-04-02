# RelancePro Africa - Documentation Technique

## Vue d'ensemble

**RelancePro Africa** est une plateforme SaaS B2B de recouvrement de créances destinée aux PME africaines. Elle permet d'automatiser et de gérer efficacement le processus de relance clients.

## Architecture Technique

### Stack Technologique

| Composant | Technologie | Version |
|-----------|-------------|---------|
| Framework | Next.js | 16.1.3 |
| Runtime | Node.js | 20+ |
| Langage | TypeScript | 5.x |
| Base de données | PostgreSQL / SQLite | - |
| ORM | Prisma | 6.11.1 |
| Authentification | NextAuth.js | 4.24.11 |
| UI | shadcn/ui + Tailwind CSS | 4.x |
| Tests | Jest | 30.x |
| E2E Tests | Playwright | - |
| Déploiement | Docker + Render.com | - |

### Structure du Projet

```
relancepro-africa/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Pages d'authentification
│   │   ├── (dashboard)/       # Dashboard et pages principales
│   │   ├── (marketing)/       # Pages marketing
│   │   ├── (legal)/           # Pages légales
│   │   └── api/               # API Routes (114 endpoints)
│   ├── components/            # Composants React (179)
│   ├── lib/                   # Logique métier et services
│   │   ├── ai/               # Services IA
│   │   ├── auth/             # Authentification et autorisation
│   │   ├── credit/           # Scoring crédit
│   │   ├── cron/             # Jobs planifiés
│   │   ├── integrations/     # Intégrations externes
│   │   ├── monitoring/       # Monitoring et alertes
│   │   ├── services/         # Services métier
│   │   └── sms/              # Services SMS
│   ├── hooks/                 # React Hooks personnalisés
│   └── types/                 # Types TypeScript
├── prisma/                    # Schéma Prisma (38 modèles)
├── e2e/                       # Tests end-to-end
└── .github/                   # CI/CD GitHub Actions
```

## Modules Principaux

### 1. Gestion des Clients (`/clients`)

- CRUD complet des clients
- Portail client pour visualisation des dettes
- Historique des paiements
- Scoring crédit automatique

### 2. Gestion des Dettes (`/debts`)

- Création et suivi des créances
- Calcul automatique des pénalités
- Workflow de recouvrement
- Génération de factures

### 3. Système de Relances (`/reminders`)

- Relances automatiques (Email, SMS, WhatsApp)
- Planification intelligente
- Modèles personnalisables
- Suivi d'efficacité

### 4. Analytics et Reporting (`/analytics`)

- Tableaux de bord interactifs
- KPIs de recouvrement
- Prédictions IA
- Export (PDF, Excel)

### 5. Intégrations

| Service | Type | Usage |
|---------|------|-------|
| Paystack | Paiement | Abonnements et paiements |
| Resend | Email | Notifications email |
| Twilio | SMS/voice | Relances SMS et appels |
| Whapi.cloud | WhatsApp | Messages WhatsApp |
| Sentry | Monitoring | Suivi des erreurs |

## Configuration Requise

### Variables d'Environnement

```bash
# Base de données
DATABASE_URL="postgresql://..."

# Authentification
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="https://your-domain.com"

# Services de paiement
PAYSTACK_SECRET_KEY="sk_..."
PAYSTACK_PUBLIC_KEY="pk_..."

# Services de communication
RESEND_API_KEY="re_..."
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_PHONE_NUMBER="+..."

# WhatsApp
WHAPI_API_KEY="..."
WHAPI_PHONE_NUMBER_ID="..."

# Monitoring
SENTRY_DSN="https://..."
```

## API Reference

### Authentication

Toutes les API protégées nécessitent une session NextAuth valide.

```typescript
// Exemple d'utilisation
const session = await getServerSession(authOptions);
if (!session?.user?.id) {
  return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
}
```

### Endpoints Principaux

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/clients` | GET, POST | Liste et création de clients |
| `/api/clients/[id]` | GET, PUT, DELETE | CRUD client |
| `/api/debts` | GET, POST | Liste et création de dettes |
| `/api/reminders` | GET, POST | Gestion des relances |
| `/api/analytics/overview` | GET | Vue d'ensemble analytics |
| `/api/health` | GET | Health check |

## Tests

### Tests Unitaires

```bash
# Exécuter tous les tests
npm test

# Tests avec couverture
npm run test:coverage

# Tests en watch mode
npm run test:watch
```

### Tests E2E

```bash
# Exécuter les tests Playwright
npx playwright test
```

### Couverture Actuelle

- **Tests unitaires**: 635 tests
- **Modules testés**: 31 suites
- **Couverture**: En amélioration continue

## Déploiement

### Docker

```bash
# Build
docker build -t relancepro-africa .

# Run
docker run -p 3000:3000 relancepro-africa
```

### Render.com

Le projet inclut un fichier `render.yaml` pour le déploiement automatisé sur Render.com.

### CI/CD

Le pipeline GitHub Actions inclut :
1. **Code Quality**: ESLint + TypeScript check
2. **Tests**: Jest avec couverture
3. **Build**: Compilation Next.js
4. **Security**: Audit npm + Trivy
5. **Deploy**: Docker build + Render deploy

## Monitoring

### Health Check

```bash
curl https://your-domain.com/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "version": "1.0.0",
  "uptime": 86400,
  "checks": {
    "database": { "status": "healthy", "latency": 5 },
    "memory": { "status": "healthy", "percentage": 45 },
    "environment": { "status": "healthy" }
  }
}
```

### Alertes

Le module de monitoring (`/lib/monitoring`) gère :
- Alertes de performance
- Alertes de sécurité
- Alertes business
- Métriques personnalisées

## Sécurité

### Mesures Implémentées

- ✅ Authentification avec 2FA
- ✅ Rate limiting sur les API
- ✅ Validation des entrées (Zod)
- ✅ Protection CSRF
- ✅ Headers de sécurité
- ✅ Encryption des données sensibles
- ✅ Audit logging

### Bonnes Pratiques

1. Toujours valider les entrées utilisateur
2. Utiliser le logger centralisé
3. Ne jamais exposer les secrets côté client
4. Maintenir les dépendances à jour

## Support

Pour toute question technique, consultez :
- Documentation inline (JSDoc)
- Tests unitaires comme exemples
- Issues GitHub

---

*Dernière mise à jour: Mars 2026*
