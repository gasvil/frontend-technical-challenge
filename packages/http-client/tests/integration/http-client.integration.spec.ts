import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createHttpClient, HttpClientError, type LoadingState } from '../../src';

interface TestItem {
  id: string;
  name: string;
  category: string;
  active: boolean;
}

interface CreateItemPayload {
  name: string;
  category: string;
}

interface UpdateItemPayload {
  name?: string;
  category?: string;
  active?: boolean;
}

const BASE_URL = 'http://api.example.test/api';
const INITIAL_ITEMS: readonly TestItem[] = [
  { id: 'item-1', name: 'Alpha', category: 'core', active: true },
  { id: 'item-2', name: 'Beta', category: 'core', active: false },
  { id: 'item-3', name: 'Gamma', category: 'extra', active: true },
];

let items: TestItem[] = cloneInitialItems();

const server = setupServer(...createHandlers());

describe('HttpClient integration with MSW', () => {
  const client = createHttpClient({
    baseURL: BASE_URL,
    timeout: 1000,
    headers: { 'X-Client-Name': 'integration-test' },
  });

  beforeAll(() => {
    server.listen({ onUnhandledRequest: 'error' });
  });

  afterEach(() => {
    server.resetHandlers();
    items = cloneInitialItems();
  });

  afterAll(() => {
    server.close();
  });

  it('lists items and filters by query parameter', async () => {
    const allResponse = await client.get<TestItem[]>('/items');
    expect(allResponse.status).toBe(200);
    expect(allResponse.data).toHaveLength(INITIAL_ITEMS.length);
    expect(allResponse.headers['content-type']).toContain('application/json');

    const activeResponse = await client.get<TestItem[]>('/items', {
      params: { active: true },
    });
    expect(activeResponse.data.every((item) => item.active)).toBe(true);
    expect(activeResponse.data).toHaveLength(2);
  });

  it('retrieves a single item by id and normalizes 404 responses', async () => {
    const response = await client.get<TestItem>('/items/item-1');
    expect(response.status).toBe(200);
    expect(response.data.id).toBe('item-1');

    await expect(client.get<TestItem>('/items/item-999')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
      message: 'Item "item-999" was not found',
    });
  });

  it('supports creating, updating, and deleting items', async () => {
    const payload: CreateItemPayload = { name: 'Delta', category: 'extra' };

    const created = await client.post<TestItem, CreateItemPayload>('/items', payload);
    expect(created.status).toBe(201);
    expect(created.data.name).toBe('Delta');
    expect(created.data.category).toBe('extra');

    const detail = await client.get<TestItem>(`/items/${created.data.id}`);
    expect(detail.data.id).toBe(created.data.id);

    const updated = await client.put<TestItem, UpdateItemPayload>(`/items/${created.data.id}`, {
      category: 'core',
      active: false,
    });
    expect(updated.status).toBe(200);
    expect(updated.data.category).toBe('core');
    expect(updated.data.active).toBe(false);

    const deleted = await client.delete(`/items/${created.data.id}`);
    expect(deleted.status).toBe(204);

    await expect(client.get(`/items/${created.data.id}`)).rejects.toBeInstanceOf(HttpClientError);
  });

  it('normalizes 400 validation errors preserving server details', async () => {
    try {
      await client.post('/items', { name: '' });
      expect.unreachable('Expected POST /items to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpClientError);
      const httpError = error as HttpClientError;
      expect(httpError.code).toBe('BAD_REQUEST');
      expect(httpError.status).toBe(400);
      expect(httpError.message).toBe('Invalid item payload');
      expect(httpError.details).toEqual({
        message: 'Invalid item payload',
        fields: ['name', 'category'],
      });
    }
  });

  it('normalizes 500 server errors and network failures', async () => {
    await expect(client.get('/error', { params: { status: 500 } })).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      status: 500,
    });

    await expect(client.get('/error', { params: { type: 'network' } })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('normalizes timeout errors when server latency exceeds request timeout', async () => {
    await expect(client.get('/slow', { params: { delay: 150 }, timeout: 25 })).rejects.toMatchObject(
      {
        code: 'TIMEOUT_ERROR',
      },
    );
  });

  it('normalizes aborted requests into CANCELLED_ERROR', async () => {
    const controller = new AbortController();
    const requestPromise = client.get('/slow', {
      params: { delay: 200 },
      signal: controller.signal,
    });

    controller.abort();

    await expect(requestPromise).rejects.toMatchObject({
      code: 'CANCELLED_ERROR',
      message: 'Request was cancelled',
    });
  });

  it('tracks global and keyed loading states across real async requests', async () => {
    const snapshots: LoadingState[] = [];
    const unsubscribe = client.subscribe((state) => snapshots.push(state));

    try {
      await client.get('/slow', { params: { delay: 20 }, requestKey: 'items.slow' });
      expect(snapshots).toEqual([
        { isLoading: true, pendingCount: 1, keys: { 'items.slow': true } },
        { isLoading: false, pendingCount: 0, keys: {} },
      ]);
      expect(client.isKeyLoading('items.slow')).toBe(false);
    } finally {
      unsubscribe();
    }
  });
});

function cloneInitialItems(): TestItem[] {
  return INITIAL_ITEMS.map((item) => ({ ...item }));
}

function createHandlers() {
  return [
    http.get(`${BASE_URL}/items`, ({ request }) => {
      const url = new URL(request.url);
      const activeParam = url.searchParams.get('active');
      const result =
        activeParam === null
          ? items
          : items.filter((item) => String(item.active) === activeParam);

      return HttpResponse.json(result);
    }),

    http.get(`${BASE_URL}/items/:id`, ({ params }) => {
      const item = items.find((entry) => entry.id === params['id']);
      if (!item) {
        return HttpResponse.json(
          { message: `Item "${String(params['id'])}" was not found` },
          { status: 404 },
        );
      }

      return HttpResponse.json(item);
    }),

    http.post(`${BASE_URL}/items`, async ({ request }) => {
      const payload = (await request.json()) as Partial<CreateItemPayload>;
      if (!payload.name?.trim() || !payload.category?.trim()) {
        return HttpResponse.json(
          { message: 'Invalid item payload', fields: ['name', 'category'] },
          { status: 400 },
        );
      }

      const created: TestItem = {
        id: `item-${items.length + 1}`,
        name: payload.name.trim(),
        category: payload.category.trim(),
        active: true,
      };
      items = [...items, created];

      return HttpResponse.json(created, { status: 201 });
    }),

    http.put(`${BASE_URL}/items/:id`, async ({ params, request }) => {
      const index = items.findIndex((entry) => entry.id === params['id']);
      const current = index === -1 ? undefined : items[index];
      if (!current) {
        return HttpResponse.json(
          { message: `Item "${String(params['id'])}" was not found` },
          { status: 404 },
        );
      }

      const payload = (await request.json()) as UpdateItemPayload;
      const updated: TestItem = {
        ...current,
        name: payload.name ?? current.name,
        category: payload.category ?? current.category,
        active: payload.active ?? current.active,
      };
      items[index] = updated;

      return HttpResponse.json(updated);
    }),

    http.delete(`${BASE_URL}/items/:id`, ({ params }) => {
      const index = items.findIndex((entry) => entry.id === params['id']);
      if (index === -1) {
        return HttpResponse.json(
          { message: `Item "${String(params['id'])}" was not found` },
          { status: 404 },
        );
      }

      items.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${BASE_URL}/slow`, async ({ request }) => {
      const url = new URL(request.url);
      const delayMs = Number(url.searchParams.get('delay') ?? 50);
      await delay(Number.isFinite(delayMs) && delayMs > 0 ? delayMs : 50);
      return HttpResponse.json({ ok: true });
    }),

    http.get(`${BASE_URL}/error`, ({ request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get('type') === 'network') {
        return HttpResponse.error();
      }

      const status = Number(url.searchParams.get('status') ?? 500);
      return HttpResponse.json({ message: `Simulated ${status} error` }, { status });
    }),
  ];
}
