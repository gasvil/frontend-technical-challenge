import type { Account, Transaction } from '../types';

export const INITIAL_ACCOUNTS: readonly Account[] = [
  {
    id: 'acc-101',
    accountNumber: '**** 4821',
    holderName: 'Elena Vance',
    type: 'CHECKING',
    currency: 'USD',
    balance: 12450.75,
    status: 'ACTIVE',
    openedAt: '2022-03-14T10:00:00.000Z',
  },
  {
    id: 'acc-102',
    accountNumber: '**** 9104',
    holderName: 'Elena Vance',
    type: 'SAVINGS',
    currency: 'USD',
    balance: 38900.0,
    status: 'ACTIVE',
    openedAt: '2021-08-02T15:30:00.000Z',
  },
  {
    id: 'acc-103',
    accountNumber: '**** 3376',
    holderName: 'Vance Advisory LLC',
    type: 'BUSINESS',
    currency: 'USD',
    balance: 64120.4,
    status: 'FROZEN',
    openedAt: '2023-11-20T09:15:00.000Z',
  },
];

export const INITIAL_TRANSACTIONS: readonly Transaction[] = [
  {
    id: 'tx-501',
    accountId: 'acc-101',
    type: 'CREDIT',
    amount: 4200.0,
    currency: 'USD',
    description: 'Monthly payroll deposit',
    category: 'Income',
    status: 'COMPLETED',
    createdAt: '2026-12-01T13:00:00.000Z',
  },
  {
    id: 'tx-502',
    accountId: 'acc-101',
    type: 'DEBIT',
    amount: 145.6,
    currency: 'USD',
    description: 'Cloud infrastructure billing',
    category: 'Operations',
    status: 'COMPLETED',
    createdAt: '2026-12-05T16:45:00.000Z',
  },
  {
    id: 'tx-503',
    accountId: 'acc-102',
    type: 'CREDIT',
    amount: 850.0,
    currency: 'USD',
    description: 'Automated savings transfer',
    category: 'Transfer',
    status: 'COMPLETED',
    createdAt: '2026-12-10T08:20:00.000Z',
  },
  {
    id: 'tx-504',
    accountId: 'acc-101',
    type: 'DEBIT',
    amount: 62.35,
    currency: 'USD',
    description: 'Corporate transit pass',
    category: 'Travel',
    status: 'PENDING',
    createdAt: '2026-12-14T11:10:00.000Z',
  },
];

export interface MockDatabase {
  accounts: Account[];
  transactions: Transaction[];
}

export const mockDb: MockDatabase = {
  accounts: cloneAccounts(),
  transactions: cloneTransactions(),
};

export function resetMockData(): void {
  mockDb.accounts = cloneAccounts();
  mockDb.transactions = cloneTransactions();
}

function cloneAccounts(): Account[] {
  return INITIAL_ACCOUNTS.map((account) => ({ ...account }));
}

function cloneTransactions(): Transaction[] {
  return INITIAL_TRANSACTIONS.map((transaction) => ({ ...transaction }));
}
