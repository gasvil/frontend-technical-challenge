import type { Account, CreateTransactionPayload, Transaction } from '@gasvil/mock-api';
import { inject, Injectable } from '@angular/core';
import { HTTP_CLIENT } from '../../../shared/http-client.token';

export const TRANSACTION_REQUEST_KEYS = {
  accounts: 'transactions.accounts',
  list: 'transactions.list',
  detail: 'transactions.detail',
  create: 'transactions.create',
} as const;

export interface ListTransactionsOptions {
  accountId?: string;
  simulateError?: 500 | 'network';
  signal?: AbortSignal;
}

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private readonly httpClient = inject(HTTP_CLIENT);

  public async listAccounts(): Promise<Account[]> {
    const response = await this.httpClient.get<Account[]>('/accounts', {
      requestKey: TRANSACTION_REQUEST_KEYS.accounts,
    });
    return response.data;
  }

  public async listTransactions(options: ListTransactionsOptions = {}): Promise<Transaction[]> {
    const response = await this.httpClient.get<Transaction[]>('/transactions', {
      requestKey: TRANSACTION_REQUEST_KEYS.list,
      signal: options.signal,
      params: {
        accountId: options.accountId,
        simulateError: options.simulateError,
      },
    });
    return response.data;
  }

  public async getTransactionById(id: string, signal?: AbortSignal): Promise<Transaction> {
    const response = await this.httpClient.get<Transaction>(`/transactions/${id}`, {
      requestKey: TRANSACTION_REQUEST_KEYS.detail,
      signal,
    });
    return response.data;
  }

  public async createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
    const response = await this.httpClient.post<Transaction, CreateTransactionPayload>(
      '/transactions',
      payload,
      { requestKey: TRANSACTION_REQUEST_KEYS.create },
    );
    return response.data;
  }
}
