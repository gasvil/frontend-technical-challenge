import { describe, expect, it, vi } from 'vitest';
import {
  createHttpClient,
  HttpClientError,
  type HttpAdapter,
  type HttpAdapterRequest,
  type HttpResponse,
  type LoadingState,
} from '../../src';

describe('createHttpClient (unit with custom HttpAdapter)', () => {
  it('delegates GET, POST, PUT, and DELETE with merged headers and default timeout', async () => {
    const { adapter, requestSpy } = createMockAdapter();
    const client = createHttpClient({
      baseURL: 'https://api.bank.test',
      timeout: 5000,
      headers: { 'X-Channel': 'web', 'Content-Type': 'application/json' },
      adapter,
    });

    await client.get('/accounts', { headers: { 'X-Trace': '1' }, params: { status: 'ACTIVE' } });
    await client.post('/transactions', { amount: 100 });
    await client.put('/transactions/tx-1', { description: 'Updated' }, { timeout: 2000 });
    await client.delete('/transactions/tx-1');

    expect(requestSpy).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining<Partial<HttpAdapterRequest>>({
        method: 'GET',
        url: 'https://api.bank.test/accounts',
        timeout: 5000,
        params: { status: 'ACTIVE' },
        headers: { 'X-Channel': 'web', 'Content-Type': 'application/json', 'X-Trace': '1' },
      }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        method: 'POST',
        url: 'https://api.bank.test/transactions',
        body: { amount: 100 },
      }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        method: 'PUT',
        url: 'https://api.bank.test/transactions/tx-1',
        body: { description: 'Updated' },
        timeout: 2000,
      }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({ method: 'DELETE', url: 'https://api.bank.test/transactions/tx-1' }),
    );
  });

  it('executes async onRequest and onResponse interceptors', async () => {
    const { adapter, requestSpy } = createMockAdapter({
      data: { value: 1 },
      status: 200,
      statusText: 'OK',
      headers: {},
    });

    const client = createHttpClient({
      baseURL: 'https://api.bank.test',
      adapter,
      interceptors: {
        onRequest: async (req) => ({
          ...req,
          headers: { ...req.headers, Authorization: 'Bearer token-123' },
        }),
        onResponse: async (res) => ({
          ...res,
          headers: { ...res.headers, 'x-intercepted': 'true' },
        }),
      },
    });

    const response = await client.get<{ value: number }>('/accounts');

    expect(requestSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token-123' }),
      }),
    );
    expect(response.headers['x-intercepted']).toBe('true');
  });

  it('normalizes unknown adapter errors, runs onError interceptor, and resets loading state', async () => {
    const adapter: HttpAdapter = {
      request: vi.fn().mockRejectedValue(new Error('Adapter crashed')),
    };
    const onError = vi.fn((error: HttpClientError) => {
      return new HttpClientError({
        code: error.code,
        message: `Enriched: ${error.message}`,
        originalError: error.originalError,
      });
    });

    const client = createHttpClient({
      baseURL: 'https://api.bank.test',
      adapter,
      interceptors: { onError },
    });

    const transitions: boolean[] = [];
    client.subscribe((state) => transitions.push(state.isLoading));

    await expect(client.get('/accounts', { requestKey: 'accounts.list' })).rejects.toMatchObject({
      name: 'HttpClientError',
      code: 'UNKNOWN_ERROR',
      message: 'Enriched: Adapter crashed',
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(transitions).toEqual([true, false]);
    expect(client.isKeyLoading('accounts.list')).toBe(false);
    expect(client.getLoadingState().isLoading).toBe(false);
  });

  it('emits loading snapshots with requestKey while a request is pending', async () => {
    let resolveRequest!: (value: HttpResponse<string>) => void;
    const adapter: HttpAdapter = {
      request: vi.fn(
        () =>
          new Promise<HttpResponse<unknown>>((resolve) => {
            resolveRequest = resolve as (value: HttpResponse<string>) => void;
          }) as Promise<HttpResponse<never>>,
      ),
    };

    const client = createHttpClient({ baseURL: 'https://api.bank.test', adapter });
    const snapshots: LoadingState[] = [];
    client.subscribe((state) => snapshots.push(state));

    const pending = client.get<string>('/accounts', { requestKey: 'accounts.list' });

    expect(client.isKeyLoading('accounts.list')).toBe(true);
    expect(snapshots).toEqual([
      { isLoading: true, pendingCount: 1, keys: { 'accounts.list': true } },
    ]);

    resolveRequest({ data: 'ok', status: 200, statusText: 'OK', headers: {} });
    await pending;

    expect(client.isKeyLoading('accounts.list')).toBe(false);
    expect(snapshots.at(-1)).toEqual({ isLoading: false, pendingCount: 0, keys: {} });
  });

  it('resolves baseURL consistently for custom adapters, normalizing slashes and preserving absolute URLs', async () => {
    const { adapter, requestSpy } = createMockAdapter();
    const client = createHttpClient({
      baseURL: 'https://api.bank.test/v1/',
      adapter,
    });

    await client.get('/accounts');
    await client.get('accounts');
    await client.get('');
    await client.get('https://external.example.test/status');
    await client.get('//cdn.example.test/rates');

    expect(requestSpy).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ url: 'https://api.bank.test/v1/accounts' }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ url: 'https://api.bank.test/v1/accounts' }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ url: 'https://api.bank.test/v1/' }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({ url: 'https://external.example.test/status' }),
    );
    expect(requestSpy).toHaveBeenNthCalledWith(
      5,
      expect.objectContaining({ url: '//cdn.example.test/rates' }),
    );
  });
});

function createMockAdapter(
  defaultResponse: HttpResponse<unknown> = {
    data: {},
    status: 200,
    statusText: 'OK',
    headers: {},
  },
) {
  const requestSpy = vi.fn().mockResolvedValue(defaultResponse);
  const adapter: HttpAdapter = {
    request: requestSpy,
  };
  return { adapter, requestSpy };
}
