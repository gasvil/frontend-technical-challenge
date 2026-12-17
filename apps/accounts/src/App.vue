<script setup lang="ts">
import AccountsView from './features/accounts/AccountsView.vue';
import { useHttpLoading } from './shared/composables/useHttpLoading';

const { isLoading: isGlobalLoading, state: loadingSnapshot } = useHttpLoading();
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 antialiased">
    <main class="mx-auto max-w-5xl px-5 py-8">
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Accounts Portal</h1>
          <p class="mt-1 text-sm text-slate-600">
            Consumer A · Vue 3 + TypeScript powered by
            <code class="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              @bank-platform/http-client
            </code>
          </p>
        </div>
        <div
          class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition"
          :class="
            isGlobalLoading
              ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
              : 'bg-slate-200/80 text-slate-700'
          "
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="isGlobalLoading ? 'animate-pulse bg-blue-600' : 'bg-slate-400'"
          />
          {{ isGlobalLoading ? `In-flight requests: ${loadingSnapshot.pendingCount}` : 'Idle' }}
        </div>
      </header>

      <AccountsView />
    </main>
  </div>
</template>
