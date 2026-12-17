import type { Account, AccountStatus } from '@bank-platform/mock-api';
import { httpClient } from '../../../shared/http-client';

export const ACCOUNT_REQUEST_KEYS = {
  list: 'accounts.list',
  detail: 'accounts.detail',
} as const;

export interface ListAccountsOptions {
  status?: AccountStatus;
  simulateError?: 500 | 'network';
}

export async function listAccounts(options: ListAccountsOptions = {}): Promise<Account[]> {
  const response = await httpClient.get<Account[]>('/accounts', {
    requestKey: ACCOUNT_REQUEST_KEYS.list,
    params: {
      status: options.status,
      simulateError: options.simulateError,
    },
  });

  return response.data;
}

export async function getAccountById(id: string): Promise<Account> {
  const response = await httpClient.get<Account>(`/accounts/${id}`, {
    requestKey: ACCOUNT_REQUEST_KEYS.detail,
  });

  return response.data;
}
