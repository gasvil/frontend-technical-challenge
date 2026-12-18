import { isHttpClientError, type HttpClientError } from '@gasvil/http-client';
import type { Account, AccountStatus } from '@gasvil/mock-api';
import { onUnmounted, readonly, ref } from 'vue';
import { useHttpLoading } from '../../../shared/composables/useHttpLoading';
import {
  ACCOUNT_REQUEST_KEYS,
  getAccountById,
  listAccounts,
  type ListAccountsOptions,
} from '../services/accounts.service';

export type AccountStatusFilter = 'ALL' | AccountStatus;

export type AccountErrorState = Pick<HttpClientError, 'code' | 'status' | 'message'>;

export function useAccounts() {
  const accounts = ref<Account[]>([]);
  const selectedAccount = ref<Account | null>(null);
  const selectedId = ref<string | null>(null);
  const statusFilter = ref<AccountStatusFilter>('ALL');
  const errorState = ref<AccountErrorState | null>(null);

  const { isLoading: isListLoading } = useHttpLoading(ACCOUNT_REQUEST_KEYS.list);
  const { isLoading: isDetailLoading } = useHttpLoading(ACCOUNT_REQUEST_KEYS.detail);

  let listController: AbortController | null = null;
  let detailController: AbortController | null = null;

  onUnmounted(() => {
    listController?.abort();
    detailController?.abort();
  });

  async function fetchAccounts(
    simulateError?: ListAccountsOptions['simulateError'],
  ): Promise<void> {
    listController?.abort();
    const controller = new AbortController();
    listController = controller;
    errorState.value = null;

    try {
      accounts.value = await listAccounts({
        status: statusFilter.value === 'ALL' ? undefined : statusFilter.value,
        simulateError,
        signal: controller.signal,
      });
    } catch (error) {
      if (isCancelledError(error)) {
        return;
      }
      errorState.value = toAccountError(error);
    }
  }

  async function selectAccount(accountId: string): Promise<void> {
    detailController?.abort();
    const controller = new AbortController();
    detailController = controller;
    selectedId.value = accountId;
    errorState.value = null;

    try {
      selectedAccount.value = await getAccountById(accountId, controller.signal);
    } catch (error) {
      if (isCancelledError(error)) {
        return;
      }
      selectedAccount.value = null;
      errorState.value = toAccountError(error);
    }
  }

  function updateStatusFilter(nextFilter: AccountStatusFilter): void {
    statusFilter.value = nextFilter;
    detailController?.abort();
    detailController = null;
    selectedId.value = null;
    selectedAccount.value = null;
    void fetchAccounts();
  }

  return {
    accounts: readonly(accounts),
    selectedAccount: readonly(selectedAccount),
    selectedId: readonly(selectedId),
    statusFilter: readonly(statusFilter),
    errorState: readonly(errorState),
    isListLoading,
    isDetailLoading,
    fetchAccounts,
    selectAccount,
    updateStatusFilter,
  };
}

function isCancelledError(error: unknown): boolean {
  return isHttpClientError(error) && error.code === 'CANCELLED_ERROR';
}

function toAccountError(error: unknown): AccountErrorState {
  if (isHttpClientError(error)) {
    return {
      code: error.code,
      status: error.status,
      message: error.message,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'Unexpected error while loading account data',
  };
}
