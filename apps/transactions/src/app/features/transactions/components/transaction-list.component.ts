import type { Transaction } from '@bank-platform/mock-api';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { formatCurrency, formatDateTime } from '../../../shared/formatters';

@Component({
  selector: 'app-transaction-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      aria-labelledby="transactions-list-heading"
    >
      <div class="mb-4 flex items-center justify-between gap-2">
        <h2 id="transactions-list-heading" class="text-base font-semibold text-slate-900">
          Transactions
        </h2>
        @if (loading()) {
          <span
            class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20"
          >
            Loading...
          </span>
        } @else {
          <span
            class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600"
          >
            {{ transactions().length }} total
          </span>
        }
      </div>

      @if (!loading() && transactions().length === 0) {
        <p class="text-sm text-slate-500">No transactions match the selected account.</p>
      } @else {
        <ul class="flex flex-col gap-2">
          @for (tx of transactions(); track tx.id) {
            <li>
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition"
                [class]="
                  tx.id === selectedId()
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                "
                (click)="selectTransaction.emit(tx.id)"
              >
                <div class="min-w-0">
                  <div class="truncate text-sm font-semibold text-slate-900">
                    {{ tx.description }}
                  </div>
                  <div class="mt-0.5 truncate text-xs text-slate-500">
                    {{ tx.category }} · {{ formatDateTime(tx.createdAt) }}
                  </div>
                </div>
                <div class="shrink-0 text-right">
                  <div
                    class="text-sm font-semibold tabular-nums"
                    [class]="tx.type === 'CREDIT' ? 'text-emerald-700' : 'text-slate-900'"
                  >
                    {{ tx.type === 'CREDIT' ? '+' : '-'
                    }}{{ formatCurrency(tx.amount, tx.currency) }}
                  </div>
                  <div class="mt-1">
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
                  </div>
                </div>
              </button>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class TransactionListComponent {
  public readonly transactions = input.required<readonly Transaction[]>();
  public readonly selectedId = input<string | null>(null);
  public readonly loading = input<boolean>(false);

  public readonly selectTransaction = output<string>();

  protected readonly formatCurrency = formatCurrency;
  protected readonly formatDateTime = formatDateTime;
}
