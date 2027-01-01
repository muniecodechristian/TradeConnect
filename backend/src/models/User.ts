import { Schema, model, Document } from 'mongoose';

export interface IUserDocument extends Document {
  email: string;
  betterAuthId?: string;
  clerkId?: string;
  role?: 'user' | 'admin';
  webhookSecretEncrypted?: string;
  webhookSecretIv?: string;
  webhookSecretAuthTag?: string;
  passwordHash?: string;
  displayName: string;
  credits: number;
  plan: 'free' | 'pro';
  onboardingCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    betterAuthId: { type: String, unique: true, sparse: true, trim: true, maxlength: 255 },
    clerkId: { type: String, unique: true, sparse: true, trim: true, maxlength: 255 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    webhookSecretEncrypted: { type: String, select: false },
    webhookSecretIv: { type: String, select: false },
    webhookSecretAuthTag: { type: String, select: false },
    passwordHash: { type: String, select: false },
    displayName: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    credits: { type: Number, required: true, default: 3, min: 0 },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    onboardingCompleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const UserModel = model<IUserDocument>('User', userSchema);
export default UserModel;
