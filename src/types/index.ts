export interface User {
  id: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  name: string;
  type: 'savings' | 'current' | 'credit' | 'loan';
  balance: number;
  bank_name: string;
  account_number?: string;
  created_at: string;
  updated_at: string;
}

export interface FixedDeposit {
  id: string;
  bank_name: string;
  amount: number;
  interest_rate: number;
  start_date: string;
  maturity_date: string;
  maturity_amount: number;
  return_frequency: 'monthly' | 'quarterly' | 'yearly' | 'maturity';
  account_id: string;
  last_interest_date?: string;
  custom_returns?: number;
  notes?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FDReturn {
  id: string;
  fd_id: string;
  amount: number;
  return_date: string;
  return_type: 'interest' | 'custom' | 'maturity';
  notes?: string;
  transaction_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  subcategory?: string;
  description: string;
  date: string;
  account_id: string;
  payment_method?: string;
  merchant?: string;
  subscription_id?: string;
  fd_return_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  name: string;
  description?: string;
  amount: number;
  billing_cycle: 'monthly' | 'quarterly' | 'yearly';
  category: string;
  provider: string;
  start_date: string;
  next_billing_date: string;
  account_id: string;
  payment_method?: string;
  is_active: boolean;
  reminder_days: number;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  name: string;
  address: string;
  registered_to_name: string;
  property_tax_date: string;
  water_tax_date: string;
  sewage_tax_date: string;
  eb_date: string;
  eb_registered_to_name: string;
  eb_number: string;
  gas_connection_number?: string;
  gas_registered_to_name?: string;
  last_painted_date?: string;
  next_painting_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PropertyBillHistory {
  id: string;
  property_id: string;
  bill_type: 'property_tax' | 'water_tax' | 'sewage_tax' | 'electricity' | 'gas';
  invoice_number: string;
  amount: number;
  paid_date: string;
  payment_mode: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Wealth Management Types
export interface StockInvestment {
  id: string;
  stock_symbol: string;
  company_name: string;
  exchange: string;
  sector: string;
  quantity: number;
  purchase_price: number;
  purchase_date: string;
  current_price?: number;
  last_updated?: string;
  broker: string;
  demat_account: string;
  investment_type: 'equity' | 'ipo' | 'rights' | 'bonus';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface StockTransaction {
  id: string;
  stock_id: string;
  transaction_type: 'buy' | 'sell' | 'dividend' | 'bonus' | 'split';
  quantity: number;
  price_per_share: number;
  total_amount: number;
  transaction_date: string;
  charges: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MutualFund {
  id: string;
  fund_name: string;
  fund_house: string;
  scheme_code: string;
  fund_type: 'equity' | 'debt' | 'hybrid' | 'index' | 'etf';
  investment_mode: 'sip' | 'lumpsum';
  units: number;
  nav: number;
  investment_date: string;
  current_nav?: number;
  last_updated?: string;
  sip_amount?: number;
  sip_date?: number;
  platform: string;
  folio_number: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MutualFundTransaction {
  id: string;
  fund_id: string;
  transaction_type: 'purchase' | 'redemption' | 'dividend' | 'sip';
  units: number;
  nav: number;
  amount: number;
  transaction_date: string;
  charges: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CommodityInvestment {
  id: string;
  commodity_name: string;
  commodity_type: 'gold' | 'silver' | 'crude_oil' | 'natural_gas' | 'agricultural' | 'other';
  quantity: number;
  unit: string;
  purchase_price: number;
  purchase_date: string;
  current_price?: number;
  last_updated?: string;
  exchange: string;
  storage_location?: string;
  purity?: string;
  certificate_number?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CommodityTransaction {
  id: string;
  commodity_id: string;
  transaction_type: 'buy' | 'sell' | 'storage_fee' | 'insurance';
  quantity: number;
  price_per_unit: number;
  total_amount: number;
  transaction_date: string;
  charges: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Event Calendar Types
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  is_all_day: boolean;
  category: string;
  color: string;
  location?: string;
  is_recurring: boolean;
  recurrence_type?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  recurrence_interval?: number;
  recurrence_end_date?: string;
  recurrence_count?: number;
  parent_event_id?: string;
  reminder_minutes?: number;
  priority: 'low' | 'medium' | 'high';
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface EventCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
  description?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface DatabaseContextType {
  db: any;
  isInitialized: boolean;
  initializeDatabase: () => Promise<void>;
  executeQuery: (sql: string, params?: any[]) => Promise<any>;
  executeTransaction: (queries: { sql: string; params?: any[] }[]) => Promise<void>;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
  isInitialized: boolean;
}