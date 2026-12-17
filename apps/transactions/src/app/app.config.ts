import { provideZonelessChangeDetection, type ApplicationConfig } from '@angular/core';
import { provideBankHttpClient } from './shared/http-client.token';

export const appConfig: ApplicationConfig = {
  providers: [provideZonelessChangeDetection(), provideBankHttpClient()],
};
