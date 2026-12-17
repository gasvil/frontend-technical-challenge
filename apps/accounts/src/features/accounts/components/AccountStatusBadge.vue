<script setup lang="ts">
import type { AccountStatus } from '@bank-platform/mock-api';

defineProps<{
  status: AccountStatus;
}>();
</script>

<template>
  <span
    class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase"
    :class="
      status === 'ACTIVE'
        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
        : 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
    "
  >
    {{ status }}
  </span>
</template>
