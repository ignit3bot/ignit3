/**
 * Input validation helpers.
 *
 * Solana addresses are base58-encoded Ed25519 public keys. We validate the
 * encoding (no `0 O I l`), length (32–44 chars), and that the decoded byte
 * length is exactly 32 — without pulling in the `bs58` dependency.
 */

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]+$/;

/** Decode a base58 string to bytes, or null if it contains invalid chars. */
function base58Decode(input: string): Uint8Array | null {
  const bytes: number[] = [0];
  for (const char of input) {
    const value = BASE58_ALPHABET.indexOf(char);
    if (value === -1) return null;
    let carry = value;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  // Account for leading '1's (each is a leading zero byte).
  for (let k = 0; k < input.length && input[k] === "1"; k++) {
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

export function isValidSolanaAddress(address: string): boolean {
  const addr = address.trim();
  if (addr.length < 32 || addr.length > 44) return false;
  if (!BASE58_RE.test(addr)) return false;
  const decoded = base58Decode(addr);
  return decoded !== null && decoded.length === 32;
}

/** Shorten an address for display: `7xKX...83TQ`. */
export function truncateAddress(address: string, head = 4, tail = 4): string {
  if (address.length <= head + tail) return address;
  return `${address.slice(0, head)}...${address.slice(-tail)}`;
}
