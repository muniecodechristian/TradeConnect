import { InsufficientCreditsError } from '../utils/errors/InsufficientCreditsError';

export interface UserProps {
  id?: string;
  betterAuthId?: string;
  clerkId?: string;
  role?: 'user' | 'admin';
  email: string;
  displayName: string;
  passwordHash?: string;
  credits: number;
  plan?: 'free' | 'pro';
  onboardingCompleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class UserAccount {
  private readonly _id?: string;
  private readonly _betterAuthId?: string;
  private readonly _clerkId?: string;
  private _role: 'user' | 'admin';
  private _email: string;
  private _displayName: string;
  private _passwordHash?: string;
  private _credits: number;
  private _plan: 'free' | 'pro';
  private _onboardingCompleted: boolean;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: UserProps) {
    this._id = props.id;
    this._betterAuthId = props.betterAuthId;
    this._clerkId = props.clerkId;
    this._role = props.role || 'user';
    this._email = props.email.toLowerCase().trim();
    this._displayName = props.displayName.trim();
    this._passwordHash = props.passwordHash;
    this._credits = typeof props.credits === 'number' && props.credits >= 0 ? props.credits : 3; // Default 3 free credits
    this._plan = props.plan || 'free';
    this._onboardingCompleted = Boolean(props.onboardingCompleted);
    this._createdAt = props.createdAt || new Date();
    this._updatedAt = props.updatedAt || new Date();
  }

  public get id(): string | undefined {
    return this._id;
  }

  public get betterAuthId(): string | undefined {
    return this._betterAuthId;
  }

  public get clerkId(): string | undefined {
    return this._clerkId;
  }

  public get role(): 'user' | 'admin' {
    return this._role;
  }

  public get email(): string {
    return this._email;
  }

  public get displayName(): string {
    return this._displayName;
  }

  public get passwordHash(): string | undefined {
    return this._passwordHash;
  }

  public get credits(): number {
    return this._credits;
  }

  public get plan(): 'free' | 'pro' {
    return this._plan;
  }

  public get onboardingCompleted(): boolean {
    return this._onboardingCompleted;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public hasSufficientCredits(required: number = 1): boolean {
    return this._credits >= required;
  }

  public consumeCredit(amount: number = 1): void {
    if (!this.hasSufficientCredits(amount)) {
      throw new InsufficientCreditsError();
    }
    this._credits -= amount;
    this._updatedAt = new Date();
  }

  public addCredits(amount: number): void {
    if (amount <= 0) throw new Error('Credit amount must be positive.');
    this._credits += amount;
    this._updatedAt = new Date();
  }

  public completeOnboarding(): void {
    this._onboardingCompleted = true;
    this._updatedAt = new Date();
  }

  public toJSON() {
    return {
      id: this._id,
      email: this._email,
      displayName: this._displayName,
      credits: this._credits,
      plan: this._plan,
      onboardingCompleted: this._onboardingCompleted,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };
  }
}
