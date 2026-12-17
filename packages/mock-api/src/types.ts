export type AccountType = 'CHECKING' | 'SAVINGS' | 'BUSINESS';

export type AccountStatus = 'ACTIVE' | 'FROZEN';

export interface Account {
  id: string;
  accountNumber: string;
  holderName: string;
  type: AccountType;
  currency: 'USD';
  balance: number;
  status: AccountStatus;
  openedAt: string;
}

export type TransactionType = 'CREDIT' | 'DEBIT';

export type TransactionStatus = 'COMPLETED' | 'PENDING';

export interface Transaction {
  id: string;
  accountId: string;
  type: TransactionType;
  amount: number;
  currency: 'USD';
  description: string;
  category: string;
  status: TransactionStatus;
  createdAt: string;
}

export interface CreateTransactionPayload {
  accountId: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: string;
}

export interface UpdateTransactionPayload {
  description?: string;
  category?: string;
  status?: TransactionStatus;
}
