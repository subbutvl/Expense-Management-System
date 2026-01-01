# Database Documentation - Personal Expense Tracker

This document provides comprehensive information about the SQLite database structure used in the Personal Expense Tracker application.

## 📋 Table of Contents

1. [Database Overview](#database-overview)
2. [Core Tables](#core-tables)
3. [Table Relationships](#table-relationships)
4. [Database Schema](#database-schema)
5. [Migration Guidelines](#migration-guidelines)
6. [Data Types and Constraints](#data-types-and-constraints)
7. [Indexes and Performance](#indexes-and-performance)
8. [Backup and Restore](#backup-and-restore)

## 🗄️ Database Overview

The Personal Expense Tracker uses **SQLite** as its database engine, implemented through **sql.js** for browser compatibility. The database is stored locally in the browser's localStorage and contains 16 main tables organized into functional modules.

### Database Engine Details
- **Engine**: SQLite 3.x (via sql.js)
- **Storage**: Browser localStorage (serialized as Uint8Array)
- **Size Limit**: Depends on browser (typically 5-10MB)
- **ACID Compliance**: Full ACID compliance through SQLite
- **Concurrent Access**: Single-user (browser-based)

## 📊 Core Tables

### 1. Authentication & User Management

#### `users`
Stores user authentication information.

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### 2. Financial Core Tables

#### `accounts`
Manages different financial accounts (savings, current, credit, loan).

```sql
CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  balance REAL NOT NULL DEFAULT 0,
  bank_name TEXT NOT NULL,
  account_number TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

#### `transactions`
Records all financial transactions (income/expense).

```sql
CREATE TABLE transactions (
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
);
```

#### `categories`
Defines income and expense categories with visual styling.

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### 3. Investment & Savings Tables

#### `fixed_deposits`
Manages fixed deposit investments.

```sql
CREATE TABLE fixed_deposits (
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
);
```

#### `fd_returns`
Tracks fixed deposit interest payments and returns.

```sql
CREATE TABLE fd_returns (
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
);
```

#### `subscriptions`
Manages recurring subscription payments.

```sql
CREATE TABLE subscriptions (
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
);
```

### 4. Property Management Tables

#### `properties`
Stores property information and important dates.

```sql
CREATE TABLE properties (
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
);
```

#### `property_bill_history`
Tracks property-related bill payments.

```sql
CREATE TABLE property_bill_history (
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
);
```

### 5. Wealth Management Tables

#### `stock_investments`
Manages stock and equity investments.

```sql
CREATE TABLE stock_investments (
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
);
```

#### `stock_transactions`
Records stock trading transactions.

```sql
CREATE TABLE stock_transactions (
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
);
```

#### `mutual_funds`
Manages mutual fund investments.

```sql
CREATE TABLE mutual_funds (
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
);
```

#### `mutual_fund_transactions`
Records mutual fund transactions.

```sql
CREATE TABLE mutual_fund_transactions (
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
);
```

#### `commodity_investments`
Manages commodity investments (gold, silver, etc.).

```sql
CREATE TABLE commodity_investments (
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
);
```

#### `commodity_transactions`
Records commodity trading transactions.

```sql
CREATE TABLE commodity_transactions (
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
);
```

### 6. Event Management Tables

#### `event_categories`
Defines event categories with visual styling.

```sql
CREATE TABLE event_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  description TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

#### `calendar_events`
Manages calendar events with recurring support.

```sql
CREATE TABLE calendar_events (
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
);
```

## 🔗 Table Relationships

### Primary Relationships

```mermaid
erDiagram
    accounts ||--o{ transactions : "has many"
    accounts ||--o{ fixed_deposits : "has many"
    accounts ||--o{ subscriptions : "has many"
    
    fixed_deposits ||--o{ fd_returns : "has many"
    subscriptions ||--o{ transactions : "generates"
    fd_returns ||--o{ transactions : "creates"
    
    properties ||--o{ property_bill_history : "has many"
    
    stock_investments ||--o{ stock_transactions : "has many"
    mutual_funds ||--o{ mutual_fund_transactions : "has many"
    commodity_investments ||--o{ commodity_transactions : "has many"
    
    event_categories ||--o{ calendar_events : "categorizes"
    calendar_events ||--o{ calendar_events : "parent-child"
```

### Relationship Details

1. **accounts → transactions**: One-to-many relationship where each account can have multiple transactions
2. **accounts → fixed_deposits**: One-to-many relationship for FDs linked to accounts
3. **accounts → subscriptions**: One-to-many relationship for subscriptions charged to accounts
4. **fixed_deposits → fd_returns**: One-to-many relationship for FD interest payments
5. **subscriptions → transactions**: One-to-many relationship for subscription payments
6. **properties → property_bill_history**: One-to-many relationship for property bill payments
7. **Investment tables**: Each investment type has a one-to-many relationship with its transaction table
8. **calendar_events**: Self-referencing relationship for recurring events (parent-child)

## 📋 Database Schema

### Data Types Used

- **TEXT**: For strings, UUIDs, and date strings (ISO 8601 format)
- **REAL**: For decimal numbers (amounts, prices, rates)
- **INTEGER**: For whole numbers (counts, intervals)
- **BOOLEAN**: For true/false values (stored as INTEGER 0/1 in SQLite)

### Common Patterns

#### Primary Keys
All tables use UUID strings as primary keys:
```sql
id TEXT PRIMARY KEY
```

#### Timestamps
All tables include creation and modification timestamps:
```sql
created_at TEXT NOT NULL,
updated_at TEXT NOT NULL
```

#### Date Storage
Dates are stored as ISO 8601 strings (YYYY-MM-DD):
```sql
start_date TEXT NOT NULL
```

#### Foreign Key Constraints
Foreign keys are explicitly defined:
```sql
FOREIGN KEY (account_id) REFERENCES accounts (id)
```

## 🔄 Migration Guidelines

### Migrating to PostgreSQL

#### 1. Data Type Mapping
```sql
-- SQLite → PostgreSQL
TEXT → VARCHAR or TEXT
REAL → DECIMAL(10,2) or NUMERIC
INTEGER → INTEGER
BOOLEAN → BOOLEAN (native support)
```

#### 2. Schema Conversion
```sql
-- Example: accounts table in PostgreSQL
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('savings', 'current', 'credit', 'loan')),
  balance DECIMAL(15,2) NOT NULL DEFAULT 0,
  bank_name VARCHAR(255) NOT NULL,
  account_number VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
```

#### 3. Additional PostgreSQL Features
```sql
-- Add indexes for better performance
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_transactions_type ON transactions(type);

-- Add check constraints
ALTER TABLE transactions ADD CONSTRAINT chk_transaction_type 
  CHECK (type IN ('income', 'expense'));

-- Add triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Migrating to MySQL

#### 1. Data Type Mapping
```sql
-- SQLite → MySQL
TEXT → VARCHAR(255) or TEXT
REAL → DECIMAL(15,2)
INTEGER → INT
BOOLEAN → BOOLEAN or TINYINT(1)
```

#### 2. Schema Conversion
```sql
-- Example: accounts table in MySQL
CREATE TABLE accounts (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type ENUM('savings', 'current', 'credit', 'loan') NOT NULL,
  balance DECIMAL(15,2) NOT NULL DEFAULT 0,
  bank_name VARCHAR(255) NOT NULL,
  account_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_account_type (type),
  INDEX idx_account_bank (bank_name)
) ENGINE=InnoDB;
```

### Migrating to MongoDB

#### 1. Document Structure
```javascript
// accounts collection
{
  _id: ObjectId(),
  id: "uuid-string",
  name: "Primary Savings",
  type: "savings",
  balance: 50000.00,
  bankName: "State Bank of India",
  accountNumber: "1234",
  createdAt: ISODate(),
  updatedAt: ISODate(),
  transactions: [
    {
      id: "transaction-uuid",
      type: "expense",
      amount: 1500.00,
      category: "Groceries",
      description: "Weekly shopping",
      date: ISODate(),
      paymentMethod: "UPI"
    }
  ]
}
```

#### 2. Embedded vs Referenced Documents
```javascript
// Option 1: Embedded (for small datasets)
{
  account: { /* account data */ },
  transactions: [ /* array of transactions */ ]
}

// Option 2: Referenced (for large datasets)
{
  account: { /* account data */ },
  transactionIds: ["id1", "id2", "id3"]
}
```

## 🔍 Data Types and Constraints

### Field Constraints

#### Required Fields
- All `id` fields (PRIMARY KEY)
- All `created_at` and `updated_at` fields
- Core business fields (name, amount, date, etc.)

#### Optional Fields
- Description and notes fields
- Secondary contact information
- Additional metadata

#### Validation Rules
```sql
-- Amount fields should be non-negative for most cases
CHECK (amount >= 0)

-- Date fields should be valid ISO 8601 dates
CHECK (date LIKE '____-__-__')

-- Type fields should be from predefined sets
CHECK (type IN ('income', 'expense'))
```

## ⚡ Indexes and Performance

### Recommended Indexes

```sql
-- Core performance indexes
CREATE INDEX idx_transactions_account_date ON transactions(account_id, date);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_type_date ON transactions(type, date);

-- Fixed deposits
CREATE INDEX idx_fd_maturity_date ON fixed_deposits(maturity_date);
CREATE INDEX idx_fd_account ON fixed_deposits(account_id);

-- Subscriptions
CREATE INDEX idx_subscriptions_next_billing ON subscriptions(next_billing_date);
CREATE INDEX idx_subscriptions_active ON subscriptions(is_active);

-- Properties
CREATE INDEX idx_property_tax_dates ON properties(property_tax_date);

-- Events
CREATE INDEX idx_events_date_range ON calendar_events(start_date, end_date);
CREATE INDEX idx_events_category ON calendar_events(category);
```

### Query Optimization Tips

1. **Use appropriate indexes** for frequently queried columns
2. **Limit result sets** with proper WHERE clauses
3. **Use prepared statements** to prevent SQL injection
4. **Batch operations** when possible for better performance
5. **Regular VACUUM** operations for SQLite maintenance

## 💾 Backup and Restore

### SQLite Backup Methods

#### 1. Application-Level Backup
```javascript
// Export database as JSON
const backup = {
  users: await executeQuery('SELECT * FROM users'),
  accounts: await executeQuery('SELECT * FROM accounts'),
  transactions: await executeQuery('SELECT * FROM transactions'),
  // ... other tables
  metadata: {
    version: '2.0.0',
    exportDate: new Date().toISOString()
  }
};
```

#### 2. Binary Backup
```javascript
// Export raw SQLite database
const data = db.export();
const buffer = new Uint8Array(data);
// Save buffer to file
```

#### 3. SQL Dump
```sql
-- Generate SQL dump for migration
.output backup.sql
.dump
.output stdout
```

### Restore Procedures

#### 1. JSON Restore
```javascript
// Import from JSON backup
const backup = JSON.parse(backupData);
for (const [table, records] of Object.entries(backup)) {
  if (table !== 'metadata') {
    // Clear existing data
    await executeQuery(`DELETE FROM ${table}`);
    // Insert backup data
    for (const record of records) {
      await insertRecord(table, record);
    }
  }
}
```

#### 2. Binary Restore
```javascript
// Restore from binary backup
const data = new Uint8Array(backupBuffer);
const db = new SQL.Database(data);
```

## 🔧 Maintenance Tasks

### Regular Maintenance

1. **Database Cleanup**
   ```sql
   -- Remove orphaned records
   DELETE FROM transactions WHERE account_id NOT IN (SELECT id FROM accounts);
   ```

2. **Performance Optimization**
   ```sql
   -- SQLite maintenance
   VACUUM;
   ANALYZE;
   ```

3. **Data Validation**
   ```sql
   -- Check for data inconsistencies
   SELECT * FROM transactions WHERE account_id NOT IN (SELECT id FROM accounts);
   ```

### Migration Checklist

- [ ] **Schema Mapping**: Map SQLite schema to target database
- [ ] **Data Type Conversion**: Convert data types appropriately
- [ ] **Constraint Migration**: Recreate constraints and indexes
- [ ] **Data Export**: Export data in compatible format
- [ ] **Data Import**: Import data to target database
- [ ] **Validation**: Verify data integrity after migration
- [ ] **Performance Testing**: Test query performance
- [ ] **Application Updates**: Update connection strings and queries
- [ ] **Backup Strategy**: Implement new backup procedures

---

**📝 Note**: This database schema is designed for a single-user application with local storage. For multi-user scenarios, additional tables for user management, permissions, and data isolation would be required.

**⚠️ Important**: Always backup your data before performing any migration or maintenance operations. Test migrations on a copy of your data first.