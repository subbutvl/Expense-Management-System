import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import initSqlJs from 'sql.js';
import { DatabaseContextType } from '../types';

const DatabaseContext = createContext<DatabaseContextType | null>(null);

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};

interface DatabaseProviderProps {
  children: ReactNode;
}

export const DatabaseProvider: React.FC<DatabaseProviderProps> = ({ children }) => {
  const [db, setDb] = useState<any>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const initializeDatabase = async () => {
    try {
      const SQL = await initSqlJs({
        locateFile: (file) => `https://sql.js.org/dist/${file}`
      });

      // Try to load existing database from localStorage
      const existingData = localStorage.getItem('expenseTrackerDB');
      let database;
      
      if (existingData) {
        const data = new Uint8Array(JSON.parse(existingData));
        database = new SQL.Database(data);
      } else {
        database = new SQL.Database();
      }

      // Always ensure all tables exist, regardless of whether database is new or existing
      await createTables(database);

      setDb(database);
      setIsInitialized(true);
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }
  };

  const createTables = async (database: any) => {
    const queries = [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        balance REAL NOT NULL DEFAULT 0,
        bank_name TEXT NOT NULL,
        account_number TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS fixed_deposits (
        id TEXT PRIMARY KEY,
        bank_name TEXT NOT NULL,
        amount REAL NOT NULL,
        interest_rate REAL NOT NULL,
        start_date TEXT NOT NULL,
        maturity_date TEXT NOT NULL,
        maturity_amount REAL NOT NULL,
        return_frequency TEXT NOT NULL DEFAULT 'maturity',
        account_id TEXT NOT NULL,
        last_interest_date TEXT,
        custom_returns REAL DEFAULT 0,
        notes TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (account_id) REFERENCES accounts (id)
      )`,
      `CREATE TABLE IF NOT EXISTS fd_returns (
        id TEXT PRIMARY KEY,
        fd_id TEXT NOT NULL,
        amount REAL NOT NULL,
        return_date TEXT NOT NULL,
        return_type TEXT NOT NULL,
        notes TEXT,
        transaction_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (fd_id) REFERENCES fixed_deposits (id),
        FOREIGN KEY (transaction_id) REFERENCES transactions (id)
      )`,
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        is_default BOOLEAN DEFAULT FALSE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        amount REAL NOT NULL,
        billing_cycle TEXT NOT NULL,
        category TEXT NOT NULL,
        provider TEXT NOT NULL,
        start_date TEXT NOT NULL,
        next_billing_date TEXT NOT NULL,
        account_id TEXT NOT NULL,
        payment_method TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        reminder_days INTEGER DEFAULT 3,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (account_id) REFERENCES accounts (id)
      )`,
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        subcategory TEXT,
        description TEXT NOT NULL,
        date TEXT NOT NULL,
        account_id TEXT NOT NULL,
        payment_method TEXT,
        merchant TEXT,
        subscription_id TEXT,
        fd_return_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (account_id) REFERENCES accounts (id),
        FOREIGN KEY (subscription_id) REFERENCES subscriptions (id),
        FOREIGN KEY (fd_return_id) REFERENCES fd_returns (id)
      )`,
      `CREATE TABLE IF NOT EXISTS properties (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT NOT NULL,
        registered_to_name TEXT NOT NULL,
        property_tax_date TEXT NOT NULL,
        water_tax_date TEXT NOT NULL,
        sewage_tax_date TEXT NOT NULL,
        eb_date TEXT NOT NULL,
        eb_registered_to_name TEXT NOT NULL,
        eb_number TEXT NOT NULL,
        gas_connection_number TEXT,
        gas_registered_to_name TEXT,
        last_painted_date TEXT,
        next_painting_date TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS property_bill_history (
        id TEXT PRIMARY KEY,
        property_id TEXT NOT NULL,
        bill_type TEXT NOT NULL,
        invoice_number TEXT NOT NULL,
        amount REAL NOT NULL,
        paid_date TEXT NOT NULL,
        payment_mode TEXT NOT NULL,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (property_id) REFERENCES properties (id)
      )`,
      // Wealth Management Tables
      `CREATE TABLE IF NOT EXISTS stock_investments (
        id TEXT PRIMARY KEY,
        stock_symbol TEXT NOT NULL,
        company_name TEXT NOT NULL,
        exchange TEXT NOT NULL,
        sector TEXT NOT NULL,
        quantity REAL NOT NULL,
        purchase_price REAL NOT NULL,
        purchase_date TEXT NOT NULL,
        current_price REAL,
        last_updated TEXT,
        broker TEXT NOT NULL,
        demat_account TEXT NOT NULL,
        investment_type TEXT NOT NULL DEFAULT 'equity',
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS stock_transactions (
        id TEXT PRIMARY KEY,
        stock_id TEXT NOT NULL,
        transaction_type TEXT NOT NULL,
        quantity REAL NOT NULL,
        price_per_share REAL NOT NULL,
        total_amount REAL NOT NULL,
        transaction_date TEXT NOT NULL,
        charges REAL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (stock_id) REFERENCES stock_investments (id)
      )`,
      `CREATE TABLE IF NOT EXISTS mutual_funds (
        id TEXT PRIMARY KEY,
        fund_name TEXT NOT NULL,
        fund_house TEXT NOT NULL,
        scheme_code TEXT NOT NULL,
        fund_type TEXT NOT NULL,
        investment_mode TEXT NOT NULL,
        units REAL NOT NULL,
        nav REAL NOT NULL,
        investment_date TEXT NOT NULL,
        current_nav REAL,
        last_updated TEXT,
        sip_amount REAL,
        sip_date INTEGER,
        platform TEXT NOT NULL,
        folio_number TEXT NOT NULL,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS mutual_fund_transactions (
        id TEXT PRIMARY KEY,
        fund_id TEXT NOT NULL,
        transaction_type TEXT NOT NULL,
        units REAL NOT NULL,
        nav REAL NOT NULL,
        amount REAL NOT NULL,
        transaction_date TEXT NOT NULL,
        charges REAL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (fund_id) REFERENCES mutual_funds (id)
      )`,
      `CREATE TABLE IF NOT EXISTS commodity_investments (
        id TEXT PRIMARY KEY,
        commodity_name TEXT NOT NULL,
        commodity_type TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        purchase_price REAL NOT NULL,
        purchase_date TEXT NOT NULL,
        current_price REAL,
        last_updated TEXT,
        exchange TEXT NOT NULL,
        storage_location TEXT,
        purity TEXT,
        certificate_number TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS commodity_transactions (
        id TEXT PRIMARY KEY,
        commodity_id TEXT NOT NULL,
        transaction_type TEXT NOT NULL,
        quantity REAL NOT NULL,
        price_per_unit REAL NOT NULL,
        total_amount REAL NOT NULL,
        transaction_date TEXT NOT NULL,
        charges REAL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (commodity_id) REFERENCES commodity_investments (id)
      )`,
      // Event Calendar Tables
      `CREATE TABLE IF NOT EXISTS event_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        description TEXT,
        is_default BOOLEAN DEFAULT FALSE,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        start_time TEXT,
        end_time TEXT,
        is_all_day BOOLEAN DEFAULT FALSE,
        category TEXT NOT NULL,
        color TEXT NOT NULL,
        location TEXT,
        is_recurring BOOLEAN DEFAULT FALSE,
        recurrence_type TEXT,
        recurrence_interval INTEGER DEFAULT 1,
        recurrence_end_date TEXT,
        recurrence_count INTEGER,
        parent_event_id TEXT,
        reminder_minutes INTEGER DEFAULT 15,
        priority TEXT DEFAULT 'medium',
        status TEXT DEFAULT 'scheduled',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (parent_event_id) REFERENCES calendar_events (id)
      )`
    ];

    for (const query of queries) {
      database.run(query);
    }

    // Handle database migrations for existing tables
    await runMigrations(database);

    // Clean up duplicate categories
    await cleanupDuplicateCategories(database);

    // Insert default categories only if none exist
    await insertDefaultCategories(database);
    
    // Insert default event categories
    await insertDefaultEventCategories(database);
    
    // Save database
    saveDatabase(database);
  };

  const runMigrations = async (database: any) => {
    try {
      // Check if categories table exists and what columns it has
      const tableInfo = database.exec("PRAGMA table_info(categories)");
      
      if (tableInfo.length > 0) {
        const columns = tableInfo[0].values.map((row: any) => row[1]); // column names are at index 1
        const hasIsDefaultColumn = columns.includes('is_default');
        const hasCreatedAtColumn = columns.includes('created_at');
        const hasUpdatedAtColumn = columns.includes('updated_at');
        
        const currentTimestamp = new Date().toISOString();
        
        if (!hasCreatedAtColumn) {
          // Add the missing created_at column with default value
          database.run(`ALTER TABLE categories ADD COLUMN created_at TEXT NOT NULL DEFAULT '${currentTimestamp}'`);
        }
        
        if (!hasUpdatedAtColumn) {
          // Add the missing updated_at column with default value
          database.run(`ALTER TABLE categories ADD COLUMN updated_at TEXT NOT NULL DEFAULT '${currentTimestamp}'`);
        }
        
        if (!hasIsDefaultColumn) {
          // Add the missing is_default column
          database.run("ALTER TABLE categories ADD COLUMN is_default BOOLEAN DEFAULT FALSE");
        }
      }

      // Check and migrate fixed_deposits table
      const fdTableInfo = database.exec("PRAGMA table_info(fixed_deposits)");
      if (fdTableInfo.length > 0) {
        const fdColumns = fdTableInfo[0].values.map((row: any) => row[1]);
        const currentTimestamp = new Date().toISOString();
        
        if (!fdColumns.includes('return_frequency')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN return_frequency TEXT NOT NULL DEFAULT 'maturity'");
        }
        if (!fdColumns.includes('account_id')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN account_id TEXT");
        }
        if (!fdColumns.includes('last_interest_date')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN last_interest_date TEXT");
        }
        if (!fdColumns.includes('custom_returns')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN custom_returns REAL DEFAULT 0");
        }
        if (!fdColumns.includes('notes')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN notes TEXT");
        }
        if (!fdColumns.includes('is_active')) {
          database.run("ALTER TABLE fixed_deposits ADD COLUMN is_active BOOLEAN DEFAULT TRUE");
        }
      }

      // Check and migrate transactions table
      const transTableInfo = database.exec("PRAGMA table_info(transactions)");
      if (transTableInfo.length > 0) {
        const transColumns = transTableInfo[0].values.map((row: any) => row[1]);
        
        if (!transColumns.includes('fd_return_id')) {
          database.run("ALTER TABLE transactions ADD COLUMN fd_return_id TEXT");
        }
      }
    } catch (error) {
      console.error('Migration error:', error);
      // If migration fails, we can continue as the table might not exist yet
    }
  };

  const cleanupDuplicateCategories = async (database: any) => {
    try {
      // Get all categories and identify duplicates
      const allCategories = database.exec("SELECT id, name, type FROM categories ORDER BY created_at");
      
      if (allCategories.length === 0) {
        return; // No categories to clean up
      }

      const categories = allCategories[0].values;
      const seen = new Set<string>();
      const duplicateIds: string[] = [];

      // Find duplicate categories based on name and type combination
      categories.forEach((row: any) => {
        const [id, name, type] = row;
        const key = `${name}-${type}`;
        
        if (seen.has(key)) {
          // This is a duplicate, mark for deletion
          duplicateIds.push(id);
        } else {
          seen.add(key);
        }
      });

      // Delete duplicate categories
      if (duplicateIds.length > 0) {
        console.log(`Removing ${duplicateIds.length} duplicate categories`);
        for (const id of duplicateIds) {
          database.run("DELETE FROM categories WHERE id = ?", [id]);
        }
      }
    } catch (error) {
      console.error('Error cleaning up duplicate categories:', error);
    }
  };

  const insertDefaultCategories = async (database: any) => {
    // Check if any categories already exist
    const existingCategories = database.exec("SELECT COUNT(*) as count FROM categories");
    const categoryCount = existingCategories.length > 0 ? existingCategories[0].values[0][0] : 0;
    
    // Only insert default categories if none exist
    if (categoryCount > 0) {
      return;
    }

    const expenseCategories = [
      { name: 'Utilities', icon: 'Zap', color: '#F59E0B' },
      { name: 'Groceries', icon: 'ShoppingCart', color: '#10B981' },
      { name: 'Housing', icon: 'Home', color: '#3B82F6' },
      { name: 'Transportation', icon: 'Car', color: '#8B5CF6' },
      { name: 'Food & Dining', icon: 'UtensilsCrossed', color: '#EF4444' },
      { name: 'Entertainment', icon: 'Gamepad2', color: '#F97316' },
      { name: 'Shopping', icon: 'ShoppingBag', color: '#EC4899' },
      { name: 'Health', icon: 'Heart', color: '#06B6D4' },
      { name: 'Education', icon: 'GraduationCap', color: '#84CC16' },
      { name: 'Travel', icon: 'Plane', color: '#6366F1' },
      { name: 'Debt Payments', icon: 'CreditCard', color: '#EF4444' },
      { name: 'Subscriptions', icon: 'RefreshCw', color: '#8B5CF6' },
      { name: 'Miscellaneous', icon: 'MoreHorizontal', color: '#6B7280' }
    ];

    const incomeCategories = [
      { name: 'Salary', icon: 'Wallet', color: '#10B981' },
      { name: 'Freelance', icon: 'Briefcase', color: '#3B82F6' },
      { name: 'Investment Returns', icon: 'TrendingUp', color: '#F59E0B' },
      { name: 'Rent Income', icon: 'Building', color: '#8B5CF6' },
      { name: 'Gifts', icon: 'Gift', color: '#EC4899' },
      { name: 'FD Interest', icon: 'Building', color: '#10B981' },
      { name: 'Other', icon: 'Plus', color: '#6B7280' }
    ];

    const allCategories = [
      ...expenseCategories.map(cat => ({ ...cat, type: 'expense' })),
      ...incomeCategories.map(cat => ({ ...cat, type: 'income' }))
    ];

    for (const category of allCategories) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      database.run(
        'INSERT INTO categories (id, name, type, icon, color, is_default, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, category.name, category.type, category.icon, category.color, true, now, now]
      );
    }
  };

  const insertDefaultEventCategories = async (database: any) => {
    // Check if any event categories already exist
    const existingEventCategories = database.exec("SELECT COUNT(*) as count FROM event_categories");
    const eventCategoryCount = existingEventCategories.length > 0 ? existingEventCategories[0].values[0][0] : 0;
    
    // Only insert default event categories if none exist
    if (eventCategoryCount > 0) {
      return;
    }

    const defaultEventCategories = [
      { name: 'Personal', icon: 'User', color: '#3B82F6', description: 'Personal events and appointments' },
      { name: 'Work', icon: 'Briefcase', color: '#10B981', description: 'Work-related meetings and deadlines' },
      { name: 'Health', icon: 'Heart', color: '#EF4444', description: 'Medical appointments and health activities' },
      { name: 'Finance', icon: 'DollarSign', color: '#F59E0B', description: 'Financial deadlines and meetings' },
      { name: 'Family', icon: 'Users', color: '#EC4899', description: 'Family events and gatherings' },
      { name: 'Education', icon: 'GraduationCap', color: '#8B5CF6', description: 'Educational events and courses' },
      { name: 'Travel', icon: 'Plane', color: '#06B6D4', description: 'Travel plans and vacations' },
      { name: 'Entertainment', icon: 'Calendar', color: '#84CC16', description: 'Entertainment and leisure activities' },
      { name: 'Bills & Payments', icon: 'CreditCard', color: '#F97316', description: 'Bill due dates and payment reminders' },
      { name: 'Maintenance', icon: 'Settings', color: '#6B7280', description: 'Property and vehicle maintenance' },
      { name: 'Birthdays', icon: 'Gift', color: '#F472B6', description: 'Birthday celebrations and anniversaries' },
      { name: 'Holidays', icon: 'Star', color: '#FBBF24', description: 'Public holidays and special occasions' }
    ];

    for (const category of defaultEventCategories) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      database.run(
        'INSERT INTO event_categories (id, name, icon, color, description, is_default, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, category.name, category.icon, category.color, category.description, true, now, now]
      );
    }
  };

  const saveDatabase = (database: any) => {
    const data = database.export();
    const buffer = new Uint8Array(data);
    localStorage.setItem('expenseTrackerDB', JSON.stringify(Array.from(buffer)));
  };

  const executeQuery = async (sql: string, params: any[] = []) => {
    if (!db) throw new Error('Database not initialized');
    
    try {
      const stmt = db.prepare(sql);
      const results = [];
      
      while (stmt.step()) {
        const row = stmt.getAsObject();
        results.push(row);
      }
      
      stmt.free();
      saveDatabase(db);
      return results;
    } catch (error) {
      console.error('Query execution error:', error);
      throw error;
    }
  };

  const executeTransaction = async (queries: { sql: string; params?: any[] }[]) => {
    if (!db) throw new Error('Database not initialized');
    
    try {
      for (const query of queries) {
        db.run(query.sql, query.params || []);
      }
      saveDatabase(db);
    } catch (error) {
      console.error('Transaction execution error:', error);
      throw error;
    }
  };

  useEffect(() => {
    initializeDatabase();
  }, []);

  const value: DatabaseContextType = {
    db,
    isInitialized,
    initializeDatabase,
    executeQuery,
    executeTransaction
  };

  return (
    <DatabaseContext.Provider value={value}>
      {children}
    </DatabaseContext.Provider>
  );
};