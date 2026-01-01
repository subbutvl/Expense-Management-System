import React, { useState, useEffect } from 'react';
import { Save, Plus, CreditCard, Smartphone, Building, Banknote, Globe, FileText, Wallet, TrendingUp, Home, Car, ShoppingCart, UtensilsCrossed, Gamepad2, ShoppingBag, Heart, GraduationCap, Plane, Zap, Briefcase, Gift, MoreHorizontal, RefreshCw } from 'lucide-react';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { Account, Category } from '../types';

const AddTransaction: React.FC = () => {
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: '',
    category: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    account_id: '',
    payment_method: '',
    merchant: ''
  });

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  const { executeQuery, executeTransaction } = useDatabase();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [accountsData, categoriesData] = await Promise.all([
        executeQuery('SELECT * FROM accounts ORDER BY name'),
        executeQuery('SELECT * FROM categories ORDER BY name')
      ]);

      setAccounts(accountsData);
      setCategories(categoriesData);

      // Set default account if available
      if (accountsData.length > 0) {
        setFormData(prev => ({ ...prev, account_id: accountsData[0].id }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.amount || !formData.category || !formData.description || !formData.account_id) {
      setMessage('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const amount = parseFloat(formData.amount);

      // Add transaction
      await executeTransaction([
        {
          sql: `INSERT INTO transactions 
                (id, type, amount, category, description, date, account_id, payment_method, merchant, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [
            id,
            formData.type,
            amount,
            formData.category,
            formData.description,
            formData.date,
            formData.account_id,
            formData.payment_method || null,
            formData.merchant || null,
            now,
            now
          ]
        },
        {
          sql: `UPDATE accounts SET 
                balance = balance ${formData.type === 'income' ? '+' : '-'} ?,
                updated_at = ?
                WHERE id = ?`,
          params: [amount, now, formData.account_id]
        }
      ]);

      setMessage('Transaction added successfully!');
      
      // Reset form
      setFormData({
        type: 'expense',
        amount: '',
        category: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        account_id: accounts[0]?.id || '',
        payment_method: '',
        merchant: ''
      });

      // Clear message after 3 seconds
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error adding transaction:', error);
      setMessage('Error adding transaction. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const paymentMethods = [
    { id: 'Cash', name: 'Cash', icon: Banknote, color: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400' },
    { id: 'Debit Card', name: 'Debit Card', icon: CreditCard, color: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400' },
    { id: 'Credit Card', name: 'Credit Card', icon: CreditCard, color: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400' },
    { id: 'UPI', name: 'UPI', icon: Smartphone, color: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-400' },
    { id: 'Net Banking', name: 'Net Banking', icon: Globe, color: 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400' },
    { id: 'Cheque', name: 'Cheque', icon: FileText, color: 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-400' }
  ];

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'savings':
      case 'current':
        return Building;
      case 'credit':
      case 'loan':
        return CreditCard;
      default:
        return Wallet;
    }
  };

  const getAccountColor = (type: string) => {
    switch (type) {
      case 'savings':
        return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400';
      case 'current':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400';
      case 'credit':
        return 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400';
      case 'loan':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400';
      default:
        return 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-400';
    }
  };

  const getCategoryIcon = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Wallet': Wallet,
      'TrendingUp': TrendingUp,
      'Home': Home,
      'Car': Car,
      'ShoppingCart': ShoppingCart,
      'UtensilsCrossed': UtensilsCrossed,
      'Gamepad2': Gamepad2,
      'ShoppingBag': ShoppingBag,
      'Heart': Heart,
      'GraduationCap': GraduationCap,
      'Plane': Plane,
      'CreditCard': CreditCard,
      'Zap': Zap,
      'Building': Building,
      'Briefcase': Briefcase,
      'Gift': Gift,
      'Plus': Plus,
      'MoreHorizontal': MoreHorizontal,
      'RefreshCw': RefreshCw
    };
    return iconMap[iconName] || MoreHorizontal;
  };

  const filteredCategories = categories.filter(cat => cat.type === formData.type);

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Transaction Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                Transaction Type
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'expense', category: '', payment_method: '' }))}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 flex flex-col items-center space-y-3 ${
                    formData.type === 'expense'
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 shadow-lg scale-105'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md'
                  }`}
                >
                  <TrendingUp className="w-8 h-8 rotate-180" />
                  <span className="font-semibold text-lg">Expense</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Money going out</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'income', category: '', payment_method: '' }))}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 flex flex-col items-center space-y-3 ${
                    formData.type === 'income'
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 shadow-lg scale-105'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md'
                  }`}
                >
                  <TrendingUp className="w-8 h-8" />
                  <span className="font-semibold text-lg">Income</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Money coming in</span>
                </button>
              </div>
            </div>

            {/* Amount and Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Amount (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-gray-500 dark:text-gray-400 text-lg">₹</span>
                  <input
                    type="number"
                    id="amount"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="block w-full pl-8 pr-3 py-3 text-lg border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date *
                </label>
                <DatePicker
                  value={formData.date}
                  onChange={(date) => setFormData(prev => ({ ...prev, date }))}
                  placeholder="Select date"
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <input
                type="text"
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="block w-full px-3 py-3 text-lg border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                placeholder="Enter transaction description"
                required
              />
            </div>

            {/* Category Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                Category * <span className="text-gray-500 dark:text-gray-400">({formData.type})</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredCategories.map((category) => {
                  const IconComponent = getCategoryIcon(category.icon);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, category: category.name }))}
                      className={`p-4 rounded-lg border-2 transition-all duration-200 flex flex-col items-center space-y-2 ${
                        formData.category === category.name
                          ? 'border-blue-500 shadow-lg scale-105'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md'
                      }`}
                      style={{
                        backgroundColor: formData.category === category.name ? category.color + '20' : undefined,
                        borderColor: formData.category === category.name ? category.color : undefined,
                        color: formData.category === category.name ? category.color : undefined
                      }}
                    >
                      <IconComponent className="w-6 h-6" />
                      <span className="text-sm font-medium text-center">{category.name}</span>
                    </button>
                  );
                })}
              </div>
              {filteredCategories.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  No categories available for {formData.type}. Please add categories first.
                </p>
              )}
            </div>

            {/* Account Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                Account *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {accounts.map((account) => {
                  const IconComponent = getAccountIcon(account.type);
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, account_id: account.id }))}
                      className={`p-4 rounded-lg border-2 transition-all duration-200 flex items-center space-x-3 ${
                        formData.account_id === account.id
                          ? `border-blue-500 shadow-lg scale-105 ${getAccountColor(account.type)}`
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md'
                      }`}
                    >
                      <IconComponent className="w-6 h-6" />
                      <div className="flex-1 text-left">
                        <div className="font-medium text-gray-900 dark:text-white">{account.name}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{account.bank_name}</div>
                        <div className="text-xs text-gray-400 dark:text-gray-500">₹{account.balance.toLocaleString()}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {accounts.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  No accounts available. Please add an account first.
                </p>
              )}
            </div>

            {/* Payment Method (for expenses) */}
            {formData.type === 'expense' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {paymentMethods.map((method) => {
                    const IconComponent = method.icon;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, payment_method: method.id }))}
                        className={`p-4 rounded-lg border-2 transition-all duration-200 flex flex-col items-center space-y-2 ${
                          formData.payment_method === method.id
                            ? `border-blue-500 shadow-lg scale-105 ${method.color}`
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-md'
                        }`}
                      >
                        <IconComponent className="w-6 h-6" />
                        <span className="text-sm font-medium text-center">{method.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Merchant (for expenses) */}
            {formData.type === 'expense' && (
              <div>
                <label htmlFor="merchant" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Merchant/Vendor
                </label>
                <input
                  type="text"
                  id="merchant"
                  value={formData.merchant}
                  onChange={(e) => setFormData(prev => ({ ...prev, merchant: e.target.value }))}
                  className="block w-full px-3 py-3 text-lg border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="Enter merchant or vendor name"
                />
              </div>
            )}

            {/* Message */}
            {message && (
              <div className={`p-4 rounded-lg ${
                message.includes('Error') 
                  ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400'
                  : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400'
              }`}>
                <div className="flex items-center">
                  {message.includes('Error') ? (
                    <div className="w-5 h-5 rounded-full bg-red-500 mr-3"></div>
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-green-500 mr-3"></div>
                  )}
                  {message}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !formData.amount || !formData.category || !formData.description || !formData.account_id}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-gray-300 disabled:to-gray-400 dark:disabled:from-gray-600 dark:disabled:to-gray-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl disabled:shadow-none"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                  Adding Transaction...
                </>
              ) : (
                <>
                  <Save className="w-6 h-6 mr-3" />
                  Add Transaction
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddTransaction;