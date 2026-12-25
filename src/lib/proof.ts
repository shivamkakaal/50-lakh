const PROOF_TAG_REGEX = /\s*\[proof:(https?:\/\/[^\]]+)\]/i;

/**
 * Encodes an optional proof screenshot URL inside the donation message field
 * so no database schema migration is required.
 */
export function encodeMessageWithProof(message: string, proofUrl?: string | null): string {
  const cleanMsg = (message || '').replace(PROOF_TAG_REGEX, '').trim();
  if (!proofUrl) return cleanMsg;
  return cleanMsg ? `${cleanMsg} [proof:${proofUrl}]` : `[proof:${proofUrl}]`;
}

/**
 * Extracts the clean display message and optional proof URL from a stored message.
 */
export function parseMessageAndProof(rawMessage?: string | null): {
  text: string;
  proofUrl: string | null;
} {
  if (!rawMessage) return { text: '', proofUrl: null };
  const match = rawMessage.match(PROOF_TAG_REGEX);
  const proofUrl = match ? match[1] : null;
  const text = rawMessage.replace(PROOF_TAG_REGEX, '').trim();
  return { text, proofUrl };
}
