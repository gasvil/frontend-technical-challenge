<script setup lang="ts">
import { onMounted } from 'vue';
import AccountDetail from './components/AccountDetail.vue';
import AccountList from './components/AccountList.vue';
import AccountsToolbar from './components/AccountsToolbar.vue';
import { useAccounts } from './composables/useAccounts';

const {
  accounts,
  selectedAccount,
  selectedId,
  statusFilter,
  errorState,
  isListLoading,
  isDetailLoading,
  fetchAccounts,
  selectAccount,
  updateStatusFilter,
} = useAccounts();

onMounted(() => {
  void fetchAccounts();
});
</script>

<template>
  <div class="space-y-4">
    <AccountsToolbar
      :status-filter="statusFilter"
      :is-list-loading="isListLoading"
      :is-detail-loading="isDetailLoading"
      @update:status-filter="updateStatusFilter"
      @refresh="fetchAccounts()"
      @simulate-server-error="fetchAccounts(500)"
      @simulate-not-found="selectAccount('acc-missing')"
    />

    <div
      v-if="errorState"
      class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      role="alert"
    >
      <strong class="font-semibold">{{ errorState.code }}</strong>
      <span v-if="errorState.status"> (HTTP {{ errorState.status }})</span>:
      {{ errorState.message }}
    </div>

    <div class="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
      <AccountList
        :accounts="accounts"
        :selected-id="selectedId"
        :loading="isListLoading"
        @select="selectAccount"
      />
      <AccountDetail :account="selectedAccount" :loading="isDetailLoading" />
    </div>
  </div>
</template>
