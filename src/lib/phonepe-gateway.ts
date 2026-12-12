import { StandardCheckoutClient, Env, StandardCheckoutPayRequest } from '@phonepe-pg/pg-sdk-node';

export interface GatewayConfig {
  clientId?: string;
  clientSecret?: string;
  clientVersion?: number;
  environment?: 'PRODUCTION' | 'SANDBOX';
}

export interface CreateOrderInput {
  amountInRupees: number;
  redirectUrl: string;
  merchantOrderId?: string;
}

export function getPhonePeConfig(overrides?: GatewayConfig) {
  const clientId = overrides?.clientId || process.env.PHONEPE_CLIENT_ID || process.env.PHONEPE_MERCHANT_ID || '';
  const clientSecret = overrides?.clientSecret || process.env.PHONEPE_CLIENT_SECRET || process.env.PHONEPE_SALT_KEY || '';
  const clientVersion = overrides?.clientVersion || parseInt(process.env.PHONEPE_CLIENT_VERSION || '1', 10);
  const envStr = (overrides?.environment || process.env.PHONEPE_ENV || 'PRODUCTION').toUpperCase();
  const env = envStr === 'PRODUCTION' ? Env.PRODUCTION : Env.SANDBOX;

  return { clientId, clientSecret, clientVersion, env };
}

export function isPhonePeConfigured(overrides?: GatewayConfig): boolean {
  const { clientId, clientSecret } = getPhonePeConfig(overrides);
  return Boolean(clientId && clientSecret);
}

/**
 * Reusable helper to create a PhonePe checkout redirect URL.
 * Works standalone in any Next.js / Node project using @phonepe-pg/pg-sdk-node.
 */
export async function createPhonePeCheckout(input: CreateOrderInput, overrides?: GatewayConfig) {
  const { clientId, clientSecret, clientVersion, env } = getPhonePeConfig(overrides);
  if (!clientId || !clientSecret) {
    throw new Error('PhonePe payment gateway credentials are not configured on the server.');
  }

  const amountInPaise = Math.round(Number(input.amountInRupees) * 100);
  if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
    throw new Error('Amount must be at least ₹1.');
  }

  const merchantOrderId =
    input.merchantOrderId || `PSK_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const client = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);
  const request = StandardCheckoutPayRequest.builder()
    .merchantOrderId(merchantOrderId)
    .amount(amountInPaise)
    .redirectUrl(input.redirectUrl)
    .build();

  const response = await client.pay(request);
  if (!response.redirectUrl) {
    throw new Error('PhonePe SDK returned no redirect URL.');
  }

  return {
    merchantOrderId,
    amountInRupees: Number(input.amountInRupees),
    redirectUrl: response.redirectUrl,
  };
}

/**
 * Reusable helper to verify a PhonePe order status by merchantOrderId.
 */
export async function verifyPhonePeOrder(merchantOrderId: string, overrides?: GatewayConfig) {
  const { clientId, clientSecret, clientVersion, env } = getPhonePeConfig(overrides);
  if (!clientId || !clientSecret) {
    throw new Error('PhonePe payment gateway credentials are not configured on the server.');
  }

  const client = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);
  const statusResponse = await client.getOrderStatus(merchantOrderId);

  return {
    merchantOrderId,
    state: statusResponse.state, // COMPLETED | FAILED | PENDING
    raw: statusResponse,
  };
}

/**
 * Allowlist check for cross-project returnUrl redirects via premiumstorekathua.shop gateway.
 */
export function isAllowedReturnUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const extraOrigins = (process.env.ALLOWED_GATEWAY_HOSTS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    return (
      host === 'premiumstorekathua.shop' ||
      host.endsWith('.premiumstorekathua.shop') ||
      host.endsWith('.vercel.app') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      extraOrigins.includes(host)
    );
  } catch {
    return false;
  }
}
