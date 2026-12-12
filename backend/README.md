# Projet Agro API (Express)

API client-server inspirée de Mobembo :

- `src/server.ts` : entrée Express
- `src/routes/` : endpoints
- `src/controllers/` : handlers HTTP
- `src/services/` : métier (OTP, paiement)
- `src/models/schemas.ts` : validation Zod
- `src/lib/` : auth JWT, Prisma, helpers

## Démarrage

```bash
# depuis la racine projet_agro
docker compose up -d postgres
cd backend
npm install
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

API: `http://localhost:4000`

## Endpoints principaux

- `GET /api/health`
- `POST /api/auth/request-otp`
- `POST /api/auth/verify-otp`
- `POST /api/auth/onboarding` (Bearer)
- `GET /api/auth/me` (Bearer)
- `GET/POST /api/listings`
- `GET /api/listings/:id`
- `GET/POST /api/orders` (Bearer)
- `POST /api/orders/:id/pay` (Bearer)
- `PATCH /api/orders/:id/status` (Bearer)
- `GET/POST /api/conversations` (Bearer)
- `GET/POST /api/conversations/:id/messages` (Bearer)
- `GET /api/admin/dashboard` (Bearer ADMIN)

Compatibilité versioning: `/api/v1/...` est aussi accepté.
