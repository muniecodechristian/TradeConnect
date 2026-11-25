import { Types } from 'mongoose';
import { UserRepositoryPort } from '../../../application/ports/output/UserRepositoryPort';
import { UserAggregate } from '../../../domain/aggregates/UserAggregate';
import { UserModel, IUserDocument } from '../../../models/User';
import { WebhookNonceModel } from '../../../models/WebhookNonce';
import { InsufficientCreditsError } from '../../../domain/exceptions/InsufficientCreditsError';
import { EncryptedWebhookSecret } from '../../../application/ports/output/UserRepositoryPort';

export class MongoUserRepository implements UserRepositoryPort {
  private toAggregate(doc: IUserDocument): UserAggregate {
    return new UserAggregate({
      id: doc._id.toString(),
      clerkId: doc.clerkId,
      email: doc.email,
      displayName: doc.displayName,
      passwordHash: doc.passwordHash,
      credits: doc.credits,
      plan: doc.plan,
      onboardingCompleted: doc.onboardingCompleted,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }

  public async save(user: UserAggregate): Promise<UserAggregate> {
    const created = await UserModel.create({
      email: user.email,
      displayName: user.displayName,
      clerkId: user.clerkId,
      passwordHash: user.passwordHash,
      credits: user.credits,
      plan: user.plan,
      onboardingCompleted: user.onboardingCompleted,
    });

    return this.toAggregate(created);
  }

  public async findById(id: string): Promise<UserAggregate | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await UserModel.findById(id);
    return doc ? this.toAggregate(doc) : null;
  }

  public async findByEmail(email: string): Promise<UserAggregate | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase().trim() });
    return doc ? this.toAggregate(doc) : null;
  }

  public async findByClerkId(clerkId: string): Promise<UserAggregate | null> {
    const doc = await UserModel.findOne({ clerkId });
    return doc ? this.toAggregate(doc) : null;
  }

  public async linkClerkId(
    id: string,
    clerkId: string,
    displayName: string,
  ): Promise<UserAggregate | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const doc = await UserModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        $or: [{ clerkId: { $exists: false } }, { clerkId: null }],
      },
      { $set: { clerkId, displayName } },
      { new: true, runValidators: true },
    );
    return doc ? this.toAggregate(doc) : null;
  }

  public async syncClerkProfile(
    id: string,
    clerkId: string,
    email: string,
    displayName: string,
  ): Promise<UserAggregate | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const doc = await UserModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), clerkId },
      { $set: { email: email.toLowerCase().trim(), displayName: displayName.trim() } },
      { new: true, runValidators: true },
    );
    return doc ? this.toAggregate(doc) : null;
  }

  public async hasWebhookSecret(userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) return false;
    return Boolean(await UserModel.exists({
      _id: new Types.ObjectId(userId),
      webhookSecretEncrypted: { $exists: true },
    }));
  }

  public async getWebhookSecret(userId: string): Promise<EncryptedWebhookSecret | null> {
    if (!Types.ObjectId.isValid(userId)) return null;

    const doc = await UserModel.findById(userId)
      .select('+webhookSecretEncrypted +webhookSecretIv +webhookSecretAuthTag');
    if (!doc?.webhookSecretEncrypted || !doc.webhookSecretIv || !doc.webhookSecretAuthTag) {
      return null;
    }

    return {
      encryptedSecret: doc.webhookSecretEncrypted,
      iv: doc.webhookSecretIv,
      authTag: doc.webhookSecretAuthTag,
    };
  }

  public async saveWebhookSecret(userId: string, secret: EncryptedWebhookSecret): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) return false;
    const result = await UserModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      {
        $set: {
          webhookSecretEncrypted: secret.encryptedSecret,
          webhookSecretIv: secret.iv,
          webhookSecretAuthTag: secret.authTag,
        },
      },
    );
    return result.matchedCount === 1;
  }

  public async claimWebhookNonce(userId: string, nonce: string, expiresAt: Date): Promise<boolean> {
    try {
      await WebhookNonceModel.create({ userId, nonce, expiresAt });
      return true;
    } catch (error) {
      if (
        typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === 11000
      ) {
        return false;
      }
      throw error;
    }
  }

  public async decrementCredits(userId: string, amount: number = 1): Promise<UserAggregate> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error(`Invalid User ID: ${userId}`);
    }

    // Atomic update: only decrement if credits >= amount
    const updated = await UserModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId), credits: { $gte: amount } },
      { $inc: { credits: -amount } },
      { new: true },
    );

    if (!updated) {
      throw new InsufficientCreditsError('Failed to decrement credits. Balance is insufficient.');
    }

    return this.toAggregate(updated);
  }

  public async addCredits(userId: string, amount: number): Promise<UserAggregate> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error(`Invalid User ID: ${userId}`);
    }

    const updated = await UserModel.findByIdAndUpdate(
      userId,
      { $inc: { credits: amount } },
      { new: true },
    );

    if (!updated) {
      throw new Error(`User with ID ${userId} not found.`);
    }

    return this.toAggregate(updated);
  }

  public async update(user: UserAggregate): Promise<UserAggregate> {
    if (!user.id || !Types.ObjectId.isValid(user.id)) {
      throw new Error(`Invalid User ID: ${user.id}`);
    }

    const updated = await UserModel.findByIdAndUpdate(
      user.id,
      {
        displayName: user.displayName,
        plan: user.plan,
        onboardingCompleted: user.onboardingCompleted,
      },
      { new: true },
    );

    if (!updated) {
      throw new Error(`User with ID ${user.id} not found.`);
    }

    return this.toAggregate(updated);
  }
}
