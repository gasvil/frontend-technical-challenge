import {
  HttpClientError,
  type HttpClient,
  type LoadingListener,
  type LoadingState,
} from '@gasvil/http-client';
import type { Account, Transaction } from '@gasvil/mock-api';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HTTP_CLIENT } from '../../../shared/http-client.token';
import { HttpLoadingService } from '../../../shared/http-loading.service';
import { TransactionsStateService } from './transactions-state.service';
import { TRANSACTION_REQUEST_KEYS, TransactionsService } from './transactions.service';

const MOCK_ACCOUNTS: Account[] = [
  {
    id: 'acc-1',
    accountNumber: '**** 1001',
    holderName: 'Elena Vance',
    type: 'CHECKING',
    currency: 'USD',
    balance: 5000,
    status: 'ACTIVE',
    openedAt: '2024-02-01T00:00:00.000Z',
  },
];

const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    accountId: 'acc-1',
    type: 'CREDIT',
    amount: 1200,
    currency: 'USD',
    description: 'Salary deposit',
    category: 'Income',
    status: 'COMPLETED',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
];

describe('TransactionsStateService & HttpLoadingService', () => {
  let stateService: TransactionsStateService;
  let apiSpy: {
    listAccounts: ReturnType<typeof vi.fn>;
    listTransactions: ReturnType<typeof vi.fn>;
    getTransactionById: ReturnType<typeof vi.fn>;
    createTransaction: ReturnType<typeof vi.fn>;
  };
  let emitLoadingState: ((state: LoadingState) => void) | undefined;
  let unsubscribeSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    unsubscribeSpy = vi.fn();
    apiSpy = {
      listAccounts: vi.fn().mockResolvedValue(MOCK_ACCOUNTS),
      listTransactions: vi.fn().mockResolvedValue(MOCK_TRANSACTIONS),
      getTransactionById: vi.fn(),
      createTransaction: vi.fn(),
    };

    const mockHttpClient = {
      getLoadingState: vi.fn<() => LoadingState>().mockReturnValue({
        isLoading: false,
        pendingCount: 0,
        keys: {},
      }),
      subscribe: vi.fn((listener: LoadingListener) => {
        emitLoadingState = listener;
        return unsubscribeSpy;
      }),
    } as unknown as HttpClient;

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: HTTP_CLIENT, useValue: mockHttpClient },
        { provide: TransactionsService, useValue: apiSpy },
        HttpLoadingService,
        TransactionsStateService,
      ],
    });

    stateService = TestBed.inject(TransactionsStateService);
  });

  it('initialize() fetches accounts and transactions and updates readonly signals', async () => {
    await stateService.initialize();

    expect(apiSpy.listAccounts).toHaveBeenCalledTimes(1);
    expect(apiSpy.listTransactions).toHaveBeenCalledTimes(1);
    expect(stateService.accounts()).toEqual(MOCK_ACCOUNTS);
    expect(stateService.transactions()).toEqual(MOCK_TRANSACTIONS);
    expect(stateService.error()).toBeNull();
  });

  it('normalizes HttpClientError into error() signal without throwing', async () => {
    apiSpy.listTransactions.mockRejectedValueOnce(
      new HttpClientError({
        code: 'SERVER_ERROR',
        status: 500,
        message: 'Simulated 500 error',
      }),
    );

    await stateService.fetchTransactions(500);

    expect(stateService.error()).toEqual({
      code: 'SERVER_ERROR',
      status: 500,
      message: 'Simulated 500 error',
    });
  });

  it('updates loading signals reactively from HttpLoadingService', () => {
    expect(stateService.isListLoading()).toBe(false);
    expect(stateService.isDetailLoading()).toBe(false);
    expect(stateService.isCreating()).toBe(false);

    emitLoadingState?.({
      isLoading: true,
      pendingCount: 2,
      keys: {
        [TRANSACTION_REQUEST_KEYS.list]: true,
        [TRANSACTION_REQUEST_KEYS.create]: true,
      },
    });

    expect(stateService.isListLoading()).toBe(true);
    expect(stateService.isDetailLoading()).toBe(false);
    expect(stateService.isCreating()).toBe(true);

    emitLoadingState?.({
      isLoading: false,
      pendingCount: 0,
      keys: {},
    });

    expect(stateService.isListLoading()).toBe(false);
    expect(stateService.isDetailLoading()).toBe(false);
    expect(stateService.isCreating()).toBe(false);
  });

  it('createTransaction() stores the created item, refreshes list, and returns true on success', async () => {
    const created: Transaction = {
      id: 'tx-2',
      accountId: 'acc-1',
      type: 'DEBIT',
      amount: 45,
      currency: 'USD',
      description: 'Cloud hosting',
      category: 'Operations',
      status: 'COMPLETED',
      createdAt: '2026-12-18T10:00:00.000Z',
    };
    apiSpy.createTransaction.mockResolvedValueOnce(created);
    apiSpy.listTransactions.mockResolvedValueOnce([created, ...MOCK_TRANSACTIONS]);

    const result = await stateService.createTransaction({
      accountId: 'acc-1',
      type: 'DEBIT',
      amount: 45,
      description: 'Cloud hosting',
      category: 'Operations',
    });

    expect(result).toBe(true);
    expect(stateService.selectedId()).toBe('tx-2');
    expect(stateService.selectedTransaction()).toEqual(created);
    expect(stateService.transactions()).toEqual([created, ...MOCK_TRANSACTIONS]);
    expect(stateService.error()).toBeNull();
  });

  it('createTransaction() sets error() and returns false when creation fails', async () => {
    apiSpy.createTransaction.mockRejectedValueOnce(
      new HttpClientError({
        code: 'BAD_REQUEST',
        status: 400,
        message: 'Invalid transaction payload',
      }),
    );

    const result = await stateService.createTransaction({
      accountId: 'acc-1',
      type: 'DEBIT',
      amount: -10,
      description: 'Bad',
      category: 'General',
    });

    expect(result).toBe(false);
    expect(stateService.error()).toEqual({
      code: 'BAD_REQUEST',
      status: 400,
      message: 'Invalid transaction payload',
    });
  });

  it('selectTransaction() loads detail and handles NOT_FOUND errors', async () => {
    apiSpy.getTransactionById.mockResolvedValueOnce(MOCK_TRANSACTIONS[0]);

    await stateService.selectTransaction('tx-1');
    expect(stateService.selectedId()).toBe('tx-1');
    expect(stateService.selectedTransaction()).toEqual(MOCK_TRANSACTIONS[0]);

    apiSpy.getTransactionById.mockRejectedValueOnce(
      new HttpClientError({
        code: 'NOT_FOUND',
        status: 404,
        message: 'Transaction "tx-missing" was not found',
      }),
    );

    await stateService.selectTransaction('tx-missing');
    expect(stateService.selectedTransaction()).toBeNull();
    expect(stateService.error()).toEqual({
      code: 'NOT_FOUND',
      status: 404,
      message: 'Transaction "tx-missing" was not found',
    });
  });

  it('selectTransaction() aborts previous in-flight request and ignores CANCELLED_ERROR', async () => {
    const signals: AbortSignal[] = [];
    apiSpy.getTransactionById.mockImplementation((id: string, signal?: AbortSignal) => {
      if (signal) {
        signals.push(signal);
      }

      if (id === 'tx-1') {
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new HttpClientError({ code: 'CANCELLED_ERROR', message: 'Cancelled' }));
          });
        });
      }

      return Promise.resolve(MOCK_TRANSACTIONS[0]);
    });

    const first = stateService.selectTransaction('tx-1');
    const second = stateService.selectTransaction('tx-2');

    await Promise.all([first, second]);

    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
    expect(stateService.selectedId()).toBe('tx-2');
    expect(stateService.selectedTransaction()).toEqual(MOCK_TRANSACTIONS[0]);
    expect(stateService.error()).toBeNull();
  });

  it('updateAccountFilter() clears selection and fetches filtered transactions', async () => {
    apiSpy.getTransactionById.mockResolvedValueOnce(MOCK_TRANSACTIONS[0]);
    await stateService.selectTransaction('tx-1');

    stateService.updateAccountFilter('acc-1');
    await Promise.resolve();

    expect(stateService.accountFilter()).toBe('acc-1');
    expect(stateService.selectedId()).toBeNull();
    expect(stateService.selectedTransaction()).toBeNull();
    expect(apiSpy.listTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'acc-1' }),
    );
  });

  it('unsubscribes HttpLoadingService when injector is destroyed', () => {
    expect(unsubscribeSpy).not.toHaveBeenCalled();

    TestBed.resetTestingModule();

    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });
});
