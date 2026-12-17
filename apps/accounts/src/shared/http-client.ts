import { createHttpClient } from '@bank-platform/http-client';

export const httpClient = createHttpClient({
  baseURL: '/api',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    'X-Bank-Channel': 'accounts-web',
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
});
