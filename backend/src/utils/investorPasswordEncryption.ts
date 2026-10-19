import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../config/env';

const algorithm = 'aes-256-gcm';

function getEncryptionKey(): Buffer {
  const key = env.investorPasswordEncryptionKey;

  if (!key || !/^[\da-fA-F]{64}$/.test(key)) {
    throw new Error(
      'INVESTOR_PASSWORD_ENCRYPTION_KEY must be set to a 32-byte key encoded as 64 hexadecimal characters',
    );
  }

  return Buffer.from(key, 'hex');
}

export function encryptInvestorPassword(password: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(algorithm, getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [iv, authTag, ciphertext].map((part) => part.toString('hex')).join('.');
}

export function decryptInvestorPassword(encrypted: string): string {
  const [ivHex, authTagHex, ciphertextHex, ...extraParts] = encrypted.split('.');

  if (!ivHex || !authTagHex || !ciphertextHex || extraParts.length > 0) {
    throw new Error('Invalid encrypted investor password format');
  }

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const ciphertext = Buffer.from(ciphertextHex, 'hex');

  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error('Invalid encrypted investor password format');
  }

  const decipher = createDecipheriv(algorithm, getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}
