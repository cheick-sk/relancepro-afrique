# 🚀 Déploiement Rapide - RelancePro Africa

## Stack Gratuite

| Service | Usage | Coût |
|---------|-------|------|
| **Vercel** | App Next.js | GRATUIT |
| **Neon** | PostgreSQL | GRATUIT (0.5GB) |
| **Resend** | Emails | GRATUIT (3000/mois) |
| **Paystack** | Paiements | Commission |

## Déploiement en 5 étapes

### 1️⃣ Créer la base de données Neon

1. Allez sur [neon.tech](https://neon.tech) → Sign up
2. Créez un projet `relancepro-africa`
3. Copiez l'URL de connexion

### 2️⃣ Déployer sur Vercel

1. Allez sur [vercel.com](https://vercel.com) → Sign up with GitHub
2. Importez votre repository
3. Configurez les variables d'environnement (voir `.env.example`)
4. Cliquez sur **Deploy**

### 3️⃣ Variables d'environnement requises

```bash
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
DIRECT_DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
NEXTAUTH_SECRET=générez-une-clé-aléatoire
NEXTAUTH_URL=https://votre-app.vercel.app
```

### 4️⃣ Migrer la base de données

```bash
# Installer Vercel CLI
npm i -g vercel

# Lier et migrer
vercel link
vercel env pull .env.local
npx prisma db push
```

### 5️⃣ Configurer les intégrations

- **Resend**: `RESEND_API_KEY=re_xxx`
- **Paystack**: `PAYSTACK_SECRET_KEY=sk_xxx`

## 🎉 C'est fait!

Votre app est sur `https://votre-projet.vercel.app`

---

📋 **Guide complet**: [docs/DEPLOYMENT_FREE.md](./docs/DEPLOYMENT_FREE.md)
