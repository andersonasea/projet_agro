# AgroConnect RDC — Frontend Web

Frontend Next.js. Deux modes :

- **Démo (sans backend)** : données dans le navigateur
- **API réelle** : Express + PostgreSQL (`../backend`)

## Mode démo (recommandé pour présenter)

```bash
cd web
npm install
# .env : NEXT_PUBLIC_DEMO_MODE=true
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000). L’API n’est pas nécessaire.

Comptes :

- Producteur : `+243900000001`
- Acheteur : `+243900000002`
- Admin : `+243900000003`
- OTP : `123456`

Les données restent dans `localStorage`. Pour tout réinitialiser, vide le stockage du site dans le navigateur.

## Mode API (production / dev complet)

Dans `.env` :

```
NEXT_PUBLIC_DEMO_MODE="false"
NEXT_PUBLIC_API_URL="http://localhost:4000"
```

Puis démarre Postgres + `backend` (`npm run dev`) et le web.
