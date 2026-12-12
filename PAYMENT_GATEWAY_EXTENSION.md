# `premiumstorekathua.shop` Payment Gateway Extension Guide

Ye reusable PhonePe Payment Gateway extension is repo mein 2 tareekon se available hai taaki aap future mein kisi bhi nayi website/project par aasani se payment le sakein:

---

## Option 1: Central Gateway API (`premiumstorekathua.shop` / `50-lakh.vercel.app`)

Kyunki aapka PhonePe Merchant ID (`premiumstorekathua.shop`) yahan configured hai, aap apni kisi bhi nayi website (`*.vercel.app` ya `premiumstorekathua.shop` subdomains) se seedha is endpoint par payment start kar sakte hain:

### 1. Start Payment (`POST`)
`POST https://www.premiumstorekathua.shop/donation/api/payment/gateway`
*(Ya `https://50-lakh.vercel.app/donation/api/payment/gateway`)*

```ts
const res = await fetch('https://www.premiumstorekathua.shop/donation/api/payment/gateway', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    // Optional: agar server par PAYMENT_GATEWAY_SECRET set kiya ho:
    // 'x-gateway-secret': process.env.PAYMENT_GATEWAY_SECRET!,
  },
  body: JSON.stringify({
    amount: 199, // Rupees mein
    returnUrl: 'https://my-new-site.vercel.app/payment-status', // Payment ke baad user yahan wapas aayega
    orderId: `ORD_${Date.now()}`, // Optional
  }),
});

const { redirectUrl, merchantOrderId } = await res.json();
window.location.href = redirectUrl; // PhonePe Checkout par bhej dein
```

Payment complete hone par PhonePe verify karke user ko automatically aapke `returnUrl` par bhej dega:
- Success: `https://my-new-site.vercel.app/payment-status?payment=success&amount=199&txnId=...`
- Failed: `https://my-new-site.vercel.app/payment-status?payment=failed&txnId=...`

### 2. Verify Status (`GET`)
`GET https://www.premiumstorekathua.shop/donation/api/payment/gateway?txnId=ORD_...`

Returns `{ ok: true, txnId: "...", state: "COMPLETED" | "FAILED" | "PENDING" }`.

---

## Option 2: 1-File Drop-In SDK (`src/lib/phonepe-gateway.ts`)

Kisi bhi naye Next.js / Node.js project mein:
1. `@phonepe-pg/pg-sdk-node` install karein (`npm i @phonepe-pg/pg-sdk-node`).
2. `src/lib/phonepe-gateway.ts` file copy karein.
3. `.env` mein `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`, `PHONEPE_ENV=PRODUCTION` daalein.
4. `createPhonePeCheckout({ amountInRupees, redirectUrl })` aur `verifyPhonePeOrder(merchantOrderId)` call karein.
