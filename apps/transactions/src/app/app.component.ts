import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TransactionsViewComponent } from './features/transactions/transactions-view.component';
import { HttpLoadingService } from './shared/http-loading.service';

interface BankPlatformEnv {
  accountsUrl?: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [TransactionsViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-900 antialiased">
      <div class="border-b border-slate-200 bg-white">
        <div class="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <div class="flex items-center gap-6">
            <span
              class="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
            >
              <span class="h-2.5 w-2.5 rounded-sm bg-slate-900" aria-hidden="true"></span>
              Bank Platform
            </span>

            <nav class="flex items-center gap-1" aria-label="Portal navigation">
              <a
                [href]="accountsUrl"
                class="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Accounts (Vue)
              </a>
              <a
                href="/"
                aria-current="page"
                class="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition"
              >
                Transactions (Angular)
              </a>
            </nav>
          </div>

          <div
            class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition"
            [class]="
              loading.isLoading()
                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20'
                : 'bg-slate-100 text-slate-600'
            "
          >
            <span
              class="h-2 w-2 rounded-full"
              [class]="loading.isLoading() ? 'animate-pulse bg-blue-600' : 'bg-slate-400'"
            ></span>
            {{ loading.isLoading() ? 'In-flight: ' + loading.pendingCount() : 'Idle' }}
          </div>
        </div>
      </div>

      <main class="mx-auto max-w-5xl px-5 py-8">
        <header class="mb-6">
          <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Transactions Portal</h1>
          <p class="mt-1 text-sm text-slate-600">
            Consumer B · Angular + TypeScript powered by
            <code class="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              &#64;gasvil/http-client
            </code>
          </p>
        </header>

        <app-transactions-view />
      </main>
    </div>
  `,
})
export class AppComponent {
  protected readonly loading = inject(HttpLoadingService);
  protected readonly accountsUrl = resolveAccountsUrl();
}

function resolveAccountsUrl(): string {
  const env = (globalThis as { __BANK_PLATFORM_ENV__?: BankPlatformEnv }).__BANK_PLATFORM_ENV__;
  return env?.accountsUrl || 'http://localhost:5173';
}
