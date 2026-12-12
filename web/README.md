# AgroConnect RDC — Frontend Web

Frontend Next.js qui consomme l'API Express (`../backend`).

## Démarrage

```bash
# Terminal 1 — Postgres + API
cd ..
docker compose up -d postgres
cd backend
npm install
npm run db:push
npm run db:seed
npm run dev

# Terminal 2 — Web
cd web
npm install
cp .env.example .env
npm run dev
```

- Web: http://localhost:3000
- API: http://localhost:4000

## Comptes de démo (seed API)

- Producteur: `+243900000001`
- Acheteur: `+243900000002`
- Admin: `+243900000003`

En développement, le code OTP s'affiche à l'écran.

## Variable d'environnement

- `NEXT_PUBLIC_API_URL=http://localhost:4000`
