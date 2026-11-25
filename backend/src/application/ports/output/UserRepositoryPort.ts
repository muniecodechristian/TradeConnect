import { UserAggregate } from '../../../domain/aggregates/UserAggregate';

export interface EncryptedWebhookSecret {
  encryptedSecret: string;
  iv: string;
  authTag: string;
}

export interface UserRepositoryPort {
  save(user: UserAggregate): Promise<UserAggregate>;
  findById(id: string): Promise<UserAggregate | null>;
  findByEmail(email: string): Promise<UserAggregate | null>;
  findByClerkId(clerkId: string): Promise<UserAggregate | null>;
  linkClerkId(id: string, clerkId: string, displayName: string): Promise<UserAggregate | null>;
  syncClerkProfile(
    id: string,
    clerkId: string,
    email: string,
    displayName: string,
  ): Promise<UserAggregate | null>;
  hasWebhookSecret(userId: string): Promise<boolean>;
  getWebhookSecret(userId: string): Promise<EncryptedWebhookSecret | null>;
  saveWebhookSecret(userId: string, secret: EncryptedWebhookSecret): Promise<boolean>;
  claimWebhookNonce(userId: string, nonce: string, expiresAt: Date): Promise<boolean>;
  decrementCredits(userId: string, amount?: number): Promise<UserAggregate>;
  addCredits(userId: string, amount: number): Promise<UserAggregate>;
  update(user: UserAggregate): Promise<UserAggregate>;
}
