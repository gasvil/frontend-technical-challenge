<script setup lang="ts">
import type { Account } from '@bank-platform/mock-api';
import { formatCurrency } from '../../../shared/utils/formatters';
import AccountStatusBadge from './AccountStatusBadge.vue';

defineProps<{
  accounts: readonly Account[];
  selectedId: string | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  select: [accountId: string];
}>();
</script>

<template>
  <section
    class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
    aria-labelledby="accounts-list-heading"
  >
    <div class="mb-4 flex items-center justify-between gap-2">
      <h2 id="accounts-list-heading" class="text-base font-semibold text-slate-900">Accounts</h2>
      <span
        v-if="loading"
        class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20"
      >
        Loading...
      </span>
      <span
        v-else
        class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600"
      >
        {{ accounts.length }} total
      </span>
    </div>

    <p v-if="!loading && accounts.length === 0" class="text-sm text-slate-500">
      No accounts match the selected filter.
    </p>

    <ul v-else class="flex flex-col gap-2">
      <li v-for="account in accounts" :key="account.id">
        <button
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition"
          :class="
            account.id === selectedId
              ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
          "
          @click="emit('select', account.id)"
        >
          <div class="min-w-0">
            <div class="truncate text-sm font-semibold text-slate-900">
              {{ account.type }} · {{ account.accountNumber }}
            </div>
            <div class="mt-0.5 truncate text-xs text-slate-500">{{ account.holderName }}</div>
          </div>
          <div class="shrink-0 text-right">
            <div class="text-sm font-semibold text-slate-900 tabular-nums">
              {{ formatCurrency(account.balance, account.currency) }}
            </div>
            <div class="mt-1">
              <AccountStatusBadge :status="account.status" />
            </div>
          </div>
        </button>
      </li>
    </ul>
  </section>
</template>
