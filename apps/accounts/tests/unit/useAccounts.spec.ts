import { HttpClientError } from '@gasvil/http-client';
import type { Account } from '@gasvil/mock-api';
import { describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent } from 'vue';
import { useAccounts } from '../../src/features/accounts/composables/useAccounts';
import * as accountsService from '../../src/features/accounts/services/accounts.service';

const MOCK_ACCOUNTS: Account[] = [
  {
    id: 'acc-1',
    accountNumber: '**** 1111',
    holderName: 'Alice Bank',
    type: 'CHECKING',
    currency: 'USD',
    balance: 1500,
    status: 'ACTIVE',
    openedAt: '2024-01-10T00:00:00.000Z',
  },
  {
    id: 'acc-2',
    accountNumber: '**** 2222',
    holderName: 'Alice Bank',
    type: 'SAVINGS',
    currency: 'USD',
    balance: 8200,
    status: 'FROZEN',
    openedAt: '2023-05-18T00:00:00.000Z',
  },
];

function mountAccountsComposable() {
  let state!: ReturnType<typeof useAccounts>;
  const app = createApp(
    defineComponent({
      setup() {
        state = useAccounts();
        return () => null;
      },
    }),
  );
  app.mount(document.createElement('div'));
  return { state, unmount: () => app.unmount() };
}

describe('useAccounts', () => {
  it('loads accounts into reactive state and clears previous errors', async () => {
    const listSpy = vi
      .spyOn(accountsService, 'listAccounts')
      .mockRejectedValueOnce(
        new HttpClientError({
          code: 'SERVER_ERROR',
          status: 500,
          message: 'Temporary outage',
        }),
      )
      .mockResolvedValueOnce(MOCK_ACCOUNTS);

    const { state, unmount } = mountAccountsComposable();

    await state.fetchAccounts(500);
    expect(state.errorState.value).toEqual({
      code: 'SERVER_ERROR',
      status: 500,
      message: 'Temporary outage',
    });

    await state.fetchAccounts();
    expect(listSpy).toHaveBeenCalledTimes(2);
    expect(state.accounts.value).toEqual(MOCK_ACCOUNTS);
    expect(state.errorState.value).toBeNull();
    unmount();
  });

  it('exposes normalized HttpClientError details when selectAccount fails', async () => {
    vi.spyOn(accountsService, 'getAccountById').mockRejectedValueOnce(
      new HttpClientError({
        code: 'NOT_FOUND',
        status: 404,
        message: 'Account "acc-missing" was not found',
      }),
    );

    const { state, unmount } = mountAccountsComposable();

    await state.selectAccount('acc-missing');

    expect(state.selectedId.value).toBe('acc-missing');
    expect(state.selectedAccount.value).toBeNull();
    expect(state.errorState.value).toEqual({
      code: 'NOT_FOUND',
      status: 404,
      message: 'Account "acc-missing" was not found',
    });
    unmount();
  });
});
