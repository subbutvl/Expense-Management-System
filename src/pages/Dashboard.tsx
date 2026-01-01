import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Wallet, TrendingUp, TrendingDown, PiggyBank, Building, RefreshCw, 
  MapPin, PieChart, Calculator, Calendar, AlertTriangle, ArrowRight,
  CreditCard, DollarSign, Clock, Bell, Target, Activity, Briefcase,
  Home, Zap, Droplets, PaintBucket, BarChart3, Coins, FileText,
  Users, Gift, Star, Info, ChevronRight
} from 'lucide-react';
import StatsCard from '../components/Dashboard/StatsCard';
import RecentTransactions from '../components/Dashboard/RecentTransactions';
import ExpenseChart from '../components/Dashboard/ExpenseChart';
import { useDatabase } from '../context/DatabaseContext';
import { Transaction, Account, FixedDeposit, Subscription, Property, CalendarEvent } from '../types';
import { format, differenceInDays, addDays, isSameMonth, isSameYear } from 'date-fns';

const Dashboard: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fixedDeposits, setFixedDeposits] = useState<FixedDeposit[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  const { executeQuery } = useDatabase();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [
        transactionsData, accountsData, fixedDepositsData, subscriptionsData,
        propertiesData, eventsData, stocksData
      ] = await Promise.all([
        executeQuery('SELECT * FROM transactions ORDER BY date DESC LIMIT 10'),
        executeQuery('SELECT * FROM accounts'),
        executeQuery('SELECT * FROM fixed_deposits WHERE is_active = 1'),
        executeQuery('SELECT * FROM subscriptions WHERE is_active = 1'),
        executeQuery('SELECT * FROM properties'),
        executeQuery('SELECT * FROM calendar_events WHERE start_date >= date("now") ORDER BY start_date LIMIT 10'),
        executeQuery('SELECT * FROM stock_investments').catch(() => [])
      ]);

      setTransactions(transactionsData);
      setAccounts(accountsData);
      setFixedDeposits(fixedDepositsData);
      setSubscriptions(subscriptionsData);
      setProperties(propertiesData);
      setEvents(eventsData);
      setStocks(stocksData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateFinancialStats = () => {
    const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyTransactions = transactions.filter(t => {
      const date = new Date(t.date);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    const monthlyIncome = monthlyTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlySavings = monthlyIncome - monthlyExpenses;

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings
    };
  };

  const getFixedDepositStats = () => {
    const totalInvested = fixedDeposits.reduce((sum, fd) => sum + fd.amount, 0);
    const totalMaturityValue = fixedDeposits.reduce((sum, fd) => sum + fd.maturity_amount, 0);
    const maturingSoon = fixedDeposits.filter(fd => {
      const daysToMaturity = differenceInDays(new Date(fd.maturity_date), new Date());
      return daysToMaturity <= 30 && daysToMaturity >= 0;
    });

    return {
      totalFDs: fixedDeposits.length,
      totalInvested,
      expectedReturns: totalMaturityValue - totalInvested,
      maturingSoon: maturingSoon.length
    };
  };

  const getSubscriptionStats = () => {
    const monthlyTotal = subscriptions.reduce((sum, sub) => {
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

    const upcomingPayments = subscriptions.filter(sub => {
      const daysUntil = differenceInDays(new Date(sub.next_billing_date), new Date());
      return daysUntil <= 7 && daysUntil >= 0;
    });

    return {
      totalSubscriptions: subscriptions.length,
      monthlyTotal,
      yearlyTotal: monthlyTotal * 12,
      upcomingPayments: upcomingPayments.length
    };
  };

  const getPropertyStats = () => {
    const upcomingDues = properties.reduce((count, property) => {
      const dates = [
        property.property_tax_date,
        property.water_tax_date,
        property.sewage_tax_date,
        property.eb_date
      ];
      
      return count + dates.filter(date => {
        if (!date) return false;
        const daysUntil = differenceInDays(new Date(date), new Date());
        return daysUntil <= 30 && daysUntil >= 0;
      }).length;
    }, 0);

    const overdueDates = properties.reduce((count, property) => {
      const dates = [
        property.property_tax_date,
        property.water_tax_date,
        property.sewage_tax_date,
        property.eb_date
      ];
      
      return count + dates.filter(date => {
        if (!date) return false;
        const daysUntil = differenceInDays(new Date(date), new Date());
        return daysUntil < 0;
      }).length;
    }, 0);

    return {
      totalProperties: properties.length,
      upcomingDues,
      overdueDates
    };
  };

  const getWealthStats = () => {
    const stockValue = stocks.reduce((sum, stock) => {
      const currentValue = (stock.current_price || stock.purchase_price) * stock.quantity;
      return sum + currentValue;
    }, 0);

    const stockInvested = stocks.reduce((sum, stock) => sum + (stock.purchase_price * stock.quantity), 0);

    return {
      totalStocks: stocks.length,
      stockValue,
      stockGainLoss: stockValue - stockInvested
    };
  };

  const getCalendarStats = () => {
    const today = new Date();
    const upcomingEvents = events.filter(event => {
      const eventDate = new Date(event.start_date);
      const daysUntil = differenceInDays(eventDate, today);
      return daysUntil <= 7 && daysUntil >= 0;
    });

    const todayEvents = events.filter(event => {
      const eventDate = new Date(event.start_date);
      return isSameMonth(eventDate, today) && 
             eventDate.getDate() === today.getDate() && 
             isSameYear(eventDate, today);
    });

    return {
      totalEvents: events.length,
      upcomingEvents: upcomingEvents.length,
      todayEvents: todayEvents.length
    };
  };

  const getExpenseBreakdown = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyExpenses = transactions.filter(t => {
      const date = new Date(t.date);
      return t.type === 'expense' && date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    const categoryData: { [key: string]: { amount: number; color: string } } = {};
    
    monthlyExpenses.forEach(expense => {
      if (!categoryData[expense.category]) {
        categoryData[expense.category] = {
          amount: 0,
          color: `#${Math.floor(Math.random()*16777215).toString(16)}`
        };
      }
      categoryData[expense.category].amount += expense.amount;
    });

    return Object.entries(categoryData).map(([name, data]) => ({
      name,
      value: data.amount,
      color: data.color
    }));
  };

  // Check if current month is June for tax filing warning
  const isJune = new Date().getMonth() === 5; // June is month 5 (0-indexed)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const financialStats = calculateFinancialStats();
  const fdStats = getFixedDepositStats();
  const subscriptionStats = getSubscriptionStats();
  const propertyStats = getPropertyStats();
  const wealthStats = getWealthStats();
  const calendarStats = getCalendarStats();
  const expenseData = getExpenseBreakdown();

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-4 lg:p-6 space-y-6">
        {/* Tax Filing Warning for June */}
        {isJune && (
          <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-red-800 dark:text-red-300">Tax Filing Month Alert!</h3>
                <p className="text-red-700 dark:text-red-400">
                  Don't forget to file your income tax return before June 30th to avoid late filing penalties. 
                  Use our Income Tax Calculator to estimate your tax liability.
                </p>
              </div>
              <button
                onClick={() => navigate('/income-tax-calculator')}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                Calculate Tax
                <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            </div>
          </div>
        )}

        {/* Main Financial Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <StatsCard
            title="Total Balance"
            value={`₹${financialStats.totalBalance.toLocaleString()}`}
            icon={Wallet}
            color="blue"
          />
          <StatsCard
            title="Monthly Income"
            value={`₹${financialStats.monthlyIncome.toLocaleString()}`}
            icon={TrendingUp}
            color="green"
          />
          <StatsCard
            title="Monthly Expenses"
            value={`₹${financialStats.monthlyExpenses.toLocaleString()}`}
            icon={TrendingDown}
            color="red"
          />
          <StatsCard
            title="Monthly Savings"
            value={`₹${financialStats.monthlySavings.toLocaleString()}`}
            icon={PiggyBank}
            color={financialStats.monthlySavings >= 0 ? 'green' : 'red'}
          />
        </div>

        {/* Quick Access Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {/* Fixed Deposits Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/fixed-deposits')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Fixed Deposits</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Active FDs:</span>
                <span className="font-medium text-gray-900 dark:text-white">{fdStats.totalFDs}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Invested:</span>
                <span className="font-medium text-gray-900 dark:text-white">₹{fdStats.totalInvested.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Expected Returns:</span>
                <span className="font-medium text-green-600 dark:text-green-400">₹{fdStats.expectedReturns.toLocaleString()}</span>
              </div>
              {fdStats.maturingSoon > 0 && (
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-2 mt-2">
                  <span className="text-xs text-orange-800 dark:text-orange-400">
                    {fdStats.maturingSoon} FD{fdStats.maturingSoon > 1 ? 's' : ''} maturing soon
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Subscriptions Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/subscriptions')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                <RefreshCw className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Subscriptions</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Active:</span>
                <span className="font-medium text-gray-900 dark:text-white">{subscriptionStats.totalSubscriptions}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Monthly Cost:</span>
                <span className="font-medium text-gray-900 dark:text-white">₹{subscriptionStats.monthlyTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Yearly Cost:</span>
                <span className="font-medium text-red-600 dark:text-red-400">₹{subscriptionStats.yearlyTotal.toLocaleString()}</span>
              </div>
              {subscriptionStats.upcomingPayments > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-2 mt-2">
                  <span className="text-xs text-yellow-800 dark:text-yellow-400">
                    {subscriptionStats.upcomingPayments} payment{subscriptionStats.upcomingPayments > 1 ? 's' : ''} due this week
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Property Management Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/property-management')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                <MapPin className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Properties</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Total Properties:</span>
                <span className="font-medium text-gray-900 dark:text-white">{propertyStats.totalProperties}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Upcoming Dues:</span>
                <span className="font-medium text-orange-600 dark:text-orange-400">{propertyStats.upcomingDues}</span>
              </div>
              {propertyStats.overdueDates > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-2 mt-2">
                  <span className="text-xs text-red-800 dark:text-red-400">
                    {propertyStats.overdueDates} overdue payment{propertyStats.overdueDates > 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Wealth Management Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/wealth-management')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg">
                <PieChart className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Wealth Portfolio</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Stock Investments:</span>
                <span className="font-medium text-gray-900 dark:text-white">{wealthStats.totalStocks}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Portfolio Value:</span>
                <span className="font-medium text-gray-900 dark:text-white">₹{wealthStats.stockValue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Gain/Loss:</span>
                <span className={`font-medium ${wealthStats.stockGainLoss >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {wealthStats.stockGainLoss >= 0 ? '+' : ''}₹{wealthStats.stockGainLoss.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Event Calendar Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/event-calendar')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg">
                <Calendar className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Calendar</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Today's Events:</span>
                <span className="font-medium text-gray-900 dark:text-white">{calendarStats.todayEvents}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">This Week:</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">{calendarStats.upcomingEvents}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Total Events:</span>
                <span className="font-medium text-gray-900 dark:text-white">{calendarStats.totalEvents}</span>
              </div>
            </div>
          </div>

          {/* Income Tax Calculator Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/income-tax-calculator')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                <Calculator className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Tax Calculator</h3>
            <div className="space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Calculate your income tax for both old and new regime
              </p>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2 mt-2">
                <span className="text-xs text-blue-800 dark:text-blue-400">
                  Compare tax regimes and optimize your savings
                </span>
              </div>
            </div>
          </div>

          {/* Accounts Overview Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/accounts')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg">
                <CreditCard className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Accounts</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Total Accounts:</span>
                <span className="font-medium text-gray-900 dark:text-white">{accounts.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Net Worth:</span>
                <span className="font-medium text-green-600 dark:text-green-400">₹{financialStats.totalBalance.toLocaleString()}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {accounts.slice(0, 2).map((account, index) => (
                  <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded p-2">
                    <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{account.name}</p>
                    <p className="text-xs font-medium text-gray-900 dark:text-white">₹{account.balance.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Categories Card */}
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
            onClick={() => navigate('/categories')}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-pink-50 dark:bg-pink-900/30 rounded-lg">
                <FileText className="w-6 h-6 text-pink-600 dark:text-pink-400" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Categories</h3>
            <div className="space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Manage your income and expense categories
              </p>
              <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-2 mt-2">
                <span className="text-xs text-purple-800 dark:text-purple-400">
                  Organize transactions with custom categories
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts and Recent Transactions */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <ExpenseChart data={expenseData} />
          <RecentTransactions transactions={transactions} />
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <button
              onClick={() => navigate('/add-transaction')}
              className="flex flex-col items-center p-4 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
            >
              <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-2" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-300">Add Transaction</span>
            </button>

            <button
              onClick={() => navigate('/transactions')}
              className="flex flex-col items-center p-4 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg transition-colors"
            >
              <FileText className="w-6 h-6 text-green-600 dark:text-green-400 mb-2" />
              <span className="text-sm font-medium text-green-900 dark:text-green-300">View Transactions</span>
            </button>

            <button
              onClick={() => navigate('/reports')}
              className="flex flex-col items-center p-4 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
            >
              <BarChart3 className="w-6 h-6 text-purple-600 dark:text-purple-400 mb-2" />
              <span className="text-sm font-medium text-purple-900 dark:text-purple-300">Reports</span>
            </button>

            <button
              onClick={() => navigate('/accounts')}
              className="flex flex-col items-center p-4 bg-yellow-50 dark:bg-yellow-900/20 hover:bg-yellow-100 dark:hover:bg-yellow-900/30 rounded-lg transition-colors"
            >
              <CreditCard className="w-6 h-6 text-yellow-600 dark:text-yellow-400 mb-2" />
              <span className="text-sm font-medium text-yellow-900 dark:text-yellow-300">Manage Accounts</span>
            </button>

            <button
              onClick={() => navigate('/settings')}
              className="flex flex-col items-center p-4 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              <Users className="w-6 h-6 text-gray-600 dark:text-gray-400 mb-2" />
              <span className="text-sm font-medium text-gray-900 dark:text-gray-300">Settings</span>
            </button>

            <button
              onClick={() => navigate('/event-calendar')}
              className="flex flex-col items-center p-4 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
            >
              <Calendar className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-2" />
              <span className="text-sm font-medium text-indigo-900 dark:text-indigo-300">Calendar</span>
            </button>
          </div>
        </div>

        {/* Upcoming Events & Reminders */}
        {(events.length > 0 || subscriptionStats.upcomingPayments > 0 || fdStats.maturingSoon > 0) && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Reminders</h3>
            <div className="space-y-3">
              {/* Upcoming Events */}
              {events.slice(0, 3).map((event, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{event.title}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {format(new Date(event.start_date), 'MMM d, yyyy')}
                      {event.start_time && ` at ${event.start_time}`}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded-full">
                    {event.category}
                  </span>
                </div>
              ))}

              {/* FD Maturity Reminders */}
              {fixedDeposits.filter(fd => {
                const daysToMaturity = differenceInDays(new Date(fd.maturity_date), new Date());
                return daysToMaturity <= 30 && daysToMaturity >= 0;
              }).slice(0, 2).map((fd, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Building className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">FD Maturing - {fd.bank_name}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Maturity: {format(new Date(fd.maturity_date), 'MMM d, yyyy')} • ₹{fd.maturity_amount.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 rounded-full">
                    {differenceInDays(new Date(fd.maturity_date), new Date())} days
                  </span>
                </div>
              ))}

              {/* Subscription Reminders */}
              {subscriptions.filter(sub => {
                const daysUntil = differenceInDays(new Date(sub.next_billing_date), new Date());
                return daysUntil <= 7 && daysUntil >= 0;
              }).slice(0, 2).map((sub, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <RefreshCw className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{sub.name} Payment Due</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Due: {format(new Date(sub.next_billing_date), 'MMM d, yyyy')} • ₹{sub.amount.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400 rounded-full">
                    {differenceInDays(new Date(sub.next_billing_date), new Date())} days
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;