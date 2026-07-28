import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MongoService } from '@screening-platform/shared-database';
import { RedisService } from '@screening-platform/shared-redis';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly mongo: MongoService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async check() {
    const [mongo, redis] = await Promise.all([
      this.mongo.isHealthy(),
      this.redis.isHealthy(),
    ]);
    const body = {
      status: mongo && redis ? 'ok' : 'degraded',
      checks: { mongo, redis },
    };
    if (!mongo || !redis) {
      throw new ServiceUnavailableException(body);
    }
    return body;
  }
}
