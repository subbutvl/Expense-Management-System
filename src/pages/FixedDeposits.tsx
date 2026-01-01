import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building, TrendingUp, Calendar, AlertCircle, DollarSign, Percent, Clock, CheckCircle, XCircle, Grid, List } from 'lucide-react';
import { format, addMonths, addYears, differenceInDays, parseISO } from 'date-fns';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { FixedDeposit, Account } from '../types';

const FixedDeposits: React.FC = () => {
  const [fixedDeposits, setFixedDeposits] = useState<FixedDeposit[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingFD, setEditingFD] = useState<FixedDeposit | null>(null);
  const [formData, setFormData] = useState({
    bank_name: '',
    amount: '',
    interest_rate: '',
    start_date: new Date().toISOString().split('T')[0],
    maturity_date: '',
    return_frequency: 'maturity' as 'monthly' | 'quarterly' | 'yearly' | 'maturity',
    account_id: '',
    notes: ''
  });

  const { executeQuery, executeTransaction } = useDatabase();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [fdsData, accountsData] = await Promise.all([
        executeQuery('SELECT * FROM fixed_deposits ORDER BY maturity_date'),
        executeQuery('SELECT * FROM accounts ORDER BY name')
      ]);

      setFixedDeposits(fdsData);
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

  const calculateMaturityAmount = (principal: number, rate: number, startDate: string, maturityDate: string) => {
    const start = new Date(startDate);
    const end = new Date(maturityDate);
    const years = differenceInDays(end, start) / 365.25;
    return principal * Math.pow(1 + rate / 100, years);
  };

  const calculateExpectedReturns = (fd: FixedDeposit) => {
    const principal = fd.amount;
    const rate = fd.interest_rate;
    const start = new Date(fd.start_date);
    const end = new Date(fd.maturity_date);
    const totalDays = differenceInDays(end, start);
    const totalInterest = fd.maturity_amount - principal;

    switch (fd.return_frequency) {
      case 'monthly':
        const months = Math.floor(totalDays / 30);
        return {
          frequency: 'Monthly',
          amount: totalInterest / months,
          totalReturns: totalInterest,
          periods: months
        };
      case 'quarterly':
        const quarters = Math.floor(totalDays / 90);
        return {
          frequency: 'Quarterly',
          amount: totalInterest / quarters,
          totalReturns: totalInterest,
          periods: quarters
        };
      case 'yearly':
        const years = Math.floor(totalDays / 365);
        return {
          frequency: 'Yearly',
          amount: totalInterest / years,
          totalReturns: totalInterest,
          periods: years
        };
      case 'maturity':
      default:
        return {
          frequency: 'At Maturity',
          amount: totalInterest,
          totalReturns: totalInterest,
          periods: 1
        };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.bank_name || !formData.amount || !formData.interest_rate || !formData.maturity_date || !formData.account_id) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const now = new Date().toISOString();
      const amount = parseFloat(formData.amount);
      const interestRate = parseFloat(formData.interest_rate);
      const maturityAmount = calculateMaturityAmount(amount, interestRate, formData.start_date, formData.maturity_date);

      if (editingFD) {
        await executeTransaction([
          {
            sql: `UPDATE fixed_deposits SET 
                  bank_name = ?, amount = ?, interest_rate = ?, start_date = ?, maturity_date = ?,
                  maturity_amount = ?, return_frequency = ?, account_id = ?, notes = ?, updated_at = ?
                  WHERE id = ?`,
            params: [
              formData.bank_name,
              amount,
              interestRate,
              formData.start_date,
              formData.maturity_date,
              maturityAmount,
              formData.return_frequency,
              formData.account_id,
              formData.notes || null,
              now,
              editingFD.id
            ]
          }
        ]);
      } else {
        const id = crypto.randomUUID();
        await executeTransaction([
          {
            sql: `INSERT INTO fixed_deposits 
                  (id, bank_name, amount, interest_rate, start_date, maturity_date, maturity_amount,
                   return_frequency, account_id, notes, is_active, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              id,
              formData.bank_name,
              amount,
              interestRate,
              formData.start_date,
              formData.maturity_date,
              maturityAmount,
              formData.return_frequency,
              formData.account_id,
              formData.notes || null,
              true,
              now,
              now
            ]
          }
        ]);
      }

      await loadData();
      resetForm();
    } catch (error) {
      console.error('Error saving fixed deposit:', error);
      alert('Error saving fixed deposit. Please try again.');
    }
  };

  const deleteFD = async (id: string) => {
    if (!confirm('Are you sure you want to delete this fixed deposit?')) return;

    try {
      await executeTransaction([
        { sql: 'DELETE FROM fd_returns WHERE fd_id = ?', params: [id] },
        { sql: 'DELETE FROM fixed_deposits WHERE id = ?', params: [id] }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error deleting fixed deposit:', error);
    }
  };

  const editFD = (fd: FixedDeposit) => {
    setEditingFD(fd);
    setFormData({
      bank_name: fd.bank_name,
      amount: fd.amount.toString(),
      interest_rate: fd.interest_rate.toString(),
      start_date: fd.start_date,
      maturity_date: fd.maturity_date,
      return_frequency: fd.return_frequency,
      account_id: fd.account_id,
      notes: fd.notes || ''
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      bank_name: '',
      amount: '',
      interest_rate: '',
      start_date: new Date().toISOString().split('T')[0],
      maturity_date: '',
      return_frequency: 'maturity',
      account_id: accounts[0]?.id || '',
      notes: ''
    });
    setEditingFD(null);
    setShowAddForm(false);
  };

  const toggleFDStatus = async (id: string, currentStatus: boolean) => {
    try {
      const now = new Date().toISOString();
      await executeTransaction([
        {
          sql: 'UPDATE fixed_deposits SET is_active = ?, updated_at = ? WHERE id = ?',
          params: [!currentStatus, now, id]
        }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error toggling FD status:', error);
    }
  };

  const getDaysToMaturity = (maturityDate: string) => {
    return differenceInDays(new Date(maturityDate), new Date());
  };

  const getMaturityStatus = (maturityDate: string, isActive: boolean) => {
    const daysToMaturity = getDaysToMaturity(maturityDate);
    
    if (!isActive) {
      return { status: 'Inactive', color: 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400', urgent: false };
    } else if (daysToMaturity < 0) {
      return { status: 'Matured', color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400', urgent: true };
    } else if (daysToMaturity <= 30) {
      return { status: 'Maturing Soon', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400', urgent: false };
    } else {
      return { status: 'Active', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400', urgent: false };
    }
  };

  const getTotalStats = () => {
    const activeFDs = fixedDeposits.filter(fd => fd.is_active);
    const totalInvested = activeFDs.reduce((sum, fd) => sum + fd.amount, 0);
    const totalMaturityValue = activeFDs.reduce((sum, fd) => sum + fd.maturity_amount, 0);
    const totalReturns = totalMaturityValue - totalInvested;
    const maturingSoon = activeFDs.filter(fd => getDaysToMaturity(fd.maturity_date) <= 30 && getDaysToMaturity(fd.maturity_date) >= 0);

    return {
      totalActive: activeFDs.length,
      totalInvested,
      totalReturns,
      maturingSoon: maturingSoon.length
    };
  };

  const renderCardView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {fixedDeposits.map((fd) => {
        const maturityStatus = getMaturityStatus(fd.maturity_date, fd.is_active);
        const daysToMaturity = getDaysToMaturity(fd.maturity_date);
        const account = accounts.find(acc => acc.id === fd.account_id);
        const expectedReturns = calculateExpectedReturns(fd);
        
        return (
          <div key={fd.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{fd.bank_name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{expectedReturns.frequency} returns</p>
                </div>
              </div>
              
              <div className="flex space-x-1">
                <button
                  onClick={() => toggleFDStatus(fd.id, fd.is_active)}
                  className={`p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded ${
                    fd.is_active ? 'text-orange-600 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300' : 'text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300'
                  }`}
                  title={fd.is_active ? 'Mark as Inactive' : 'Mark as Active'}
                >
                  {fd.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => editFD(fd)}
                  className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteFD(fd.id)}
                  className="p-1 text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Amount and Interest */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Principal</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">₹{fd.amount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Interest Rate</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{fd.interest_rate}%</p>
              </div>
            </div>

            {/* Expected Returns */}
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-green-800 dark:text-green-400">{expectedReturns.frequency}:</span>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">₹{expectedReturns.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-xs text-green-600 dark:text-green-500">Total Returns:</span>
                <span className="text-sm font-medium text-green-600 dark:text-green-400">₹{expectedReturns.totalReturns.toLocaleString()}</span>
              </div>
              {expectedReturns.periods > 1 && (
                <div className="flex justify-between items-center mt-1">
                  <span className="text-xs text-green-600 dark:text-green-500">Periods:</span>
                  <span className="text-xs text-green-600 dark:text-green-400">{expectedReturns.periods}</span>
                </div>
              )}
            </div>

            {/* Dates */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Start Date:</span>
                <span className="text-gray-900 dark:text-white">{format(new Date(fd.start_date), 'MMM d, yyyy')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Maturity Date:</span>
                <span className="text-gray-900 dark:text-white">{format(new Date(fd.maturity_date), 'MMM d, yyyy')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Days to Maturity:</span>
                <span className="text-gray-900 dark:text-white">
                  {daysToMaturity < 0 ? 'Matured' : `${daysToMaturity} days`}
                </span>
              </div>
            </div>

            {/* Maturity Amount */}
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-blue-800 dark:text-blue-400">Maturity Amount:</span>
                <span className="text-lg font-bold text-blue-600 dark:text-blue-400">₹{fd.maturity_amount.toLocaleString()}</span>
              </div>
            </div>

            {/* Account */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Account</p>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{account?.name || 'Unknown Account'}</p>
            </div>

            {/* Status */}
            <div className="flex flex-wrap gap-2">
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${maturityStatus.color}`}>
                {maturityStatus.status}
              </span>
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                fd.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400'
              }`}>
                {fd.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>

            {/* Notes */}
            {fd.notes && (
              <div className="border-t dark:border-gray-600 pt-3 mt-4">
                <p className="text-xs text-gray-500 dark:text-gray-400">{fd.notes}</p>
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
                Bank & Details
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Amount & Rate
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Expected Returns
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Maturity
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
            {fixedDeposits.map((fd) => {
              const maturityStatus = getMaturityStatus(fd.maturity_date, fd.is_active);
              const daysToMaturity = getDaysToMaturity(fd.maturity_date);
              const account = accounts.find(acc => acc.id === fd.account_id);
              const expectedReturns = calculateExpectedReturns(fd);
              
              return (
                <tr key={fd.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{fd.bank_name}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{account?.name || 'Unknown Account'}</div>
                      {fd.notes && (
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">{fd.notes}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">₹{fd.amount.toLocaleString()}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{fd.interest_rate}% p.a.</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600 dark:text-green-400">
                      ₹{expectedReturns.amount.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{expectedReturns.frequency}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Total: ₹{expectedReturns.totalReturns.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {format(new Date(fd.maturity_date), 'MMM d, yyyy')}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {daysToMaturity < 0 ? 'Matured' : `${daysToMaturity} days left`}
                    </div>
                    <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      ₹{fd.maturity_amount.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col space-y-1">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${maturityStatus.color}`}>
                        {maturityStatus.status}
                      </span>
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        fd.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400'
                      }`}>
                        {fd.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => toggleFDStatus(fd.id, fd.is_active)}
                        className={`p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded ${
                          fd.is_active ? 'text-orange-600 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300' : 'text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300'
                        }`}
                        title={fd.is_active ? 'Mark as Inactive' : 'Mark as Active'}
                      >
                        {fd.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => editFD(fd)}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 p-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteFD(fd.id)}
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
        {fixedDeposits.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active FDs</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalActive}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Invested</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{stats.totalInvested.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                  <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Expected Returns</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{stats.totalReturns.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Maturing Soon</p>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.maturingSoon}</p>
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
            Add Fixed Deposit
          </button>
        </div>

        {/* Add/Edit FD Form */}
        {showAddForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingFD ? 'Edit Fixed Deposit' : 'Add New Fixed Deposit'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, bank_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., State Bank of India"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Principal Amount (₹) *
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
                    Interest Rate (% per annum) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.interest_rate}
                    onChange={(e) => setFormData(prev => ({ ...prev, interest_rate: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="7.50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Return Frequency
                  </label>
                  <select
                    value={formData.return_frequency}
                    onChange={(e) => setFormData(prev => ({ ...prev, return_frequency: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="maturity">At Maturity</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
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
                    Maturity Date *
                  </label>
                  <DatePicker
                    value={formData.maturity_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, maturity_date: date }))}
                    placeholder="Select maturity date"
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

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Additional notes about this FD"
                  />
                </div>
              </div>

              {/* Maturity Amount Preview */}
              {formData.amount && formData.interest_rate && formData.start_date && formData.maturity_date && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800 dark:text-blue-400 mb-2">Maturity Preview</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-blue-600 dark:text-blue-400">Principal:</span>
                      <span className="ml-2 font-medium text-blue-800 dark:text-blue-300">₹{parseFloat(formData.amount).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-blue-600 dark:text-blue-400">Maturity Amount:</span>
                      <span className="ml-2 font-medium text-blue-800 dark:text-blue-300">
                        ₹{calculateMaturityAmount(
                          parseFloat(formData.amount),
                          parseFloat(formData.interest_rate),
                          formData.start_date,
                          formData.maturity_date
                        ).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {editingFD ? 'Update Fixed Deposit' : 'Add Fixed Deposit'}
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

        {/* Fixed Deposits List */}
        {fixedDeposits.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <Building className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">No fixed deposits added yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Add Your First Fixed Deposit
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

export default FixedDeposits;