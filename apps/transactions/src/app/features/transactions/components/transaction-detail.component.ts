import type { Transaction } from '@bank-platform/mock-api';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { formatCurrency, formatDateTime } from '../../../shared/formatters';

@Component({
  selector: 'app-transaction-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      aria-labelledby="transaction-detail-heading"
    >
      <div class="mb-4 flex items-center justify-between gap-2">
        <h2 id="transaction-detail-heading" class="text-base font-semibold text-slate-900">
          Transaction Detail
        </h2>
        @if (loading()) {
          <span
            class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20"
          >
            Loading...
          </span>
        }
      </div>

      @if (!transaction() && !loading()) {
        <p class="text-sm text-slate-500">
          Select a transaction from the list to inspect its details.
        </p>
      } @else if (transaction(); as tx) {
        <dl class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          <div>
            <dt class="text-xs font-medium text-slate-500">Transaction ID</dt>
            <dd class="mt-1 font-mono text-sm font-medium text-slate-900">{{ tx.id }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-slate-500">Account ID</dt>
            <dd class="mt-1 font-mono text-sm font-medium text-slate-900">{{ tx.accountId }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-xs font-medium text-slate-500">Description</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900">{{ tx.description }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-slate-500">Type</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900">{{ tx.type }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-slate-500">Amount</dt>
            <dd
              class="mt-1 text-base font-bold tabular-nums"
              [class]="tx.type === 'CREDIT' ? 'text-emerald-700' : 'text-slate-900'"
            >
              {{ tx.type === 'CREDIT' ? '+' : '-' }}{{ formatCurrency(tx.amount, tx.currency) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-slate-500">Category</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900">{{ tx.category }}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-slate-500">Status</dt>
            <dd class="mt-1">
              <span
                class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase"
                [class]="
                  tx.status === 'COMPLETED'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
                "
              >
                {{ tx.status }}
              </span>
            </dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-xs font-medium text-slate-500">Created At</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900">
              {{ formatDateTime(tx.createdAt) }}
            </dd>
          </div>
        </dl>
      }
    </section>
  `,
})
export class TransactionDetailComponent {
  public readonly transaction = input<Transaction | null>(null);
  public readonly loading = input<boolean>(false);

  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDateTime = formatDateTime;
}
