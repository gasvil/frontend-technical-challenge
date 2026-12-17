<script setup lang="ts">
import type { Account } from '@bank-platform/mock-api';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';
import AccountStatusBadge from './AccountStatusBadge.vue';

defineProps<{
  account: Account | null;
  loading: boolean;
}>();
</script>

<template>
  <section
    class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
    aria-labelledby="account-detail-heading"
  >
    <div class="mb-4 flex items-center justify-between gap-2">
      <h2 id="account-detail-heading" class="text-base font-semibold text-slate-900">
        Account Detail
      </h2>
      <span
        v-if="loading"
        class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20"
      >
        Loading...
      </span>
    </div>

    <p v-if="!account && !loading" class="text-sm text-slate-500">
      Select an account from the list to inspect its details.
    </p>

    <dl v-else-if="account" class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
      <div>
        <dt class="text-xs font-medium text-slate-500">Account ID</dt>
        <dd class="mt-1 font-mono text-sm font-medium text-slate-900">{{ account.id }}</dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Account Number</dt>
        <dd class="mt-1 font-mono text-sm font-medium text-slate-900">
          {{ account.accountNumber }}
        </dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Holder</dt>
        <dd class="mt-1 text-sm font-medium text-slate-900">{{ account.holderName }}</dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Type</dt>
        <dd class="mt-1 text-sm font-medium text-slate-900">{{ account.type }}</dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Status</dt>
        <dd class="mt-1">
          <AccountStatusBadge :status="account.status" />
        </dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Balance</dt>
        <dd class="mt-1 text-base font-bold text-slate-900 tabular-nums">
          {{ formatCurrency(account.balance, account.currency) }}
        </dd>
      </div>
      <div>
        <dt class="text-xs font-medium text-slate-500">Opened At</dt>
        <dd class="mt-1 text-sm font-medium text-slate-900">{{ formatDate(account.openedAt) }}</dd>
      </div>
    </dl>
  </section>
</template>
