# 🚀 Guide de Déploiement Gratuit - RelancePro Africa

Ce guide vous permet de déployer RelancePro Africa sur une infrastructure **100% gratuite**.

## 📊 Stack Gratuite Recommandée

| Service | Usage | Plan Gratuit | Lien |
|---------|-------|--------------|------|
| **Vercel** | Frontend + API Next.js | Illimité | [vercel.com](https://vercel.com) |
| **Neon** | PostgreSQL Database | 0.5 GB | [neon.tech](https://neon.tech) |
| **Resend** | Emails transactionnels | 3 000/mois | [resend.com](https://resend.com) |
| **Sentry** | Monitoring d'erreurs | 5 000 événements/mois | [sentry.io](https://sentry.io) |
| **Paystack** | Paiements Afrique | Commission par transaction | [paystack.com](https://paystack.com) |

---

## 🔧 Prérequis

1. **Compte GitHub** - Pour héberger le code
2. **Node.js 18+** - Pour le développement local
3. **Git** - Pour la gestion de version

---

## 📝 Étape 1: Préparer le Repository

### 1.1 Fork ou Clone du projet

```bash
# Si vous avez accès au repo original
git clone https://github.com/votre-username/relancepro-africa.git
cd relancepro-africa

# Installer les dépendances
npm install
```

### 1.2 Pousser sur votre GitHub

```bash
# Créer un nouveau repository sur GitHub, puis:
git remote set-url origin https://github.com/VOTRE-USERNAME/relancepro-africa.git
git push -u origin main
```

---

## 🗄️ Étape 2: Créer la Base de Données Neon (GRATUIT)

### 2.1 Créer un compte Neon

1. Allez sur [neon.tech](https://neon.tech)
2. Cliquez sur **"Sign up"** (gratuit avec GitHub)
3. Confirmez votre email

### 2.2 Créer un projet

1. Cliquez sur **"Create a project"**
2. Nommez-le: `relancepro-africa`
3. Région: `US East (Ohio)` ou `EU (Frankfurt)` selon votre localisation
4. Cliquez sur **"Create project"**

### 2.3 Récupérer l'URL de connexion

Neon vous fournit une URL de connexion au format:
```
postgresql://username:password@ep-xxxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

**⚠️ Important**: Copiez cette URL, vous en aurez besoin pour Vercel.

---

## ▲ Étape 3: Déployer sur Vercel (GRATUIT)

### 3.1 Créer un compte Vercel

1. Allez sur [vercel.com](https://vercel.com)
2. Cliquez sur **"Sign up"** avec GitHub
3. Autorisez l'accès à vos repositories

### 3.2 Importer le projet

1. Dans le dashboard Vercel, cliquez sur **"Add New..."** → **"Project"**
2. Sélectionnez votre repository `relancepro-africa`
3. Configurez le projet:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `prisma generate && next build`
   - **Output Directory**: `.next`

### 3.3 Configurer les variables d'environnement

Avant de déployer, ajoutez ces variables dans **Environment Variables**:

```bash
# Base de données
DATABASE_URL=postgresql://username:password@ep-xxxxx.neon.tech/neondb?sslmode=require
DIRECT_DATABASE_URL=postgresql://username:password@ep-xxxxx.neon.tech/neondb?sslmode=require

# Authentification (générez une clé aléatoire)
NEXTAUTH_SECRET=votre-cle-secrete-aleatoire-32-caracteres
NEXTAUTH_URL=https://votre-projet.vercel.app

# Application
NEXT_PUBLIC_APP_URL=https://votre-projet.vercel.app
NEXT_PUBLIC_APP_NAME=RelancePro Africa
NODE_ENV=production
```

### 3.4 Déployer

Cliquez sur **"Deploy"** et attendez le build (~3-5 minutes).

---

## 📧 Étape 4: Configurer les Emails avec Resend (GRATUIT)

### 4.1 Créer un compte Resend

1. Allez sur [resend.com](https://resend.com)
2. Créez un compte gratuit
3. Vérifiez votre domaine (optionnel pour les tests)

### 4.2 Obtenir la clé API

1. Allez dans **API Keys**
2. Cliquez sur **"Create API Key"**
3. Copiez la clé (format: `re_xxxxxxxx`)

### 4.3 Ajouter à Vercel

Dans Vercel → Settings → Environment Variables:
```bash
RESEND_API_KEY=re_xxxxxxxxxxxxxxxx
```

---

## 💳 Étape 5: Configurer Paystack

### 5.1 Créer un compte Paystack

1. Allez sur [paystack.com](https://paystack.com)
2. Créez un compte business
3. Complétez la vérification (pour la production)

### 5.2 Obtenir les clés API

1. Allez dans **Settings** → **API Keys & Webhooks**
2. Copiez les clés:
   - **Public Key**: `pk_live_xxxxx` (ou `pk_test_xxxxx` pour les tests)
   - **Secret Key**: `sk_live_xxxxx` (ou `sk_test_xxxxx`)

### 5.3 Configurer le Webhook

1. Dans Paystack, ajoutez un webhook:
   - URL: `https://votre-projet.vercel.app/api/subscription/webhook`
   - Événements: `charge.success`, `invoice.paid`, `subscription.cancelled`

### 5.4 Ajouter à Vercel

```bash
PAYSTACK_PUBLIC_KEY=pk_live_xxxxxxxxxxxxxxxx
PAYSTACK_SECRET_KEY=sk_live_xxxxxxxxxxxxxxxx
```

---

## 🗃️ Étape 6: Migrer la Base de Données

Après le premier déploiement, vous devez créer les tables:

### Option A: Via Vercel CLI (recommandé)

```bash
# Installer Vercel CLI
npm i -g vercel

# Se connecter
vercel login

# Lier le projet
vercel link

# Exécuter la migration
vercel env pull .env.local
npx prisma generate
npx prisma db push
```

### Option B: Via le dashboard Neon

1. Allez dans le dashboard Neon
2. Cliquez sur **"SQL Editor"**
3. Exécutez le schéma Prisma converti en SQL

---

## ✅ Vérification du Déploiement

### Checklist

- [ ] Le site est accessible sur `https://votre-projet.vercel.app`
- [ ] L'inscription utilisateur fonctionne
- [ ] La connexion fonctionne
- [ ] Les emails de bienvenue sont envoyés (via Resend)
- [ ] Le dashboard s'affiche correctement
- [ ] Les tests de paiement Paystack passent (mode test)

### Test rapide

```bash
# Tester l'API de santé
curl https://votre-projet.vercel.app/api/health

# Devrait retourner: {"status":"ok","timestamp":"..."}
```

---

## 🔄 Déploiement Continu

Avec Vercel, chaque push sur la branche `main` déclenche automatiquement un nouveau déploiement:

```bash
git add .
git commit -m "Mise à jour"
git push origin main
```

---

## 💰 Estimation des Coûts (Plan Gratuit)

| Service | Limite Gratuite | Coût si dépassement |
|---------|-----------------|---------------------|
| Vercel | Illimité | $0 (reste gratuit) |
| Neon | 0.5 GB | $0.12/GB |
| Resend | 3 000 emails/mois | $20/mois pour 50k |
| Sentry | 5 000 événements/mois | $26/mois |

**Estimation mensuelle**: **0 FCFA** pour les premiers mois avec ~100 clients actifs.

---

## 🆘 Résolution des Problèmes

### Erreur: "Database connection failed"

Vérifiez que:
1. L'URL Neon est correcte
2. L'IP Vercel n'est pas bloquée (Neon autorise toutes les connexions par défaut)

### Erreur: "Prisma Client not generated"

Ajoutez dans `package.json`:
```json
{
  "scripts": {
    "postinstall": "prisma generate"
  }
}
```

### Erreur: "NextAuth JWT secret missing"

Générez une nouvelle clé:
```bash
openssl rand -base64 32
```

---

## 📞 Support

- **Documentation Vercel**: [vercel.com/docs](https://vercel.com/docs)
- **Documentation Neon**: [neon.tech/docs](https://neon.tech/docs)
- **Documentation Prisma**: [prisma.io/docs](https://prisma.io/docs)

---

## 🎉 Félicitations!

Votre instance RelancePro Africa est maintenant déployée sur une infrastructure **100% gratuite** et prête pour vos premiers clients!
