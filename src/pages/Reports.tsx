import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, startOfWeek, endOfWeek, startOfDay, endOfDay, subDays, addDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Calendar, Download, TrendingUp, TrendingDown, CalendarDays } from 'lucide-react';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { Transaction } from '../types';

const Reports: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportPeriod, setReportPeriod] = useState<'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom' | 'financial'>('month');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [customRange, setCustomRange] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  });
  
  const { executeQuery } = useDatabase();

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const data = await executeQuery('SELECT * FROM transactions ORDER BY date DESC');
      setTransactions(data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    const now = selectedDate;
    
    switch (reportPeriod) {
      case 'today':
        return {
          start: startOfDay(now),
          end: endOfDay(now)
        };
      case 'week':
        return {
          start: startOfWeek(now, { weekStartsOn: 1 }), // Monday start
          end: endOfWeek(now, { weekStartsOn: 1 })
        };
      case 'month':
        return {
          start: startOfMonth(now),
          end: endOfMonth(now)
        };
      case 'quarter':
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        const quarterEnd = new Date(quarterStart.getFullYear(), quarterStart.getMonth() + 3, 0);
        return {
          start: quarterStart,
          end: quarterEnd
        };
      case 'year':
        return {
          start: startOfYear(now),
          end: endOfYear(now)
        };
      case 'financial':
        // Financial year: April 1 to March 31
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        
        // If current month is Jan, Feb, or Mar, financial year started previous calendar year
        const fyStartYear = currentMonth >= 3 ? currentYear : currentYear - 1;
        
        return {
          start: new Date(fyStartYear, 3, 1), // April 1
          end: new Date(fyStartYear + 1, 2, 31) // March 31 next year
        };
      case 'custom':
        return {
          start: new Date(customRange.start),
          end: new Date(customRange.end)
        };
      default:
        return {
          start: startOfMonth(now),
          end: endOfMonth(now)
        };
    }
  };

  const getFilteredTransactions = () => {
    const { start, end } = getDateRange();
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= start && transactionDate <= end;
    });
  };

  const getIncomeVsExpenseData = () => {
    const filteredTransactions = getFilteredTransactions();
    const income = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return [
      { name: 'Income', amount: income, fill: '#10B981' },
      { name: 'Expenses', amount: expenses, fill: '#EF4444' }
    ];
  };

  const getCategoryBreakdown = () => {
    const filteredTransactions = getFilteredTransactions();
    const categoryData: { [key: string]: { income: number; expense: number } } = {};

    filteredTransactions.forEach(transaction => {
      if (!categoryData[transaction.category]) {
        categoryData[transaction.category] = { income: 0, expense: 0 };
      }
      categoryData[transaction.category][transaction.type] += transaction.amount;
    });

    return Object.entries(categoryData).map(([category, data]) => ({
      category,
      income: data.income,
      expense: data.expense,
      net: data.income - data.expense
    }));
  };

  const getMonthlyTrends = () => {
    const monthlyData: { [key: string]: { income: number; expense: number } } = {};

    // Get last 12 months of data
    for (let i = 11; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      
      const monthKey = format(date, 'yyyy-MM');
      monthlyData[monthKey] = { income: 0, expense: 0 };
    }

    transactions.forEach(transaction => {
      const monthKey = format(new Date(transaction.date), 'yyyy-MM');
      if (monthlyData[monthKey]) {
        monthlyData[monthKey][transaction.type] += transaction.amount;
      }
    });

    return Object.entries(monthlyData).map(([month, data]) => ({
      month: format(new Date(month + '-01'), 'MMM yyyy'),
      income: data.income,
      expense: data.expense,
      savings: data.income - data.expense
    }));
  };

  const getExpensePieData = () => {
    const filteredTransactions = getFilteredTransactions();
    const expensesByCategory: { [key: string]: number } = {};

    filteredTransactions
      .filter(t => t.type === 'expense')
      .forEach(transaction => {
        expensesByCategory[transaction.category] = (expensesByCategory[transaction.category] || 0) + transaction.amount;
      });

    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

    return Object.entries(expensesByCategory)
      .map(([category, amount], index) => ({
        name: category,
        value: amount,
        fill: colors[index % colors.length]
      }))
      .sort((a, b) => b.value - a.value);
  };

  const exportReport = () => {
    const filteredTransactions = getFilteredTransactions();
    const { start, end } = getDateRange();
    
    const reportData = [
      ['Personal Expense Report'],
      [`Period: ${format(start, 'MMM d, yyyy')} - ${format(end, 'MMM d, yyyy')}`],
      [''],
      ['Date', 'Type', 'Category', 'Description', 'Amount'],
      ...filteredTransactions.map(t => [
        format(new Date(t.date), 'yyyy-MM-dd'),
        t.type,
        t.category,
        t.description,
        t.amount.toString()
      ])
    ];

    const csvContent = reportData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getPeriodLabel = () => {
    const { start, end } = getDateRange();
    
    switch (reportPeriod) {
      case 'today':
        return `Today - ${format(start, 'MMM d, yyyy')}`;
      case 'week':
        return `Week of ${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
      case 'month':
        return format(selectedDate, 'MMMM yyyy');
      case 'quarter':
        const quarter = Math.floor(selectedDate.getMonth() / 3) + 1;
        return `Q${quarter} ${selectedDate.getFullYear()}`;
      case 'year':
        return selectedDate.getFullYear().toString();
      case 'financial':
        const fyStart = start.getFullYear();
        return `FY ${fyStart}-${(fyStart + 1).toString().slice(-2)}`;
      case 'custom':
        return `${format(start, 'MMM d, yyyy')} - ${format(end, 'MMM d, yyyy')}`;
      default:
        return '';
    }
  };

  const getQuarterOptions = () => {
    const currentYear = selectedDate.getFullYear();
    return [
      { value: new Date(currentYear, 0, 1), label: `Q1 ${currentYear}` },
      { value: new Date(currentYear, 3, 1), label: `Q2 ${currentYear}` },
      { value: new Date(currentYear, 6, 1), label: `Q3 ${currentYear}` },
      { value: new Date(currentYear, 9, 1), label: `Q4 ${currentYear}` }
    ];
  };

  const getWeekOptions = () => {
    const weeks = [];
    const today = new Date();
    
    for (let i = 0; i < 8; i++) {
      const weekStart = startOfWeek(subDays(today, i * 7), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      weeks.push({
        value: weekStart,
        label: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
      });
    }
    
    return weeks;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const filteredTransactions = getFilteredTransactions();
  const incomeVsExpenseData = getIncomeVsExpenseData();
  const categoryBreakdown = getCategoryBreakdown();
  const monthlyTrends = getMonthlyTrends();
  const expensePieData = getExpensePieData();

  const totalIncome = incomeVsExpenseData.find(d => d.name === 'Income')?.amount || 0;
  const totalExpenses = incomeVsExpenseData.find(d => d.name === 'Expenses')?.amount || 0;
  const netSavings = totalIncome - totalExpenses;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 space-y-6">
        {/* Enhanced Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="space-y-4">
            {/* Report Period Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Report Period
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
                {[
                  { value: 'today', label: 'Today', icon: CalendarDays },
                  { value: 'week', label: 'Weekly', icon: Calendar },
                  { value: 'month', label: 'Monthly', icon: Calendar },
                  { value: 'quarter', label: 'Quarterly', icon: Calendar },
                  { value: 'year', label: 'Yearly', icon: Calendar },
                  { value: 'financial', label: 'Financial Year', icon: TrendingUp },
                  { value: 'custom', label: 'Custom Range', icon: Calendar }
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => setReportPeriod(value as any)}
                    className={`p-3 rounded-lg border-2 transition-all duration-200 flex flex-col items-center space-y-1 ${
                      reportPeriod === value
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Period-specific Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reportPeriod === 'week' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Week
                  </label>
                  <select
                    value={format(selectedDate, 'yyyy-MM-dd')}
                    onChange={(e) => setSelectedDate(new Date(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {getWeekOptions().map((week, index) => (
                      <option key={index} value={format(week.value, 'yyyy-MM-dd')}>
                        {week.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportPeriod === 'month' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Month
                  </label>
                  <input
                    type="month"
                    value={format(selectedDate, 'yyyy-MM')}
                    onChange={(e) => setSelectedDate(new Date(e.target.value + '-01'))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              )}

              {reportPeriod === 'quarter' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Quarter
                  </label>
                  <select
                    value={Math.floor(selectedDate.getMonth() / 3)}
                    onChange={(e) => {
                      const quarter = parseInt(e.target.value);
                      setSelectedDate(new Date(selectedDate.getFullYear(), quarter * 3, 1));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {getQuarterOptions().map((quarter, index) => (
                      <option key={index} value={index}>
                        {quarter.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportPeriod === 'year' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Year
                  </label>
                  <input
                    type="number"
                    min="2020"
                    max="2030"
                    value={selectedDate.getFullYear()}
                    onChange={(e) => setSelectedDate(new Date(parseInt(e.target.value), 0, 1))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              )}

              {reportPeriod === 'financial' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Financial Year
                  </label>
                  <select
                    value={selectedDate.getFullYear()}
                    onChange={(e) => setSelectedDate(new Date(parseInt(e.target.value), 3, 1))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {Array.from({ length: 10 }, (_, i) => {
                      const year = new Date().getFullYear() - 5 + i;
                      return (
                        <option key={year} value={year}>
                          FY {year}-{(year + 1).toString().slice(-2)}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {reportPeriod === 'custom' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Start Date
                    </label>
                    <DatePicker
                      value={customRange.start}
                      onChange={(date) => setCustomRange(prev => ({ ...prev, start: date }))}
                      placeholder="Select start date"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      End Date
                    </label>
                    <DatePicker
                      value={customRange.end}
                      onChange={(date) => setCustomRange(prev => ({ ...prev, end: date }))}
                      placeholder="Select end date"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Export Button */}
            <div className="flex justify-end">
              <button
                onClick={exportReport}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Report
              </button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Income</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{totalIncome.toLocaleString()}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{filteredTransactions.filter(t => t.type === 'income').length} transactions</p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Expenses</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">₹{totalExpenses.toLocaleString()}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{filteredTransactions.filter(t => t.type === 'expense').length} transactions</p>
              </div>
              <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Net Savings</p>
                <p className={`text-2xl font-bold ${netSavings >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  ₹{netSavings.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {netSavings >= 0 ? 'Surplus' : 'Deficit'} for period
                </p>
              </div>
              <div className={`p-3 rounded-lg ${netSavings >= 0 ? 'bg-green-50 dark:bg-green-900/30' : 'bg-red-50 dark:bg-red-900/30'}`}>
                <Calendar className={`w-6 h-6 ${netSavings >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Income vs Expenses */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Income vs Expenses</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeVsExpenseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Amount']} />
                  <Bar dataKey="amount" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Expense Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Expense Breakdown</h3>
            <div className="h-80">
              {expensePieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensePieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {expensePieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Amount']} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                  No expense data available for this period
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Monthly Trends */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">12-Month Trends</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Amount']} />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} />
                <Line type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={2} />
                <Line type="monotone" dataKey="savings" stroke="#3B82F6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Analysis */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Category Analysis</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Income
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Expenses
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Net
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {categoryBreakdown.map((category, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {category.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-right">
                      ₹{category.income.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 dark:text-red-400 text-right">
                      ₹{category.expense.toLocaleString()}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${
                      category.net >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                    }`}>
                      {category.net >= 0 ? '+' : ''}₹{category.net.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;