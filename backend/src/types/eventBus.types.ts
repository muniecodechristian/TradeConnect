export interface EventBus {
  publish<T>(routingKey: string, payload: T): Promise<boolean>;
}

