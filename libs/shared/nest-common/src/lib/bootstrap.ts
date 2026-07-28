import { Type, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppConfig, CONFIG_TOKEN } from '@screening-platform/shared-config';

export interface NestBootstrapOptions {
  title: string;
  description: string;
  resolvePort: (config: AppConfig) => number;
  version?: string;
}

/** Shared Nest bootstrap: logging, `/api` prefix, validation, CORS, Swagger. */
export async function bootstrapNestApp(
  AppModule: Type<unknown>,
  options: NestBootstrapOptions,
): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true }),
  );

  const config = app.get<AppConfig>(CONFIG_TOKEN);
  const swagger = new DocumentBuilder()
    .setTitle(options.title)
    .setDescription(options.description)
    .setVersion(options.version ?? '1.0')
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, swagger),
  );

  await app.listen(options.resolvePort(config));
}
