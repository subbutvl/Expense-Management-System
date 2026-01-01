import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, RefreshCw, Calendar, AlertCircle, Play, Pause, Grid, List, Eye } from 'lucide-react';
import { format, addDays, addMonths, addYears, differenceInDays } from 'date-fns';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { Subscription, Account } from '../types';

const Subscriptions: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    amount: '',
    billing_cycle: 'monthly' as 'monthly' | 'quarterly' | 'yearly',
    category: 'Subscriptions',
    provider: '',
    start_date: new Date().toISOString().split('T')[0],
    account_id: '',
    payment_method: '',
    reminder_days: '3'
  });

  const { executeQuery, executeTransaction } = useDatabase();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [subscriptionsData, accountsData] = await Promise.all([
        executeQuery('SELECT * FROM subscriptions ORDER BY next_billing_date'),
        executeQuery('SELECT * FROM accounts ORDER BY name')
      ]);

      setSubscriptions(subscriptionsData);
      setAccounts(accountsData);

      if (accountsData.length > 0) {
        setFormData(prev => ({ ...prev, account_id: accountsData[0].id }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateNextBillingDate = (startDate: string, billingCycle: string) => {
    const start = new Date(startDate);
    const today = new Date();
    
    let nextBilling = new Date(start);
    
    while (nextBilling <= today) {
      switch (billingCycle) {
        case 'monthly':
          nextBilling = addMonths(nextBilling, 1);
          break;
        case 'quarterly':
          nextBilling = addMonths(nextBilling, 3);
          break;
        case 'yearly':
          nextBilling = addYears(nextBilling, 1);
          break;
      }
    }
    
    return nextBilling.toISOString().split('T')[0];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.amount || !formData.provider || !formData.account_id) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const now = new Date().toISOString();
      const amount = parseFloat(formData.amount);
      const nextBillingDate = calculateNextBillingDate(formData.start_date, formData.billing_cycle);

      if (editingSubscription) {
        await executeTransaction([
          {
            sql: `UPDATE subscriptions SET 
                  name = ?, description = ?, amount = ?, billing_cycle = ?, category = ?,
                  provider = ?, start_date = ?, next_billing_date = ?, account_id = ?,
                  payment_method = ?, reminder_days = ?, updated_at = ?
                  WHERE id = ?`,
            params: [
              formData.name,
              formData.description || null,
              amount,
              formData.billing_cycle,
              formData.category,
              formData.provider,
              formData.start_date,
              nextBillingDate,
              formData.account_id,
              formData.payment_method || null,
              parseInt(formData.reminder_days),
              now,
              editingSubscription.id
            ]
          }
        ]);
      } else {
        const id = crypto.randomUUID();
        await executeTransaction([
          {
            sql: `INSERT INTO subscriptions 
                  (id, name, description, amount, billing_cycle, category, provider, start_date, 
                   next_billing_date, account_id, payment_method, is_active, reminder_days, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              id,
              formData.name,
              formData.description || null,
              amount,
              formData.billing_cycle,
              formData.category,
              formData.provider,
              formData.start_date,
              nextBillingDate,
              formData.account_id,
              formData.payment_method || null,
              true,
              parseInt(formData.reminder_days),
              now,
              now
            ]
          }
        ]);
      }

      await loadData();
      resetForm();
    } catch (error) {
      console.error('Error saving subscription:', error);
      alert('Error saving subscription. Please try again.');
    }
  };

  const toggleSubscription = async (id: string, currentStatus: boolean) => {
    try {
      const now = new Date().toISOString();
      await executeTransaction([
        {
          sql: 'UPDATE subscriptions SET is_active = ?, updated_at = ? WHERE id = ?',
          params: [!currentStatus, now, id]
        }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error toggling subscription:', error);
    }
  };

  const deleteSubscription = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subscription?')) return;

    try {
      await executeTransaction([
        { sql: 'DELETE FROM subscriptions WHERE id = ?', params: [id] }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error deleting subscription:', error);
    }
  };

  const editSubscription = (subscription: Subscription) => {
    setEditingSubscription(subscription);
    setFormData({
      name: subscription.name,
      description: subscription.description || '',
      amount: subscription.amount.toString(),
      billing_cycle: subscription.billing_cycle,
      category: subscription.category,
      provider: subscription.provider,
      start_date: subscription.start_date,
      account_id: subscription.account_id,
      payment_method: subscription.payment_method || '',
      reminder_days: subscription.reminder_days.toString()
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      amount: '',
      billing_cycle: 'monthly',
      category: 'Subscriptions',
      provider: '',
      start_date: new Date().toISOString().split('T')[0],
      account_id: accounts[0]?.id || '',
      payment_method: '',
      reminder_days: '3'
    });
    setEditingSubscription(null);
    setShowAddForm(false);
  };

  const createSubscriptionTransaction = async (subscription: Subscription) => {
    try {
      const transactionId = crypto.randomUUID();
      const now = new Date().toISOString();

      await executeTransaction([
        {
          sql: `INSERT INTO transactions 
                (id, type, amount, category, description, date, account_id, payment_method, 
                 merchant, subscription_id, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [
            transactionId,
            'expense',
            subscription.amount,
            subscription.category,
            `${subscription.name} - ${subscription.billing_cycle} subscription`,
            subscription.next_billing_date,
            subscription.account_id,
            subscription.payment_method,
            subscription.provider,
            subscription.id,
            now,
            now
          ]
        },
        {
          sql: `UPDATE accounts SET 
                balance = balance - ?,
                updated_at = ?
                WHERE id = ?`,
          params: [subscription.amount, now, subscription.account_id]
        },
        {
          sql: `UPDATE subscriptions SET 
                next_billing_date = ?,
                updated_at = ?
                WHERE id = ?`,
          params: [
            calculateNextBillingDate(subscription.next_billing_date, subscription.billing_cycle),
            now,
            subscription.id
          ]
        }
      ]);

      await loadData();
      alert('Transaction created successfully!');
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Error creating transaction. Please try again.');
    }
  };

  const getDaysUntilBilling = (nextBillingDate: string) => {
    return differenceInDays(new Date(nextBillingDate), new Date());
  };

  const getBillingStatus = (nextBillingDate: string, reminderDays: number) => {
    const daysUntil = getDaysUntilBilling(nextBillingDate);
    
    if (daysUntil < 0) {
      return { status: 'Overdue', color: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400', urgent: true };
    } else if (daysUntil === 0) {
      return { status: 'Due Today', color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400', urgent: true };
    } else if (daysUntil <= reminderDays) {
      return { status: 'Due Soon', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400', urgent: false };
    } else {
      return { status: 'Active', color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400', urgent: false };
    }
  };

  const getTotalStats = () => {
    const activeSubscriptions = subscriptions.filter(sub => sub.is_active);
    const monthlyTotal = activeSubscriptions.reduce((sum, sub) => {
      switch (sub.billing_cycle) {
        case 'monthly':
          return sum + sub.amount;
        case 'quarterly':
          return sum + (sub.amount / 3);
        case 'yearly':
          return sum + (sub.amount / 12);
        default:
          return sum;
      }
    }, 0);

    const yearlyTotal = monthlyTotal * 12;
    const upcomingPayments = activeSubscriptions.filter(sub => 
      getDaysUntilBilling(sub.next_billing_date) <= 7
    );

    return {
      totalActive: activeSubscriptions.length,
      monthlyTotal,
      yearlyTotal,
      upcomingPayments: upcomingPayments.length
    };
  };

  const renderCardView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg: gap-6">
      {subscriptions.map((subscription) => {
        const billingStatus = getBillingStatus(subscription.next_billing_date, subscription.reminder_days);
        const daysUntil = getDaysUntilBilling(subscription.next_billing_date);
        const account = accounts.find(acc => acc.id === subscription.account_id);
        
        return (
          <div key={subscription.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                  <RefreshCw className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{subscription.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{subscription.provider}</p>
                </div>
              </div>
              
              <div className="flex space-x-1">
                {subscription.is_active && daysUntil <= 0 && (
                  <button
                    onClick={() => createSubscriptionTransaction(subscription)}
                    className="p-1 text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                    title="Create Transaction"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => toggleSubscription(subscription.id, subscription.is_active)}
                  className={`p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded ${
                    subscription.is_active ? 'text-orange-600 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300' : 'text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300'
                  }`}
                  title={subscription.is_active ? 'Pause Subscription' : 'Resume Subscription'}
                >
                  {subscription.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => editSubscription(subscription)}
                  className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteSubscription(subscription.id)}
                  className="p-1 text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Amount and Billing */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Amount</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">₹{subscription.amount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Billing Cycle</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{subscription.billing_cycle}</p>
              </div>
            </div>

            {/* Next Billing */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Next Billing</p>
              <p className="font-medium text-gray-900 dark:text-white">{format(new Date(subscription.next_billing_date), 'MMM d, yyyy')}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {daysUntil === 0 ? 'Today' : 
                 daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` :
                 `${daysUntil} days left`}
              </p>
            </div>

            {/* Account */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Account</p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{account?.name || 'Unknown Account'}</p>
              {subscription.payment_method && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{subscription.payment_method}</p>
              )}
            </div>

            {/* Status */}
            <div className="flex flex-wrap gap-2 mb-4">
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${billingStatus.color}`}>
                {billingStatus.status}
              </span>
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                subscription.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400'
              }`}>
                {subscription.is_active ? 'Active' : 'Paused'}
              </span>
            </div>

            {/* Description */}
            {subscription.description && (
              <div className="border-t dark:border-gray-600 pt-3">
                <p className="text-xs text-gray-500 dark:text-gray-400">{subscription.description}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderTableView = () => (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Subscription
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Billing Cycle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Next Billing
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {subscriptions.map((subscription) => {
              const billingStatus = getBillingStatus(subscription.next_billing_date, subscription.reminder_days);
              const daysUntil = getDaysUntilBilling(subscription.next_billing_date);
              
              return (
                <tr key={subscription.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{subscription.name}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{subscription.provider}</div>
                      {subscription.description && (
                        <div className="text-xs text-gray-400 dark:text-gray-500">{subscription.description}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ₹{subscription.amount.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {subscription.billing_cycle.charAt(0).toUpperCase() + subscription.billing_cycle.slice(1)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    <div>
                      <div>{format(new Date(subscription.next_billing_date), 'MMM d, yyyy')}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {daysUntil === 0 ? 'Today' : 
                         daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` :
                         `${daysUntil} days left`}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col space-y-1">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${billingStatus.color}`}>
                        {billingStatus.status}
                      </span>
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        subscription.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400'
                      }`}>
                        {subscription.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      {subscription.is_active && daysUntil <= 0 && (
                        <button
                          onClick={() => createSubscriptionTransaction(subscription)}
                          className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 p-1 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                          title="Create Transaction"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleSubscription(subscription.id, subscription.is_active)}
                        className={`p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded ${
                          subscription.is_active ? 'text-orange-600 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300' : 'text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300'
                        }`}
                        title={subscription.is_active ? 'Pause Subscription' : 'Resume Subscription'}
                      >
                        {subscription.is_active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => editSubscription(subscription)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 p-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteSubscription(subscription.id)}
                        className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const stats = getTotalStats();

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 space-y-6">
        {/* Stats Cards */}
        {subscriptions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Subscriptions</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalActive}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <RefreshCw className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Monthly Total</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{stats.monthlyTotal.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                  <Calendar className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Yearly Total</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{stats.yearlyTotal.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                  <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Due This Week</p>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.upcomingPayments}</p>
                </div>
                <div className="p-3 bg-orange-50 dark:bg-orange-900/30 rounded-lg">
                  <AlertCircle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons and View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          {/* View Toggle */}
          <div className="flex items-center space-x-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('card')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-all duration-200 ${
                viewMode === 'card'
                  ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span className="text-sm font-medium">Cards</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-all duration-200 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="text-sm font-medium">Table</span>
            </button>
          </div>

          {/* Add Button */}
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Subscription
          </button>
        </div>

        {/* Add/Edit Subscription Form */}
        {showAddForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingSubscription ? 'Edit Subscription' : 'Add New Subscription'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Subscription Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Netflix Premium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Provider *
                  </label>
                  <input
                    type="text"
                    value={formData.provider}
                    onChange={(e) => setFormData(prev => ({ ...prev, provider: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Netflix"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Billing Cycle *
                  </label>
                  <select
                    value={formData.billing_cycle}
                    onChange={(e) => setFormData(prev => ({ ...prev, billing_cycle: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Entertainment"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Start Date *
                  </label>
                  <DatePicker
                    value={formData.start_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, start_date: date }))}
                    placeholder="Select start date"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Account *
                  </label>
                  <select
                    value={formData.account_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, account_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select an account</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name} - {account.bank_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData(prev => ({ ...prev, payment_method: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select payment method</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Auto Debit">Auto Debit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Reminder Days
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={formData.reminder_days}
                    onChange={(e) => setFormData(prev => ({ ...prev, reminder_days: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="3"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Additional notes about this subscription"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {editingSubscription ? 'Update Subscription' : 'Add Subscription'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Subscriptions List */}
        {subscriptions.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <RefreshCw className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">No subscriptions added yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Add Your First Subscription
            </button>
          </div>
        ) : (
          <>
            {viewMode === 'card' ? renderCardView() : renderTableView()}
          </>
        )}
      </div>
    </div>
  );
};

export default Subscriptions;