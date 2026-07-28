import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { MongoService } from '@screening-platform/shared-database';
import { RedisService } from '@screening-platform/shared-redis';
import { ServiceEvent } from '@screening-platform/shared-interfaces';

@Injectable()
export class EventSubscriberService implements OnModuleInit {
  private readonly logger = new Logger(EventSubscriberService.name);

  constructor(
    private readonly mongo: MongoService,
    private readonly redis: RedisService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureIndexes();
    await this.redis.subscribeEvents((event) => {
      void this.handleEvent(event);
    });
    this.logger.log('Subscribed to service-a events');
  }

  private async ensureIndexes(): Promise<void> {
    const logs = this.mongo.collection('logs');
    await logs.createIndex({ timestamp: -1 });
    await logs.createIndex({ action: 1 });
    await logs.createIndex({ endpoint: 1 });
    await logs.createIndex({ status: 1 });
  }

  private async handleEvent(event: ServiceEvent): Promise<void> {
    try {
      await this.mongo.collection('logs').insertOne(event);
    } catch (error) {
      this.logger.error(
        `Failed to persist event ${event.id} (${event.action}): ${String(error)}`,
      );
    }
  }
}
