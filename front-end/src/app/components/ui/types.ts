// src/types.ts

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  category: string;
  paymentMethod?: 'UPI' | 'Cash'; // <--- ADD THIS (The '?' makes it optional for old data)
}

export interface Due {
  id: string;
  name: string;
  amount: number;
  type: 'borrowed' | 'lent';
  description: string;
  date: string;
}