import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';
import {
  EventAction,
  EventStatus,
  SERVICE_A_EVENTS_CHANNEL,
  ServiceEvent,
} from '@screening-platform/shared-interfaces';
import { randomUUID } from 'crypto';

export const REDIS_CLIENT = 'REDIS_CLIENT';
export const REDIS_SUBSCRIBER = 'REDIS_SUBSCRIBER';

export interface TimeSeriesLabels {
  service: string;
  endpoint: string;
  action: EventAction;
  status: EventStatus;
}

export interface ActivityPayload {
  service: string;
  endpoint: string;
  action: EventAction;
  status: EventStatus;
  metadata?: Record<string, unknown>;
  /** When false, only publishes the event (no TimeSeries sample). Default true. */
  withMetric?: boolean;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly subscribers = new Map<
    string,
    Set<(payload: ServiceEvent) => void>
  >();

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @Inject(REDIS_SUBSCRIBER) private readonly subscriber: Redis,
  ) {}

  onModuleInit(): void {
    this.subscriber.on('message', (channel: string, message: string) => {
      const handlers = this.subscribers.get(channel);
      if (!handlers) return;
      try {
        const payload = JSON.parse(message) as ServiceEvent;
        handlers.forEach((handler) => handler(payload));
      } catch {
        // ignore malformed messages
      }
    });
  }

  /**
   * Record a TimeSeries sample and publish a matching domain event.
   */
  async trackActivity(activity: ActivityPayload): Promise<ServiceEvent> {
    const { withMetric = true, metadata, ...labels } = activity;
    if (withMetric) {
      await this.recordMetric(labels);
    }
    return this.publishEvent({ ...labels, metadata });
  }

  async publishEvent(
    event: Omit<ServiceEvent, 'id' | 'timestamp'>,
  ): Promise<ServiceEvent> {
    const payload: ServiceEvent = {
      ...event,
      id: randomUUID(),
      timestamp: Date.now(),
    };
    await this.redis.publish(SERVICE_A_EVENTS_CHANNEL, JSON.stringify(payload));
    return payload;
  }

  async subscribeEvents(
    handler: (event: ServiceEvent) => void,
    channel = SERVICE_A_EVENTS_CHANNEL,
  ): Promise<void> {
    if (!this.subscribers.has(channel)) {
      this.subscribers.set(channel, new Set());
      await this.subscriber.subscribe(channel);
    }
    this.subscribers.get(channel)!.add(handler);
  }

  async recordMetric(labels: TimeSeriesLabels, value = 1): Promise<void> {
    const key = `ts:${labels.action}:${labels.status}`;
    const args = [
      key,
      '*',
      value.toString(),
      'LABELS',
      'service',
      labels.service,
      'endpoint',
      labels.endpoint,
      'action',
      labels.action,
      'status',
      labels.status,
    ];
    try {
      await this.redis.call('TS.ADD', ...args);
    } catch (addError) {
      try {
        await this.redis.call(
          'TS.CREATE',
          key,
          'LABELS',
          'service',
          labels.service,
          'endpoint',
          labels.endpoint,
          'action',
          labels.action,
          'status',
          labels.status,
        );
        await this.redis.call('TS.ADD', ...args);
      } catch (createError) {
        this.logger.warn(
          `TimeSeries write failed for ${key}: ${String(createError)} (add: ${String(addError)})`,
        );
      }
    }
  }

  async isHealthy(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
    await this.subscriber.quit();
  }
}
