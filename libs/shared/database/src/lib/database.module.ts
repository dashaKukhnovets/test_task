import { DynamicModule, Global, Module } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';
import { AppConfig, CONFIG_TOKEN } from '@screening-platform/shared-config';
import { MONGO_CLIENT, MONGO_DB, MongoService } from './mongo.service';

@Global()
@Module({})
export class DatabaseModule {
  static forRoot(): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [
        {
          provide: MONGO_CLIENT,
          inject: [CONFIG_TOKEN],
          useFactory: async (config: AppConfig): Promise<MongoClient> => {
            const client = new MongoClient(config.mongoUri);
            await client.connect();
            return client;
          },
        },
        {
          provide: MONGO_DB,
          inject: [MONGO_CLIENT, CONFIG_TOKEN],
          useFactory: (client: MongoClient, config: AppConfig): Db => {
            const dbName =
              new URL(config.mongoUri).pathname.replace(/^\//, '') || 'screening';
            return client.db(dbName);
          },
        },
        MongoService,
      ],
      exports: [MongoService, MONGO_CLIENT, MONGO_DB],
    };
  }
}
