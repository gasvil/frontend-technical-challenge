<script setup lang="ts">
import type { AccountStatusFilter } from '../composables/useAccounts';

defineProps<{
  statusFilter: AccountStatusFilter;
  isListLoading: boolean;
  isDetailLoading: boolean;
}>();

const emit = defineEmits<{
  'update:statusFilter': [value: AccountStatusFilter];
  refresh: [];
  simulateServerError: [];
  simulateNotFound: [];
}>();

function onSelectChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  emit('update:statusFilter', target.value as AccountStatusFilter);
}
</script>

<template>
  <section
    class="flex flex-wrap items-center justify-between gap-3"
    aria-label="Account controls"
  >
    <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
      <span>Status</span>
      <select
        :value="statusFilter"
        class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-2xs transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
        @change="onSelectChange"
      >
        <option value="ALL">All</option>
        <option value="ACTIVE">Active</option>
        <option value="FROZEN">Frozen</option>
      </select>
    </label>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="cursor-pointer rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white shadow-2xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="isListLoading"
        @click="emit('refresh')"
      >
        Refresh
      </button>
      <button
        type="button"
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="isListLoading"
        @click="emit('simulateServerError')"
      >
        Simulate 500
      </button>
      <button
        type="button"
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="isDetailLoading"
        @click="emit('simulateNotFound')"
      >
        Simulate 404
      </button>
    </div>
  </section>
</template>
