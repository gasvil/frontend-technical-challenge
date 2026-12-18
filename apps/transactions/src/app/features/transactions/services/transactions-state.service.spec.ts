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

  beforeEach(() => {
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
        return () => {};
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
});
