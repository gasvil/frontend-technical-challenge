import type { Account, AccountStatus } from '@gasvil/mock-api';
import { httpClient } from '../../../shared/http-client';

export const ACCOUNT_REQUEST_KEYS = {
  list: 'accounts.list',
  detail: 'accounts.detail',
} as const;

export interface ListAccountsOptions {
  status?: AccountStatus;
  simulateError?: 500 | 'network';
  signal?: AbortSignal;
}

export async function listAccounts(options: ListAccountsOptions = {}): Promise<Account[]> {
  const response = await httpClient.get<Account[]>('/accounts', {
    requestKey: ACCOUNT_REQUEST_KEYS.list,
    signal: options.signal,
    params: {
      status: options.status,
      simulateError: options.simulateError,
    },
  });

  return response.data;
}

export async function getAccountById(id: string, signal?: AbortSignal): Promise<Account> {
  const response = await httpClient.get<Account>(`/accounts/${id}`, {
    requestKey: ACCOUNT_REQUEST_KEYS.detail,
    signal,
  });

  return response.data;
}
