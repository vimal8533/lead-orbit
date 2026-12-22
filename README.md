# LeadOrbit — Automated Lead Distribution & Provider Management Platform

LeadOrbit is a full-stack B2B lead generation, automated distribution, quota tracking, and provider subscription platform built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **MongoDB Atlas (Mongoose)**.

**Live Deployment:** https://lead-orbit-pearl.vercel.app

### Admin Testing Panel

- Admin Login: https://lead-orbit-pearl.vercel.app/admin/login
- Demo Password: `Admin@12345`

The admin panel allows evaluators to test lead generation, payment webhooks, quota management and retry functionality.

---

## Features

- **Customer Enquiry (`/request-service`):** Public enquiry form with controlled React state, 10-digit mobile normalization, server-side validation, duplicate rejection (`409`), and instant allocation status feedback.
- **Provider Dashboard (`/dashboard`):** Live view of all 8 providers, monthly quotas (`10` leads/provider), subscription status, unique vs. assigned lead metrics, search, service/provider filters, pagination, and 3-second polling.
- **Admin Login (`/admin/login`):** Single-admin password authentication using `bcryptjs` and signed HS256 JWT sessions (`jose`) in HTTP-only cookies with persistent MongoDB-backed login rate limiting and same-origin CSRF checks.
- **Protected Testing Panel (`/test-tools`):** Server-protected operations panel for concurrent lead generation (`1`, `10`, `20`), payment webhook simulation, pending allocation retries, failed email notification retries, and local execution logs.
- **Responsive Design:** Preserves the original Google Stitch design system (`Red Hat Display`, `Instrument Sans`, `Spline Sans Mono`, `Material Symbols Outlined`) from `320px` mobile through `1440px+` desktop.

---

## Technology Stack

- **Frontend:** Next.js 15.5 (App Router), React 19, JavaScript, Tailwind CSS v4
- **Backend:** Next.js Route Handlers, Mongoose (MongoDB Atlas)
- **Auth & Security:** `bcryptjs`, `jose`, HMAC-SHA256 (`crypto.timingSafeEqual`), HTTP-only cookies
- **Email:** `nodemailer` (SMTP)

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```env
MONGODB_URI="mongodb://<USER>:<PASSWORD>@<SHARD_HOSTS>/leadorbit?ssl=true&replicaSet=<RS>&authSource=admin"
ADMIN_PASSWORD_HASH="<escaped-bcrypt-hash>"
SESSION_SECRET="<64-char-hex-secret>"
WEBHOOK_SECRET="<64-char-hex-secret>"

# Optional SMTP configuration for email delivery
SMTP_HOST="smtp.example.com"
SMTP_PORT="587"
SMTP_USER="your-smtp-user"
SMTP_PASS="your-smtp-password"
SMTP_FROM="LeadOrbit <no-reply@example.com>"
```

Generate a Next.js-safe escaped bcrypt hash and session secret locally:

```bash
node scripts/generate-admin-env.mjs "YourStrongPassword"
```

### 3. Seed & Verify MongoDB

```bash
npm run db:seed
npm run db:verify
```

`db:seed` is idempotent (`$setOnInsert`): running it multiple times never creates duplicates, resets consumed quotas, or resets rotation cursors.

### 4. Run the App

```bash
npm run dev
```

Open `http://localhost:3000` (redirects to `/request-service`).

---

## Database Architecture (`src/models/`)

10 Mongoose models targeting the `leadorbit` database:

- **`Service`** — unique `code`, `name`, `description`, `isActive`
- **`Provider`** — unique `code`, `name`, `services[]`, `isActive`, `monthlyQuotaLimit` (`10`)
- **`Lead`** — `customerName`, `mobileNumber`, `city`, `service`, `description`, `allocationStatus`, `pendingReason`; unique compound index `(mobileNumber, service)`
- **`LeadAssignment`** — `lead`, `provider`, `quotaPeriod`, `assignedAt`; unique compound index `(lead, provider)`
- **`ProviderQuota`** — `provider`, `period`, `limit`, `usedCount`, `periodStart`, `periodEnd`; unique compound index `(provider, period)`
- **`AllocationRule`** — unique `service`, `mandatoryProviders[]`, `rotatingProviders[]`, `rotatingCount`, `rotationCursor`
- **`Subscription`** — `provider`, `status`, `validFrom`, `validUntil`
- **`Payment`** — `provider`, unique `paymentReference`, `amount`, `status`
- **`PaymentEvent`** — unique `webhookEventId`, `paymentReference`, `processingStatus`, `eventHistory[]`
- **`Notification`** — `assignment`, `channel` (`email`), `recipient`, `deliveryStatus`, `attemptCount`, `lastError`, `lastAttemptAt`, `nextRetryAt`; unique compound index `(assignment, channel)`
- **`LoginAttempt`** — persistent MongoDB login rate limiter with TTL auto-expiry

---

## Lead Distribution Algorithm

Implemented in `src/lib/leadAllocation.js` using MongoDB transactions:

- **Service 1:** Mandatory `Provider 1` + `2` rotating providers from `Providers 2, 3, 4`
- **Service 2:** Mandatory `Provider 5` + `2` rotating providers from `Providers 6, 7, 8`
- **Service 3:** Mandatory `Providers 1 & 4` + `1` rotating provider from `Providers 2, 3, 5, 6, 7, 8`

**Concurrency & Safety Guarantees:**
- Touches the service's `AllocationRule` document inside the transaction to serialize competing allocations and protect `rotationCursor`.
- Bounded retries (up to `6`) on `TransientTransactionError` / `WriteConflict`.
- Atomic conditional quota increments (`$expr: { $lt: ["$usedCount", "$limit"] }`).
- **All-or-nothing:** if mandatory providers or enough rotating providers are inactive/exhausted, the lead is saved as `pending` with a clear `pendingReason` — no partial assignments are ever created.

---

## API Endpoints

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/leads` | Public | Validate, deduplicate, and allocate a customer enquiry |
| `GET` | `/api/dashboard` | Public | Live metrics, 8 provider quotas, and recent lead assignments |
| `POST` | `/api/subscribe` | Public | Create a pending subscription payment with unique reference |
| `POST` | `/api/webhook/payment-success` | HMAC-SHA256 | Verify raw-body signature, activate subscription & renew quota idempotently |
| `POST` | `/api/admin/login` | Public (rate-limited) | Verify bcrypt password, issue HTTP-only JWT cookie |
| `POST` | `/api/admin/logout` | Same-origin | Clear admin session cookie |
| `GET` | `/api/admin/session` | Cookie | Verify active admin session |
| `POST` | `/api/test-tools` | Admin | Run lead generation (`1`/`10`/`20`) and webhook simulations |
| `POST` | `/api/allocations/retry` | Admin | Retry pending lead allocations |
| `POST` | `/api/notifications/retry` | Admin | Retry pending/failed email notifications |

---

## Payment Webhook Security & Idempotency

- Verifies `x-webhook-signature` against the **raw request body** using HMAC-SHA256 and `crypto.timingSafeEqual`.
- Missing/invalid signatures are rejected with `401`.
- Dual idempotency prevents duplicate quota resets via **both** unique `webhookEventId` and checking `payment.status === "succeeded"` for repeated events targeting the same `paymentReference`.
- Failed payments record status `"failed"` and never activate subscriptions or reset quotas.

---

## Email Notifications & Failure Handling

- Lead allocation creates `Notification` records (`channel: "email"`, `deliveryStatus: "pending"`) in the same transaction.
- `src/lib/emailService.js` processes retries via `nodemailer`.
- Email failure **never** rolls back a lead assignment; records track `attemptCount`, `lastError`, `lastAttemptAt`, and `nextRetryAt`.
- Emails are never marked `"sent"` unless the SMTP transport confirms delivery.

---

## Verification & Actual Test Results

- **`npm run db:verify`:** **16 / 16 passed** (database `leadorbit`, 3 services, 8 providers, mappings, quota limit 10, 3 allocation rules, all 9 unique indexes, MongoDB transactions supported).
- **`node --env-file=.env scripts/test-integration.mjs`:** **10 / 10 passed** (service rules, duplicate `(mobileNumber, service)` rejection, cross-service mobile allowed, 10x concurrent duplicate inserts yielding `fulfilled=1` & `dupErrors=9`, HMAC-SHA256 valid/invalid checks, unique `paymentReference`, unique `webhookEventId`, quota overflow invariant, clean isolated teardown).
- **`npm run lint`:** **0 errors** (2 non-blocking warnings on the Material Symbols `<link>` in `src/app/layout.js`).
- **`npm run build`:** Passed (`Compiled successfully`).

---

## Vercel Deployment

1. Push the repository to GitHub (manually).
2. Import the project in Vercel.
3. Add the required environment variables in **Vercel Project Settings → Environment Variables**:
   - `MONGODB_URI`
   - `ADMIN_PASSWORD_HASH` (unescaped bcrypt hash in Vercel UI, or keep as configured)
   - `SESSION_SECRET`
   - `WEBHOOK_SECRET`
   - Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
4. Ensure MongoDB Atlas Network Access allows Vercel egress (`0.0.0.0/0` or Atlas peering).
5. Deploy.

---

## Known Limitations

- **SMTP not configured locally:** Without `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS`, notification retries safely mark records `"failed"` with a clear configuration message.
- **`npm audit`:** Reports 2 vulnerabilities (1 moderate, 1 high) inside Next.js 15's bundled `postcss`; resolving them requires a breaking major upgrade to `next@16`.
