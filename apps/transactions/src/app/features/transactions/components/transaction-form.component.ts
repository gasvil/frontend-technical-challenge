import type { Account, CreateTransactionPayload, TransactionType } from '@gasvil/mock-api';
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      aria-labelledby="create-transaction-heading"
    >
      <div class="mb-4 flex items-center justify-between gap-2">
        <h2 id="create-transaction-heading" class="text-base font-semibold text-slate-900">
          Record Transaction
        </h2>
        @if (submitting()) {
          <span
            class="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20"
          >
            Saving...
          </span>
        }
      </div>

      <form
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
      >
        <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Account
          <select
            formControlName="accountId"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          >
            @for (account of accounts(); track account.id) {
              <option [value]="account.id">{{ account.type }} · {{ account.accountNumber }}</option>
            }
          </select>
        </label>

        <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Type
          <select
            formControlName="type"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          >
            <option value="DEBIT">Debit</option>
            <option value="CREDIT">Credit</option>
          </select>
        </label>

        <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Amount (USD)
          <input
            type="number"
            step="0.01"
            min="0.01"
            formControlName="amount"
            placeholder="0.00"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </label>

        <label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Category
          <input
            type="text"
            formControlName="category"
            placeholder="Operations"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </label>

        <label
          class="flex flex-col gap-1 text-xs font-medium text-slate-600 sm:col-span-2 lg:col-span-1"
        >
          Description
          <input
            type="text"
            formControlName="description"
            placeholder="Wire transfer"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </label>

        <div class="flex justify-end sm:col-span-2 lg:col-span-5">
          <button
            type="submit"
            class="cursor-pointer rounded-lg bg-blue-700 px-4 py-1.5 text-sm font-medium text-white shadow-2xs transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="form.invalid || submitting()"
          >
            {{ submitting() ? 'Submitting...' : 'Create Transaction' }}
          </button>
        </div>
      </form>
    </section>
  `,
})
export class TransactionFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;

  public readonly accounts = input.required<readonly Account[]>();
  public readonly submitting = input<boolean>(false);
  public readonly submitTransaction = output<CreateTransactionPayload>();

  protected readonly form = this.fb.group({
    accountId: ['', Validators.required],
    type: ['DEBIT' as TransactionType, Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    category: ['General', Validators.required],
    description: ['', [Validators.required, Validators.minLength(2)]],
  });

  constructor() {
    effect(() => {
      const list = this.accounts();
      if (list.length > 0 && !this.form.controls.accountId.value) {
        this.form.controls.accountId.setValue(list[0]!.id);
      }
    });
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      return;
    }

    const raw = this.form.getRawValue();
    this.submitTransaction.emit({
      accountId: raw.accountId,
      type: raw.type,
      amount: Number(raw.amount),
      category: raw.category.trim(),
      description: raw.description.trim(),
    });
  }

  public resetForm(): void {
    this.form.patchValue({
      amount: 0,
      description: '',
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }
}
