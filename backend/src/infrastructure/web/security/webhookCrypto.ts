import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { env } from '../../../config/env';
import { EncryptedWebhookSecret } from '../../../application/ports/output/UserRepositoryPort';

const encryptionKey = Buffer.from(env.webhookEncryptionKey, 'base64');

export function generateWebhookSecret(): string {
  return randomBytes(32).toString('base64url');
}

export function encryptWebhookSecret(secret: string): EncryptedWebhookSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
  const encryptedSecret = Buffer.concat([
    cipher.update(secret, 'utf8'),
    cipher.final(),
  ]);

  return {
    encryptedSecret: encryptedSecret.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
  };
}

export function decryptWebhookSecret(secret: EncryptedWebhookSecret): string {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    encryptionKey,
    Buffer.from(secret.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(secret.authTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(secret.encryptedSecret, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

export function verifyWebhookSignature(
  secret: string,
  timestamp: string,
  nonce: string,
  rawBody: Buffer,
  signature: string,
): boolean {
  if (!/^[a-f\d]{64}$/i.test(signature)) return false;

  const expected = createHmac('sha256', secret)
    .update(timestamp)
    .update('.')
    .update(nonce)
    .update('.')
    .update(rawBody)
    .digest();
  const received = Buffer.from(signature, 'hex');

  return received.length === expected.length && timingSafeEqual(received, expected);
}
