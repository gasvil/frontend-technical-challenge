import { delay, http, HttpResponse } from 'msw';
import { mockDb } from './data/fixtures';
import type { CreateTransactionPayload, Transaction, UpdateTransactionPayload } from './types';

export interface MockHandlersOptions {
  baseUrl?: string;
  defaultDelayMs?: number;
}

export function createHandlers(options: MockHandlersOptions = {}) {
  const baseUrl = normalizeBaseUrl(options.baseUrl ?? '/api');
  const defaultDelayMs = options.defaultDelayMs ?? 0;

  return [
    http.all(`${baseUrl}/*`, async ({ request }) => {
      const simulated = await applyRequestSimulation(request, defaultDelayMs);
      return simulated ?? undefined;
    }),
    ...createAccountHandlers(baseUrl),
    ...createTransactionHandlers(baseUrl),
  ];
}

export const handlers = createHandlers();

function createAccountHandlers(baseUrl: string) {
  return [
    http.get(`${baseUrl}/accounts`, ({ request }) => {
      const url = new URL(request.url);
      const statusFilter = url.searchParams.get('status');
      const accounts = statusFilter
        ? mockDb.accounts.filter((account) => account.status === statusFilter)
        : mockDb.accounts;

      return HttpResponse.json(accounts);
    }),

    http.get(`${baseUrl}/accounts/:id`, ({ params }) => {
      const account = mockDb.accounts.find((item) => item.id === params['id']);
      if (!account) {
        return notFoundResponse('Account', params['id']);
      }

      return HttpResponse.json(account);
    }),
  ];
}

function createTransactionHandlers(baseUrl: string) {
  return [
    http.get(`${baseUrl}/transactions`, ({ request }) => {
      const url = new URL(request.url);
      const accountId = url.searchParams.get('accountId');
      const transactions = accountId
        ? mockDb.transactions.filter((tx) => tx.accountId === accountId)
        : mockDb.transactions;

      return HttpResponse.json(transactions);
    }),

    http.get(`${baseUrl}/transactions/:id`, ({ params }) => {
      const transaction = mockDb.transactions.find((item) => item.id === params['id']);
      if (!transaction) {
        return notFoundResponse('Transaction', params['id']);
      }

      return HttpResponse.json(transaction);
    }),

    http.post(`${baseUrl}/transactions`, async ({ request }) => {
      const payload = (await request.json()) as Partial<CreateTransactionPayload>;
      if (
        !payload.accountId ||
        !payload.type ||
        !payload.description?.trim() ||
        typeof payload.amount !== 'number' ||
        payload.amount <= 0
      ) {
        return HttpResponse.json(
          {
            message: 'Invalid transaction payload',
            fields: ['accountId', 'type', 'amount', 'description'],
          },
          { status: 400 },
        );
      }

      const account = mockDb.accounts.find((item) => item.id === payload.accountId);
      if (!account) {
        return HttpResponse.json(
          { message: `Account "${payload.accountId}" does not exist` },
          { status: 404 },
        );
      }

      const created: Transaction = {
        id: `tx-${crypto.randomUUID()}`,
        accountId: payload.accountId,
        type: payload.type,
        amount: Number(payload.amount.toFixed(2)),
        currency: 'USD',
        description: payload.description.trim(),
        category: payload.category?.trim() || 'General',
        status: 'COMPLETED',
        createdAt: new Date().toISOString(),
      };

      mockDb.transactions = [created, ...mockDb.transactions];
      account.balance =
        payload.type === 'CREDIT'
          ? Number((account.balance + created.amount).toFixed(2))
          : Number((account.balance - created.amount).toFixed(2));

      return HttpResponse.json(created, { status: 201 });
    }),

    http.put(`${baseUrl}/transactions/:id`, async ({ params, request }) => {
      const index = mockDb.transactions.findIndex((item) => item.id === params['id']);
      if (index === -1) {
        return notFoundResponse('Transaction', params['id']);
      }

      const current = mockDb.transactions[index]!;
      const payload = (await request.json()) as UpdateTransactionPayload;
      const updated: Transaction = {
        ...current,
        description: payload.description ?? current.description,
        category: payload.category ?? current.category,
        status: payload.status ?? current.status,
      };

      mockDb.transactions[index] = updated;
      return HttpResponse.json(updated);
    }),

    http.delete(`${baseUrl}/transactions/:id`, ({ params }) => {
      const index = mockDb.transactions.findIndex((item) => item.id === params['id']);
      if (index === -1) {
        return notFoundResponse('Transaction', params['id']);
      }

      mockDb.transactions.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

async function applyRequestSimulation(
  request: Request,
  defaultDelayMs: number,
): Promise<Response | null> {
  const url = new URL(request.url);
  const requestedDelay = Number(url.searchParams.get('delay') ?? defaultDelayMs);
  if (Number.isFinite(requestedDelay) && requestedDelay > 0) {
    await delay(requestedDelay);
  }

  const simulatedError = url.searchParams.get('simulateError');
  if (simulatedError === 'network') {
    return HttpResponse.error();
  }

  if (simulatedError) {
    const status = Number(simulatedError);
    if (Number.isInteger(status) && status >= 400 && status <= 599) {
      return HttpResponse.json(
        { message: `Simulated ${status} error from banking mock API` },
        { status },
      );
    }
  }

  return null;
}

function notFoundResponse(entity: string, id: unknown): Response {
  return HttpResponse.json({ message: `${entity} "${String(id)}" was not found` }, { status: 404 });
}
