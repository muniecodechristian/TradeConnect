import { UserAggregate } from '../../../domain/aggregates/UserAggregate';

export interface UserRepositoryPort {
  save(user: UserAggregate): Promise<UserAggregate>;
  findById(id: string): Promise<UserAggregate | null>;
  findByEmail(email: string): Promise<UserAggregate | null>;
  findByClerkId(clerkId: string): Promise<UserAggregate | null>;
  linkClerkId(id: string, clerkId: string, displayName: string): Promise<UserAggregate | null>;
  decrementCredits(userId: string, amount?: number): Promise<UserAggregate>;
  addCredits(userId: string, amount: number): Promise<UserAggregate>;
  update(user: UserAggregate): Promise<UserAggregate>;
}
