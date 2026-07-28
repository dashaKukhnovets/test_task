import { AppModule } from './app/app.module';
import { bootstrapNestApp } from '@screening-platform/shared-nest-common';

bootstrapNestApp(AppModule, {
  title: 'Service A - Character API',
  description: 'Rick and Morty data pipeline and search BFF',
  resolvePort: (config) => config.serviceAPort,
});
