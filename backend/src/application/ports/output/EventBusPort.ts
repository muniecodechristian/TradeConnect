export interface EventBusPort {
  publish<T>(routingKey: string, payload: T): Promise<boolean>;
}

