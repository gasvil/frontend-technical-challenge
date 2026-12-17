import { isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

await bootstrap();

async function bootstrap(): Promise<void> {
  if (isDevMode()) {
    const { createMockWorker } = await import('@bank-platform/mock-api/browser');
    const worker = createMockWorker({ baseUrl: '/api', defaultDelayMs: 350 });
    await worker.start({ onUnhandledRequest: 'bypass' });
  }

  await bootstrapApplication(AppComponent, appConfig);
}
