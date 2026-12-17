// Keeps ordinary visitors out of the data page. It does not hide the data: the repository and the globe page are public.
// Runs in the browser and in Node (tools/set-password.ts).

export interface StoredPassword {
  /** Hex; empty until `npm run set-password` has been run. */
  salt: string;
  hash: string;
  iterations: number;
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16));

async function derive(password: string, salt: string, iterations: number) {
  // NFC: the same Korean text can arrive composed or decomposed, depending on the keyboard and terminal.
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations }, key, 256);
  return toHex(new Uint8Array(bits));
}

export async function hashPassword(password: string, iterations = 600_000): Promise<StoredPassword> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derive(password, salt, iterations), iterations };
}

export const isPassword = async (password: string, { salt, hash, iterations }: StoredPassword) =>
  hash !== '' && (await derive(password, salt, iterations)) === hash;
