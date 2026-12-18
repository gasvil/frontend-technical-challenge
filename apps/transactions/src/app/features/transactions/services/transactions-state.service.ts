import { isHttpClientError, type HttpClientError } from '@gasvil/http-client';
import type { Account, CreateTransactionPayload, Transaction } from '@gasvil/mock-api';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { HttpLoadingService } from '../../../shared/http-loading.service';
import {
  TRANSACTION_REQUEST_KEYS,
  TransactionsService,
  type ListTransactionsOptions,
} from './transactions.service';

export type TransactionErrorState = Pick<HttpClientError, 'code' | 'status' | 'message'>;

@Injectable({ providedIn: 'root' })
export class TransactionsStateService {
  private readonly api = inject(TransactionsService);
  private readonly loading = inject(HttpLoadingService);
  private readonly destroyRef = inject(DestroyRef);

  private listController: AbortController | null = null;
  private detailController: AbortController | null = null;

  private readonly accountsSignal = signal<Account[]>([]);
  private readonly transactionsSignal = signal<Transaction[]>([]);
  private readonly selectedTransactionSignal = signal<Transaction | null>(null);
  private readonly selectedIdSignal = signal<string | null>(null);
  private readonly accountFilterSignal = signal<string>('ALL');
  private readonly errorSignal = signal<TransactionErrorState | null>(null);

  public readonly accounts = this.accountsSignal.asReadonly();
  public readonly transactions = this.transactionsSignal.asReadonly();
  public readonly selectedTransaction = this.selectedTransactionSignal.asReadonly();
  public readonly selectedId = this.selectedIdSignal.asReadonly();
  public readonly accountFilter = this.accountFilterSignal.asReadonly();
  public readonly error = this.errorSignal.asReadonly();

  public readonly isListLoading = this.loading.isKeyLoading(TRANSACTION_REQUEST_KEYS.list);
  public readonly isDetailLoading = this.loading.isKeyLoading(TRANSACTION_REQUEST_KEYS.detail);
  public readonly isCreating = this.loading.isKeyLoading(TRANSACTION_REQUEST_KEYS.create);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.listController?.abort();
      this.detailController?.abort();
    });
  }

  public async initialize(): Promise<void> {
    this.errorSignal.set(null);

    try {
      const [accounts, transactions] = await Promise.all([
        this.api.listAccounts(),
        this.api.listTransactions(),
      ]);
      this.accountsSignal.set(accounts);
      this.transactionsSignal.set(transactions);
    } catch (error) {
      this.errorSignal.set(toTransactionError(error));
    }
  }

  public async fetchTransactions(
    simulateError?: ListTransactionsOptions['simulateError'],
  ): Promise<void> {
    this.listController?.abort();
    const controller = new AbortController();
    this.listController = controller;
    this.errorSignal.set(null);
    const currentFilter = this.accountFilterSignal();

    try {
      const transactions = await this.api.listTransactions({
        accountId: currentFilter === 'ALL' ? undefined : currentFilter,
        simulateError,
        signal: controller.signal,
      });
      this.transactionsSignal.set(transactions);
    } catch (error) {
      if (isCancelledError(error)) {
        return;
      }
      this.errorSignal.set(toTransactionError(error));
    }
  }

  public async selectTransaction(transactionId: string): Promise<void> {
    this.detailController?.abort();
    const controller = new AbortController();
    this.detailController = controller;
    this.selectedIdSignal.set(transactionId);
    this.errorSignal.set(null);

    try {
      const detail = await this.api.getTransactionById(transactionId, controller.signal);
      this.selectedTransactionSignal.set(detail);
    } catch (error) {
      if (isCancelledError(error)) {
        return;
      }
      this.selectedTransactionSignal.set(null);
      this.errorSignal.set(toTransactionError(error));
    }
  }

  public async createTransaction(payload: CreateTransactionPayload): Promise<boolean> {
    this.errorSignal.set(null);

    try {
      const created = await this.api.createTransaction(payload);
      this.selectedIdSignal.set(created.id);
      this.selectedTransactionSignal.set(created);
      await this.fetchTransactions();
      return true;
    } catch (error) {
      this.errorSignal.set(toTransactionError(error));
      return false;
    }
  }

  public updateAccountFilter(accountId: string): void {
    this.accountFilterSignal.set(accountId);
    this.detailController?.abort();
    this.detailController = null;
    this.selectedIdSignal.set(null);
    this.selectedTransactionSignal.set(null);
    void this.fetchTransactions();
  }
}

function isCancelledError(error: unknown): boolean {
  return isHttpClientError(error) && error.code === 'CANCELLED_ERROR';
}

function toTransactionError(error: unknown): TransactionErrorState {
  if (isHttpClientError(error)) {
    return {
      code: error.code,
      status: error.status,
      message: error.message,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'Unexpected error while loading transaction data',
  };
}
