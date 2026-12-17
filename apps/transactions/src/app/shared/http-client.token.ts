import { createHttpClient, type HttpClient } from '@bank-platform/http-client';
import { InjectionToken, type Provider } from '@angular/core';

export const HTTP_CLIENT = new InjectionToken<HttpClient>('BANK_HTTP_CLIENT');

export function provideBankHttpClient(): Provider {
  return {
    provide: HTTP_CLIENT,
    useFactory: () =>
      createHttpClient({
        baseURL: '/api',
        timeout: 8000,
        headers: {
          'Content-Type': 'application/json',
          'X-Bank-Channel': 'transactions-web',
        },
        interceptors: {
          onRequest: (request) => ({
            ...request,
            headers: {
              ...request.headers,
              'X-Correlation-Id': crypto.randomUUID(),
            },
          }),
        },
      }),
  };
}
