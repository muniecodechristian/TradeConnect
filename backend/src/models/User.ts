import { Schema, model } from 'mongoose';

export interface User {
  email: string;
  passwordHash: string;
  displayName: string;
}

const userSchema = new Schema<User>(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export default model<User>('User', userSchema);
