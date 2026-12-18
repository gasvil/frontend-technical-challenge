<script setup lang="ts">
import AccountsView from './features/accounts/AccountsView.vue';
import { useHttpLoading } from './shared/composables/useHttpLoading';

const transactionsUrl = import.meta.env.VITE_TRANSACTIONS_URL || 'http://localhost:4200';
const { isLoading: isGlobalLoading, state: loadingSnapshot } = useHttpLoading();
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 antialiased">
    <div class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
        <div class="flex items-center gap-6">
          <span
            class="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
          >
            <span class="h-2.5 w-2.5 rounded-sm bg-slate-900" aria-hidden="true" />
            Bank Platform
          </span>

          <nav class="flex items-center gap-1" aria-label="Portal navigation">
            <a
              href="/"
              aria-current="page"
              class="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              Accounts (Vue)
            </a>
            <a
              :href="transactionsUrl"
              class="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Transactions (Angular)
            </a>
          </nav>
        </div>

        <div
          class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition"
          :class="
            isGlobalLoading
              ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
              : 'bg-slate-100 text-slate-600'
          "
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="isGlobalLoading ? 'animate-pulse bg-blue-600' : 'bg-slate-400'"
          />
          {{ isGlobalLoading ? `In-flight: ${loadingSnapshot.pendingCount}` : 'Idle' }}
        </div>
      </div>
    </div>

    <main class="mx-auto max-w-5xl px-5 py-8">
      <header class="mb-6">
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Accounts Portal</h1>
        <p class="mt-1 text-sm text-slate-600">
          Consumer A · Vue 3 + TypeScript powered by
          <code class="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
            @gasvil/http-client
          </code>
        </p>
      </header>

      <AccountsView />
    </main>
  </div>
</template>
