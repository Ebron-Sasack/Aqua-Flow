# Aqua Flow development and local testing

## Branch safety

All current work is on `design/mobile-home-refresh`. Do not merge it into `main` until the mobile app, admin dashboard and Functions have been reviewed and tested.

## Install dependencies

Run these in separate terminals from the repository root:

```powershell
cd functions
npm ci
npm run build
```

```powershell
cd mobile
npm ci
npx expo start --clear
```

```powershell
cd admin
npm ci
npm run dev
```

## Firebase Emulator

Export emulator data before restarting it. From the repository root:

```powershell
firebase emulators:export ./emulator-data --project aqua-flow-c7c7d
firebase emulators:start --only auth,firestore,functions --project aqua-flow-c7c7d --import=./emulator-data --export-on-exit=./emulator-data
```

The mobile app must use the PC's current LAN IPv4 address in `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST`. The Admin web app uses localhost when running on the same PC.

## Razorpay test mode

Online checkout uses Razorpay Payment Links, so it can be tested from Expo Go using the browser. Copy `functions/.secret.local.example` to `functions/.secret.local` and replace the values with Razorpay TEST credentials:

```powershell
Copy-Item functions/.secret.local.example functions/.secret.local
```

Never commit `.secret.local`, never use live keys during development, and never paste secret values into chat. For deployed Functions, configure Firebase secrets named `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` using Firebase's secrets workflow.

After changing Functions, restart the Functions Emulator so it loads the latest build and secrets.

## Product data

Products live in the Firestore `products` collection. Create categories first in the Admin Categories screen, then assign each product a category and set its retail price, wholesale price, retail stock, image URL and active status.

Existing product documents may not yet have `categoryId` or `retailStock`. Edit them in Admin after creating categories. A missing retail stock value is treated as zero.

## Current business rules implemented

- Customer carts are stored locally per account and synchronized with Firestore.
- Dealer carts are isolated per account and use wholesale prices.
- Customer COD orders confirm immediately after server-side stock validation and retail stock deduction.
- Online customer and dealer orders use Razorpay Payment Links; the backend verifies payment before confirmation.
- Dealer orders do not deduct retail stock.
- Orders can be cancelled before shipment. Paid online cancellations are queued for Admin refund processing to the original payment method.
- Admin manages shipment status: Confirmed → Shipped → Delivered.
- Dealer access is granted only after Admin approves a dealer application.
- Customers can subscribe to out-of-stock products; Admin sees out-of-stock counts and subscribed customers receive in-app back-in-stock notifications after restocking.

## Verification

GitHub Actions validates Functions build, mobile TypeScript and Admin production build. Also test the full flows manually against the local emulator before merging.
