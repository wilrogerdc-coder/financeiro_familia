export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'credit' | 'debit' | 'cash' | 'pix';
export type PlanningType = 'investment' | 'travel' | 'car';

export interface Member {
  id: string;
  name: string;
  initial_balance: number;
  color: string;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  member_id: string;
  payment_method: PaymentMethod;
  installments_total: number;
  installment_current: number;
  status: 'paid' | 'pending';
}

export interface PlanningItem {
  id: string;
  type: PlanningType;
  description: string;
  goal_amount: number;
  current_amount: number;
  target_date: string;
}

export interface Investment {
  id: string;
  name: string;
  type: string;
  amount: number;
  yield: string;
  status: 'Ativo' | 'Resgatado';
}

export interface AppSettings {
  systemName: string;
  primaryColor: string;
  theme: 'ebony' | 'pearl' | 'nordic' | 'verdant';
  logoUrl?: string;
}
