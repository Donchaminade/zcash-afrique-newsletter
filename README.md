# Zcash Afrique — Newsletters

Plateforme d'envoi de newsletters pour la communauté **Zcash Afrique**.  
Slogan : *La confidentialité n'a pas de frontières. Construisons ensemble.*

Stack : Next.js (App Router, TypeScript), Tailwind CSS, PostgreSQL (`pg`), déploiement **Vercel**.

## Démarrage local

```bash
npm install
npm run dev
```

Sans `DATABASE_URL`, l'application démarre en **mode démonstration** avec des données seedées. Le dashboard est testable immédiatement.

Compte Super Admin de démonstration (affiché uniquement en mode démo) :

- Email : `admin@zcashafrique.demo`
- Mot de passe : `ZcashAfrique2026!`

Le mode **Sandbox** est actif par défaut : aucun email réel n'est envoyé tant qu'un GO explicite n'est pas donné dans Paramètres → Moteur d'envoi.

## Déploiement Vercel + Supabase (recommandé)

La base et le stockage de production prioritaires sont **Supabase** (PostgreSQL + Storage, offre gratuite tout-en-un). Neon (PostgreSQL) et Cloudflare R2 restent compatibles via les mêmes variables.

1. Créer un projet Supabase.
2. Exécuter `supabase/schema.sql` dans l'éditeur SQL.
3. Créer un bucket public `newsletter-media` dans Supabase Storage.
4. Importer le dépôt GitHub dans Vercel.
5. Ajouter les variables d'environnement :

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | URI PostgreSQL Supabase (ou Neon) |
| `SESSION_SECRET` | Signature des cookies de session |
| `CRON_SECRET` | Protection de `/api/cron/send-batches` |
| `APP_URL` | URL publique HTTPS |
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé service role Storage |
| `SUPABASE_STORAGE_BUCKET` | `newsletter-media` |

6. Déployer. Un envoi immédiat vide la file par lots de 50 destinataires dans la même requête. Le cron Vercel (`vercel.json`) tourne une fois par jour (limite de l'offre gratuite Hobby) pour les campagnes programmées et les lots restants. Pour une cadence plus fine, un planificateur externe gratuit (ex. cron-job.org) peut appeler `/api/cron/send-batches` avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.

### Alternatives

- **Neon** : renseigner uniquement `DATABASE_URL`.
- **Cloudflare R2** : `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`.
- **Vercel Blob** : `BLOB_READ_WRITE_TOKEN`.
- Sans stockage externe, `/api/media/[id]` sert des URL HTTPS publiques de démonstration.

## Moteur d'envoi

Configurable dans **Paramètres → Moteur d'envoi** :

1. **Sandbox** — défaut, journalise chaque envoi, zéro mail externe.
2. **Kit (ConvertKit)** — moteur principal recommandé (gratuit jusqu'à 10 000 contacts, envois illimités). Clé API v4 et/ou secret v3.
3. **Amazon SES** — Access Key, Secret Key, Region, From Email.
4. **SMTP générique**.

L'envoi réel exige : choix du moteur + case « Activer l'envoi réel » + confirmation **GO**.

## Branding Zcash Afrique

Les valeurs par défaut (modifiables dans Paramètres → Branding) :

- Nom : Zcash Afrique
- Slogan : La confidentialité n'a pas de frontières. Construisons ensemble.
- Palette : fond `#F8FAFC` / `#FFFFFF`, texte `#0F172A`, accent `#C88A1E`
- Mission et public préremplis
- Liens :
  - WhatsApp : https://chat.whatsapp.com/CeJKB22WC5u1vyAICgVU11?s=cl&p=i&iam=2
  - Telegram : https://t.me/ZcashAfrique
  - X : https://x.com/ZcashAfrique
  - Medium : https://zcashafrique.medium.com/
  - Substack : https://zcashafrique.substack.com/
  - Gleyo : http://gleyo.app/ZcashAfrique

Un modèle d'accueil est prêt dans Campagnes → **Modèle d'accueil — Zcash Afrique**. Il reprend la mission, les activités (dont la cagnotte de 90 $), le public et les liens utiles.

## Scripts

```bash
npm run lint
npx tsc --noEmit
npm run build
```
