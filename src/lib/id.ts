/**
 * Generates a stable unique ID for client-side entities.
 *
 * We avoid using only Date.now() because adding multiple items quickly can
 * produce duplicate IDs and cause overwrites during backend sync.
 */
export function generateId(): string {
  const anyCrypto = (globalThis as unknown as { crypto?: Crypto }).crypto;
  if (anyCrypto?.randomUUID) return anyCrypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
