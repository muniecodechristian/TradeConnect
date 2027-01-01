import { UserAccount } from '../models/UserAccount';

export interface EncryptedWebhookSecret {
  encryptedSecret: string;
  iv: string;
  authTag: string;
}

export interface UserRepository {
  save(user: UserAccount): Promise<UserAccount>;
  findById(id: string): Promise<UserAccount | null>;
  findByEmail(email: string): Promise<UserAccount | null>;
  findByBetterAuthId(betterAuthId: string): Promise<UserAccount | null>;
  linkBetterAuthId(
    id: string,
    betterAuthId: string,
    displayName: string,
  ): Promise<UserAccount | null>;
  findByClerkId(clerkId: string): Promise<UserAccount | null>;
  linkClerkId(id: string, clerkId: string, displayName: string): Promise<UserAccount | null>;
  syncClerkProfile(
    id: string,
    clerkId: string,
    email: string,
    displayName: string,
  ): Promise<UserAccount | null>;
  hasWebhookSecret(userId: string): Promise<boolean>;
  getWebhookSecret(userId: string): Promise<EncryptedWebhookSecret | null>;
  saveWebhookSecret(userId: string, secret: EncryptedWebhookSecret): Promise<boolean>;
  claimWebhookNonce(userId: string, nonce: string, expiresAt: Date): Promise<boolean>;
  decrementCredits(userId: string, amount?: number): Promise<UserAccount>;
  addCredits(userId: string, amount: number): Promise<UserAccount>;
  update(user: UserAccount): Promise<UserAccount>;
}
