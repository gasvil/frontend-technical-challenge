import type { CreateTransactionPayload } from '@gasvil/mock-api';
import { ChangeDetectionStrategy, Component, inject, viewChild, type OnInit } from '@angular/core';
import { TransactionDetailComponent } from './components/transaction-detail.component';
import { TransactionFormComponent } from './components/transaction-form.component';
import { TransactionListComponent } from './components/transaction-list.component';
import { TransactionsStateService } from './services/transactions-state.service';

@Component({
  selector: 'app-transactions-view',
  standalone: true,
  imports: [TransactionFormComponent, TransactionListComponent, TransactionDetailComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <section
        class="flex flex-wrap items-center justify-between gap-3"
        aria-label="Transaction controls"
      >
        <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <span>Account</span>
          <select
            [value]="state.accountFilter()"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 shadow-2xs transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            (change)="onAccountFilterChange($event)"
          >
            <option value="ALL">All accounts</option>
            @for (account of state.accounts(); track account.id) {
              <option [value]="account.id">{{ account.type }} · {{ account.accountNumber }}</option>
            }
          </select>
        </label>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white shadow-2xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="state.isListLoading()"
            (click)="state.fetchTransactions()"
          >
            Refresh
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="state.isListLoading()"
            (click)="state.fetchTransactions(500)"
          >
            Simulate 500
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="state.isDetailLoading()"
            (click)="state.selectTransaction('tx-missing')"
          >
            Simulate 404
          </button>
        </div>
      </section>

      @if (state.error(); as error) {
        <div
          class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          <strong class="font-semibold">{{ error.code }}</strong>
          @if (error.status) {
            <span> (HTTP {{ error.status }})</span>
          }
          : {{ error.message }}
        </div>
      }

      <app-transaction-form
        [accounts]="state.accounts()"
        [submitting]="state.isCreating()"
        (submitTransaction)="onCreateTransaction($event)"
      />

      <div class="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <app-transaction-list
          [transactions]="state.transactions()"
          [selectedId]="state.selectedId()"
          [loading]="state.isListLoading()"
          (selectTransaction)="state.selectTransaction($event)"
        />
        <app-transaction-detail
          [transaction]="state.selectedTransaction()"
          [loading]="state.isDetailLoading()"
        />
      </div>
    </div>
  `,
})
export class TransactionsViewComponent implements OnInit {
  private readonly transactionForm = viewChild(TransactionFormComponent);
  protected readonly state = inject(TransactionsStateService);

  public ngOnInit(): void {
    void this.state.initialize();
  }

  protected onAccountFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.state.updateAccountFilter(target.value);
  }

  protected async onCreateTransaction(payload: CreateTransactionPayload): Promise<void> {
    const created = await this.state.createTransaction(payload);
    if (created) {
      this.transactionForm()?.resetForm();
    }
  }
}
