# Aqua Flow — Render REST API Migration Plan

## Decision

- Hosting target: Render Free (initial testing / assignment demonstration).
- Firebase plan: Spark; do not enable Blaze.
- Firebase Authentication and Cloud Firestore remain the identity and database providers.
- Replace Firebase Callable Functions as the application API with a Node.js 22 + Express + TypeScript REST API.
- Keep the existing `functions/` code intact during migration. Build the new API alongside it, then switch clients only after endpoint parity and tests.
- Work branch: `feature/render-rest-api-migration`.
- Do not merge this branch without explicit user approval.

## Repository inspection (main)

Backend:
- `functions/src/index.ts` exports the callable entry points.
- `functions/src/commerce/commerce.ts` contains 26 callable handlers.
- `functions/src/products/product.ts` contains 5 product administration handlers.
- `functions/src/products/customerProduct.ts` contains 2 customer catalogue handlers.
- `functions/src/customers/customer.ts` contains 3 customer administration handlers.
- `functions/src/services/serviceBooking.ts` contains 3 service-booking handlers.
- `functions/src/middleware/auth.ts` checks Firebase ID-token context, Firestore user profile, active status, and role.
- `functions/src/config/firebase.ts` initializes Firebase Admin SDK using the runtime service identity.

Clients:
- Mobile Firebase config: `mobile/src/config/firebase.ts`.
- Admin Firebase config: `admin/src/config/firebase.ts`.
- Mobile callable wrappers live in `mobile/src/services/*.ts`.
- Admin callable wrappers live in `admin/src/services/*.ts`.
- Auth contexts use Firebase Auth directly; registration writes the customer profile to Firestore directly.
- Both clients currently initialize Firebase Functions and connect to the Functions emulator in local mode.

## Callable endpoint inventory and proposed REST routes

### Account
- `getMyAccount` → GET `/api/v1/account/me`

### Product catalogue and administration
- `getCustomerProducts` → GET `/api/v1/catalogue/products`
- `getCustomerProductById` → GET `/api/v1/catalogue/products/:productId`
- `getProducts` → GET `/api/v1/admin/products`
- `getProductById` → GET `/api/v1/admin/products/:productId`
- `createProduct` → POST `/api/v1/admin/products`
- `updateProduct` → PATCH `/api/v1/admin/products/:productId`
- `deleteProduct` → DELETE `/api/v1/admin/products/:productId`

### Customers and dealer applications
- `getCustomers` → GET `/api/v1/admin/customers`
- `getCustomerById` → GET `/api/v1/admin/customers/:customerId`
- `updateCustomerStatus` → PATCH `/api/v1/admin/customers/:customerId/status`
- `submitDealerApplication` → POST `/api/v1/dealer-applications`
- `getMyDealerApplication` → GET `/api/v1/dealer-applications/me`
- `getDealerApplications` → GET `/api/v1/admin/dealer-applications`
- `reviewDealerApplication` → PATCH `/api/v1/admin/dealer-applications/:applicationId`

### Cart, categories and orders
- `getMyCart` → GET `/api/v1/cart`
- `saveMyCart` → PUT `/api/v1/cart`
- `getActiveCategories` → GET `/api/v1/catalogue/categories`
- `getCategories` → GET `/api/v1/admin/categories`
- `saveCategory` → POST/PATCH `/api/v1/admin/categories` and `/api/v1/admin/categories/:categoryId`
- `deactivateCategory` → DELETE `/api/v1/admin/categories/:categoryId`
- `createCustomerOrder` → POST `/api/v1/orders`
- `getMyOrders` → GET `/api/v1/orders/me`
- `getOrders` → GET `/api/v1/admin/orders`
- `updateOrderStatus` → PATCH `/api/v1/admin/orders/:orderId/status`
- `cancelMyOrder` → POST `/api/v1/orders/:orderId/cancel`
- `getDashboardSummary` → GET `/api/v1/admin/dashboard/summary`

### Payments and refunds
- `createRazorpayPaymentLink` → POST `/api/v1/payments/razorpay/payment-links`
- `verifyRazorpayPayment` → POST `/api/v1/payments/razorpay/verify`
- `refundCancelledOrder` → POST `/api/v1/admin/orders/:orderId/refund`

### Addresses, notifications and stock subscriptions
- `getMyAddresses` → GET `/api/v1/addresses`
- `saveMyAddress` → POST/PATCH `/api/v1/addresses` and `/api/v1/addresses/:addressId`
- `deleteMyAddress` → DELETE `/api/v1/addresses/:addressId`
- `getMyNotifications` → GET `/api/v1/notifications`
- `markNotificationRead` → PATCH `/api/v1/notifications/:notificationId/read`
- `subscribeToProduct` → POST `/api/v1/products/:productId/stock-subscription`
- `restockProduct` → PATCH `/api/v1/admin/products/:productId/stock`

### Service bookings
- `createServiceRequest` → POST `/api/v1/service-bookings`
- `getMyServiceBookings` → GET `/api/v1/service-bookings/me`
- `updateServiceBooking` → PATCH `/api/v1/admin/service-bookings/:bookingId`

Total callable handlers identified: 38.

## Important findings and migration risks

1. `functions/src/commerce/commerce.ts` uses Firebase Functions `defineSecret()` for `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. The Render API must read these from Render environment variables. Never expose either secret to mobile or Admin browser builds.
2. Service booking uses EmailJS from the server-side handler. Preserve best-effort email behavior; move its configuration into Render environment variables rather than hardcoding it.
3. Firebase Admin initialization currently relies on the Google-managed runtime identity. Render needs a dedicated service-account credential supplied as a protected environment secret. Restrict that service account's IAM permissions to the minimum required for Auth verification and Firestore access. Do not commit the JSON key.
4. Existing role checks read the Firestore `users/{uid}` document and require an active account. The REST middleware must preserve that check on every protected route; do not trust a role sent by the client or only trust custom claims.
5. Mobile and Admin still use Firebase Auth directly. Keep that login/session flow; retrieve the current Firebase ID token for each API request (or refresh it when needed) and send `Authorization: Bearer <ID_TOKEN>`.
6. Client wrappers unwrap Firebase callable responses via `result.data`. REST clients must adapt response/error handling while keeping the existing UI-facing service return shapes stable.
7. Firebase Auth and Firestore emulator connections are currently configured in both client Firebase config files. After migration, client apps should no longer initialize Firebase Functions or connect to the Functions emulator. Keep Auth/Firestore emulator settings for local testing.
8. Some operations still use direct Firebase Auth/Firestore client SDK calls (for example customer registration profile creation). They are not callable endpoints and should remain unchanged unless a separate security review identifies a reason to move them.
9. Razorpay payment creation, verification, cancellation, and refund paths must be regression-tested carefully; do not migrate them as superficial route renames.
10. Firestore security rules must remain restrictive. Server-side Firebase Admin bypasses Firestore rules, so API authentication and authorization become critical.

## Proposed new API layout

Create a new `api/` directory so the existing Firebase Functions source remains untouched during migration:

- `api/package.json` — Node 22, Express, TypeScript, Firebase Admin, validation and test dependencies.
- `api/tsconfig.json`
- `api/src/server.ts` — HTTP server and health endpoint.
- `api/src/app.ts` — Express app, CORS allowlist, JSON parsing, request IDs, not-found and error handlers.
- `api/src/config/firebase.ts` — Firebase Admin initialization using Render service-account credentials.
- `api/src/middleware/auth.ts` — Bearer token verification, Firestore profile lookup, active status and role guards.
- `api/src/routes/` — account, catalogue, products, customers, dealers, cart, categories, orders, payments, addresses, notifications and service bookings.
- `api/src/controllers/` — HTTP input/response adapters.
- `api/src/services/` — business logic extracted from existing callable handlers.
- `api/src/utils/errors.ts` — consistent REST error mapping.
- `api/test/` — auth, authorization, validation, endpoint and payment workflow tests.

## REST contract

- Success responses should preserve the existing result object shape where practical (for example `{ success: true, products: [...] }`).
- Errors should use a consistent JSON envelope: `{ success: false, error: { code, message } }`.
- Map callable errors to HTTP status codes: unauthenticated 401, permission-denied 403, not-found 404, invalid-argument 400, failed-precondition 409, and unexpected errors 500.
- Use HTTPS in production, strict CORS origins for the deployed Vercel Admin domain and required mobile clients, request size limits, and rate limiting.
- Add `GET /health` for Render health checks.

## Render deployment configuration (planned)

- Root directory: `api`
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Runtime: Node.js 22
- Health check path: `/health`
- Environment variables (names only; values entered securely in Render):
  - `NODE_ENV=production`
  - `PORT` (provided by Render)
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_CLIENT_EMAIL`
  - `FIREBASE_PRIVATE_KEY` (service-account private key; protect as a secret)
  - `RAZORPAY_KEY_ID`
  - `RAZORPAY_KEY_SECRET`
  - `EMAILJS_SERVICE_ID`
  - `EMAILJS_TEMPLATE_ID`
  - `EMAILJS_PUBLIC_KEY`
  - `CORS_ORIGINS` (exact deployed Admin origin; localhost origins only for development)

Do not deploy until a service account is created with least-privilege access, secrets are configured, and API tests pass.

## Migration sequence

1. Add the standalone API scaffold and health route.
2. Implement Firebase Admin credential initialization and bearer-token auth middleware.
3. Port account, catalogue, and read-only endpoints first.
4. Port admin CRUD and customer/dealer workflows.
5. Port cart, orders, service bookings, notifications, addresses and stock subscriptions.
6. Port Razorpay create/verify/cancel/refund with dedicated tests.
7. Update mobile service wrappers to call the REST API; preserve Firebase Auth.
8. Update Admin service wrappers; preserve Firebase Auth.
9. Remove Firebase Functions client initialization only after all call sites have moved.
10. Run API tests, mobile typecheck, Admin build, Functions legacy regression checks, and full emulator/device workflows.
11. Deploy to Render Free and configure production client API base URLs.
12. Verify public endpoints, role boundaries, CORS, cold-start behavior and payment/email workflows.

## Acceptance criteria

- All 38 current callable operations have equivalent REST behavior and role checks.
- No frontend contains service-account, Razorpay secret, or other server-only credentials.
- Customer, dealer and admin workflows behave the same as before.
- Firebase Auth and Firestore data remain intact.
- Mobile and Admin builds pass and no production client calls the Firebase Functions emulator.
- Razorpay payment and refund scenarios pass test-mode verification.
- The Render health endpoint is public, while all business endpoints require valid Firebase authentication and appropriate roles.
- The migration is reviewed and explicitly approved before merging to main.
