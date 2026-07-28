import { AppModule } from './app/app.module';
import { bootstrapNestApp } from '@screening-platform/shared-nest-common';

bootstrapNestApp(AppModule, {
  title: 'Service B - Logs & Reports',
  description: 'Event log storage and PDF report generation',
  resolvePort: (config) => config.serviceBPort,
});
