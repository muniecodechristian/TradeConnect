import { Schema, model, Document } from 'mongoose';

interface IWebhookNonceDocument extends Document {
  userId: string;
  nonce: string;
  expiresAt: Date;
}

const webhookNonceSchema = new Schema<IWebhookNonceDocument>(
  {
    userId: { type: String, required: true },
    nonce: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

webhookNonceSchema.index({ userId: 1, nonce: 1 }, { unique: true });
webhookNonceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const WebhookNonceModel = model<IWebhookNonceDocument>('WebhookNonce', webhookNonceSchema);
